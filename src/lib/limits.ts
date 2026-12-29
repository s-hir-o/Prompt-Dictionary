/*
  One name per visitor. A home or phone on IPv6 holds billions of addresses that share their first half,
  so that half is the visitor; otherwise each new address would start with fresh limits.
*/
export function visitorKey(ip: string) {
  const v4 = /(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/.exec(ip);
  if (v4) return v4[1];
  if (!ip.includes(":")) return ip.slice(0, 64);
  const [head, tail] = ip.replace(/^\[|\].*$|%.*$/g, "").split("::").map((s) => s.split(":").filter(Boolean));
  const all = tail ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail] : head;
  return all.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":");
}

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
  Stopping at three, with two questions at a time from different visitors, means visitors can never cause that.
*/
export function makeGate(env: Record<string, string | undefined> = {}) {
  const visitorMinute = counter(number(env.ASSISTANT_PER_MINUTE, 6), MINUTE);
  const visitorDay = counter(number(env.ASSISTANT_PER_VISITOR_DAY, 40), DAY);
  const everyone = counter(number(env.ASSISTANT_PER_DAY, 300), DAY);
  const rejected = counter(3, 5 * MINUTE);
  const refused = counter(2, 30 * MINUTE);
  const active = new Set<string>();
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
      if (active.has(visitor)) return { error: "Your last question is still being answered.", retry: 5 };
      if (active.size >= 2) return { error: "The assistant is busy with other questions.", retry: 5 };
      active.add(visitor);
      for (const c of [visitorMinute, visitorDay]) c.hit(visitor, now);
      everyone.hit("", now);
      return null;
    },
    leave: (visitor: string) => void active.delete(visitor),
    pause: (seconds: number, now = Date.now()) => void (paused = Math.max(paused, now + seconds * 1000)),
    reject(visitor: string, now = Date.now()) {
      rejected.hit("", now);
      refused.hit(visitor, now);
    },
  };
}
