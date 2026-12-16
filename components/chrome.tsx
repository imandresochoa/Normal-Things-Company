import Link from "next/link";
import { STUDIO } from "@/lib/site";

export function Header({ product }: { product?: { slug: string; name: string } }) {
  return (
    <header className="bar">
      <nav className="wrap bar-row" aria-label="Principal">
        <Link href="/" className="wordmark">
          {STUDIO.name}
        </Link>
        {product && (
          <span className="crumbs mono">
            <span aria-hidden>/</span>
            <Link href={`/${product.slug}`}>{product.name}</Link>
          </span>
        )}
      </nav>
    </header>
  );
}

export function Footer({ product }: { product?: { slug: string; name: string } }) {
  return (
    <footer className="foot">
      <div className="wrap foot-row mono">
        <span>
          © {new Date().getFullYear()} {STUDIO.name}
        </span>
        <nav aria-label="Legal" className="foot-links">
          {product && (
            <>
              <Link href={`/${product.slug}/privacidad`}>Privacidad de {product.name}</Link>
              <Link href={`/${product.slug}/soporte`}>Soporte</Link>
            </>
          )}
          <Link href="/legal">Aviso legal</Link>
          <a href={`mailto:${STUDIO.email}`}>Contacto</a>
        </nav>
      </div>
    </footer>
  );
}
