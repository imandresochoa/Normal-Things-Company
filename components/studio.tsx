"use client";

import { useEffect, useRef, useState } from "react";
import { Engine } from "@/lib/engine";
import { PROJECTS } from "@/lib/projects";

export function Studio() {
  const glRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [project, setProject] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let engine: Engine;
    try {
      engine = new Engine(glRef.current!, hudRef.current!, { onProject: setProject });
    } catch (err) {
      console.error(err);
      queueMicrotask(() => setFailed(true));
      return;
    }
    engineRef.current = engine;

    // The HUD keeps out of the page's own text (wordmark and readouts).
    const measure = () => {
      const pad = 14;
      const rects = Array.from(stageRef.current?.querySelectorAll(".mark, .readout") ?? []).map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        return { x0: r.left - pad, y0: r.top - pad, x1: r.right + pad, y1: r.bottom + pad };
      });
      engine.setAvoid(rects);
    };
    measure();
    document.fonts?.ready.then(measure);
    const observer = new MutationObserver(measure);
    observer.observe(stageRef.current!, { characterData: true, childList: true, subtree: true });

    // Wheel: one step per gesture. Trackpad inertia keeps firing events
    // after the fingers lift, so a new step needs a pause or a clear push.
    let lastWheel = 0, lastMag = 0, armed = true;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const mag = Math.abs(e.deltaY);
      if (e.timeStamp - lastWheel > 160 || (!engine.busy && mag > 30 && mag > lastMag * 1.6)) armed = true;
      lastWheel = e.timeStamp;
      lastMag = mag;
      if (armed && mag > 4 && engine.step(e.deltaY > 0 ? 1 : -1)) armed = false;
    };
    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0].clientY; };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - e.touches[0].clientY;
      if (Math.abs(dy) > 44 && engine.step(dy > 0 ? 1 : -1)) touchY = null;
    };
    const onMove = (e: PointerEvent) =>
      engine.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "m") engine.nextMode();
      else if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); engine.step(1); }
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); engine.step(-1); }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("resize", engine.resize);
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", engine.resize);
      window.removeEventListener("resize", measure);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  return (
    <main>
      <div ref={stageRef} className="stage" onClick={() => engineRef.current?.nextMode()}>
        <canvas ref={glRef} className="layer" aria-hidden />
        <canvas ref={hudRef} className="layer" aria-hidden />
        <h1 className="mark">Normal Things Co.</h1>
        <p className="readout left">{failed ? "webgl2.missing()" : PROJECTS[project].name}</p>
        <p className="readout right">
          {String(project + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")}
        </p>
      </div>
    </main>
  );
}
