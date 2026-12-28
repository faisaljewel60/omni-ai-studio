const HISTORY_KEY = 'omni_ai_history_v1';
const MAX_ITEMS = 30;

export function loadHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addHistoryItem(entry) {
  const current = loadHistory();
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  const updated = [item, ...current].slice(0, MAX_ITEMS);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // If quota exceeded (e.g. large strings), trim older entries
    const trimmed = updated.slice(0, 10);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage failure
    }
    return trimmed;
  }
  return updated;
}

export function deleteHistoryItem(id) {
  const updated = loadHistory().filter((item) => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  return [];
}
