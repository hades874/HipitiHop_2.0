export interface ScoreEntry { name: string; score: number }
export interface Saved { scores: ScoreEntry[]; name: string; music: boolean; sound: boolean }

const KEY = 'hipitihop';
export const MAX_NAME = 12;
export const TOP = 5;

export const cleanName = (raw: string): string => raw.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);

/** Best first; on a tie the earlier score keeps its place. */
export const addScore = (scores: ScoreEntry[], entry: ScoreEntry): ScoreEntry[] =>
  entry.score > 0 ? [...scores, entry].sort((a, b) => b.score - a.score).slice(0, TOP) : scores;

const isEntry = (e: unknown): e is ScoreEntry => {
  const v = e as ScoreEntry | null;
  return typeof v?.name === 'string' && Number.isSafeInteger(v.score) && v.score > 0;
};

/** Reads saved data, ignoring anything missing or damaged. */
export function load(store?: Pick<Storage, 'getItem'>): Saved {
  let raw: Partial<Saved> = {};
  try {
    const parsed: unknown = JSON.parse((store ?? localStorage).getItem(KEY) ?? '{}');
    if (parsed && typeof parsed === 'object') raw = parsed;
  } catch { /* damaged data or storage blocked: start fresh */ }
  const list = Array.isArray(raw.scores) ? raw.scores.filter(isEntry) : [];
  return {
    scores: list.map((e) => ({ name: cleanName(e.name) || 'Player', score: e.score }))
      .sort((a, b) => b.score - a.score).slice(0, TOP),
    name: typeof raw.name === 'string' ? cleanName(raw.name) : '',
    music: raw.music !== false,
    sound: raw.sound !== false,
  };
}

export function save(data: Saved, store?: Pick<Storage, 'setItem'>): void {
  try { (store ?? localStorage).setItem(KEY, JSON.stringify(data)); } catch { /* private mode: play on without saving */ }
}
