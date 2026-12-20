"use client";

// The five scenes of the Musgo landing: the app itself, used by a pointer, in a loop.
// Each scene is a short script of steps; the window is redrawn from the step it is on.

import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Cursor,
  FilterRow,
  Fit,
  Grid,
  Header,
  Icon,
  Mark,
  Toast,
  Window,
  type Tile,
} from "@/components/musgo/ui";
import type { SceneKind } from "@/lib/products";

const photo = (name: string) => `url(/musgo/photos/${name}.webp)`;

// The photos are free (CC0) ones from Wikimedia Commons: public/musgo/photos/CREDITS.md.
const LIBRARY: Tile[] = [
  { id: "abetos", kind: "image", title: "Bosque de abetos", ratio: 1.33, art: photo("tile-forest") },
  { id: "rams", kind: "quote", title: "", text: "Menos, pero mejor.", domain: "Dieter Rams" },
  { id: "ensalada", kind: "image", title: "Ensalada de brotes", ratio: 1.5, art: photo("tile-food"), facts: "2 raciones · 10 min · 5 ingredientes" },
  { id: "otono", kind: "note", title: "Viaje de otoño", text: "Subir al mirador temprano, cuando aún hay niebla. Llevar la cámara." },
  { id: "hokkaido", kind: "image", title: "Campo de flores, Hokkaido", ratio: 0.75, art: photo("tile-field") },
  { id: "herramientas", kind: "tweet", title: "Herramientas que desaparecen", text: "La mejor herramienta es la que deja de notarse cuando la usas." },
  { id: "niebla", kind: "image", title: "Bosque entre la niebla", ratio: 1.5, art: photo("tile-fogforest") },
  { id: "papel", kind: "link", title: "Lámparas de papel", domain: "are.na", icon: "webpage" },
  { id: "dunas", kind: "image", title: "Dunas al anochecer", ratio: 1.78, art: photo("tile-dunes") },
  { id: "iglesia", kind: "image", title: "Una iglesia sobre la niebla", ratio: 1.5, art: photo("tile-church") },
  { id: "colinas", kind: "image", title: "Colinas al caer la tarde", ratio: 1.5, art: photo("tile-styria") },
];

const GRID_WIDTH = { desktop: 792, compact: 358 };

/** Plays the steps one after the other, in a loop, while the scene is in front. Reduced motion: one still step. */
function useScript(active: boolean, durations: number[], still: number) {
  const [step, setStep] = useState(0);
  const [wasActive, setWasActive] = useState(active);
  const reduce = useReducedMotion();

  // Start from the top each time the scene comes back to the front.
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setStep(0);
  }

  useEffect(() => {
    if (reduce || !active) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % durations.length), durations[step]);
    return () => window.clearTimeout(t);
  }, [active, reduce, step, durations]);

  return reduce ? { step: still, moving: false } : { step, moving: true };
}

/** Text that types itself, letter by letter, while `on`. */
function useTyped(text: string, on: boolean, ms: number) {
  const [n, setN] = useState(0);
  const [wasOn, setWasOn] = useState(on);
  if (wasOn !== on) {
    setWasOn(on);
    setN(0);
  }

  useEffect(() => {
    if (!on || n >= text.length) return;
    const t = window.setTimeout(() => setN((v) => v + 1), ms / text.length);
    return () => window.clearTimeout(t);
  }, [on, n, text, ms]);
  return on ? text.slice(0, n) : "";
}

/**
 * Moves the pointer to the element marked `data-aim={target}`, in the window's own coordinates.
 * It writes the position straight onto the pointer: measuring the page is not state.
 */
function useAim(root: React.RefObject<HTMLDivElement | null>, target: string | null, deps: unknown[]) {
  const pointer = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    const cursor = pointer.current;
    if (!el || !cursor || !target) return;
    const node = el.querySelector<HTMLElement>(`[data-aim="${target}"]`);
    if (!node) return;
    const r = el.getBoundingClientRect();
    const scale = r.width / el.offsetWidth || 1;
    const n = node.getBoundingClientRect();
    const x = (n.left - r.left + n.width * 0.55) / scale;
    const y = (n.top - r.top + n.height * 0.6) / scale;
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, ...deps]);
  return pointer;
}

/**
 * Leans the camera in on the element marked `data-aim={focus}` by `zoom`, or back out with null.
 * The window never shows past its own edges: the framing is clamped to it. Returns the camera's ref.
 */
function useCamera(focus: string | null, zoom: number, deps: unknown[]) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const node = focus ? el.querySelector<HTMLElement>(`[data-aim="${focus}"]`) : null;
    if (!node) {
      el.style.transform = "none";
      return;
    }
    const r = el.getBoundingClientRect();
    const scale = r.width / el.offsetWidth || 1;
    const n = node.getBoundingClientRect();
    const x = (n.left - r.left + n.width / 2) / scale;
    const y = (n.top - r.top + n.height / 2) / scale;
    const W = el.offsetWidth;
    const H = el.offsetHeight;
    const tx = Math.min(Math.max(W / 2 - x * zoom, W - W * zoom), 0);
    const ty = Math.min(Math.max(H / 2 - y * zoom, H - H * zoom), 0);
    el.style.transform = `translate(${tx}px, ${ty}px) scale(${zoom})`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, zoom, ...deps]);
  return root;
}

function Body({ children }: { children: React.ReactNode }) {
  return <div className="mg-body">{children}</div>;
}

// MARK: 1 · Guarda desde cualquier sitio

const SAVE = [1200, 900, 450, 1700, 800, 300, 1300, 2600];
const NEW_LINK = "https://commons.wikimedia.org/wiki/File:Rapeseed_fields_in_Germany.jpg";

function Save({ compact, active }: { compact: boolean; active: boolean }) {
  const { step, moving } = useScript(active, SAVE, 7);
  const open = step >= 2 && step <= 5;
  const typed = useTyped(NEW_LINK, step >= 3 && step <= 5, 1500);
  const saved = step >= 6;
  const target = step === 0 ? null : step <= 3 ? "add" : step <= 5 ? "save" : `tile-nuevo`;
  const focus = !moving || step === 0 ? null : step === 1 ? "add" : step <= 5 ? "popover" : "tile-nuevo";
  const root = useCamera(focus, step === 1 ? 1.5 : step <= 5 ? 1.6 : 1.7, [compact, saved]);
  const pos = useAim(root, target, [compact, open, saved, step]);

  const fresh: Tile = saved && step >= 7
    ? { id: "nuevo", kind: "image", title: "Campos de colza en Alemania", ratio: 1.5, art: photo("tile-rapeseed") }
    : { id: "nuevo", kind: "link", title: "Campos de colza en Alemania", domain: "commons.wikimedia.org", icon: "link" };
  const tiles = saved ? [fresh, ...LIBRARY] : LIBRARY;

  return (
    <div className="mg-stage">
      <Window compact={compact} camera={root}>
        <Body>
          <Header compact={compact} addPressed={step === 2} />
          <FilterRow />
          <Grid tiles={tiles} width={compact ? GRID_WIDTH.compact : GRID_WIDTH.desktop} quickNote fresh={saved ? "nuevo" : undefined} />
        </Body>
        <div className="mg-popover" data-aim="popover" data-open={open || undefined} data-compact={compact || undefined}>
          <span className="mg-eyebrow">AÑADIR A MUSGO</span>
          <div className="mg-textarea">
            {typed ? <span className="mg-typed">{typed}</span> : <span className="mg-prompt">Pega un link o escribe una nota…</span>}
            {open && <span className="mg-caret" />}
          </div>
          <div className="mg-popover-row">
            <span className="mg-kbd">⌘↩</span>
            <span className="mg-accent-btn" data-aim="save" data-disabled={!typed || undefined} data-pressed={step === 5 || undefined}>
              Guardar
            </span>
          </div>
        </div>
        <Toast show={step === 6} busy>
          Guardando commons.wikimedia.org…
        </Toast>
        {moving && <Cursor aim={pos} down={step === 2 || step === 5} />}
      </Window>
    </div>
  );
}

// MARK: 2 · Busca por ideas

const SEARCH = [1300, 1900, 900, 3000, 900];
const QUERY = "ese bosque con niebla";
const MATCHES = new Set(["niebla", "iglesia", "abetos"]);

function Search({ compact, active }: { compact: boolean; active: boolean }) {
  const { step, moving } = useScript(active, SEARCH, 3);
  const query = useTyped(QUERY, step >= 1 && step <= 3, 1700);
  const shown = moving ? query : QUERY;
  const filtered = step >= 2 && step <= 3;
  const hidden = filtered ? new Set(LIBRARY.filter((t) => !MATCHES.has(t.id)).map((t) => t.id)) : undefined;
  // In on the words as they are typed, out to watch the grid answer, in again on what it found.
  const root = useCamera(!moving ? null : step === 1 ? "query" : step === 3 ? "tile-niebla" : null, step === 1 ? 1.45 : 1.6, [compact]);
  const pos = useAim(root, filtered ? "tile-niebla" : null, [compact, filtered, step]);

  return (
    <div className="mg-stage">
      <Window compact={compact} camera={root}>
        <Body>
          <Header compact={compact} query={step >= 1 && step <= 3 ? shown : ""} caret={step >= 1 && step <= 3} />
          <FilterRow tags={step >= 1 && step <= 3 ? ["niebla", "bosque", "otoño", "montaña"] : undefined} />
          {filtered && <span className="mg-count">3 resultados</span>}
          <Grid
            tiles={LIBRARY}
            width={compact ? GRID_WIDTH.compact : GRID_WIDTH.desktop}
            quickNote={!filtered}
            hidden={hidden}
            hover={step === 3 ? "niebla" : undefined}
          />
        </Body>
        {moving && filtered && <Cursor aim={pos} down={false} />}
      </Window>
    </div>
  );
}

// MARK: 3 · Cada card, a su manera

/** Hover, click, open, close, for each card: each kind opens on its own layout. */
const TOUR = ["abetos", "rams", "herramientas"] as const;
const CARDS = [700, ...TOUR.flatMap(() => [1000, 300, 3000, 600])];

function Detail({ id, open }: { id: (typeof TOUR)[number]; open: boolean }) {
  const card = LIBRARY.find((t) => t.id === id)!;
  const meta = {
    abetos: { when: "hace 2 días", source: "commons.wikimedia.org", tldr: "Abetos altos y rectos, en fila, y el suelo cubierto de musgo.", tags: ["bosque", "verde", "calma"] },
    rams: { when: "hace 3 semanas", source: undefined, tldr: "Lo que Dieter Rams pedía al buen diseño.", tags: ["diseño", "ideas"] },
    herramientas: { when: "ayer", source: "x.com", tldr: "Sobre las herramientas que se dejan de notar.", tags: ["herramientas", "oficio"] },
  }[id];

  return (
    <div className="mg-detail" data-open={open || undefined}>
      <div className="mg-detail-panel" data-aim="detail" style={{ background: id === "abetos" ? "#E5E3C4" : "#E6E1D7" }}>
        <div className="mg-detail-media" data-aim="detail-media">
          {id === "abetos" && (
            <>
              <div className="mg-detail-image" style={{ backgroundImage: card.art }} />
              <div className="mg-vibe">
                {["#89864d", "#52472f", "#463926", "#3d3422", "#31271a"].map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
                <span className="mg-vibe-similar">
                  <Icon name="sparkles" size={14} />
                  Mismo rollo
                </span>
              </div>
            </>
          )}
          {id === "rams" && (
            <div className="mg-quote-page">
              <span className="mg-accent">
                <Icon name="quote" size={28} />
              </span>
              <p className="mg-serif">Menos, pero mejor.</p>
              <span className="mg-tertiary">Dieter Rams</span>
            </div>
          )}
          {id === "herramientas" && (
            <div className="mg-tweet-page">
              <div className="mg-tweet-card">
                <div className="mg-tweet-top">
                  <strong>{card.title}</strong>
                  <span className="mg-x">𝕏</span>
                </div>
                <p>{card.text}</p>
              </div>
            </div>
          )}
        </div>
        <div className="mg-sidebar">
          <div className="mg-sidebar-head">
            <span className="mg-sidebar-title">{card.title || card.text}</span>
            <span className="mg-sidebar-meta">
              {meta.when}
              {meta.source && (
                <span>
                  <Icon name="external" size={14} />
                  {meta.source}
                </span>
              )}
            </span>
          </div>
          <div className="mg-sidebar-body">
            <span className="mg-eyebrow">TLDR</span>
            <p>{meta.tldr}</p>
            <span className="mg-eyebrow">TAGS</span>
            <div className="mg-tags">
              {meta.tags.map((t) => (
                <span key={t}># {t}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Cards({ compact, active }: { compact: boolean; active: boolean }) {
  const { step, moving } = useScript(active, CARDS, 3);
  const k = step === 0 ? -1 : Math.floor((step - 1) / 4);
  const phase = step === 0 ? -1 : (step - 1) % 4;
  const id = TOUR[Math.max(k, 0)];
  const opened = phase === 2;
  // In on the card that opens, so each kind shows its own way of being read.
  const root = useCamera(moving && opened ? "detail-media" : null, compact ? 1.25 : 1.35, [compact, id]);
  const pos = useAim(root, phase === 0 || phase === 1 ? `tile-${id}` : null, [compact, step]);

  return (
    <div className="mg-stage">
      <Window compact={compact} camera={root}>
        <Body>
          <Header compact={compact} />
          <FilterRow />
          <Grid tiles={LIBRARY} width={compact ? GRID_WIDTH.compact : GRID_WIDTH.desktop} quickNote hover={phase === 0 || phase === 1 ? id : undefined} />
        </Body>
        {TOUR.map((t) => (
          <Detail key={t} id={t} open={moving ? opened && t === id : t === "rams"} />
        ))}
        {moving && <Cursor aim={pos} down={phase === 1} />}
      </Window>
    </div>
  );
}

// MARK: 4 · Recetas que se leen como recetas

const RECIPE = [1300, 900, 300, 2300, 1800, 3200];

function Recipe({ compact, active }: { compact: boolean; active: boolean }) {
  const { step, moving } = useScript(active, RECIPE, 4);
  const busy = step === 3;
  const done = step >= 4;
  // In on the button, out to see the recipe whole, then in on its steps.
  const root = useCamera(!moving ? null : step >= 1 && step <= 3 ? "convert" : step === 5 ? "recipe-steps" : null, step === 5 ? 1.5 : 1.7, [compact, done]);
  const pos = useAim(root, step >= 1 && step <= 3 ? "convert" : null, [compact, done, step]);

  return (
    <div className="mg-stage">
      <Window compact={compact} camera={root}>
        <Body>
          <Header compact={compact} />
          <FilterRow />
          <Grid tiles={LIBRARY} width={compact ? GRID_WIDTH.compact : GRID_WIDTH.desktop} quickNote />
        </Body>
        <div className="mg-detail" data-open>
          <div className="mg-detail-panel" style={{ background: "#F6F4EE" }}>
            <div className="mg-detail-media mg-recipe-media">
              {done ? (
                <div className="mg-recipe">
                  <span className="mg-serif mg-recipe-title">Lentejas de la abuela</span>
                  <span className="mg-recipe-facts">4 raciones · 50 min · 6 ingredientes</span>
                  <div className="mg-recipe-cols">
                    <div>
                      <span className="mg-section">INGREDIENTES</span>
                      <ul>
                        <li><em>300 g de</em> lentejas pardinas</li>
                        <li><em>1</em> cebolla</li>
                        <li><em>2</em> zanahorias</li>
                        <li><em>1 diente de</em> ajo</li>
                        <li><em>1 cucharadita de</em> pimentón</li>
                        <li><em>1</em> hoja de laurel</li>
                      </ul>
                    </div>
                    <div data-aim="recipe-steps">
                      <span className="mg-section">PREPARACIÓN</span>
                      <ol>
                        <li><b>1</b>Pica la cebolla, el ajo y la zanahoria, y sofríelos a fuego lento.</li>
                        <li><b>2</b>Añade el pimentón y, enseguida, las lentejas y el laurel.</li>
                        <li><b>3</b>Cubre de agua y deja que cuezan 40 minutos.<span>40 min</span></li>
                      </ol>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mg-notecard">
                  <span className="mg-serif mg-notecard-title">Lentejas de la abuela</span>
                  <p>
                    Para cuatro: 300 g de lentejas pardinas, una cebolla, dos zanahorias, un diente de ajo, una
                    cucharadita de pimentón y una hoja de laurel. Se pica todo y se sofríe a fuego lento. Luego el
                    pimentón, las lentejas y el laurel, se cubre de agua y a cocer unos 40 minutos.
                  </p>
                </div>
              )}
            </div>
            <div className="mg-sidebar">
              <div className="mg-sidebar-head">
                <span className="mg-sidebar-title">Lentejas de la abuela</span>
                <span className="mg-sidebar-meta">hace 5 meses</span>
              </div>
              <div className="mg-sidebar-body">
                {done ? (
                  <>
                    <span className="mg-eyebrow">TAGS</span>
                    <div className="mg-tags">
                      <span># cuchara</span>
                      <span># legumbres</span>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="mg-eyebrow">RECETA</span>
                    <span
                      className="mg-convert"
                      data-aim="convert"
                      data-pressed={step === 2 || undefined}
                      data-busy={busy || undefined}
                    >
                      {busy ? <span className="mg-spinner" /> : <Icon name="recipe" size={14} />}
                      {busy ? "Leyendo la receta…" : "Convertir en receta"}
                    </span>
                    <p className="mg-tertiary-text">Apple Intelligence lee el texto en tu Mac y saca ingredientes y pasos.</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <Toast show={step === 4}>Convertida en receta</Toast>
        {moving && step >= 1 && step <= 3 && <Cursor aim={pos} down={step === 2} />}
      </Window>
    </div>
  );
}

// MARK: 5 · Tuyo, en tu dispositivo

const PRIVATE = [1200, 900, 300, 3600, 900, 300, 1100];

function Private({ compact, active }: { compact: boolean; active: boolean }) {
  const { step, moving } = useScript(active, PRIVATE, 3);
  const open = step >= 3 && step <= 5;
  const target = step >= 1 && step <= 2 ? (compact ? null : "account") : step >= 4 && step <= 5 ? "cancel" : null;
  const root = useCamera(moving && open ? "sheet" : null, 1.45, [compact]);
  const pos = useAim(root, target, [compact, open, step]);

  return (
    <div className="mg-stage">
      <Window compact={compact} camera={root}>
        <Body>
          <Header compact={compact} />
          <FilterRow />
          <Grid tiles={LIBRARY} width={compact ? GRID_WIDTH.compact : GRID_WIDTH.desktop} quickNote />
        </Body>
        <div className="mg-sheet-scrim" data-open={open || undefined}>
          <div className="mg-sheet" data-aim="sheet">
            <span className="mg-eyebrow">CUENTA</span>
            <span className="mg-serif mg-sheet-field">Tu email</span>
            <p>
              Con una cuenta, tus cards están en todos tus dispositivos. Sin ella, Musgo funciona igual y todo se
              queda en este Mac.
            </p>
            <div className="mg-sheet-buttons">
              <span className="mg-secondary-btn" data-aim="cancel" data-pressed={step === 5 || undefined}>
                Cancelar
              </span>
              <span className="mg-accent-btn" data-disabled>
                Enviar código
              </span>
            </div>
          </div>
        </div>
        {moving && target && <Cursor aim={pos} down={step === 2 || step === 5} />}
      </Window>
    </div>
  );
}

const SCENES: Record<SceneKind, (p: { compact: boolean; active: boolean }) => React.ReactNode> = {
  save: Save,
  search: Search,
  cards: Cards,
  recipe: Recipe,
  private: Private,
};

export function MusgoScene({ kind, active }: { kind: SceneKind; active: boolean }) {
  const Scene = SCENES[kind];
  return <Fit>{(compact) => <Scene compact={compact} active={active} />}</Fit>;
}

export { Mark };
