import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/chrome";
import { getProduct, withLanding } from "@/lib/products";
import { STUDIO } from "@/lib/site";

type Props = { params: Promise<{ product: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return withLanding().map((p) => ({ product: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).product);
  return p ? { title: `Soporte de ${p.name}` } : {};
}

export default async function SupportPage({ params }: Props) {
  const p = getProduct((await params).product);
  if (!p) notFound();

  return (
    <>
      <Header product={p} />
      <main>
        <article className="wrap doc">
          <p className="eyebrow mono">{p.name}</p>
          <h1 className="doc-title">Soporte</h1>
          <p className="lede">
            ¿Algo no funciona o tienes una idea? Escríbenos a{" "}
            <a href={`mailto:${STUDIO.email}?subject=${encodeURIComponent(p.name)}`}>{STUDIO.email}</a>. Respondemos
            nosotros, no un bot.
          </p>
          {p.landing.support.faq.map((f, i) => (
            <section key={f.q} className="doc-section">
              <h2 className="doc-h">
                <span className="mono num">{String(i + 1).padStart(2, "0")}</span>
                {f.q}
              </h2>
              <div className="doc-body">
                <p>{f.a}</p>
              </div>
            </section>
          ))}
        </article>
      </main>
      <Footer product={p} />
    </>
  );
}
