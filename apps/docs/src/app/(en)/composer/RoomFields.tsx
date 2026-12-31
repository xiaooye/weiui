"use client";

import {
  type Command,
  catalog,
  type DesignNode,
  type Issue,
  type NodeField,
  type Value,
} from "@weiui/composer-engine";
import { ROOM_SIZES, type RoomSize } from "@weiui/core";
import { createPresenceMotion, readMotionMode } from "@weiui/core/motion-dom";
import { AT_PROPS, type GenMotion, MOTION_WORDS } from "@weiui/genui";
import { Button, Input, SelectItem, Switch } from "@weiui/react";
import { useEffect, useRef, useState } from "react";
import type { ComposerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { Choice } from "./Choice";

type Commit = (commands: readonly Command[], verb?: string) => Issue | undefined;

/** The sizes of a room, smallest first. */
export const SIZES = Object.keys(ROOM_SIZES) as RoomSize[];
/** The width the canvas takes for the props that hold in every room: narrower than `xs`. */
export const BASE_WIDTH = 390;
const UNSET = "\u0000unset";

/** A node's own fields that may differ by the size of the room. */
export const sizedFields = (node: DesignNode) => {
  const names = Object.hasOwn(AT_PROPS, node.component) ? (AT_PROPS[node.component] ?? []) : [];
  return catalog[node.component].fields.filter((field) => names.includes(field.key));
};

/** The node's `at` with one prop set at `size`, or taken out; a size with nothing left goes. */
export function atCommand(
  node: DesignNode,
  size: RoomSize,
  key: string,
  value: Value | undefined,
): Command {
  const own: Record<string, unknown> = { ...node.at?.[size] };
  if (value === undefined) delete own[key];
  else own[key] = value;
  const at: Record<string, unknown> = { ...node.at };
  if (Object.keys(own).length) at[size] = own;
  else delete at[size];
  return { type: "field", id: node.id, field: "at", value: Object.keys(at).length ? at : null };
}

/** What a prop is at `size` when the size does not say: from the next smaller one that does. */
export function inheritedAt(node: DesignNode, size: RoomSize, key: string): Value | undefined {
  for (const below of SIZES.slice(0, SIZES.indexOf(size)).reverse()) {
    const value = node.at?.[below]?.[key];
    if (value !== undefined) return value as Value;
  }
  return node.props?.[key];
}

function FieldIssue({ id, issue }: { id: string; issue: Issue }) {
  return (
    <p id={id} className="wc-issue" role="alert">
      <span aria-hidden="true">⚠ </span>
      <span>
        <strong>{issue.message}</strong> {issue.hint}
      </span>
    </p>
  );
}

/** The switch over the canvas: which size the canvas is, and what an edit counts from. */
export function SizeSwitch({
  size,
  node,
  t,
  onSize,
}: {
  size: RoomSize | undefined;
  /** The node selected: a size at which it overrides something has a mark. */
  node: DesignNode | undefined;
  t: ComposerMessages;
  onSize(size: RoomSize | undefined): void;
}) {
  const r = t.rooms;
  return (
    <fieldset className="wc-choices" data-sizes="">
      <legend className="wc-label">{r.size}</legend>
      <div className="wc-row">
        {[undefined, ...SIZES].map((each) => {
          const count = each ? Object.keys(node?.at?.[each] ?? {}).length : 0;
          const name = each
            ? format(r.sizeFrom, { size: each, width: ROOM_SIZES[each] })
            : r.baseLong;
          return (
            <Button
              key={each ?? "base"}
              size="sm"
              variant={each === size ? "soft" : "ghost"}
              aria-pressed={each === size}
              aria-label={count ? `${name}, ${format(r.overrides, { count })}` : name}
              data-size-choice={each ?? "base"}
              dot={count > 0}
              onClick={() => onSize(each)}
            >
              {each ?? r.base}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** `show`: from which size, and below which, the node is on the page. */
export function ShowFields({
  node,
  t,
  commit,
}: {
  node: DesignNode;
  t: ComposerMessages;
  commit: Commit;
}) {
  const r = t.rooms;
  const [issue, setIssue] = useState<Issue>();
  const write = (side: "from" | "until", raw: string) => {
    const show: Record<string, unknown> = { ...node.show };
    if (raw === UNSET) delete show[side];
    else show[side] = raw;
    setIssue(
      commit(
        [
          {
            type: "field",
            id: node.id,
            field: "show",
            value: Object.keys(show).length ? show : null,
          },
        ],
        t.updated,
      ),
    );
  };
  return (
    <section className="wc-layout-fields" aria-labelledby="wc-show-title">
      <h3 id="wc-show-title" className="wc-layout-title">
        {r.show}
      </h3>
      <div className="wc-field" data-invalid={issue ? "" : undefined}>
        {(["from", "until"] as const).map((side) => (
          <Choice
            key={side}
            id={`wc-show-${side}`}
            label={r[side]}
            value={node.show?.[side] ?? UNSET}
            describedBy={issue ? "wc-show-error" : undefined}
            onValueChange={(raw) => write(side, raw)}
          >
            <SelectItem className="wui-select__item" value={UNSET}>
              {r.always}
            </SelectItem>
            {SIZES.map((size) => (
              <SelectItem className="wui-select__item" key={size} value={size}>
                {`${size} · ${ROOM_SIZES[size]} px`}
              </SelectItem>
            ))}
          </Choice>
        ))}
        {issue && <FieldIssue id="wc-show-error" issue={issue} />}
      </div>
    </section>
  );
}

const elementOf = (id: string) =>
  document.querySelector<HTMLElement>(`.wc-design [data-genui-node="${CSS.escape(id)}"]`);

/** Each child from the place of the next to its own: how an order that changes looks. */
function playShift(element: HTMLElement): (() => void) | undefined {
  const children = Array.from(element.children) as HTMLElement[];
  if (children.length < 2) return;
  const places = children.map(({ offsetLeft: x, offsetTop: y }) => ({ x, y }));
  const runs = children.flatMap((child, index) => {
    const from = places[(index + 1) % places.length];
    const to = places[index];
    if (!from || !to) return [];
    return child.animate(
      [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }],
      { duration: 200, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
  });
  return () => {
    for (const run of runs) run.cancel();
  };
}

/**
 * How the node comes, goes and moves, in Core's words. Each change plays on the canvas, as a page
 * would show it: not at all for a reader who asks for less motion, which is said.
 */
export function MotionFields({
  node,
  t,
  commit,
}: {
  node: DesignNode;
  t: ComposerMessages;
  commit: Commit;
}) {
  const m = t.motion;
  const motion: GenMotion = node.motion ?? {};
  const [issue, setIssue] = useState<{ key: string; issue: Issue }>();
  const [note, setNote] = useState("");
  const [stagger, setStagger] = useState("");
  const running = useRef<(() => void) | undefined>(undefined);
  const wanted = useRef(false);
  useEffect(() => () => running.current?.(), []);
  useEffect(
    () => setStagger(motion.stagger === undefined ? "" : String(motion.stagger)),
    [motion.stagger],
  );

  const play = () => {
    running.current?.();
    running.current = undefined;
    const element = elementOf(node.id);
    if (!element) return setNote(m.hidden);
    if (readMotionMode(element) !== "full") return setNote(m.reduced);
    setNote("");
    const stops: (() => void)[] = [];
    if (motion.shift) {
      const stop = playShift(element);
      if (stop) stops.push(stop);
    }
    const { preset, direction, speed, easing } = motion;
    if (preset || direction || speed || easing || motion.appear || !motion.shift) {
      const presence = createPresenceMotion(element, () => undefined);
      presence.update(true, {
        appear: true,
        ...(preset ? { preset } : {}),
        ...(direction ? { direction } : {}),
        ...(speed ? { speed } : {}),
        ...(easing ? { easing } : {}),
      });
      stops.push(() => presence.destroy());
    }
    running.current = () => {
      for (const stop of stops) stop();
    };
  };
  // Played once the canvas has drawn the change: it draws a new revision in an effect of its own.
  const written = JSON.stringify(node.motion ?? null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it plays what was just written, once
  useEffect(() => {
    if (!wanted.current || written === "null") return;
    wanted.current = false;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(play);
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [written]);

  const write = (key: keyof GenMotion, value: string | number | boolean | undefined) => {
    const next: Record<string, unknown> = { ...node.motion };
    if (value === undefined || value === false) delete next[key];
    else next[key] = value;
    const field: NodeField = "motion";
    wanted.current = true;
    const refused = commit(
      [{ type: "field", id: node.id, field, value: Object.keys(next).length ? next : null }],
      t.updated,
    );
    if (refused) wanted.current = false;
    setIssue(refused ? { key, issue: refused } : undefined);
  };
  const errorOf = (key: string) => (issue?.key === key ? `wc-motion-${key}-error` : undefined);
  const refusal = (key: string) =>
    issue?.key === key && <FieldIssue id={`wc-motion-${key}-error`} issue={issue.issue} />;
  const writeStagger = () => {
    const text = stagger.trim();
    const value = text === "" ? undefined : Number(text);
    if (value !== motion.stagger) write("stagger", value);
  };
  return (
    <section className="wc-layout-fields" aria-labelledby="wc-motion-title">
      <h3 id="wc-motion-title" className="wc-layout-title">
        {m.title}
      </h3>
      <p className="wc-help">{m.hint}</p>
      {(Object.keys(MOTION_WORDS) as (keyof typeof MOTION_WORDS)[]).map((key) => (
        <div key={key} className="wc-field" data-invalid={errorOf(key) ? "" : undefined}>
          <Choice
            id={`wc-motion-${key}`}
            label={m[key]}
            value={motion[key] ?? UNSET}
            describedBy={errorOf(key)}
            onValueChange={(raw) => write(key, raw === UNSET ? undefined : raw)}
          >
            <SelectItem className="wui-select__item" value={UNSET}>
              {t.unset}
            </SelectItem>
            {MOTION_WORDS[key].map((word) => (
              <SelectItem className="wui-select__item" key={word} value={word}>
                {(m.words as Readonly<Record<string, string>>)[word] ?? word}
              </SelectItem>
            ))}
          </Choice>
          {refusal(key)}
        </div>
      ))}
      {(["appear", "shift"] as const).map((key) => (
        <div key={key} className="wc-field" data-invalid={errorOf(key) ? "" : undefined}>
          <Switch
            id={`wc-motion-${key}`}
            label={m[key]}
            checked={motion[key] === true}
            aria-describedby={errorOf(key)}
            onCheckedChange={(on) => write(key, on)}
          />
          {refusal(key)}
        </div>
      ))}
      <div className="wc-field" data-invalid={errorOf("stagger") ? "" : undefined}>
        <label htmlFor="wc-motion-stagger" className="wc-label">
          {m.stagger}
        </label>
        <Input
          id="wc-motion-stagger"
          type="number"
          inputMode="numeric"
          min={0}
          max={80}
          value={stagger}
          onValueChange={setStagger}
          onBlur={writeStagger}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            writeStagger();
          }}
          invalid={!!errorOf("stagger")}
          aria-describedby={errorOf("stagger")}
        />
        {refusal("stagger")}
      </div>
      <div className="wc-row">
        <Button variant="outline" onClick={play}>
          {m.play}
        </Button>
        {node.motion && (
          <Button
            variant="ghost"
            onClick={() =>
              commit([{ type: "field", id: node.id, field: "motion", value: null }], t.updated)
            }
          >
            {m.clear}
          </Button>
        )}
      </div>
      <p className="wc-help" role="status">
        {note}
      </p>
    </section>
  );
}
