"use client";

import { MusgoScene } from "@/components/musgo/scenes";
import type { SceneKind } from "@/lib/products";

// The app shown inside each scene of a landing. Musgo is the only product with scenes so far;
// the next one adds its own folder next to components/musgo and a branch here.

export function SceneUI({ kind, active }: { kind: SceneKind; active: boolean }) {
  return (
    <div className="scene-ui" aria-hidden="true">
      <MusgoScene kind={kind} active={active} />
    </div>
  );
}
