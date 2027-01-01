/*
 * A shelf: covers of one shape in as many columns as fit, in sections that fold. The host names the
 * entries by their IDs and draws each; which of them are on the page is a virtual list's to say
 * (`virtual-list.ts`).
 */
import { semanticPart, type WeiDOMProps } from "../dom";
import { formatFor, type WeiFormat } from "../i18n";
import { createStore } from "../store";
import type { ScrollAreaController } from "./scroll-area";
import { baseController, type Controller, type Live, live, updateStore } from "./shared";
import {
  createVirtualListController,
  type ScrollToRowOptions,
  type VirtualItem,
} from "./virtual-list";

/** Entries that stand together. */
export interface ShelfSection {
  id: string;
  /** Its heading. The first section can do without one. */
  title?: string;
  /** The entries, by their IDs, in their order. */
  items: readonly string[];
  /** Whether a press on its heading folds it. */
  collapsible?: boolean;
  /** Whether it is folded until the reader opens it. */
  folded?: boolean;
}
/** A row of the list: a heading, or one entry. */
export interface ShelfRow extends VirtualItem {
  section: ShelfSection;
  /** The entry's ID; none of a heading. */
  id: string | undefined;
}
type Row = Pick<ShelfRow, "section" | "id">;

export interface ShelfState {
  revision: number;
  folds: Readonly<Record<string, boolean>>;
}
export interface ShelfOptions {
  sections: Live<readonly ShelfSection[]>;
  /** What is folded (`true`) or opened at first, by the section's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  folds?: () => Readonly<Record<string, boolean>> | undefined;
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  /** The least an entry is wide, in pixels: there are as many side by side as fit. @default 150 */
  minItemWidth?: Live<number | undefined>;
  /** The most side by side. */
  maxLanes?: Live<number | undefined>;
  /** How many side by side, whatever the width. */
  lanes?: Live<number | undefined>;
  /** The room between two entries, in pixels. @default 16 */
  gap?: Live<number | undefined>;
  /** How tall an entry is at a width, until one has been on the page. @default a cover of 2 by 3 and two lines */
  estimateSize?: (width: number) => number;
  overscan?: Live<number | undefined>;
  /**
   * The entry the reader is at, by its ID: its section is open, and the shelf opens with it in the
   * middle of the view.
   */
  current?: Live<string | undefined>;
  label?: Live<string | undefined>;
  /** The language its numbers are written in. */
  locale?: Live<string | undefined>;
  onReachEnd?: () => void;
  area?: Live<ScrollAreaController | undefined>;
  direction?: (element: unknown) => "ltr" | "rtl";
}
export interface ShelfController extends Controller<ShelfState> {
  observe(list: unknown): () => void;
  getRevision(): number;
  rendered(): void;
  getRows(): readonly ShelfRow[];
  /** The entry of a row, by its ID. */
  getId(row: ShelfRow): string;
  isFolded(section: ShelfSection): boolean;
  /** How many entries a section has, written in the language of the page. */
  getCount(section: ShelfSection): string;
  /** Opens the section an entry is in, and brings it into view. */
  scrollToKey(id: string, options?: ScrollToRowOptions): void;
  getRootProps(): WeiDOMProps;
  getItemProps(row: ShelfRow): WeiDOMProps;
  getRowProps(): WeiDOMProps;
  /** The button in the heading of a section that folds. */
  getTriggerProps(section: ShelfSection): WeiDOMProps;
}

const COMPONENT = "shelf";
const HEADING = 52;
const coverSize = (width: number) => width * 1.5 + 60;

export function createShelfController(options: ShelfOptions): ShelfController {
  const store = createStore<ShelfState>({ revision: 0, folds: options.defaultFolds ?? {} });
  const getFolds = () => options.folds?.() ?? store.getState().folds;
  const isCurrent = ({ items }: ShelfSection) => {
    const current = live(options.current);
    return current !== undefined && items.includes(current);
  };
  const isFolded = (section: ShelfSection) =>
    section.collapsible === true &&
    (getFolds()[section.id] ?? (section.folded === true && !isCurrent(section)));
  let made: { of: readonly unknown[]; rows: readonly Row[] } | undefined;
  const work = () => {
    const sections = live(options.sections) ?? [];
    const of = [sections, getFolds(), live(options.current)];
    if (made?.of.every((each, at) => each === of[at])) return made.rows;
    const rows: Row[] = [];
    for (const section of sections) {
      if (section.title !== undefined) rows.push({ section, id: undefined });
      if (!isFolded(section)) for (const id of section.items) rows.push({ section, id });
    }
    made = { of, rows };
    return rows;
  };
  const list = createVirtualListController({
    count: () => work().length,
    getKey: (index) => {
      const row = work()[index];
      return row?.id ?? `section ${row?.section.id}`;
    },
    isHeading: (index) => work()[index]?.id === undefined,
    estimateSize: (index, width) =>
      work()[index]?.id === undefined ? HEADING : (options.estimateSize ?? coverSize)(width),
    lanes: () => live(options.lanes),
    minLaneWidth: () => live(options.minItemWidth) ?? 150,
    maxLanes: () => live(options.maxLanes),
    gap: () => live(options.gap) ?? 16,
    overscan: () => live(options.overscan) ?? 1,
    label: () => live(options.label),
    area: () => live(options.area),
    direction: options.direction,
    onReachEnd: () => options.onReachEnd?.(),
  });
  list.subscribe(() => updateStore(store, { revision: list.getState().revision }));
  const setFolded = (id: string, folded: boolean) => {
    const folds = { ...getFolds(), [id]: folded };
    if (options.folds?.() === undefined) updateStore(store, { folds });
    options.onFoldsChange?.(folds);
  };
  const format = (): WeiFormat => formatFor(live(options.locale) || "en-US");
  const own = (name: string, props: WeiDOMProps): WeiDOMProps => ({
    ...props,
    attributes: { ...props.attributes, ...semanticPart(COMPONENT, name) },
  });
  return {
    ...baseController(store),
    observe: (element) => {
      const leave = list.observe(element);
      const current = live(options.current);
      if (current !== undefined && work().some(({ id }) => id === current))
        list.scrollToKey(current, { align: "center" });
      return leave;
    },
    getRevision: list.getRevision,
    rendered: list.rendered,
    getRows: () =>
      list.getItems().flatMap((item) => {
        const row = work()[item.index];
        return row ? [{ ...item, ...row }] : [];
      }),
    getId: ({ id }) => id ?? "",
    isFolded,
    getCount: ({ items }) => format().number(items.length),
    scrollToKey: (id, how) => {
      const section = (live(options.sections) ?? []).find(({ items }) => items.includes(id));
      if (!section) return;
      if (isFolded(section)) setFolded(section.id, false);
      list.scrollToKey(id, how);
    },
    getRootProps: () => own("root", list.getRootProps()),
    getItemProps: (row) => own("item", list.getItemProps(row)),
    getRowProps: () => own("row", list.getRowProps()),
    getTriggerProps: (section) => ({
      attributes: {
        ...semanticPart(COMPONENT, "trigger"),
        type: "button",
        "aria-expanded": !isFolded(section),
      },
      listeners: { click: () => setFolded(section.id, !isFolded(section)) },
    }),
  };
}
