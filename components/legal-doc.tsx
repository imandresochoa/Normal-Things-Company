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
    <article className="ntc-doc">
      <p className="ntc-web-caption ntc-quiet">{eyebrow}</p>
      <h1 className="ntc-web-heading">{title}</h1>
      {updated && <p className="ntc-web-caption ntc-quiet">Actualizada el {updated}</p>}
      {sections.map((s) => (
        <section key={s.title} className="ntc-doc-section">
          <h2 className="ntc-web-heading">{s.title}</h2>
          {s.body?.map((p) => (
            <p key={p} className="ntc-web-body">
              {p}
            </p>
          ))}
          {s.list && (
            <ul className="ntc-web-body ntc-list">
              {s.list.map((li) => (
                <li key={li}>{li}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}
