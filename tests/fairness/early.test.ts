import { expect, it } from 'vitest';
import { Course } from '../../src/game/course';
import { checkCourses, survives } from './solver';

checkCourses(0);
checkCourses(20);

it('would notice an impossible course', () => {
  const wall = Course.prototype.advance;
  Course.prototype.advance = function (dt) { wall.call(this, dt); this.hazards = [{ kind: 'pinS', x: 60, y: 0, w: 200, h: 720 }]; };
  try { expect(survives(1, 0, 5)).not.toBe(true); } finally { Course.prototype.advance = wall; }
});
