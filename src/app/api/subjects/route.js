import { NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function isValidDate(str) {
  if (!DATE_RE.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

export async function GET() {
  const db = await readDb();
  const sorted = [...db.subjects].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );
  return NextResponse.json(sorted);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = body?.name?.trim();
  const examDate = body?.examDate;
  const syllabus = body?.syllabus?.trim();
  const color = HEX_COLOR_RE.test(body?.color || "") ? body.color : "#4f46e5";

  if (!name || !isValidDate(examDate) || !syllabus) {
    return NextResponse.json(
      { error: "Valid name, examDate (YYYY-MM-DD), and syllabus are required" },
      { status: 400 }
    );
  }

  const subject = {
    id: crypto.randomUUID(),
    name,
    examDate,
    syllabus,
    color,
  };

  await updateDb((db) => {
    db.subjects.push(subject);
  });

  return NextResponse.json(subject, { status: 201 });
}
