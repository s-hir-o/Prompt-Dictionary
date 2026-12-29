import site from "../../site.json";

/* site.json holds the values the owner fills in. All of them are public. An empty one switches its feature off. */
const check = (name: string, value: string, shape: RegExp) => {
  if (value && !shape.test(value)) throw new Error(`site.json: "${name}" doesn't look right: ${value}`);
  return value;
};
export const ADSENSE = check("adsense", site.adsense.trim().replace(/^pub-/, "ca-pub-"), /^ca-pub-\d{16}$/);
export const AD_SLOT = check("adSlot", site.adSlot.trim(), /^\d{6,12}$/);
export const CONTACT = check("contact", site.contact.trim(), /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
/* where questions go: this site's own route in dev, or a separate server; empty hides the assistant */
export const ASSISTANT = process.env.NODE_ENV === "development" ? "/api/ask/" : check("assistant", site.assistant.trim(), /^https:\/\/\S+\/$|^\/api\/ask\/$/);
