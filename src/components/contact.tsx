import { CONTACT } from "@/lib/site";
import { Section } from "./section";

/* an address from site.json, or the public issue list of the repository the site was published from */
const repo = process.env.GITHUB_REPOSITORY;
export function Contact({ i }: { i?: number }) {
  if (!CONTACT && !repo) return null;
  const href = CONTACT ? `mailto:${CONTACT}` : `https://github.com/${repo}/issues`;
  return (
    <Section title="Contact" i={i}>
      <p className="max-w-[62ch] text-[17px] leading-[1.6]">Found a mistake, or have a question about your privacy or a picture? <a href={href} className="underline underline-offset-4">{CONTACT || "Write to us on GitHub"}</a>.</p>
    </Section>
  );
}
