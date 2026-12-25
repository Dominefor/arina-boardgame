import {
  STORAGE_PLAYTEST_LOG_KEY,
  STORAGE_SEEN_TASKS_KEY,
  type PlaytestEntry,
} from './types';

export function loadSeenTaskIds(): number[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_SEEN_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function markTaskIdSeen(taskId: number): number[] {
  const prev = loadSeenTaskIds();
  if (prev.includes(taskId)) return prev;
  const next = [...prev, taskId];
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_SEEN_TASKS_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export function clearSeenTaskIds(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_SEEN_TASKS_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadPlaytestLog(): PlaytestEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_PLAYTEST_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlaytestEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendPlaytestEntry(entry: PlaytestEntry): PlaytestEntry[] {
  const prev = loadPlaytestLog();
  const next = [entry, ...prev].slice(0, 50);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_PLAYTEST_LOG_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export function clearPlaytestLog(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_PLAYTEST_LOG_KEY);
    }
  } catch {
    // ignore
  }
}
