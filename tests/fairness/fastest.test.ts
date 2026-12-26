import { checkCourses } from './solver';

// as fast as the lab ever gets
for (const how of ['on foot', 'on the dragon', 'losing the dragon'] as const) checkCourses(200, how, 2);
