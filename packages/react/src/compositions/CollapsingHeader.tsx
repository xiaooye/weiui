"use client";

import { movedBy } from "@weiui/core";
import {
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Grid } from "../components/Grid";
import { Stack } from "../components/Stack";
import { cn } from "../utils/cn";

export interface CollapsingHeaderHandle {
  /** Brings the row out at once for focus and screen readers, and slides it into view. */
  reveal: () => void;
}

export interface CollapsingHeaderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "style"> {
  /** The row that steps aside while one reads on. Without it only the children are there. */
  header?: ReactNode;
  /** The ScrollArea that decides, where the children hold more than one. Default: the first. */
  scroller?: RefObject<HTMLElement | null>;
  /** Another key brings the row out: another list, another layout. */
  resetKey?: string;
  /** Called as the row goes and comes. Nothing is rendered for it here. */
  onCollapsedChange?: (collapsed: boolean) => void;
  handleRef?: Ref<CollapsingHeaderHandle>;
  /** What scrolls below the row: a ScrollArea that fills its place. */
  children?: ReactNode;
}

/** How far one reads on, or back, before the row goes, or comes, in pixels. */
const ON = 30;
const BACK = 12;
const AREA = ".wui-scroll-area--fill > .wui-scroll-area__viewport";
const HEADINGS = ".wui-virtual-list__item[data-heading] > .wui-virtual-list__row";

type Told = Pick<CollapsingHeaderProps, "scroller" | "onCollapsedChange">;

/**
 * How tall the last row was, and how wide the scroll bar beside it. The next one is rendered with it:
 * told only once it is on the page, all of its list would have its styles worked out twice.
 */
let last: { size: number; edge: number } | undefined;
const styleOf = ({ size, edge }: NonNullable<typeof last>) => ({
  "--wui-collapsing-header-size": `${size}px`,
  "--wui-collapsing-header-edge": `${edge}px`,
});

/** Has the transition of `element` begin with it `y` lower than where it belongs. */
function slideFrom(element: HTMLElement, y: number) {
  const { style } = element;
  style.transition = "none";
  style.translate = `0 ${y}px`;
  void getComputedStyle(element).translate;
  style.transition = "";
  style.translate = "";
}

/**
 * The row lies over the start of the ScrollArea, which keeps that much room at its top for good
 * (`--wui-scroll-inset-start`). So the row can go and come by a transform alone: neither the size of
 * the view nor what is in it changes. All of it is written to the page directly, without a render.
 */
function createHeader(told: () => Told) {
  let root: HTMLElement | undefined;
  let bar: HTMLElement | undefined;
  let body: HTMLElement | undefined;
  let view: HTMLElement | undefined;
  let sizes: ResizeObserver | undefined;
  let size = 0;
  let width = 0;
  let over = false;
  let collapsed = false;
  let moving = false;
  /** The farthest the reader has come in the present direction, without what the page moved. */
  let turn: number | undefined;
  let run = 0;

  const find = () =>
    told().scroller?.current ?? body?.querySelector<HTMLElement>(AREA) ?? undefined;
  const move = (on: boolean) => {
    moving = on;
    root?.toggleAttribute("data-moving", on);
  };
  /** Clips the row under what stands over it, only while it moves: at rest a focus ring is whole. */
  const settle = () => {
    const mine = ++run;
    const slides = bar?.getAnimations() ?? [];
    move(slides.length > 0);
    void Promise.allSettled(slides.map((one) => one.finished)).then(() => {
      if (mine === run) move(false);
    });
  };
  const set = (next: boolean) => {
    if (!root || collapsed === next) return;
    collapsed = next;
    // Headings that stay at the top of the view go along with the edge of the row.
    const rows = Array.from(view?.querySelectorAll<HTMLElement>(HEADINGS) ?? []);
    const tops = rows.map((row) => row.getBoundingClientRect().top);
    if (bar) bar.inert = next;
    root.toggleAttribute("data-collapsed", next);
    for (const { style } of rows) {
      style.transition = "none";
      style.translate = "none";
    }
    const moves = rows.map((row, at) => (tops[at] ?? 0) - row.getBoundingClientRect().top);
    rows.forEach((row, at) => {
      slideFrom(row, moves[at] ?? 0);
    });
    settle();
    told().onCollapsedChange?.(next);
  };
  /** At the top of the list the row is never behind it: there would be nothing in between. */
  const near = () => {
    if (!moving || collapsed || !view || !bar || view.scrollTop >= size) return;
    const top = Math.max(0, view.scrollTop);
    const { translate, opacity } = getComputedStyle(bar);
    if (opacity === "1" && Number.parseFloat(translate.split(" ")[1] ?? "0") >= -top - 0.5) return;
    // The transition goes on from here.
    slideFrom(bar, -top);
    settle();
  };
  const reveal = () => {
    turn = undefined;
    set(false);
    near();
  };

  /** Over another list it is out at once: that one begins at its top, maybe. */
  const reset = () => {
    const was = collapsed;
    reveal();
    if (!was || !bar) return;
    slideFrom(bar, 0);
    settle();
  };

  const measure = () => {
    if (!root || !bar || !body) return;
    const now = find();
    if (now !== view) {
      for (const old of [view, view?.firstElementChild]) if (old) sizes?.unobserve(old);
      view = now;
      for (const one of [now, now?.firstElementChild]) if (one) sizes?.observe(one);
      turn = undefined;
    }
    // Hidden: nothing is worked out.
    if (!root.clientHeight) return;
    // Something of the page's own above the list would lie under the row: that one stays in its place.
    over =
      !!now?.clientHeight && now.getBoundingClientRect().top - body.getBoundingClientRect().top < 1;
    const room = now?.clientWidth ?? 0;
    // Other line breaks, and the list goes back to its place: that is not reading.
    if (room !== width) turn = undefined;
    width = room;
    size = bar.offsetHeight;
    // The scroll bar stays in sight, whole, beside the row.
    const edge = over && now ? now.offsetWidth - room : 0;
    root.toggleAttribute("data-over", over);
    if (over) last = { size, edge };
    for (const [name, value] of Object.entries(styleOf({ size, edge })))
      root.style.setProperty(name, value);
    if (!over) reveal();
  };
  /** The page may have put another ScrollArea in the place of the first. */
  const look = () => {
    if (bar && find() !== view) measure();
  };
  const scrolled = (event: Event) => {
    look();
    if (event.target !== view || !view || !bar || !over || !size) return;
    const top = Math.max(0, view.scrollTop);
    const at = top - movedBy(view);
    if (top < size) {
      turn = at;
      set(false);
      near();
      return;
    }
    turn ??= at;
    if (!collapsed) {
      turn = Math.min(turn, at);
      if (at <= turn + ON || top <= size * 2) return;
      // Neither what the keyboard is at nor what has something open goes away.
      if (bar.querySelector(':focus-visible, [aria-expanded="true"]')) return;
    } else {
      turn = Math.max(turn, at);
      if (at >= turn - BACK) return;
      // Past its end a view only springs back.
      turn = Math.min(turn, view.scrollHeight - view.clientHeight - movedBy(view));
      if (at >= turn - BACK) return;
    }
    turn = at;
    set(!collapsed);
  };

  return {
    look,
    reset,
    reveal,
    observe: (row: HTMLElement | null) => {
      const element = row?.parentElement;
      if (!row || !element) return;
      // Shown again, or rendered as the last one was: the observer below tells of it before the paint.
      const known = root === element || element.hasAttribute("data-over");
      root = element;
      bar = row;
      bar.inert = collapsed;
      body = row.nextElementSibling as HTMLElement;
      sizes = new ResizeObserver((all) => {
        // What scrolls became another list, which may begin at its top.
        if (all.some(({ target }) => target.parentElement !== view)) measure();
        near();
      });
      sizes.observe(row);
      sizes.observe(body);
      if (!known) measure();
      element.addEventListener("scroll", scrolled, { capture: true, passive: true });
      return () => {
        element.removeEventListener("scroll", scrolled, { capture: true });
        sizes?.disconnect();
        run += 1;
        move(false);
        // It may only be hidden with its page: then it comes back as it was.
        bar = body = view = sizes = undefined;
      };
    },
  };
}

/** Its effect runs before those of what stands after it: the list is laid out once, with its room. */
function Bar({
  controller,
  children,
}: {
  controller: ReturnType<typeof createHeader>;
  children: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => controller.observe(row.current), [controller]);
  return (
    <div ref={row} className="wui-collapsing-header__bar">
      {children}
    </div>
  );
}

/**
 * A row over a list that slides away under what stands above it as one reads on, and comes back as
 * one turns round. The list keeps its size and its place. At the top of the list the row is always
 * there, moving with it. While it is away nothing in it takes focus; `reveal` brings it back.
 */
export function CollapsingHeader({
  header,
  scroller,
  resetKey,
  onCollapsedChange,
  handleRef,
  className,
  children,
  ...rest
}: CollapsingHeaderProps) {
  const told = useRef<Told>({ scroller, onCollapsedChange });
  const [controller] = useState(() => createHeader(() => told.current));
  const present = header != null && header !== false;
  const [first] = useState(() => (present ? last : undefined));
  useLayoutEffect(() => {
    told.current = { scroller, onCollapsedChange };
    if (present) controller.look();
    else controller.reveal();
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: another key is what it is for.
  useLayoutEffect(() => controller.reset(), [controller, resetKey]);
  useImperativeHandle(handleRef, () => ({ reveal: controller.reveal }), [controller]);
  return (
    <Grid
      {...rest}
      className={cn("wui-collapsing-header", className)}
      data-over={first && ""}
      style={first && (styleOf(first) as CSSProperties)}
    >
      {present && <Bar controller={controller}>{header}</Bar>}
      <Stack className="wui-collapsing-header__content">{children}</Stack>
    </Grid>
  );
}
