import type { ScreenName } from './screens/screens';

interface Handlers { screen: () => ScreenName; press: () => void; release: () => void; go: (action: string) => void }

export function listen({ screen, press, release, go }: Handlers): void {
  // Keys, fingers and mouse buttons now held down. The dragon rises until the last one is let go.
  const held = new Set<string>();
  const down = (id: string) => { held.add(id); press(); };
  const up = (id: string) => { if (held.delete(id) && !held.size) release(); };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const now = screen(), key = e.key.toLowerCase();
    if (now === 'title') {
      if (!e.repeat && !['tab', 'shift', 'escape'].includes(key)) { e.preventDefault(); go('enter'); }
      return;
    }
    if (now === 'play') {
      if (key === 'f' || key === ' ' || key === 'arrowup') { e.preventDefault(); if (!e.repeat) down(e.code); }
      if (e.repeat) return;
      if (key === 'p' || key === 'escape') go('pause');
      if (key === 'm') go('music');
      return;
    }
    if (e.repeat) return;
    if (now === 'pause') {
      if (key === 'r' || key === 'p' || key === 'escape') go('resume');
      if (key === 'm') go('music');
    } else if (key === 'escape' && !['menu', 'over'].includes(now)) go('back');
  });

  addEventListener('keyup', (e) => up(e.code));
  for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => up(`pointer ${e.pointerId}`));
  addEventListener('blur', () => { held.clear(); release(); });
  addEventListener('contextmenu', (e) => { if (screen() === 'play') e.preventDefault(); }); // a long press is not a right click

  // Tapping anywhere hops, including the bars beside the game, but not on the pause and music buttons
  addEventListener('pointerdown', (e) => {
    if (screen() !== 'play' || e.button !== 0 || (e.target as Element).closest('button')) return;
    e.preventDefault();
    down(`pointer ${e.pointerId}`);
  });
}
