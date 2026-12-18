"use client";

import { useState } from "react";
import Link from "next/link";
import { usePlanner } from "@/context/PlannerContext";
import { daysUntil } from "@/lib/date";
import SubjectForm from "@/components/SubjectForm";
import SubjectCard from "@/components/SubjectCard";
import Loader from "@/components/Loader";
import ErrorMessage from "@/components/ErrorMessage";
import { IconArrowRight, IconBook, IconSparkles } from "@/components/Icons";

export default function SubjectsPage() {
  const {
    subjects,
    sessions,
    loading,
    error,
    setError,
    addSubject,
    updateSubject,
    deleteSubject,
  } = usePlanner();
  const [editing, setEditing] = useState(null);

  async function handleSubmit(form) {
    const result = editing
      ? await updateSubject(editing.id, form)
      : await addSubject(form);
    if (result) setEditing(null);
    return Boolean(result);
  }

  async function handleDelete(subject) {
    await deleteSubject(subject.id);
    if (editing?.id === subject.id) setEditing(null);
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Loader text="Loading your subjects..." />
      </main>
    );
  }

  const upcomingSubjects = subjects.filter((s) => daysUntil(s.examDate) >= 0);
  const pastSubjects = subjects.filter((s) => daysUntil(s.examDate) < 0);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Courses & Syllabi
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage your subjects
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add exam dates and paste syllabi so Gemini AI can break them into
            daily sessions.
          </p>
        </div>

        {upcomingSubjects.length > 0 && (
          <Link
            href="/planner"
            className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:self-auto"
          >
            <IconSparkles className="h-4 w-4" />
            <span>Generate AI Plan</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        )}
      </header>

      <ErrorMessage message={error} onClose={() => setError(null)} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <SubjectForm
              key={editing ? editing.id : "new"}
              initial={editing}
              onSubmit={handleSubmit}
              onCancel={editing ? () => setEditing(null) : undefined}
            />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-8">
          {subjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <IconBook className="h-6 w-6" />
              </span>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                No subjects added yet
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Fill out the form on the left — or click{" "}
                <strong className="text-indigo-600">Sample</strong> to test
                immediately with an example course.
              </p>
            </div>
          ) : (
            <>
              {upcomingSubjects.length > 0 && (
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                      Upcoming exams ({upcomingSubjects.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {upcomingSubjects.map((subject) => (
                      <SubjectCard
                        key={subject.id}
                        subject={subject}
                        sessions={sessions.filter(
                          (s) => s.subjectId === subject.id
                        )}
                        onEdit={setEditing}
                        onDelete={handleDelete}
                        isEditing={editing?.id === subject.id}
                      />
                    ))}
                  </div>
                </section>
              )}

              {pastSubjects.length > 0 && (
                <section>
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">
                    Past exams ({pastSubjects.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-4 opacity-85 sm:grid-cols-2">
                    {pastSubjects.map((subject) => (
                      <SubjectCard
                        key={subject.id}
                        subject={subject}
                        sessions={sessions.filter(
                          (s) => s.subjectId === subject.id
                        )}
                        onEdit={setEditing}
                        onDelete={handleDelete}
                        isEditing={editing?.id === subject.id}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
