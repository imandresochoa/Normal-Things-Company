import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, LogoHome } from "@/components/chrome";
import { SquiggleLink } from "@/components/squiggle-link";
import { Story } from "@/components/story";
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
  const ready = l.downloads.find((d) => d.href);

  return (
    <div className="land" lang="es">
      <header className="land-bar">
        <LogoHome />
        <nav className="land-pills ntc-web-ui" aria-label={p.name}>
          <Link href={`/${p.slug}`} className="land-pill is-name">
            <Image src={l.icon} alt="" width={22} height={22} />
            {p.name}
          </Link>
          <Link href={`/${p.slug}/privacidad`} className="land-pill">
            Privacidad
          </Link>
          <Link href={`/${p.slug}/soporte`} className="land-pill">
            Soporte
          </Link>
        </nav>
        <a href={ready?.href ?? "#descargar"} className="land-cta ntc-web-ui">
          {ready ? "Descargar" : "Beta"}
        </a>
      </header>

      <section className="land-hero">
        <Image src={l.icon} alt="" width={120} height={120} className="land-hero-icon" priority />
        <p className="ntc-web-caption ntc-quiet">
          {p.kind} · {p.status}
        </p>
        <h1 className="land-headline">{l.headline}</h1>
        <p className="land-summary">{l.summary}</p>
      </section>

      <Story features={l.features} />

      <section id="descargar" className="land-end">
        <Image src={l.icon} alt="" width={88} height={88} />
        <h2 className="land-end-title">
          {p.name} está en {p.status}.
        </h2>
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
        <p className="ntc-web-body">
          Lee su <SquiggleLink href={`/${p.slug}/privacidad`}>política de privacidad</SquiggleLink> o pide ayuda en{" "}
          <SquiggleLink href={`/${p.slug}/soporte`}>soporte</SquiggleLink>.
        </p>
      </section>

      <div className="land-foot">
        <Footer product={p} />
      </div>
    </div>
  );
}
