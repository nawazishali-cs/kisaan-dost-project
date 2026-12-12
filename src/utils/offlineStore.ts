import type {
  CurrentWeatherData,
  SavedAdviceEntry,
  SavedFertilizerPlan,
} from "../types/kisan";

const WEATHER_KEY = "kisan_dost_weather_now_v1";
const ADVICE_KEY = "kisan_dost_saved_advice_v1";
const FERT_PLANS_KEY = "kisan_dost_fert_plans_v1";
const TASKS_STATE_KEY = "kisan_dost_tasks_v1";

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedWeatherSummary(districtId?: string): CurrentWeatherData | null {
  const cached = safeReadJson<CurrentWeatherData | null>(WEATHER_KEY, null);
  if (!cached) return null;
  if (districtId && cached.districtId !== districtId) return null;
  return cached;
}

export function saveCachedWeatherSummary(data: CurrentWeatherData): void {
  safeWriteJson(WEATHER_KEY, data);
}

export function getSavedAdviceList(): SavedAdviceEntry[] {
  const list = safeReadJson<SavedAdviceEntry[]>(ADVICE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveAdviceEntry(
  entry: Omit<SavedAdviceEntry, "id" | "createdAt">
): SavedAdviceEntry[] {
  const existing = getSavedAdviceList();
  // Deduplicate identical latest question/answer
  const normalizedQ = entry.question.trim().toLowerCase();
  const filtered = existing.filter(
    (item) =>
      item.question.trim().toLowerCase() !== normalizedQ ||
      item.answer.trim() !== entry.answer.trim()
  );
  const next: SavedAdviceEntry[] = [
    {
      ...entry,
      id: `adv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    },
    ...filtered,
  ].slice(0, 25);
  safeWriteJson(ADVICE_KEY, next);
  return next;
}

export function deleteSavedAdviceEntry(id: string): SavedAdviceEntry[] {
  const next = getSavedAdviceList().filter((item) => item.id !== id);
  safeWriteJson(ADVICE_KEY, next);
  return next;
}

export function getSavedFertilizerPlans(): SavedFertilizerPlan[] {
  const list = safeReadJson<SavedFertilizerPlan[]>(FERT_PLANS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveFertilizerPlan(
  plan: Omit<SavedFertilizerPlan, "id" | "createdAt">
): SavedFertilizerPlan[] {
  const existing = getSavedFertilizerPlans();
  const next: SavedFertilizerPlan[] = [
    {
      ...plan,
      id: `fert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    },
    ...existing,
  ].slice(0, 12);
  safeWriteJson(FERT_PLANS_KEY, next);
  return next;
}

export function deleteSavedFertilizerPlan(id: string): SavedFertilizerPlan[] {
  const next = getSavedFertilizerPlans().filter((p) => p.id !== id);
  safeWriteJson(FERT_PLANS_KEY, next);
  return next;
}

export function getTodayTaskCompletionMap(): Record<string, boolean> {
  const todayKey = new Date().toISOString().slice(0, 10);
  const stored = safeReadJson<{ date?: string; done?: Record<string, boolean> }>(
    TASKS_STATE_KEY,
    {}
  );
  if (stored.date !== todayKey || !stored.done) {
    return {};
  }
  return stored.done;
}

export function toggleTodayTaskCompletion(taskId: string): Record<string, boolean> {
  const todayKey = new Date().toISOString().slice(0, 10);
  const current = getTodayTaskCompletionMap();
  const next = {
    ...current,
    [taskId]: !current[taskId],
  };
  safeWriteJson(TASKS_STATE_KEY, { date: todayKey, done: next });
  return next;
}
