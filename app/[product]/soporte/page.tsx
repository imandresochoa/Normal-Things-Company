import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/chrome";
import { getProduct, withLanding } from "@/lib/products";
import { STUDIO } from "@/lib/site";

type Props = { params: Promise<{ product: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return withLanding().map((p) => ({ product: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).product);
  return p ? { title: `Soporte de ${p.name} · Normal Things Company` } : {};
}

export default async function SupportPage({ params }: Props) {
  const p = getProduct((await params).product);
  if (!p) notFound();

  return (
    <Page product={p}>
      <article className="ntc-doc" lang="es">
        <p className="ntc-web-caption ntc-quiet">{p.name}</p>
        <h1 className="ntc-web-heading">Soporte</h1>
        <p className="ntc-web-body">
          ¿Algo no funciona o tienes una idea? Escríbenos a{" "}
          <a className="ntc-inline-link" href={`mailto:${STUDIO.email}?subject=${encodeURIComponent(p.name)}`}>
            {STUDIO.email}
          </a>
          . Respondemos nosotros, no un bot.
        </p>
        {p.landing.support.faq.map((f) => (
          <section key={f.q} className="ntc-doc-section">
            <h2 className="ntc-web-heading">{f.q}</h2>
            <p className="ntc-web-body">{f.a}</p>
          </section>
        ))}
      </article>
    </Page>
  );
}
