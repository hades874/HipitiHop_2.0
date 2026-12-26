import { expect, it } from 'vitest';
import { BOSS } from '../../src/config';
import { Course } from '../../src/game/course';
import { checkFights, survives } from './solver';

for (const round of [0, 1, 2]) checkFights('on foot', round);

it('would notice a flask nobody can reach', () => {
  const between = Course.prototype.between;
  Course.prototype.between = function (a, b) { return b === BOSS.flask.bottom ? -200 : between.call(this, a, b); };
  try { expect(survives(1, BOSS.first, 120, undefined, 0)).not.toBe(true); } finally { Course.prototype.between = between; }
});
