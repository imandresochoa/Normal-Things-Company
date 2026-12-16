import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/chrome";
import { LegalDoc } from "@/components/legal-doc";
import { getProduct, withLanding } from "@/lib/products";

type Props = { params: Promise<{ product: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return withLanding().map((p) => ({ product: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).product);
  return p ? { title: `Privacidad de ${p.name}` } : {};
}

export default async function PrivacyPage({ params }: Props) {
  const p = getProduct((await params).product);
  if (!p) notFound();

  return (
    <>
      <Header product={p} />
      <main>
        <LegalDoc
          eyebrow={p.name}
          title="Política de privacidad"
          updated={p.landing.privacy.updated}
          sections={p.landing.privacy.sections}
        />
      </main>
      <Footer product={p} />
    </>
  );
}
