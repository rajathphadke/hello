"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const PlannerContext = createContext(null);

const sortSubjects = (list) =>
  [...list].sort((a, b) => a.examDate.localeCompare(b.examDate));

const sortSessions = (list) =>
  [...list].sort((a, b) => a.date.localeCompare(b.date));

export function PlannerProvider({ children }) {
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Focus timer state shared across pages
  const [activeTimerSessionId, setActiveTimerSessionId] = useState(null);
  const [timerDurationSecs, setTimerDurationSecs] = useState(25 * 60);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  async function run(fn) {
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const msg =
        err?.response?.data?.error || err?.message || "Something went wrong";
      setError(msg);
      return null;
    }
  }

  useEffect(() => {
    async function load() {
      setLoading(true);
      const result = await run(() =>
        Promise.all([api.getSubjects(), api.getSessions()])
      );
      if (result) {
        setSubjects(sortSubjects(result[0]));
        setSessions(sortSessions(result[1]));
      }
      setLoading(false);
    }
    load();
  }, []);

  // Countdown tick when timer is running
  useEffect(() => {
    if (!timerRunning || !activeTimerSessionId) return;
    const id = setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, activeTimerSessionId]);

  // ---------- Subjects ----------
  async function addSubject(subject) {
    const created = await run(() => api.createSubject(subject));
    if (created) {
      setSubjects((prev) => sortSubjects([...prev, created]));
    }
    return created;
  }

  async function updateSubject(id, changes) {
    const updated = await run(() => api.updateSubject(id, changes));
    if (updated) {
      setSubjects((prev) =>
        sortSubjects(prev.map((s) => (s.id === id ? updated : s)))
      );
    }
    return updated;
  }

  async function deleteSubject(id) {
    const ok = await run(() => api.deleteSubject(id));
    if (ok) {
      setSubjects((prev) => prev.filter((s) => s.id !== id));
      setSessions((prev) => {
        const deletedIds = new Set(
          prev.filter((s) => s.subjectId === id).map((s) => s.id)
        );
        if (activeTimerSessionId && deletedIds.has(activeTimerSessionId)) {
          stopTimer();
        }
        return prev.filter((s) => s.subjectId !== id);
      });
    }
    return Boolean(ok);
  }

  // ---------- Sessions ----------
  async function addSession(payload) {
    const created = await run(() => api.createSessions(payload));
    if (created) {
      const additions = Array.isArray(created) ? created : [created];
      setSessions((prev) => sortSessions([...prev, ...additions]));
    }
    return created;
  }

  async function updateSession(id, changes) {
    const updated = await run(() => api.updateSession(id, changes));
    if (updated) {
      setSessions((prev) =>
        sortSessions(prev.map((s) => (s.id === id ? updated : s)))
      );
    }
    return updated;
  }

  async function deleteSession(id) {
    const ok = await run(() => api.deleteSession(id));
    if (ok) {
      if (activeTimerSessionId === id) stopTimer();
      setSessions((prev) => prev.filter((s) => s.id !== id));
    }
    return Boolean(ok);
  }

  async function setSessionStatus(id, status) {
    const updated = await updateSession(id, { status });
    if (updated && status !== "planned" && activeTimerSessionId === id) {
      stopTimer();
    }
    return updated;
  }

  // Atomically replaces all "planned" sessions and optionally marks missed as rescheduled
  async function savePlan(newSessions, rescheduleIds = []) {
    const replaced = await run(() =>
      api.replacePlan({ sessions: newSessions, rescheduleIds })
    );
    if (replaced) {
      stopTimer();
      setSessions(sortSessions(replaced));
      return true;
    }
    return false;
  }

  // ---------- Focus Timer ----------
  function startTimer(session, customMins) {
    const mins = customMins || Math.min(90, Math.max(15, session.durationMins || 25));
    const secs = mins * 60;
    setActiveTimerSessionId(session.id);
    setTimerDurationSecs(secs);
    setTimerSecondsLeft(secs);
    setTimerRunning(true);
  }

  function setTimerPreset(mins) {
    const secs = mins * 60;
    setTimerDurationSecs(secs);
    setTimerSecondsLeft(secs);
    setTimerRunning(false);
  }

  function toggleTimer() {
    if (!activeTimerSessionId) return;
    if (timerSecondsLeft === 0) {
      setTimerSecondsLeft(timerDurationSecs);
    }
    setTimerRunning((prev) => !prev);
  }

  function resetTimer() {
    setTimerSecondsLeft(timerDurationSecs);
    setTimerRunning(false);
  }

  function stopTimer() {
    setTimerRunning(false);
    setActiveTimerSessionId(null);
  }

  async function completeTimerSession() {
    if (!activeTimerSessionId) return;
    const id = activeTimerSessionId;
    await setSessionStatus(id, "done");
    stopTimer();
  }

  const activeTimerSession =
    sessions.find((s) => s.id === activeTimerSessionId) || null;

  const value = {
    subjects,
    sessions,
    loading,
    error,
    setError,
    addSubject,
    updateSubject,
    deleteSubject,
    addSession,
    updateSession,
    deleteSession,
    setSessionStatus,
    savePlan,
    activeTimerSession,
    timerDurationSecs,
    timerSecondsLeft,
    timerRunning,
    startTimer,
    setTimerPreset,
    toggleTimer,
    resetTimer,
    stopTimer,
    completeTimerSession,
  };

  return (
    <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
  );
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) {
    throw new Error("usePlanner must be used inside <PlannerProvider>");
  }
  return ctx;
}
