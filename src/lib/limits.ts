/* Counts in memory, so they start again when the server restarts and are kept per server. */
export function counter(limit: number, ms: number) {
  const seen = new Map<string, { n: number; until: number }>();
  const live = (key: string, now: number) => {
    const w = seen.get(key);
    return w && w.until > now ? w : undefined;
  };
  return {
    /* seconds to wait, or 0 when there is room */
    wait(key: string, now = Date.now()) {
      const w = live(key, now);
      return w && w.n >= limit ? Math.ceil((w.until - now) / 1000) : 0;
    },
    hit(key: string, now = Date.now()) {
      const w = live(key, now);
      if (w) return void w.n++;
      if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
      seen.set(key, { n: 1, until: now + ms });
    },
  };
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const number = (v: string | undefined, or: number) => (Number(v) > 0 ? Math.floor(Number(v)) : or);

/*
  Kuro locks the whole account for 15 minutes after five rejected messages in five minutes.
  Stopping at three, with two questions at a time, means visitors can never cause that.
*/
export function makeGate(env: Record<string, string | undefined> = {}) {
  const visitorMinute = counter(number(env.ASSISTANT_PER_MINUTE, 6), MINUTE);
  const visitorDay = counter(number(env.ASSISTANT_PER_VISITOR_DAY, 40), DAY);
  const everyone = counter(number(env.ASSISTANT_PER_DAY, 300), DAY);
  const rejected = counter(3, 5 * MINUTE);
  const refused = counter(2, 30 * MINUTE);
  let active = 0;
  let paused = 0;
  return {
    /* takes a place, or says why not */
    enter(visitor: string, now = Date.now()): { error: string; retry: number } | null {
      const minute = visitorMinute.wait(visitor, now);
      if (minute) return { error: "That's a lot of questions at once.", retry: minute };
      const day = Math.max(visitorDay.wait(visitor, now), refused.wait(visitor, now));
      if (day) return { error: "You've reached the limit for now.", retry: day };
      const all = Math.max(everyone.wait("", now), rejected.wait("", now), Math.ceil((paused - now) / 1000), 0);
      if (all) return { error: "The assistant is taking a break.", retry: all };
      if (active >= 2) return { error: "The assistant is busy with other questions.", retry: 5 };
      active++;
      for (const c of [visitorMinute, visitorDay]) c.hit(visitor, now);
      everyone.hit("", now);
      return null;
    },
    leave: () => void active--,
    pause: (seconds: number, now = Date.now()) => void (paused = Math.max(paused, now + seconds * 1000)),
    reject(visitor: string, now = Date.now()) {
      rejected.hit("", now);
      refused.hit(visitor, now);
    },
  };
}
