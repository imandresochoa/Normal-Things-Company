import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/chrome";
import { getProduct, withLanding } from "@/lib/products";

type Props = { params: Promise<{ product: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return withLanding().map((p) => ({ product: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).product);
  return p ? { title: p.name, description: p.landing.summary } : {};
}

export default async function ProductPage({ params }: Props) {
  const p = getProduct((await params).product);
  if (!p) notFound();
  const l = p.landing;

  return (
    <>
      <Header product={p} />
      <main style={{ "--accent": l.accent } as React.CSSProperties}>
        <section className="wrap product-hero">
          <Image src={l.icon} alt="" width={96} height={96} className="app-icon" priority />
          <p className="eyebrow mono">
            {p.kind} · {p.status}
          </p>
          <h1 className="product-name">{p.name}</h1>
          <p className="display product-headline">{l.headline}</p>
          <p className="lede">{l.summary}</p>

          <div className="downloads">
            {l.downloads.map((d) =>
              d.href ? (
                <a key={d.platform} href={d.href} className="btn">
                  {d.label}
                </a>
              ) : (
                <span key={d.platform} className="btn is-soon" aria-disabled="true">
                  {d.label}
                  <span className="mono soon">Próximamente</span>
                </span>
              ),
            )}
          </div>
          <p className="meta mono">{l.requirements}</p>
        </section>

        <section className="wrap features" aria-label="Qué hace">
          {l.features.map((f, i) => (
            <div key={f.title} className="feature">
              <span className="mono num">{String(i + 1).padStart(2, "0")}</span>
              <h2>{f.title}</h2>
              <p>{f.text}</p>
            </div>
          ))}
        </section>

        <section className="wrap product-links mono">
          <Link href={`/${p.slug}/privacidad`}>Política de privacidad →</Link>
          <Link href={`/${p.slug}/soporte`}>Soporte →</Link>
        </section>
      </main>
      <Footer product={p} />
    </>
  );
}
