import { NextResponse } from "next/server";
import { updateDb } from "@/lib/db";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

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
    const index = db.subjects.findIndex((s) => s.id === id);
    if (index === -1) return { status: 404 };

    const existing = db.subjects[index];
    const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
    const nextExamDate = body.examDate !== undefined ? body.examDate : existing.examDate;
    const nextSyllabus =
      body.syllabus !== undefined ? String(body.syllabus).trim() : existing.syllabus;
    const nextColor =
      body.color !== undefined && HEX_COLOR_RE.test(body.color)
        ? body.color
        : existing.color;

    if (!nextName || !isValidDate(nextExamDate) || !nextSyllabus) {
      return { status: 400 };
    }

    const updated = {
      id,
      name: nextName,
      examDate: nextExamDate,
      syllabus: nextSyllabus,
      color: nextColor,
    };
    db.subjects[index] = updated;
    return { status: 200, subject: updated };
  });

  if (result.status === 404) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }
  if (result.status === 400) {
    return NextResponse.json(
      { error: "Valid name, examDate (YYYY-MM-DD), and syllabus are required" },
      { status: 400 }
    );
  }
  return NextResponse.json(result.subject);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const { result } = await updateDb((db) => {
    const before = db.subjects.length;
    db.subjects = db.subjects.filter((s) => s.id !== id);
    if (db.subjects.length === before) return { found: false };
    db.sessions = db.sessions.filter((s) => s.subjectId !== id);
    return { found: true };
  });

  if (!result.found) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
