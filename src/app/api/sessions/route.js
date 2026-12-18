import { NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = new Set(["planned", "done", "missed", "rescheduled"]);

function isValidDate(str) {
  if (!DATE_RE.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

function buildSession(raw, validSubjectIds) {
  if (!raw || typeof raw !== "object") return null;
  if (!validSubjectIds.has(raw.subjectId)) return null;
  if (!isValidDate(raw.date)) return null;
  const topic = String(raw.topic || "").trim();
  if (!topic) return null;
  const durationMins = Math.min(
    360,
    Math.max(15, Math.round(Number(raw.durationMins) || 60))
  );
  const status = VALID_STATUSES.has(raw.status) ? raw.status : "planned";
  return {
    id: crypto.randomUUID(),
    subjectId: raw.subjectId,
    date: raw.date,
    durationMins,
    topic: topic.slice(0, 160),
    status,
  };
}

export async function GET() {
  const db = await readDb();
  const sorted = [...db.sessions].sort((a, b) => a.date.localeCompare(b.date));
  return NextResponse.json(sorted);
}

// Accepts either an array of sessions or a single session object
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const isSingle = !Array.isArray(body);
  const items = isSingle ? [body] : body;
  if (items.length === 0) {
    return NextResponse.json({ error: "Send at least one session" }, { status: 400 });
  }

  const { result } = await updateDb((db) => {
    const validIds = new Set(db.subjects.map((s) => s.id));
    const created = [];
    for (const item of items) {
      const built = buildSession(item, validIds);
      if (!built) return { error: "Invalid session payload or unknown subjectId" };
      created.push(built);
    }
    db.sessions.push(...created);
    return { created };
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(isSingle ? result.created[0] : result.created, {
    status: 201,
  });
}

// Atomically replaces all "planned" sessions and optionally marks missed sessions as "rescheduled"
export async function PUT(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const list = Array.isArray(body) ? body : body?.sessions;
  const rescheduleIds = new Set(
    Array.isArray(body?.rescheduleIds) ? body.rescheduleIds : []
  );

  if (!Array.isArray(list) || list.length === 0) {
    return NextResponse.json(
      { error: "Provide a non-empty sessions array" },
      { status: 400 }
    );
  }

  const { result } = await updateDb((db) => {
    const validIds = new Set(db.subjects.map((s) => s.id));
    const created = [];
    for (const item of list) {
      const built = buildSession(item, validIds);
      if (!built) return { error: "Invalid session in plan" };
      created.push(built);
    }

    const retained = db.sessions
      .filter((s) => s.status !== "planned")
      .map((s) =>
        rescheduleIds.has(s.id) && s.status === "missed"
          ? { ...s, status: "rescheduled" }
          : s
      );

    db.sessions = [...retained, ...created].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    return { sessions: db.sessions };
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result.sessions);
}
