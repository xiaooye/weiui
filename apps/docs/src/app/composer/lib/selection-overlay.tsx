"use client";
import { type RefObject, useLayoutEffect, useState } from "react";
import type { ComponentNode } from "./tree";

export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Measures bounding rects of every `[data-composer-id]` element inside a stage,
 * returning them keyed by composer node id and expressed in screen-space
 * pixels relative to the stage's top-left corner.
 *
 * Re-measures when the stage resizes (ResizeObserver), the window resizes
 * (viewport preset toggle), the tree changes identity, the stage's
 * transform scale changes (zoom toggle — since `transform: scale()` does
 * not fire the ResizeObserver), or child nodes / style / class attributes
 * inside the stage mutate (MutationObserver — so overlays never flash
 * with stale rects in the frame after a tree mutation).
 */
export function useComposerRects(
  stageRef: RefObject<HTMLDivElement | null>,
  tree: ComponentNode[],
  scale: number = 1,
): Map<string, Rect> {
  const [rects, setRects] = useState<Map<string, Rect>>(new Map());

  // biome-ignore lint/correctness/useExhaustiveDependencies: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const stageRect = stage.getBoundingClientRect();
      const next = new Map<string, Rect>();
      stage.querySelectorAll<HTMLElement>("[data-composer-id]").forEach((el) => {
        // Our wrapper uses `display: contents`, which has no box of its own;
        // the first rendered child carries the real layout rect.
        const target = (el.firstElementChild as HTMLElement | null) ?? el;
        const r = target.getBoundingClientRect();
        const id = el.dataset.composerId;
        if (!id) return;
        next.set(id, {
          top: r.top - stageRect.top,
          left: r.left - stageRect.left,
          width: r.width,
          height: r.height,
        });
      });
      setRects(next);
    };

    measure();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(stage);
    const mo = typeof MutationObserver !== "undefined" ? new MutationObserver(measure) : null;
    mo?.observe(stage, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class"],
    });
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stageRef, tree, scale]);

  return rects;
}

export interface SelectionOutlineProps {
  rect: Rect;
}

export function SelectionOutline({ rect }: SelectionOutlineProps) {
  return (
    <div
      className="wui-composer__selection-outline"
      style={{
        position: "absolute",
        insetBlockStart: rect.top,
        insetInlineStart: rect.left,
        inlineSize: rect.width,
        blockSize: rect.height,
        pointerEvents: "none",
      }}
      aria-hidden="true"
    />
  );
}
