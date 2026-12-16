import Link from "next/link";
import { Footer, Header } from "@/components/chrome";
import { PRODUCTS } from "@/lib/products";
import { STUDIO } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="wrap hero">
          <h1 className="display">{STUDIO.tagline}</h1>
          <p className="lede">{STUDIO.intro}</p>
        </section>

        <section className="wrap" aria-labelledby="index-title">
          <div className="index-head mono">
            <h2 id="index-title">Productos</h2>
            <span>{String(PRODUCTS.length).padStart(2, "0")}</span>
          </div>
          <ol className="index">
            {PRODUCTS.map((p, i) => {
              const row = (
                <>
                  <span className="mono num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="index-name">{p.name}</span>
                  <span className="index-kind">{p.kind}</span>
                  <span className={`mono status status-${p.status.replace(" ", "-")}`}>{p.status}</span>
                  <span className="arrow" aria-hidden>
                    {p.landing ? "→" : ""}
                  </span>
                </>
              );
              return (
                <li key={p.slug}>
                  {p.landing ? (
                    <Link href={`/${p.slug}`} className="index-row is-link">
                      {row}
                    </Link>
                  ) : (
                    <div className="index-row">{row}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
