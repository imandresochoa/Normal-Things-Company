import Link from "next/link";
import { logoStrokes } from "@/lib/logo-strokes";
import { STUDIO } from "@/lib/site";

type ProductRef = { slug: string; name: string };

/** The handwritten wordmark, drawn still and small, as the way home from every inner page. */
export function LogoHome() {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- the home page is static, outside the router
    <a href="/" className="logo-home" aria-label={STUDIO.name}>
      <svg viewBox="0 0 200 95" fill="none" aria-hidden="true">
        {logoStrokes.map((s) => (
          <path
            key={s.id}
            d={s.d}
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </a>
  );
}

export function Footer({ product }: { product?: ProductRef }) {
  return (
    <footer className="ntc-foot ntc-web-caption">
      {product && (
        <>
          <Link href={`/${product.slug}/privacidad`}>Privacidad</Link>
          <Link href={`/${product.slug}/soporte`}>Soporte</Link>
        </>
      )}
      <Link href="/legal">Aviso legal</Link>
      <a href={`mailto:${STUDIO.email}`}>Contacto</a>
    </footer>
  );
}

/** One reading column, the same width and rhythm as the letter on the home page. */
export function Page({ product, children }: { product?: ProductRef; children: React.ReactNode }) {
  return (
    <div className="ntc-page">
      <header className="ntc-head">
        <LogoHome />
      </header>
      <main className="ntc-column">{children}</main>
      <Footer product={product} />
    </div>
  );
}
