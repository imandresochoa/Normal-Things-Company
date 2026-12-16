import type { LegalSection } from "@/lib/products";

export function LegalDoc({
  eyebrow,
  title,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  updated?: string;
  sections: LegalSection[];
}) {
  return (
    <article className="wrap doc">
      <p className="eyebrow mono">{eyebrow}</p>
      <h1 className="doc-title">{title}</h1>
      {updated && <p className="meta mono">Actualizada el {updated}</p>}
      {sections.map((s, i) => (
        <section key={s.title} className="doc-section">
          <h2 className="doc-h">
            <span className="mono num">{String(i + 1).padStart(2, "0")}</span>
            {s.title}
          </h2>
          <div className="doc-body">
            {s.body?.map((p) => <p key={p}>{p}</p>)}
            {s.list && (
              <ul>
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </article>
  );
}
