import { NextResponse } from "next/server";

export const maxDuration = 60;

const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  PRIMARY_MODEL,
  "gemini-3.1-flash-lite",
  "gemini-3.1-flash-lite-preview",
  "gemini-3.5-flash",
].filter((model, index, list) => model && list.indexOf(model) === index);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const PLAN_RESPONSE_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      subjectId: { type: "STRING" },
      date: { type: "STRING" },
      topic: { type: "STRING" },
      durationMins: { type: "INTEGER" },
    },
    required: ["subjectId", "date", "topic", "durationMins"],
  },
};

function isValidIsoDate(str) {
  if (!DATE_RE.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function buildPrompt({
  subjects,
  today,
  hoursPerDay,
  doneTopics,
  missedTopics,
  style = "balanced",
  focusNote = "",
}) {
  const subjectText = subjects
    .map(
      (s) =>
        `- id: ${s.id}\n  name: ${s.name}\n  examDate: ${s.examDate}\n  syllabus: ${String(
          s.syllabus
        ).slice(0, 3000)}`
    )
    .join("\n");

  const nameOf = (id) => subjects.find((s) => s.id === id)?.name || id;
  const list = (items) =>
    items.length
      ? items
          .slice(0, 60)
          .map((t) => `${nameOf(t.subjectId)}: ${t.topic}`)
          .join("; ")
      : "none";

  const styleHints = {
    balanced: "Balance subjects steadily across available days with 60–90 minute focused blocks.",
    urgent: "Front-load subjects with the earliest exam dates and dedicate extra revision blocks.",
    deep: "Prefer longer 90–120 minute deep-work blocks for complex topics.",
    short: "Prefer shorter 45–60 minute sessions so multiple subjects can be rotated daily.",
  };

  const dailyCapMins = hoursPerDay * 60;
  const maxSessionMins = Math.min(180, dailyCapMins);

  return `You are an expert academic study planner for a student.
Today is ${today}. The student can study at most ${hoursPerDay} hours (${dailyCapMins} minutes) per day in total across ALL subjects combined.

Subjects:
${subjectText}

Topics already completed (do NOT schedule again): ${list(doneTopics)}
Topics the student missed (reschedule these FIRST on the earliest possible days): ${list(missedTopics)}
${focusNote ? `\nStudent preference note: ${String(focusNote).slice(0, 300)}` : ""}

Scheduling rules:
1. Break each syllabus into clear, actionable topics and distribute them across days from ${today} up to the day BEFORE each subject's examDate.
2. NEVER schedule any subject on or after its examDate.
3. Give higher priority and more sessions to subjects with closer exam dates and larger/harder syllabi.
4. Reserve the last 1-2 days before each exam for revision, mock practice, or weak-area review (unless the exam is tomorrow).
5. Total durationMins across ALL sessions on any single date MUST NOT exceed ${dailyCapMins}.
6. Each session's durationMins must be between 30 and ${maxSessionMins} (prefer multiples of 15 like 45, 60, 75, 90, 120).
7. Strategy: ${styleHints[style] || styleHints.balanced}

Return ONLY a JSON array matching this object shape:
{"subjectId": "<id from Subjects>", "date": "YYYY-MM-DD", "topic": "concise topic name", "durationMins": 60}`;
}

function extractPlanArray(rawText) {
  const cleaned = rawText.replace(/```json\s*|```/gi, "").trim();
  const candidates = [cleaned];

  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    candidates.push(cleaned.slice(firstBracket, lastBracket + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.sessions)) return parsed.sessions;
      if (parsed && Array.isArray(parsed.plan)) return parsed.plan;
    } catch {
      // try next candidate
    }
  }
  throw new Error("AI response could not be parsed as a session list");
}

function normalizeAndCapPlan(rawList, { subjects, today, hoursPerDay }) {
  const dailyCapMins = hoursPerDay * 60;
  const maxSessionMins = Math.min(180, dailyCapMins);
  const examById = Object.fromEntries(subjects.map((s) => [s.id, s.examDate]));

  const valid = rawList
    .filter(
      (s) =>
        s &&
        typeof s === "object" &&
        examById[s.subjectId] &&
        typeof s.topic === "string" &&
        s.topic.trim().length > 0 &&
        isValidIsoDate(s.date) &&
        s.date >= today &&
        s.date < examById[s.subjectId]
    )
    .map((s) => {
      const rawMins = Number(s.durationMins) || 60;
      const rounded = Math.round(rawMins / 5) * 5;
      return {
        subjectId: s.subjectId,
        date: s.date,
        topic: s.topic.trim().slice(0, 140),
        durationMins: Math.min(maxSessionMins, Math.max(30, rounded)),
      };
    });

  // Sort chronologically, prioritizing closer exams on ties
  valid.sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return examById[a.subjectId].localeCompare(examById[b.subjectId]);
  });

  // Enforce daily capacity strictly without dropping sessions if spare days exist
  const usedByDate = new Map();
  const scheduled = [];

  for (const session of valid) {
    const examDate = examById[session.subjectId];
    let targetDate = session.date;
    const used = usedByDate.get(targetDate) || 0;

    if (used + session.durationMins <= dailyCapMins) {
      usedByDate.set(targetDate, used + session.durationMins);
      scheduled.push(session);
      continue;
    }

    // Look for the nearest valid date (>= today, < examDate) that can fit the session
    let placed = false;
    let cursor = today;
    let guard = 0;
    while (cursor < examDate && guard < 180) {
      const dayUsed = usedByDate.get(cursor) || 0;
      if (dayUsed + session.durationMins <= dailyCapMins) {
        usedByDate.set(cursor, dayUsed + session.durationMins);
        scheduled.push({ ...session, date: cursor });
        placed = true;
        break;
      }
      cursor = addDays(cursor, 1);
      guard += 1;
    }

    // If no day fits full duration, trim to fit a day with >= 30 mins spare
    if (!placed) {
      let bestDate = null;
      let bestFree = 0;
      cursor = today;
      guard = 0;
      while (cursor < examDate && guard < 180) {
        const free = dailyCapMins - (usedByDate.get(cursor) || 0);
        if (free >= 30 && free > bestFree) {
          bestFree = free;
          bestDate = cursor;
        }
        cursor = addDays(cursor, 1);
        guard += 1;
      }
      if (bestDate) {
        const trimmedMins = Math.floor(bestFree / 5) * 5;
        if (trimmedMins >= 30) {
          usedByDate.set(bestDate, (usedByDate.get(bestDate) || 0) + trimmedMins);
          scheduled.push({ ...session, date: bestDate, durationMins: trimmedMins });
        }
      }
    }
  }

  return scheduled.sort((a, b) => a.date.localeCompare(b.date));
}

async function callGeminiModel({ model, apiKey, prompt, useSchema = true }) {
  const timeoutMs = model.includes("lite") ? 14000 : 24000;
  const generationConfig = {
    responseMimeType: "application/json",
    ...(useSchema ? { responseSchema: PLAN_RESPONSE_SCHEMA } : {}),
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
    }
  );

  const rawBody = await res.text();
  let json = null;
  try {
    json = JSON.parse(rawBody);
  } catch {
    // keep rawBody for diagnostics
  }

  return { res, json, rawBody };
}

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is missing. Add it to .env.local and restart the server." },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const {
    subjects = [],
    today,
    hoursPerDay = 3,
    doneTopics = [],
    missedTopics = [],
    style = "balanced",
    focusNote = "",
  } = body || {};

  if (!Array.isArray(subjects) || !subjects.length || !isValidIsoDate(today)) {
    return NextResponse.json(
      { error: "Provide valid subjects and today's date (YYYY-MM-DD)." },
      { status: 400 }
    );
  }

  const validSubjects = subjects.filter(
    (s) =>
      s &&
      s.id &&
      s.name &&
      isValidIsoDate(s.examDate) &&
      s.examDate > today &&
      String(s.syllabus || "").trim().length > 0
  );

  if (validSubjects.length === 0) {
    return NextResponse.json(
      { error: "All selected subjects have exam dates today or in the past. Add a future exam date first." },
      { status: 400 }
    );
  }

  const safeHours = Math.min(12, Math.max(1, Math.round(Number(hoursPerDay) || 3)));
  const prompt = buildPrompt({
    subjects: validSubjects,
    today,
    hoursPerDay: safeHours,
    doneTopics: Array.isArray(doneTopics) ? doneTopics : [],
    missedTopics: Array.isArray(missedTopics) ? missedTopics : [],
    style,
    focusNote,
  });

  let lastStatus = 502;
  let lastErrorMsg = "Could not generate a plan. Please try again.";

  for (const model of FALLBACK_MODELS) {
    try {
      let attempt = await callGeminiModel({ model, apiKey, prompt, useSchema: true });

      // If a model rejects responseSchema specifically, retry once without schema
      if (attempt.res.status === 400 && attempt.rawBody.toLowerCase().includes("schema")) {
        attempt = await callGeminiModel({ model, apiKey, prompt, useSchema: false });
      }

      if (!attempt.res.ok) {
        const status = attempt.res.status;
        const msg = attempt.json?.error?.message || attempt.rawBody.slice(0, 200);
        console.warn(`Gemini model ${model} failed (${status}): ${msg}`);

        if (status === 401 || status === 403) {
          return NextResponse.json(
            { error: "Gemini API key was rejected. Verify GEMINI_API_KEY in .env.local." },
            { status: 401 }
          );
        }

        lastStatus = status === 429 ? 429 : 503;
        lastErrorMsg =
          status === 429
            ? "AI rate limit reached. Please wait a moment and try again."
            : `AI service temporarily busy (${status}). Please try again.`;

        // Retry/fallback on 404, 429, 500, 502, 503, 504
        if ([404, 429, 500, 502, 503, 504].includes(status)) {
          continue;
        }
        break;
      }

      const parts = attempt.json?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .filter((p) => !p.thought)
        .map((p) => p.text || "")
        .join("");

      if (!text.trim()) {
        console.warn(`Gemini model ${model} returned empty content`);
        continue;
      }

      const parsed = extractPlanArray(text);
      const plan = normalizeAndCapPlan(parsed, {
        subjects: validSubjects,
        today,
        hoursPerDay: safeHours,
      });

      if (plan.length === 0) {
        console.warn(`Gemini model ${model} returned 0 in-range sessions`);
        continue;
      }

      return NextResponse.json(plan, {
        headers: {
          "X-AI-Model": model,
        },
      });
    } catch (err) {
      console.warn(`Gemini model ${model} error:`, err?.message || err);
      lastStatus = 504;
      lastErrorMsg = "AI request timed out or returned invalid data. Please try again.";
    }
  }

  return NextResponse.json({ error: lastErrorMsg }, { status: lastStatus });
}
