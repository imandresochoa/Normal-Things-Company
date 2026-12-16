"use client";

// Musgo's interface, rebuilt in HTML from the SwiftUI app (App/Sources): same palette, sizes,
// copy and icons. These are the parts the landing scenes are made of; nothing here is invented.

import { useLayoutEffect, useRef, useState } from "react";
import { ICONS, type IconName } from "@/components/musgo/icons";

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className="mg-icon"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}

export const MARK_PATH =
  "M16.128 0.3H19.7V3.872A5.828 5.828 0 0 1 13.872 9.7H10.3V6.128A5.828 5.828 0 0 1 16.128 0.3ZM20.3 0.3H23.872A5.828 5.828 0 0 1 29.7 6.128V9.7H26.128A5.828 5.828 0 0 1 20.3 3.872V0.3ZM6.128 10.3H9.7V13.872A5.828 5.828 0 0 1 3.872 19.7H0.3V16.128A5.828 5.828 0 0 1 6.128 10.3ZM16.128 10.3H19.7V13.872A5.828 5.828 0 0 1 13.872 19.7H10.3V16.128A5.828 5.828 0 0 1 16.128 10.3ZM20.3 10.3H23.872A5.828 5.828 0 0 1 29.7 16.128V19.7H26.128A5.828 5.828 0 0 1 20.3 13.872V10.3ZM30.3 10.3H33.872A5.828 5.828 0 0 1 39.7 16.128V19.7H36.128A5.828 5.828 0 0 1 30.3 13.872V10.3ZM6.128 20.3H9.7V23.872A5.828 5.828 0 0 1 3.872 29.7H0.3V26.128A5.828 5.828 0 0 1 6.128 20.3ZM16.128 20.3H19.7V23.872A5.828 5.828 0 0 1 13.872 29.7H10.3V26.128A5.828 5.828 0 0 1 16.128 20.3ZM20.3 20.3H23.872A5.828 5.828 0 0 1 29.7 26.128V29.7H26.128A5.828 5.828 0 0 1 20.3 23.872V20.3ZM30.3 20.3H33.872A5.828 5.828 0 0 1 39.7 26.128V29.7H36.128A5.828 5.828 0 0 1 30.3 23.872V20.3Z";

export function Mark({ width = 22 }: { width?: number }) {
  return (
    <svg viewBox="0 0 40 30" width={width} aria-hidden="true" className="mg-mark">
      <path fill="currentColor" d={MARK_PATH} />
    </svg>
  );
}

// MARK: The window

export const DESKTOP = { width: 900, height: 580 };
export const COMPACT = { width: 390, height: 560 };

/**
 * Draws the window at its real size and scales it to fit its box, like a screenshot would.
 * Below a 4:5 box it switches to the compact layout, the one Musgo uses under 760 points.
 */
export function Fit({ children }: { children: (compact: boolean) => React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 0, compact: false });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const compact = width / height < 1;
      const size = compact ? COMPACT : DESKTOP;
      setFit({ compact, scale: Math.min(width / size.width, height / size.height) * 0.8 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const size = fit.compact ? COMPACT : DESKTOP;
  return (
    <div ref={box} className="mg-fit">
      <div
        className="mg-scaled"
        style={{ width: size.width, height: size.height, transform: `translate(-50%, -50%) scale(${fit.scale})`, opacity: fit.scale ? 1 : 0 }}
      >
        {children(fit.compact)}
      </div>
    </div>
  );
}

/**
 * The window. Everything in it sits on a camera that can lean in on what is being used,
 * like a screen recording that zooms to the pointer, and the frame stays put.
 */
export function Window({
  compact,
  camera,
  children,
}: {
  compact: boolean;
  camera: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}) {
  return (
    <div className="mg-window" data-compact={compact || undefined}>
      <div ref={camera} className="mg-camera">
        {!compact && (
          <div className="mg-lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
        {!compact && <Rail />}
        {children}
      </div>
    </div>
  );
}

/** The thin left column: the mark, the name written vertically, and a few actions at the bottom. */
export function Rail({ accountPressed }: { accountPressed?: boolean }) {
  return (
    <div className="mg-rail">
      <Mark />
      <span className="mg-rail-name">musgo</span>
      <div className="mg-rail-actions">
        <span className="mg-rail-btn" data-aim="account" data-pressed={accountPressed || undefined}>
          <Icon name="account" size={18} />
        </span>
        <span className="mg-rail-btn">
          <Icon name="import" size={18} />
        </span>
        <span className="mg-rail-btn">
          <Icon name="folder" size={18} />
        </span>
      </div>
    </div>
  );
}

/** Add button, search field and tabs. */
export function Header({
  compact,
  query = "",
  caret = false,
  addPressed = false,
}: {
  compact: boolean;
  query?: string;
  caret?: boolean;
  addPressed?: boolean;
}) {
  const field = (
    <span className="mg-query" data-aim="query">
      {query ? <span className="mg-typed">{query}</span> : <span className="mg-prompt">Buscar…</span>}
      {caret && <span className="mg-caret" />}
    </span>
  );
  const clear = query ? (
    <span className="mg-clear">
      <Icon name="close" size={14} />
    </span>
  ) : null;
  const tabs = (
    <span className="mg-tabs">
      <span className="mg-tab is-active">Todo</span>
      <span className="mg-tab">Espacios</span>
    </span>
  );

  if (compact) {
    return (
      <div className="mg-header is-compact">
        <div className="mg-header-top">{tabs}</div>
        <div className="mg-searchbox">
          <span className="mg-add is-round" data-aim="add" data-pressed={addPressed || undefined}>
            <Icon name="add" size={18} />
          </span>
          <Icon name="search" size={16} />
          {field}
          {clear}
        </div>
      </div>
    );
  }
  return (
    <div className="mg-header">
      <div className="mg-header-row">
        <span className="mg-add" data-aim="add" data-pressed={addPressed || undefined}>
          <Icon name="add" size={17} />
          Añadir
        </span>
        {field}
        {clear}
        {tabs}
      </div>
    </div>
  );
}

const KINDS: { label: string; icon: IconName }[] = [
  { label: "Imágenes", icon: "image" },
  { label: "Capturas", icon: "screenshot" },
  { label: "Webs", icon: "webpage" },
  { label: "Artículos", icon: "article" },
  { label: "Recetas", icon: "recipe" },
  { label: "Notas", icon: "note" },
  { label: "Citas", icon: "quote" },
  { label: "Posts de X", icon: "tweet" },
];

const SEARCH_COLORS = ["#c8382e", "#e07a2e", "#e8c33a", "#4f9a4a", "#3aa6a0", "#3b6fc4", "#7d55b8", "#e08aa8", "#8a5a3a", "#d9c7a7", "#8c8c8c", "#141414", "#f2f2f0"];

/** Kind chips when idle; tag suggestions while typing. */
export function FilterRow({ tags }: { tags?: string[] }) {
  return (
    <div className="mg-filters">
      {tags
        ? tags.map((t) => (
            <span key={t} className="mg-chip">
              # {t}
            </span>
          ))
        : KINDS.map((k) => (
            <span key={k.label} className="mg-chip">
              <Icon name={k.icon} size={15} />
              {k.label}
            </span>
          ))}
      {!tags && (
        <>
          <span className="mg-sep" />
          <span className="mg-colors">
            {SEARCH_COLORS.map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
          </span>
        </>
      )}
    </div>
  );
}

// MARK: Cards

/** A card as the grid needs it. `art` is the cover: a CSS background (a blurred photo, a colour field). */
export type Tile = {
  id: string;
  kind: "image" | "web" | "recipe" | "note" | "quote" | "tweet" | "link";
  title: string;
  caption?: string;
  domain?: string;
  text?: string;
  art?: string;
  ratio?: number;
  facts?: string;
  author?: string;
  icon?: IconName;
};

const GUTTER = 20;
const TARGET = 180;
const CAPTION = 23;

function tileHeight(t: Tile, w: number) {
  const perLine = Math.max(w / 7.2, 10);
  switch (t.kind) {
    case "note":
    case "quote": {
      const lines = Math.min(Math.ceil((t.text?.length ?? 1) / perLine), 12);
      return lines * 17 + (t.title ? 56 : 34);
    }
    case "tweet": {
      const lines = Math.min(Math.ceil((t.text?.length ?? 0) / (perLine * 1.05)), 9);
      return 28 + 20 + lines * 15 + (t.author ? 22 : 0) + CAPTION;
    }
    case "link":
      return 128;
    default: {
      const media = Math.min(Math.max(w / (t.ratio ?? 1.6), 90), w * 2.2);
      return media + CAPTION + (t.facts ? 21 : 0);
    }
  }
}

/** Musgo's masonry: each card drops into the shortest column. Positions animate when the set changes. */
export function Grid({
  tiles,
  width,
  quickNote = false,
  hidden,
  hover,
  fresh,
}: {
  tiles: Tile[];
  width: number;
  quickNote?: boolean;
  hidden?: Set<string>;
  hover?: string;
  fresh?: string;
}) {
  const n = Math.max(2, Math.floor((width + GUTTER) / (TARGET + GUTTER)));
  const w = (width - GUTTER * (n - 1)) / n;
  const heights = Array<number>(n).fill(0);
  const placed: { t: Tile | null; x: number; y: number; h: number }[] = [];
  if (quickNote) {
    placed.push({ t: null, x: 0, y: 0, h: 160 });
    heights[0] = 160 + GUTTER;
  }
  for (const t of tiles) {
    if (hidden?.has(t.id)) continue;
    let i = 0;
    for (let j = 1; j < n; j++) if (heights[j] < heights[i]) i = j;
    const h = tileHeight(t, w);
    placed.push({ t, x: i * (w + GUTTER), y: heights[i], h });
    heights[i] += h + GUTTER;
  }
  return (
    <div className="mg-grid" style={{ height: Math.max(...heights) }}>
      {tiles.map((t) => {
        const p = placed.find((q) => q.t?.id === t.id);
        const gone = !p;
        return (
          <div
            key={t.id}
            className="mg-slot"
            data-gone={gone || undefined}
            data-fresh={fresh === t.id || undefined}
            data-aim={`tile-${t.id}`}
            style={{ width: w, height: p?.h ?? 0, transform: p ? `translate(${p.x}px, ${p.y}px)` : undefined }}
          >
            <CardTile t={t} w={w} hover={hover === t.id} />
          </div>
        );
      })}
      {quickNote && (
        <div className="mg-slot" style={{ width: w, height: 160 }}>
          <QuickNote />
        </div>
      )}
    </div>
  );
}

export function QuickNote() {
  return (
    <div className="mg-quicknote">
      <span className="mg-eyebrow">NUEVA NOTA RÁPIDA</span>
      <span className="mg-quicknote-prompt">Empieza a escribir…</span>
    </div>
  );
}

export function CardTile({ t, w, hover }: { t: Tile; w: number; hover?: boolean }) {
  const media = Math.min(Math.max(w / (t.ratio ?? 1.6), 90), w * 2.2);
  const cls = `mg-tile${hover ? " is-hover" : ""}`;

  if (t.kind === "note" || t.kind === "quote") {
    return (
      <div className={`${cls} mg-note`}>
        {t.kind === "quote" && (
          <span className="mg-accent">
            <Icon name="quote" size={18} />
          </span>
        )}
        {t.title && <strong>{t.title}</strong>}
        <p className={t.kind === "quote" ? "mg-serif" : undefined}>{t.text}</p>
        {t.kind === "quote" && t.domain && <span className="mg-tertiary">{t.domain}</span>}
      </div>
    );
  }
  if (t.kind === "tweet") {
    return (
      <div className="mg-media-tile">
        <div className={`${cls} mg-tweet`}>
          <span className="mg-x">𝕏</span>
          <p>{t.text}</p>
          {t.author && <span className="mg-tertiary">por {t.author}</span>}
        </div>
        <span className="mg-caption">{t.title}</span>
      </div>
    );
  }
  if (t.kind === "link" || !t.art) {
    return (
      <div className={`${cls} mg-textcover`}>
        <span className="mg-domain">
          <Icon name={t.icon ?? "webpage"} size={13} />
          {t.domain}
        </span>
        <span className="mg-serif mg-textcover-title">{t.title}</span>
      </div>
    );
  }
  return (
    <div className="mg-media-tile">
      <div className={`${cls} mg-cover`} style={{ height: media, backgroundImage: t.art }} />
      <span className="mg-caption">{t.caption ?? t.title}</span>
      {t.facts && <span className="mg-facts">{t.facts}</span>}
    </div>
  );
}

// MARK: Bits

/** The toast, bottom right. */
export function Toast({ show, busy, children }: { show: boolean; busy?: boolean; children: React.ReactNode }) {
  return (
    <div className="mg-toast" data-show={show || undefined}>
      {busy && <span className="mg-spinner" />}
      {children}
    </div>
  );
}

/** The pointer that uses the app in each scene. */
export function Cursor({ aim, down }: { aim: React.Ref<SVGSVGElement>; down: boolean }) {
  return (
    <svg
      ref={aim}
      className="mg-cursor"
      data-down={down || undefined}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      style={{ transform: "translate(640px, 520px)" }}
      aria-hidden="true"
    >
      <path
        d="M5 3.2v15.6l4.2-4 2.6 6.1 2.6-1.1-2.6-6h5.9L5 3.2Z"
        fill="#fff"
        stroke="#0e0f13"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
