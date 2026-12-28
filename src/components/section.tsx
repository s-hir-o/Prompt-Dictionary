/* a heading on the left, its content on the right */
export function Section({ title, hint, children, i = 0 }: { title: string; hint?: React.ReactNode; children: React.ReactNode; i?: number }) {
  return (
    <section className="rise grid gap-x-10 gap-y-5 border-t border-line py-10 first:border-0 first:pt-0 lg:grid-cols-[210px_minmax(0,1fr)] lg:py-14" style={{ "--i": i } as React.CSSProperties}>
      <div>
        <h2 className="text-[21px] font-semibold tracking-tight">{title}</h2>
        {hint && <p className="mt-1.5 text-[15px] leading-snug text-soft">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
