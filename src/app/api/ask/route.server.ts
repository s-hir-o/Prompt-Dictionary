import { blocked, compose, linksIn, readAsk, textOnly } from "@/lib/assistant";
import { makeGate, visitorKey } from "@/lib/limits";

const gate = makeGate(process.env);
/* the live site, when it is hosted apart from this server: "https://name.github.io" */
const SITE = process.env.ASSISTANT_SITE?.replace(/\/+$/, "");
const say = (status: number, error: string, retry?: number) =>
  Response.json({ error, retry }, { status, headers: { "Cache-Control": "no-store", ...(retry && { "Retry-After": String(retry) }) } });

/* the address the nearest trusted proxy saw; anything further left can be made up by the visitor */
function visitorOf(request: Request) {
  const seen = (request.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return visitorKey(seen.at(-Math.max(1, Number(process.env.TRUST_PROXY_HOPS) || 1)) ?? "unknown");
}
/* only this site's own pages may use the key, and the one site named in ASSISTANT_SITE */
function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  if (SITE && origin === SITE) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  /* a hostile page can point its own name at this computer, so in dev the name has to be localhost */
  if (process.env.NODE_ENV === "development" && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return false;
  return Boolean(origin && URL.canParse(origin) && new URL(origin).host === host);
}

/* a browser reads an answer from another site only when it carries these */
const open = (request: Request, reply: Response) => {
  if (!SITE) return reply;
  reply.headers.append("Vary", "Origin");
  if (request.headers.get("origin") === SITE) {
    reply.headers.set("Access-Control-Allow-Origin", SITE);
    reply.headers.set("Access-Control-Allow-Headers", "Content-Type");
    reply.headers.set("Access-Control-Allow-Methods", "POST");
  }
  return reply;
};
export const OPTIONS = async (request: Request) => open(request, new Response(null, { status: 204 }));
export const POST = async (request: Request) => open(request, await answer(request));

/* stops reading at the limit, so a huge upload never fills the memory */
const MAX_BYTES = 64_000;
async function readUpTo(request: Request, max: number) {
  if (Number(request.headers.get("content-length")) > max) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  for (let r = await reader?.read(); r && !r.done; r = await reader?.read()) {
    if ((size += r.value.length) > max) {
      reader?.cancel().catch(() => {});
      return null;
    }
    chunks.push(r.value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function answer(request: Request) {
  if (!sameSite(request)) return say(403, "Ask from the Prompt dictionary site.");
  const raw = await readUpTo(request, MAX_BYTES).catch(() => "");
  if (raw === null) return say(413, "That's too long. Try a shorter question.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {}
  const ask = readAsk(body);
  if (!ask) return say(400, "Write a question of up to 1,000 characters.");

  /* not KURO_API_KEY: the Kuro launcher saves that one in Windows, and it would win over .env.local */
  const key = process.env.ASSISTANT_KURO_KEY;
  if (!key) return say(503, "The assistant isn't set up yet.");

  const visitor = visitorOf(request);
  const full = gate.enter(visitor);
  if (full) return say(429, full.error, full.retry);
  try {
    /* after the limits, because finding the right entries takes the server some work */
    const content = compose(ask);
    if (blocked(content)) return say(422, "Kuro's safety filter doesn't accept that wording. Try asking in another way.");
    const reply = await fetch(`${process.env.KURO_API_URL || "https://kuroai-ai.up.railway.app/v1"}/chat/completions`, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "kuro", stream: false, thinkingLevel: "quick", max_tokens: 3000, messages: [{ role: "user", content }] }),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
    });
    const data = await reply.json().catch(() => null);
    if (!reply.ok) {
      const code = data?.error?.code;
      console.warn(JSON.stringify({ event: "assistant_failed", status: reply.status, code }));
      if (code === "chat_input_blocked") {
        gate.reject(visitor);
        return say(422, "Kuro's safety filter doesn't accept that wording. Try asking in another way.");
      }
      if (reply.status === 429) {
        const retry = Math.max(1, Number(reply.headers.get("retry-after")) || 30);
        gate.pause(retry);
        return say(429, "The assistant is taking a break.", retry);
      }
      if (reply.status === 401) return say(503, "The assistant isn't set up yet."); // the key is wrong or was revoked
      return say(502, "The assistant can't answer right now. Try again later.");
    }
    const choice = data?.choices?.[0];
    const raw = choice?.message?.content;
    const answer = typeof raw === "string" ? textOnly(raw) : "";
    if (choice?.finish_reason === "content_filter" || !answer)
      return say(502, "Kuro held back that answer. Try asking in another way.");
    return Response.json({ answer, links: linksIn(answer, ask.path), cut: choice.finish_reason === "length" }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.warn(JSON.stringify({ event: "assistant_failed", reason: (e as Error).name }));
    return say(504, "The assistant took too long. Try again.");
  } finally {
    gate.leave(visitor);
  }
}
