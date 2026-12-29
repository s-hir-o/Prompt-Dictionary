import { Contact } from "@/components/contact";
import { Section } from "@/components/section";
import { Shell } from "@/components/shell";
import { meta } from "@/lib/meta";
import { ADSENSE, ASSISTANT } from "@/lib/site";

export const metadata = meta({ title: "Privacy", description: "What this site keeps, what it does not, and which other companies are involved.", path: "/privacy" });

const text = "max-w-[62ch] text-[17px] leading-[1.6] [&:not(:first-child)]:mt-4";
const A = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">{children}</a>;

/* each part shows only when it is true of the published site */
export default function Privacy() {
  return (
    <Shell tab="game" title="Privacy" lead="There are no accounts, and what you save stays in your browser.">
      <Section title="What you save">
        <p className={text}>Saved terms, prompt edits and your choices are kept in your browser&apos;s own storage. They are not sent to us. Clearing this site&apos;s data in your browser deletes them.</p>
      </Section>
      <Section title="Hosting" i={1}>
        <p className={text}>The site is hosted on GitHub Pages. GitHub records visitors&apos; IP addresses for security. See <A href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub&apos;s privacy statement</A>.</p>
      </Section>
      {ADSENSE && (
        <Section title="Ads" i={2}>
          <p className={text}>Ads pay for this site. They come from Google AdSense.</p>
          <p className={text}>Third-party vendors, including Google, use cookies to show ads based on your earlier visits to this site and to other sites. Google and its partners may also use web beacons, your IP address and other identifiers to show and measure ads.</p>
          <p className={text}>You can turn off personalised ads in <A href="https://www.google.com/settings/ads">Google&apos;s Ads Settings</A>. For other vendors, use <A href="https://www.aboutads.info/choices/">aboutads.info</A> or <A href="https://www.youronlinechoices.eu/">youronlinechoices.eu</A>. Where the law asks for your consent, a message lets you choose, and you can change your answer later with Cookie choices at the bottom of any page.</p>
          <p className={text}>Google explains <A href="https://policies.google.com/technologies/partner-sites">how it uses data from sites like this one</A> and lists <A href="https://support.google.com/adsense/answer/9012903">the ad partners it works with</A>.</p>
        </Section>
      )}
      <Section title="Pictures from game makers" i={3}>
        <p className={text}>Before and after pictures load from the companies named under them, such as NVIDIA. When one loads, that company receives your IP address, as with any picture on the web.</p>
      </Section>
      {ASSISTANT && (
        <Section title="Ask Kuro" i={4}>
          <p className={text}>If you ask a question, it is sent to Kuro with the chat so far and the prompt on your page, so that it can answer. Don&apos;t include anything private.</p>
        </Section>
      )}
      <Section title="Changes" i={5}>
        <p className={text}>This page was last updated on 29 December 2026.</p>
      </Section>
      <Contact i={6} />
    </Shell>
  );
}
