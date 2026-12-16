"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SceneUI } from "@/components/scenes";
import type { Feature } from "@/lib/products";

// The landing's story, pinned to the viewport. It opens on a full-bleed photograph with the
// headline; scrolling crops it in, rounding its corners, until it is the first scene. Then the
// scenes stack: scrolling lifts the front one away and brings the next forward, with its caption.

/** Scroll progress → a scene position with a dwell: each scene holds still for half its share. */
function toStep(p: number, count: number) {
  const r = Math.min(Math.max(p, 0), 1) * (count - 1);
  const i = Math.floor(r);
  const f = r - i;
  const eased = Math.min(Math.max((f - 0.25) / 0.5, 0), 1);
  return i + eased * eased * (3 - 2 * eased);
}

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const ease = (t: number) => t * t * (3 - 2 * t);

type Props = { features: Feature[]; headline: string; summary: string };

function Scene({
  feature,
  index,
  step,
  intro,
  frame,
}: {
  feature: Feature;
  index: number;
  step: MotionValue<number>;
  intro: MotionValue<number>;
  /** For the first scene: its photograph is the opening one, cropped, so it sits where the stage puts it. */
  frame?: Box | null;
}) {
  // d < 0: leaving upwards. d = 0: in front. 0 < d ≤ 1: waiting behind, peeking out below.
  const d = useTransform(step, (s) => index - s);
  const y = useTransform(d, (v) => (v < 0 ? `${v * 115}%` : `${clamp(v, 0, 1) * 40}px`));
  const scale = useTransform(d, (v) => (v < 0 ? 1 + v * 0.04 : 1 - clamp(v, 0, 1) * 0.08));
  const opacity = useTransform(d, (v) => (v > 1.6 ? 0 : v < -0.95 ? 0 : 1));
  // The app comes in once the photograph has settled into its card.
  const inner = useTransform([d, intro], ([v, i]: number[]) => clamp(1 - Math.abs(v) * 1.6, 0, 1) * clamp((i - 0.8) / 0.2, 0, 1));
  const innerY = useTransform(d, (v) => `${clamp(v, -1, 1) * 24}px`);
  // It only plays while its scene is the one in front.
  const live = useTransform([d, intro], ([v, i]: number[]) => (Math.abs(v) < 0.35 && i > 0.95 ? 1 : 0));
  const [active, setActive] = useState(false);
  useMotionValueEvent(live, "change", (v) => setActive(v === 1));

  return (
    <motion.div className="story-card" data-tone={feature.tone} style={{ y, scale, opacity, zIndex: 100 - index }}>
      <span
        className="story-backdrop"
        aria-hidden="true"
        style={frame ? { inset: "auto", left: -frame.left, top: -frame.top, width: frame.stageW, height: frame.stageH } : undefined}
      />
      <motion.div className="story-inner" style={{ opacity: inner, y: innerY }}>
        <SceneUI kind={feature.scene} active={active} />
      </motion.div>
    </motion.div>
  );
}

function Caption({
  feature,
  index,
  step,
  intro,
}: {
  feature: Feature;
  index: number;
  step: MotionValue<number>;
  intro: MotionValue<number>;
}) {
  const d = useTransform(step, (s) => index - s);
  // Only the caption of the scene in front is there: it fades in as its scene arrives and out as it leaves.
  const opacity = useTransform([d, intro], ([v, i]: number[]) =>
    clamp(1 - (Math.abs(v) - 0.12) / 0.3, 0, 1) * clamp((i - 0.85) / 0.15, 0, 1),
  );
  const y = useTransform(d, (v) => `${clamp(v, -1, 1) * 40}px`);
  return (
    <motion.div className="story-caption" data-side={index % 2 ? "right" : "left"} style={{ opacity, y }}>
      <h2 className="story-title">{feature.title}</h2>
      <p className="story-text">{feature.text}</p>
    </motion.div>
  );
}

type Box = { left: number; top: number; width: number; height: number; radius: number; stageW: number; stageH: number };

/** The photograph's margin to the edges of the window when the page opens. */
const MARGIN = 20;

/** The opening photograph: the viewport less a margin, cropping down to the first scene's card. */
function Hero({
  feature,
  intro,
  target,
  headline,
  summary,
}: {
  feature: Feature;
  intro: MotionValue<number>;
  target: Box | null;
  headline: string;
  summary: string;
}) {
  // From the stage less a margin to the card, eased; until the card is measured, the full stage.
  const lerp = (from: (b: Box) => number, to: (b: Box) => number) => (i: number) => {
    if (!target) return from({ left: 0, top: 0, width: 0, height: 0, radius: 0, stageW: 0, stageH: 0 });
    const a = from(target);
    return a + (to(target) - a) * ease(clamp(i, 0, 1));
  };
  const left = useTransform(intro, lerp(() => MARGIN, (b) => b.left));
  const top = useTransform(intro, lerp(() => MARGIN, (b) => b.top));
  const width = useTransform(intro, lerp((b) => b.stageW - MARGIN * 2, (b) => b.width));
  const height = useTransform(intro, lerp((b) => b.stageH - MARGIN * 2, (b) => b.height));
  const borderRadius = useTransform(intro, lerp(() => 20, (b) => b.radius));
  // The photograph stays where it is; only the frame closes in on it.
  const bgLeft = useTransform(left, (v) => -v);
  const bgTop = useTransform(top, (v) => -v);
  // Gone the moment it has become the card: the card underneath is the same picture.
  const visibility = useTransform(intro, (i) => (i >= 1 ? "hidden" : "visible"));
  const text = useTransform(intro, (i) => clamp(1 - i / 0.45, 0, 1));
  const textY = useTransform(intro, (i) => `${-i * 80}px`);
  const shade = useTransform(intro, (i) => clamp(1 - i / 0.7, 0, 1));

  return (
    <motion.div
      className="story-hero story-card"
      data-tone={feature.tone}
      style={target ? { left, top, width, height, borderRadius, visibility } : { inset: MARGIN, borderRadius: 20 }}
    >
      <motion.span
        className="story-backdrop"
        aria-hidden="true"
        style={target ? { inset: "auto", left: bgLeft, top: bgTop, width: target.stageW, height: target.stageH } : undefined}
      />
      <motion.span className="story-hero-shade" style={{ opacity: shade }} aria-hidden="true" />
      <motion.div className="story-hero-text" style={{ opacity: text, y: textY }}>
        <h1 className="land-headline">{headline}</h1>
        <p className="land-summary">{summary}</p>
      </motion.div>
    </motion.div>
  );
}

export function Story({ features, headline, summary }: Props) {
  const ref = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: intro } = useScroll({ target: introRef, offset: ["start start", "end start"] });
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const step = useTransform(scrollYProgress, (p) => toStep(p, features.length));
  const [target, setTarget] = useState<Box | null>(null);
  // The deck waits behind the photograph and only shows once it has nearly closed in.
  const deckOpacity = useTransform(intro, (i) => clamp((i - 0.55) / 0.3, 0, 1));

  // Where the first scene's card sits in the pinned stage: where the photograph ends up.
  useEffect(() => {
    const pin = pinRef.current;
    const deck = deckRef.current;
    if (!pin || !deck) return;
    const ro = new ResizeObserver(() => {
      const p = pin.getBoundingClientRect();
      const d = deck.getBoundingClientRect();
      const card = deck.querySelector<HTMLElement>(".story-card");
      const radius = card ? parseFloat(getComputedStyle(card).borderTopLeftRadius) : 40;
      setTarget({ left: d.left - p.left, top: d.top - p.top, width: d.width, height: d.height, radius, stageW: p.width, stageH: p.height });
    });
    ro.observe(pin);
    ro.observe(deck);
    return () => ro.disconnect();
  }, [reduce]);

  if (reduce) {
    return (
      <>
        <section className="story-static-hero story-card" data-tone={features[0].tone}>
          <span className="story-backdrop" aria-hidden="true" />
          <span className="story-hero-shade" aria-hidden="true" />
          <div className="story-hero-text">
            <h1 className="land-headline">{headline}</h1>
            <p className="land-summary">{summary}</p>
          </div>
        </section>
        <section className="story-static" aria-label="Qué hace">
          {features.map((f) => (
            <div key={f.title} className="story-static-item">
              <div className="story-card" data-tone={f.tone}>
                <span className="story-backdrop" aria-hidden="true" />
                <div className="story-inner">
                  <SceneUI kind={f.scene} active={false} />
                </div>
              </div>
              <div className="story-caption">
                <h2 className="story-title">{f.title}</h2>
                <p className="story-text">{f.text}</p>
              </div>
            </div>
          ))}
        </section>
      </>
    );
  }

  return (
    <section ref={ref} className="story" style={{ height: `${100 + features.length * 110}vh` }}>
      <div ref={introRef} className="story-track" style={{ top: 0, height: "100vh" }} aria-hidden="true" />
      <div ref={trackRef} className="story-track" style={{ top: "100vh", bottom: 0 }} aria-hidden="true" />
      <div ref={pinRef} className="story-pin">
        <motion.div ref={deckRef} className="story-deck" style={{ opacity: deckOpacity }}>
          {features.map((f, i) => (
            <Scene key={f.title} feature={f} index={i} step={step} intro={intro} frame={i === 0 ? target : undefined} />
          ))}
        </motion.div>
        {features.map((f, i) => (
          <Caption key={f.title} feature={f} index={i} step={step} intro={intro} />
        ))}
        <Hero feature={features[0]} intro={intro} target={target} headline={headline} summary={summary} />
      </div>
    </section>
  );
}
