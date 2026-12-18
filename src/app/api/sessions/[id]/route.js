import { NextResponse } from "next/server";
import { updateDb } from "@/lib/db";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = new Set(["planned", "done", "missed", "rescheduled"]);

function isValidDate(str) {
  if (!DATE_RE.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

export async function PUT(request, { params }) {
  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { result } = await updateDb((db) => {
    const index = db.sessions.findIndex((s) => s.id === id);
    if (index === -1) return { status: 404 };

    const existing = db.sessions[index];
    const nextSubjectId =
      body.subjectId !== undefined ? body.subjectId : existing.subjectId;
    const nextDate = body.date !== undefined ? body.date : existing.date;
    const nextTopic =
      body.topic !== undefined ? String(body.topic).trim() : existing.topic;
    const nextDuration =
      body.durationMins !== undefined
        ? Math.min(360, Math.max(15, Math.round(Number(body.durationMins) || 60)))
        : existing.durationMins;
    const nextStatus =
      body.status !== undefined ? body.status : existing.status;

    const validSubject = db.subjects.some((s) => s.id === nextSubjectId);
    if (
      !validSubject ||
      !isValidDate(nextDate) ||
      !nextTopic ||
      !VALID_STATUSES.has(nextStatus)
    ) {
      return { status: 400 };
    }

    const updated = {
      id,
      subjectId: nextSubjectId,
      date: nextDate,
      durationMins: nextDuration,
      topic: nextTopic.slice(0, 160),
      status: nextStatus,
    };
    db.sessions[index] = updated;
    return { status: 200, session: updated };
  });

  if (result.status === 404) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  if (result.status === 400) {
    return NextResponse.json({ error: "Invalid session update" }, { status: 400 });
  }
  return NextResponse.json(result.session);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const { result } = await updateDb((db) => {
    const before = db.sessions.length;
    db.sessions = db.sessions.filter((s) => s.id !== id);
    return { found: db.sessions.length < before };
  });

  if (!result.found) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
