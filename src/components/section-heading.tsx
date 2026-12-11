type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  intro?: string;
  /** 1 when this is the page's main title (each page needs exactly one <h1>), 2 for a section on a page. */
  level?: 1 | 2;
};

// rtl:tracking-normal: Arabic letters join together, so extra or reduced letter spacing would pull them apart.
export function SectionHeading({ eyebrow, title, intro, level = 2 }: SectionHeadingProps) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="max-w-2xl">
      {eyebrow && (
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700 rtl:tracking-normal">{eyebrow}</p>
      )}
      <Heading className="mt-2 text-3xl font-bold tracking-tight text-slate-900 rtl:tracking-normal">{title}</Heading>
      {intro && <p className="mt-3 text-lg text-slate-600">{intro}</p>}
    </div>
  );
}
