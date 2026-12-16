import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Page } from "@/components/chrome";
import { SquiggleLink } from "@/components/squiggle-link";
import { getProduct, withLanding } from "@/lib/products";

type Props = { params: Promise<{ product: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return withLanding().map((p) => ({ product: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).product);
  return p ? { title: `${p.name} · Normal Things Company`, description: p.landing.summary } : {};
}

export default async function ProductPage({ params }: Props) {
  const p = getProduct((await params).product);
  if (!p) notFound();
  const l = p.landing;

  return (
    <Page product={p}>
      <article className="ntc-doc" lang="es">
        <Image src={l.icon} alt="" width={64} height={64} className="ntc-app-icon" priority />
        <p className="ntc-web-caption ntc-quiet">
          {p.kind} · {p.status}
        </p>
        <h1 className="ntc-web-heading">{p.name}</h1>
        <p className="ntc-web-body ntc-strong">{l.headline}</p>
        <p className="ntc-web-body">{l.summary}</p>

        <div className="ntc-downloads">
          {l.downloads.map((d) =>
            d.href ? (
              <a key={d.platform} href={d.href} className="ntc-btn ntc-web-ui">
                {d.label}
              </a>
            ) : (
              <span key={d.platform} className="ntc-btn is-soon ntc-web-ui" aria-disabled="true">
                {d.label} · Próximamente
              </span>
            ),
          )}
        </div>
        <p className="ntc-web-caption ntc-quiet">{l.requirements}</p>

        {l.features.map((f) => (
          <section key={f.title} className="ntc-doc-section">
            <h2 className="ntc-web-heading">{f.title}</h2>
            <p className="ntc-web-body">{f.text}</p>
          </section>
        ))}

        <p className="ntc-web-body ntc-doc-section">
          Lee su <SquiggleLink href={`/${p.slug}/privacidad`}>política de privacidad</SquiggleLink> o pide ayuda en{" "}
          <SquiggleLink href={`/${p.slug}/soporte`}>soporte</SquiggleLink>.
        </p>
      </article>
    </Page>
  );
}
