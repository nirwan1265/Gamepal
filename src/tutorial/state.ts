// How far someone is through a tutorial. Plain data and pure functions; TutorialProvider keeps it.
import { chautari, lessons, stepsOf, type LessonId, type Step } from './lessons';

export type Tutorial = {
  version: 1;
  /** Tutorials finished or skipped. They never start by themselves again. */
  done: LessonId[];
  /** The one going on now. */
  now?: { lesson: LessonId; step: number };
  /** The welcome gift is given once, however often the welcome is replayed. */
  gift?: boolean;
};
const isLesson = (id: unknown): id is LessonId => typeof id === 'string' && Object.hasOwn(lessons, id);

/** Read a save. Someone with no save who has played before has no need of a welcome. */
export function readTutorial(raw: string | null, played: boolean): Tutorial {
  try {
    const t = JSON.parse(raw ?? '') as Tutorial;
    if (t?.version === 1 && Array.isArray(t.done)) {
      const now = t.now && isLesson(t.now.lesson) && stepsOf(t.now.lesson)[t.now.step] ? t.now : undefined;
      return { version: 1, done: t.done.filter(isLesson), ...(now && { now }), ...(t.gift === true && { gift: true }) };
    }
  } catch {
    /* No save yet, or one that cannot be read. */
  }
  return played ? { version: 1, done: ['welcome'] } : begin({ version: 1, done: [] }, 'welcome');
}
export const begin = (t: Tutorial, lesson: LessonId): Tutorial => ({ ...t, now: { lesson, step: 0 } });
export const stepNow = (t?: Tutorial): Step | undefined => t?.now && stepsOf(t.now.lesson)[t.now.step];

/** Finish or skip what is going on. */
export function end(t: Tutorial): Tutorial {
  if (!t.now) return t;
  return { ...t, now: undefined, done: [...new Set([...t.done, t.now.lesson])] };
}
/** On to the next step, or the end. */
export function next(t: Tutorial): Tutorial {
  if (!t.now) return t;
  const step = t.now.step + 1;
  return stepsOf(t.now.lesson)[step] ? { ...t, now: { ...t.now, step } } : end(t);
}

/** Which screen a route is, in the words of the steps. */
export const screenOf = (path: string) => (path === '/' || path === '/lounge' ? chautari : path);
/** The player has come to another screen. */
export function arrive(t: Tutorial, screen: string): Tutorial {
  const step = stepNow(t);
  if (!step || !t.now) return t;
  if (step.need === 'at:' + screen) return next(t);
  // Left a game half way: go back to the step that leads to it.
  if (screen === chautari && step.on !== chautari) {
    const steps = stepsOf(t.now.lesson);
    for (let i = t.now.step; i >= 0; i--) if (steps[i].on === chautari) return { ...t, now: { ...t.now, step: i } };
  }
  return t;
}
