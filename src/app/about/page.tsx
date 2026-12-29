import { Contact } from "@/components/contact";
import { Go } from "@/components/go";
import { Section } from "@/components/section";
import { Shell } from "@/components/shell";
import { ITEMS, TABS, TAB_KEYS, TOPICS } from "@/lib/data";
import { ABOUT, meta } from "@/lib/meta";

export const metadata = meta({ title: "About", description: ABOUT, path: "/about" });

const text = "max-w-[62ch] text-[17px] leading-[1.6]";
const link = "underline decoration-line decoration-1 underline-offset-4 transition-colors duration-300 hover:decoration-current";
export default function About() {
  return (
    <Shell tab="game" title="About" lead="A dictionary of working terms, each with a prompt you can copy.">
      <Section title="What it is for">
        <p className={text}>AI tools give better answers when you use the right word. Each entry says what a term means, gives you a prompt to copy, and lists a quick tip, the professional method and a common mistake.</p>
      </Section>
      <Section title="What is inside" i={1}>
        <p className={text}>{ITEMS.length} terms in {TOPICS.length} topics, for four kinds of work.</p>
        <ul className="mt-4 grid gap-2 text-[17px]">
          {TAB_KEYS.map((t) => <li key={t}><Go href={`/${t}`} className={link}>{TABS[t].name}</Go><span className="text-soft">: {TABS[t].line}</span></li>)}
        </ul>
      </Section>
      <Section title="Before you rely on it" i={2}>
        <p className={text}>Tools change and mistakes happen. Check version details, electrical values and building rules against the official source before you use them in real work.</p>
      </Section>
      <Section title="Pictures" i={3}>
        <p className={text}>The before and after pictures belong to the companies named under them. They load from those companies&apos; own sites and are shown to explain a technique. This site is not connected to those companies.</p>
      </Section>
      <Contact i={4} />
    </Shell>
  );
}
