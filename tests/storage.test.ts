import { describe, expect, it } from 'vitest';
import { addScore, load, save, type ScoreEntry } from '../src/storage';

const store = (value: string | null) => ({ getItem: () => value });
const fresh = { scores: [], name: '', music: true, sound: true };

describe('scoreboard', () => {
  it('keeps the best five, best first, ties in order of arrival', () => {
    let s: ScoreEntry[] = [];
    for (const [name, score] of [['a', 3], ['b', 9], ['c', 3], ['d', 1], ['e', 7], ['f', 5]] as const) s = addScore(s, { name, score });
    expect(s.map((e) => e.name)).toEqual(['b', 'e', 'f', 'a', 'c']);
  });
  it('does not record zero', () => expect(addScore([], { name: 'a', score: 0 })).toEqual([]));
});

describe('saved data', () => {
  it.each([null, '', 'not json', 'null', '42', '[]', '{"scores":"x","name":5}'])('survives %j', (v) => {
    expect(load(store(v))).toEqual(fresh);
  });
  it('survives blocked storage', () => {
    const blocked = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(load(blocked)).toEqual(fresh);
    expect(() => save(fresh, blocked)).not.toThrow();
  });
  it('drops damaged rows and keeps good ones', () => {
    const v = JSON.stringify({ scores: [{ name: 'ok', score: 4 }, { name: 'bad', score: 'x' }, null, { score: 2 }], music: false });
    expect(load(store(v))).toEqual({ ...fresh, scores: [{ name: 'ok', score: 4 }], music: false });
  });
  it('round-trips', () => {
    let kept = '';
    const data = { scores: [{ name: 'Jake', score: 12 }], name: 'Jake', music: false, sound: true };
    save(data, { setItem: (_k, v) => { kept = v; } });
    expect(load(store(kept))).toEqual(data);
  });
});
