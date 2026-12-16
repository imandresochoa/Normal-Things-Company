"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { SceneUI } from "@/components/scenes";
import type { Feature } from "@/lib/products";

// A deck of scenes pinned to the viewport. Scrolling lifts the front scene away and
// brings the one waiting behind it forward, while its caption fades in at the side.

/** Scroll progress → a scene position with a dwell: each scene holds still for half its share. */
function toStep(p: number, count: number) {
  const r = Math.min(Math.max(p, 0), 1) * (count - 1);
  const i = Math.floor(r);
  const f = r - i;
  const eased = Math.min(Math.max((f - 0.25) / 0.5, 0), 1);
  return i + eased * eased * (3 - 2 * eased);
}

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

function Scene({ feature, index, step }: { feature: Feature; index: number; step: MotionValue<number> }) {
  // d < 0: leaving upwards. d = 0: in front. 0 < d ≤ 1: waiting behind, peeking out below.
  const d = useTransform(step, (s) => index - s);
  const y = useTransform(d, (v) => (v < 0 ? `${v * 115}%` : `${clamp(v, 0, 1) * 40}px`));
  const scale = useTransform(d, (v) => (v < 0 ? 1 + v * 0.04 : 1 - clamp(v, 0, 1) * 0.08));
  const opacity = useTransform(d, (v) => (v > 1.6 ? 0 : v < -0.95 ? 0 : 1));
  const inner = useTransform(d, (v) => clamp(1 - Math.abs(v) * 1.6, 0, 1));
  const innerY = useTransform(d, (v) => `${clamp(v, -1, 1) * 24}px`);
  // The app inside only plays while its scene is the one in front.
  const [active, setActive] = useState(index === 0);
  useMotionValueEvent(d, "change", (v) => setActive(Math.abs(v) < 0.35));

  return (
    <motion.div className="story-card" data-tone={feature.tone} style={{ y, scale, opacity, zIndex: 100 - index }}>
      <span className="story-backdrop" aria-hidden="true" />
      <motion.div className="story-inner" style={{ opacity: inner, y: innerY }}>
        <SceneUI kind={feature.scene} active={active} />
      </motion.div>
    </motion.div>
  );
}

function Caption({ feature, index, step }: { feature: Feature; index: number; step: MotionValue<number> }) {
  const d = useTransform(step, (s) => index - s);
  // Only the caption of the scene in front is there: it fades in as its scene arrives and out as it leaves.
  const opacity = useTransform(d, (v) => clamp(1 - (Math.abs(v) - 0.12) / 0.3, 0, 1));
  const y = useTransform(d, (v) => `${clamp(v, -1, 1) * 40}px`);
  return (
    <motion.div className="story-caption" data-side={index % 2 ? "right" : "left"} style={{ opacity, y }}>
      <h2 className="story-title">{feature.title}</h2>
      <p className="story-text">{feature.text}</p>
    </motion.div>
  );
}

export function Story({ features }: { features: Feature[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const step = useTransform(scrollYProgress, (p) => toStep(p, features.length));

  if (reduce) {
    return (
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
    );
  }

  return (
    <section ref={ref} className="story" style={{ height: `${features.length * 110}vh` }} aria-label="Qué hace">
      <div className="story-pin">
        <div className="story-deck">
          {features.map((f, i) => (
            <Scene key={f.title} feature={f} index={i} step={step} />
          ))}
        </div>
        {features.map((f, i) => (
          <Caption key={f.title} feature={f} index={i} step={step} />
        ))}
      </div>
    </section>
  );
}
