/*
 * A long text to read, as pages or as one scroll. Each chapter is a document of its own, laid out
 * in columns by the browser: it knows every font, and which sign may not begin a line. A page is
 * one column of it, or two; to turn is to move the row of them, and renders nothing.
 *
 * Where the reader is, is a place in the text: a chapter, a block of it, and how many signs into
 * that. Whatever changes the pages, that place is on the one shown after it.
 */
import { partSelector, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createDrift } from "../drift";
import {
  type LocalizedOptions,
  localizedStrings,
  type PagedTextStrings,
  pagedTextStrings,
} from "../i18n";
import { targetIn } from "../press";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  isComposingKey,
  isShortcut,
  type Live,
  live,
  prevent,
  round,
  updateStore,
} from "./shared";

/** A paragraph, a heading, a picture of a chapter. */
export interface TextBlock {
  id: string;
  /** @default "text" */
  kind?: "text" | "heading" | "quote" | "picture" | "line";
  /** Its words; of a picture, what stands below it. */
  text?: string;
  /** Of a picture: its address, what it shows and its shape, width by height. */
  src?: string;
  alt?: string;
  ratio?: number;
}
/** A chapter: a document of its own, which can come later than its name. */
export interface TextChapter {
  id: string;
  title?: string;
  /** Its blocks; none as long as they are not there. */
  blocks?: readonly TextBlock[];
  /** Whether they could not be had: a button asks for them again. */
  failed?: boolean;
}
/** A place in the text: so many signs into a block. */
export interface TextPlace {
  chapter: string;
  block?: string;
  offset?: number;
}
/** A piece of one block. */
export interface TextSpan {
  chapter: string;
  block: string;
  from: number;
  to: number;
}
export type TextMarkColor = "yellow" | "green" | "blue" | "pink" | "line";
/** What a reader marked. */
export interface TextMark extends TextSpan {
  id: string;
  /** `line` draws one below the words. @default "yellow" */
  color?: TextMarkColor;
}
/** What is selected now. */
export interface TextSelection {
  text: string;
  /** The pieces of it, one of each block. */
  spans: readonly TextSpan[];
  /** Where it is in the reader, in pixels: the middle of its first line, and its last. */
  left: number;
  top: number;
  bottom: number;
}
/** How far the reader is. */
export interface TextProgress {
  chapter: string;
  /** The chapter's place among all, from 0. */
  index: number;
  /** The page of the chapter, from 0, and how many it has; none of a scroll. */
  page: number | undefined;
  pages: number | undefined;
  /** The share of the chapter that lies behind, 0 to 1, and the signs that are left of it. */
  share: number;
  left: number;
}
/** `page`: one at a time. `spread`: two side by side where there is room. `scroll`: no pages. */
export type PagedTextLayout = "page" | "spread" | "scroll";

export interface PagedTextState {
  /** The chapter the reader is in, by its place: those beside it are on the page as well. */
  chapter: number;
  selection: TextSelection | undefined;
}

export interface PagedTextOptions extends LocalizedOptions<PagedTextStrings> {
  /** All chapters, in their order. */
  chapters: Live<readonly TextChapter[]>;
  /** Where the reader begins. @default the first chapter */
  defaultPlace?: TextPlace;
  /** Called with the place as the reader comes to rest at another. */
  onPlaceChange?: (place: TextPlace) => void;
  /** Called along with it: how far that is. */
  onProgress?: (progress: TextProgress) => void;
  /** Called for a chapter that is near and has no `blocks` yet, once until it has. */
  onNeed?: (chapter: string) => void;
  /** A turn past the last page (1), or before the first (-1). */
  onPastEnd?: (way: 1 | -1) => void;
  /** @default "page" */
  layout?: Live<PagedTextLayout | undefined>;
  /** The size of its letters, in pixels. @default the page's */
  fontSize?: Live<number | undefined>;
  /** @default 1.75 */
  lineHeight?: Live<number | undefined>;
  fontFamily?: Live<string | undefined>;
  /** The most a line is long, in the width of a letter as wide as it is tall. @default 38 */
  measure?: Live<number | undefined>;
  /** The least room beside a page, in pixels. @default by the width */
  margin?: Live<number | undefined>;
  /** Whether a paragraph begins two letters in. `auto`: where it is Chinese. @default "auto" */
  indent?: Live<"auto" | "in" | "none" | undefined>;
  /** What a press at a side does: turn that way, or forward at both. @default "sides" */
  tapZones?: Live<"sides" | "forward" | "off" | undefined>;
  /** A press in the middle, or anywhere in a scroll. */
  onMiddle?: () => void;
  marks?: Live<readonly TextMark[] | undefined>;
  /** A press on what is marked, with the mark's ID. */
  onMarkPress?: (id: string) => void;
  /** What a search found, and which of it the reader is at. */
  hits?: Live<readonly TextSpan[] | undefined>;
  hit?: Live<number | undefined>;
  /**
   * Has the text go on by itself, at so many signs a minute: a scroll moves evenly, pages turn. It
   * waits while the reader touches it, selects words or has a menu open, and stops at the end.
   */
  pace?: Live<number | undefined>;
  /** The same in pixels a second, whatever the letters. */
  speed?: Live<number | undefined>;
  /** Has it wait for as long: while the reader's own settings are open. */
  paused?: Live<boolean | undefined>;
  /** What is read aloud now: the pages follow it, but for a while after the reader turned. */
  spoken?: Live<TextSpan | undefined>;
  label?: Live<string | undefined>;
}

export interface PagedTextController extends Controller<PagedTextState> {
  /** For a runtime to call with the root once that is on the page. Gives back the way to stop. */
  observe(root: unknown): () => void;
  /** Another value each time the text on the page, or how it is set, is another. */
  getRevision(): string;
  /** For a runtime to call then, before the paint. */
  rendered(): void;
  /** Another value each time it is to go on by itself otherwise. */
  getPacing(): string;
  setPacing(): void;
  /** Another value each time something else is marked, found or spoken. */
  getPainted(): string;
  paint(): void;
  /** The chapter the reader is in and those beside it. */
  getChapters(): readonly TextChapter[];
  /** What decides how a chapter is drawn, beside itself. */
  getDrawn(chapter: TextChapter): string;
  getLoadingText(): string;
  getSelection(): readonly TextSelection[];
  clearSelection(): void;
  isScroll(): boolean;
  turn(by: 1 | -1): void;
  /** Goes to a place. */
  goTo(place: TextPlace): void;
  /** Goes to a share of a chapter, 0 to 1. */
  goToShare(chapter: string, share: number): void;
  getPlace(): TextPlace | undefined;
  getProgress(): TextProgress | undefined;
  getRootProps(): WeiDOMProps;
  getStageProps(): WeiDOMProps;
  getTrackProps(): WeiDOMProps;
  getChapterProps(chapter: TextChapter): WeiDOMProps;
  getContentProps(chapter: TextChapter): WeiDOMProps;
  getLayerProps(): WeiDOMProps;
  getBlockProps(block: TextBlock): WeiDOMProps;
  getPictureProps(block: TextBlock): WeiDOMProps;
  getRetryProps(chapter: TextChapter): WeiDOMProps;
  getSelectionProps(selection: TextSelection): WeiDOMProps;
}

const COMPONENT = "paged-text";
const part = (name: string) => partSelector(COMPONENT, name);
const START = 8;
/** How long a page takes to turn, in milliseconds: the CSS has the same. */
const TURN = 300;
/** How long the pages leave a voice alone after the reader turned by hand. */
const BY_HAND = 4000;
/** Two pages stand side by side where each has room for so many letters. */
const SPREAD = 19;
const OWN = "a[href], button, input, select, textarea, audio, video, summary, [role=button]";
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const PRIORITY: Readonly<Record<string, number>> = { found: 2, current: 3, spoken: 4 };

/** What the browsers that have it call `Highlight`: ranges drawn without touching the text. */
interface Drawn {
  add(range: Range): unknown;
  delete(range: Range): unknown;
  priority: number;
}
interface HighlightView {
  Highlight?: new () => Drawn;
  CSS?: { highlights?: Map<string, Drawn> };
}

const signsOf = (block: TextBlock) => (block.kind === "picture" ? 0 : (block.text?.length ?? 0));

export function createPagedTextController(options: PagedTextOptions): PagedTextController {
  const text = localizedStrings(pagedTextStrings, options);
  const getAll = () => live(options.chapters) ?? [];
  const indexOf = (id: string) => getAll().findIndex((chapter) => chapter.id === id);
  const store = createStore<PagedTextState>({
    chapter: Math.max(0, options.defaultPlace ? indexOf(options.defaultPlace.chapter) : 0),
    selection: undefined,
  });
  const isScroll = () => live(options.layout) === "scroll";

  /** The chapter that is read: a turn to the next is there before the page has rendered it. */
  let at = store.getState().chapter;
  let page = 0;
  let place: TextPlace | undefined = options.defaultPlace;
  /** Where the reader is to be put once the chapter is there: a place, or the end of it. */
  let sent: "place" | "end" | undefined = "place";
  let along = 0;

  /* The page, once it is there. */
  let root: HTMLElement | undefined;
  const find = (name: string) => root?.querySelector<HTMLElement>(part(name)) ?? undefined;
  const elementOf = (index: number) => {
    const chapter = getAll()[index];
    return chapter
      ? (root?.querySelector<HTMLElement>(
          `${part("chapter")}[data-chapter="${CSS.escape(chapter.id)}"]`,
        ) ?? undefined)
      : undefined;
  };
  const contentOf = (index: number) =>
    elementOf(index)?.querySelector<HTMLElement>(part("content")) ?? undefined;
  const blocksOf = (content: Element) => [...content.querySelectorAll<HTMLElement>(part("block"))];
  const blockIn = (content: Element, id: string) =>
    content.querySelector<HTMLElement>(`${part("block")}[data-block="${CSS.escape(id)}"]`) ??
    undefined;
  const isCalm = () =>
    root?.ownerDocument.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
    true;

  /** The node and the place in it that `offset` signs into a block are at. */
  const nodeAt = (block: Element, offset: number): { node: Text; at: number } | undefined => {
    const walker = block.ownerDocument.createTreeWalker(block, 4);
    let left = offset;
    let last: Text | undefined;
    for (
      let node = walker.nextNode() as Text | null;
      node;
      node = walker.nextNode() as Text | null
    ) {
      if (left < node.length) return { node, at: left };
      left -= node.length;
      last = node;
    }
    return last && { node: last, at: Math.max(0, last.length - 1) };
  };
  /** How many signs into its block a place in a node is. */
  const offsetIn = (block: Element, node: Node, inNode: number): number => {
    const walker = block.ownerDocument.createTreeWalker(block, 4);
    let sum = 0;
    for (let each = walker.nextNode(); each; each = walker.nextNode()) {
      if (each === node) return sum + inNode;
      sum += (each as Text).length;
    }
    return sum;
  };
  const rangeOf = (block: Element, from: number, to: number): Range | undefined => {
    const start = nodeAt(block, from);
    const end = nodeAt(block, Math.max(from, to - 1));
    if (!start || !end) return undefined;
    const range = block.ownerDocument.createRange();
    range.setStart(start.node, start.at);
    range.setEnd(end.node, Math.min(end.node.length, end.at + 1));
    return range;
  };
  /** Where a sign of a block is on the page. */
  const boxAt = (block: HTMLElement, offset: number): DOMRect => {
    const range = rangeOf(block, offset, offset + 1);
    const boxes = range?.getClientRects?.();
    return boxes?.[0] ?? block.getClientRects()[0] ?? block.getBoundingClientRect();
  };

  /* Pages. */
  /** The view, and a column with the room beside it, in pixels. */
  let view = { width: 0, height: 0, columns: 1, step: 0 };
  /** Where each chapter that is there begins in the row of all pages, and how many it has. */
  const rows = new Map<number, { left: number; pages: number }>();
  const pagesOf = (index: number) => rows.get(index)?.pages ?? 1;
  const fit = () => {
    const box = find("stage");
    const content = contentOf(at) ?? find("content");
    if (!box || !content) return;
    const { clientWidth: width, clientHeight: height } = box;
    const em = Number.parseFloat(getComputedStyle(content).fontSize) || 16;
    const margin = live(options.margin) ?? clamp(width * 0.06, 16, 96);
    const spread = live(options.layout) === "spread" && width >= 2 * (SPREAD * em + 2 * margin);
    const columns = spread ? 2 : 1;
    const step = width / columns;
    // Whole letters: a line of Chinese then ends where the page does.
    const most = Math.min(live(options.measure) ?? 38, Math.floor((step - 2 * margin) / em));
    const column = Math.max(em * 4, most * em);
    view = { width, height, columns, step };
    box.style.setProperty("--wui-paged-text-column", `${round(column)}px`);
    box.style.setProperty("--wui-paged-text-gap", `${round(step - column)}px`);
    box.style.setProperty("--wui-paged-text-view", `${width}px`);
  };
  const count = (index: number) => {
    const content = contentOf(index);
    if (!content || view.step === 0) return 1;
    const gap = Number.parseFloat(
      find("stage")?.style.getPropertyValue("--wui-paged-text-gap") ?? "0",
    );
    const columns = Math.round((content.scrollWidth + gap) / view.step);
    return Math.max(1, Math.ceil(columns / view.columns));
  };
  /** Stands the chapters that are there beside each other. */
  const line = () => {
    rows.clear();
    for (const index of [at - 1, at, at + 1])
      if (elementOf(index)) rows.set(index, { left: 0, pages: count(index) });
    const before = rows.get(at - 1);
    const next = rows.get(at + 1);
    if (before) before.left = -before.pages;
    if (next) next.left = pagesOf(at);
    for (const [index, row] of rows) {
      const element = elementOf(index);
      if (element) element.style.transform = `translateX(${row.left * view.width}px)`;
    }
  };
  const draw = (glide = false) => {
    const track = find("track");
    if (!track) return;
    if (glide && !isCalm()) track.setAttribute("data-glide", "");
    else track.removeAttribute("data-glide");
    const left = ((rows.get(at)?.left ?? 0) + page) * view.width;
    track.style.transform = `translate3d(${round(along - left)}px, 0, 0)`;
  };
  /** The page of the chapter a place is on. */
  const pageOf = (to: TextPlace): number => {
    const content = contentOf(at);
    const block = to.block === undefined ? undefined : content && blockIn(content, to.block);
    if (!content || !block || view.width === 0) return 0;
    const start = content.getBoundingClientRect().left;
    const left = boxAt(block, to.offset ?? 0).left - start;
    return clamp(Math.floor((left + 1) / view.width), 0, pagesOf(at) - 1);
  };
  /** The first of `length` things for which `holds`, when it holds for all after one. */
  const firstWhere = (length: number, holds: (index: number) => boolean) => {
    let low = 0;
    let high = length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (holds(middle)) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  /** The first sign that is read from the edge of the view on: a few looks at the page. */
  const placeNow = (page_ = page): TextPlace | undefined => {
    const chapter = getAll()[at];
    const content = contentOf(at);
    if (!chapter || !content) return undefined;
    const blocks = blocksOf(content);
    if (blocks.length === 0) return { chapter: chapter.id };
    const edge = isScroll()
      ? (find("stage")?.getBoundingClientRect().top ?? 0) + 2
      : content.getBoundingClientRect().left + page_ * view.width - 1;
    const reaches = (box: DOMRect | undefined) =>
      box !== undefined && (isScroll() ? box.bottom > edge : box.left >= edge);
    const index = firstWhere(blocks.length, (each) => {
      const boxes = blocks[each]?.getClientRects();
      return reaches(boxes?.[boxes.length - 1]);
    });
    const block = blocks[Math.min(index, blocks.length - 1)];
    const id = block?.dataset.block;
    if (!block || id === undefined) return { chapter: chapter.id };
    const length = block.textContent?.length ?? 0;
    const offset =
      block.dataset.kind === "picture"
        ? 0
        : firstWhere(length, (each) => reaches(boxAt(block, each)));
    // At the very start of a chapter its name is seen as well.
    const first = page_ === 0 && index === 0 && offset === 0 && !isScroll();
    return first
      ? { chapter: chapter.id }
      : { chapter: chapter.id, block: id, offset: Math.min(offset, Math.max(0, length - 1)) };
  };

  /* Telling the owner. */
  const getProgress = (): TextProgress | undefined => {
    const chapter = getAll()[at];
    if (!chapter) return undefined;
    const blocks = chapter.blocks ?? [];
    const total = blocks.reduce((sum, block) => sum + signsOf(block), 0);
    let behind = 0;
    if (place?.chapter === chapter.id && place.block !== undefined)
      for (const block of blocks) {
        if (block.id === place.block) {
          behind += place.offset ?? 0;
          break;
        }
        behind += signsOf(block);
      }
    const pages = isScroll() ? undefined : pagesOf(at);
    const last = pages !== undefined && page === pages - 1;
    return {
      chapter: chapter.id,
      index: at,
      page: isScroll() ? undefined : page,
      pages,
      share: last && blocks.length > 0 ? 1 : total > 0 ? behind / total : 0,
      left: Math.max(0, total - behind),
    };
  };
  let told = "";
  const tell = () => {
    const progress = getProgress();
    if (!progress || !place) return;
    const news = JSON.stringify([place, progress]);
    if (news === told) return;
    told = news;
    options.onPlaceChange?.(place);
    options.onProgress?.(progress);
  };
  const asked = new Set<string>();
  const need = () => {
    for (const chapter of [getAll()[at], getAll()[at + 1], getAll()[at - 1]]) {
      if (!chapter) continue;
      if (chapter.blocks || chapter.failed) asked.delete(chapter.id);
      else if (!asked.has(chapter.id)) {
        asked.add(chapter.id);
        options.onNeed?.(chapter.id);
      }
    }
  };

  /* Coming to rest. */
  let resting: ReturnType<typeof setTimeout> | undefined;
  /** In a scroll: how far the line of the place is cut off at the top of the view, in pixels. */
  let lead = 0;
  const stand = () => {
    place = placeNow() ?? place;
    lead = 0;
    if (!isScroll() || !place) return;
    const content = contentOf(at);
    const block = place.block === undefined ? undefined : content && blockIn(content, place.block);
    const from = block ? boxAt(block, place.offset ?? 0) : elementOf(at)?.getBoundingClientRect();
    if (from) lead = (find("stage")?.getBoundingClientRect().top ?? 0) - from.top;
  };
  const settle = () => {
    clearTimeout(resting);
    resting = undefined;
    if (!root) return;
    stand();
    tell();
    // Only now the chapter after the next one is rendered: not while a page turns.
    if (store.getState().chapter !== at) updateStore(store, { chapter: at });
    need();
  };
  const settleSoon = () => {
    clearTimeout(resting);
    resting = setTimeout(settle, isCalm() ? 0 : TURN + 20);
  };
  /** Shows `place`, or what else the reader was sent to. */
  const put = () => {
    if (isScroll()) {
      const box = find("stage");
      const element = elementOf(at);
      const content = contentOf(at);
      if (!box || !element) return;
      const block =
        sent !== "end" && place?.block !== undefined && content
          ? blockIn(content, place.block)
          : undefined;
      const edge = box.getBoundingClientRect().top;
      if (sent === "end")
        box.scrollTop += element.getBoundingClientRect().bottom - edge - box.clientHeight;
      else
        box.scrollTop +=
          (block ? boxAt(block, place?.offset ?? 0).top : element.getBoundingClientRect().top) -
          edge +
          lead;
      return;
    }
    if (sent === "end") page = pagesOf(at) - 1;
    else page = place ? pageOf(place) : 0;
    along = 0;
    draw();
  };
  const relayout = () => {
    if (!root) return;
    const first = getAll()[at];
    if (!place && first) place = { chapter: first.id };
    if (isScroll()) {
      // Left from its pages.
      const track = find("track");
      if (track?.style.transform) track.style.transform = "";
      for (const index of [at - 1, at, at + 1]) {
        const element = elementOf(index);
        if (element?.style.transform) element.style.transform = "";
      }
    } else {
      fit();
      line();
    }
    // A scroll that moves by itself is taken up where it was.
    const far = drift.take();
    put();
    const box = far > 0 && isScroll() ? find("stage") : undefined;
    if (box) box.scrollTop += far;
    drift.update();
    const chapter = getAll()[at];
    if (sent === "end" && chapter?.blocks) place = placeNow() ?? place;
    if (chapter?.blocks) sent = undefined;
    tell();
  };

  let byHand = Number.NEGATIVE_INFINITY;
  const enter = (index: number, where: "place" | "end") => {
    clearTimeout(resting);
    lead = 0;
    at = index;
    page = 0;
    sent = where;
    if (store.getState().chapter === index) relayout();
    else updateStore(store, { chapter: index });
    need();
  };
  const goTo = (to: TextPlace) => {
    const index = indexOf(to.chapter);
    if (index < 0) return;
    place = to;
    lead = 0;
    // Near: the row of pages goes there. Another chapter is rendered first.
    if (index === at && root && store.getState().chapter === at && getAll()[at]?.blocks) {
      if (isScroll()) put();
      else {
        const next = pageOf(to);
        const near = Math.abs(next - page) === 1;
        page = next;
        along = 0;
        draw(near);
      }
      tell();
      return;
    }
    enter(index, "place");
  };
  const turn = (by: 1 | -1) => {
    clearSelection();
    if (isScroll()) {
      const box = find("stage");
      if (!box) return;
      const end =
        by > 0 ? box.scrollTop + box.clientHeight >= box.scrollHeight - 2 : box.scrollTop <= 1;
      if (end && !getAll()[at + by]) options.onPastEnd?.(by);
      else
        box.scrollBy({ top: by * box.clientHeight * 0.9, behavior: isCalm() ? "auto" : "smooth" });
      return;
    }
    const to = page + by;
    if (to >= 0 && to < pagesOf(at)) {
      page = to;
    } else if (!getAll()[at + by]) {
      along = 0;
      draw(true);
      options.onPastEnd?.(by);
      return;
    } else if (rows.has(at + by) && getAll()[at + by]?.blocks) {
      at += by;
      page = by > 0 ? 0 : pagesOf(at) - 1;
    } else {
      const chapter = getAll()[at + by];
      along = 0;
      if (chapter) place = { chapter: chapter.id };
      enter(at + by, by > 0 ? "place" : "end");
      return;
    }
    along = 0;
    draw(true);
    settleSoon();
  };

  /* A finger takes the page along. A mouse selects the words, as everywhere. */
  let finger: { id: number; x: number; y: number; from: number; drags?: boolean } | undefined;
  let speed = 0;
  let last = { x: 0, at: 0 };
  let dragged = false;
  const isSelecting = () => {
    const selection = root?.ownerDocument.getSelection();
    return !!selection && !selection.isCollapsed && root?.contains(selection.anchorNode) === true;
  };
  const onDown = (event: PointerEvent) => {
    dragged = false;
    byHand = Date.now();
    if (isScroll() || event.pointerType === "mouse" || !event.isPrimary || isSelecting()) return;
    // A page that still turns is held where it is.
    const track = find("track");
    const Matrix = root?.ownerDocument.defaultView?.DOMMatrixReadOnly;
    if (track?.hasAttribute("data-glide") && Matrix) {
      const now = new Matrix(getComputedStyle(track).transform).m41;
      along = now + ((rows.get(at)?.left ?? 0) + page) * view.width;
      if (Math.abs(along) < 1) along = 0;
      draw();
    }
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, from: along };
    last = { x: event.clientX, at: event.timeStamp };
    speed = 0;
  };
  const onMove = (event: PointerEvent) => {
    if (!finger || finger.id !== event.pointerId) return;
    const across = event.clientX - finger.x;
    if (!finger.drags) {
      const over = event.clientY - finger.y;
      if (Math.hypot(across, over) < START) return;
      if (Math.abs(across) <= Math.abs(over) || isSelecting()) {
        finger = undefined;
        return;
      }
      finger.drags = true;
      dragged = true;
      clearTimeout(resting);
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    }
    const time = Math.max(1, event.timeStamp - last.at);
    speed = ((event.clientX - last.x) / time) * 0.6 + speed * 0.4;
    last = { x: event.clientX, at: event.timeStamp };
    const by = across < 0 ? 1 : -1;
    const open = (page + by >= 0 && page + by < pagesOf(at)) || rows.has(at + by);
    along = finger.from + (open ? across : across / 3);
    draw();
  };
  const onUp = (event: PointerEvent) => {
    const held = finger;
    if (!held || held.id !== event.pointerId) return;
    finger = undefined;
    if (!held.drags) return;
    const flicked = Math.abs(speed) > 0.4 && speed * along > 0;
    if (event.type !== "pointercancel" && (Math.abs(along) > view.width * 0.2 || flicked))
      turn(along < 0 ? 1 : -1);
    else {
      along = 0;
      draw(true);
      settleSoon();
    }
  };
  /** One push of a wheel or of two fingers is one turn, however long it runs on. */
  let wheel = { at: Number.NEGATIVE_INFINITY, sum: 0, turned: false };
  const onWheel = (event: WheelEvent) => {
    byHand = Date.now();
    if (isScroll() || event.ctrlKey) return;
    event.preventDefault();
    const by = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (event.timeStamp - wheel.at > 180) wheel = { at: event.timeStamp, sum: 0, turned: false };
    wheel.at = event.timeStamp;
    if (wheel.turned) return;
    wheel.sum += by * (event.deltaMode === 0 ? 1 : 16);
    if (Math.abs(wheel.sum) < 12) return;
    wheel.turned = true;
    turn(wheel.sum > 0 ? 1 : -1);
  };

  /** The block and the sign at a point of the window. */
  const placeAt = (x: number, y: number): { block: string; offset: number } | undefined => {
    const document = root?.ownerDocument as
      | (Document & {
          caretPositionFromPoint?(
            x: number,
            y: number,
          ): { offsetNode: Node; offset: number } | null;
          caretRangeFromPoint?(x: number, y: number): Range | null;
        })
      | undefined;
    const caret = document?.caretPositionFromPoint?.(x, y);
    const range = caret ? undefined : document?.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode ?? range?.startContainer;
    const block = (
      node?.nodeType === 3 ? node.parentElement : (node as Element | undefined)
    )?.closest?.<HTMLElement>(part("block"));
    if (!node || !block?.dataset.block) return undefined;
    const inNode = caret?.offset ?? range?.startOffset ?? 0;
    return { block: block.dataset.block, offset: offsetIn(block, node, inNode) };
  };
  const onClick = (event: MouseEvent) => {
    if (dragged || isSelecting() || (event.target as Element).closest?.(OWN)) return;
    const box = find("stage")?.getBoundingClientRect();
    if (!box) return;
    if (options.onMarkPress) {
      const spot = placeAt(event.clientX, event.clientY);
      const chapter = getAll()[at]?.id;
      const mark = (live(options.marks) ?? []).find(
        (each) =>
          spot !== undefined &&
          each.chapter === chapter &&
          each.block === spot.block &&
          each.from <= spot.offset &&
          each.to > spot.offset,
      );
      if (mark) {
        options.onMarkPress(mark.id);
        return;
      }
    }
    const zones = live(options.tapZones) ?? "sides";
    const share = (event.clientX - box.left) / Math.max(1, box.width);
    if (!isScroll() && zones !== "off" && (share < 0.3 || share > 0.7))
      turn(share < 0.3 && zones === "sides" ? -1 : 1);
    else options.onMiddle?.();
  };

  /* A scroll: the chapter at its top is the one that is read. */
  const cross = () => {
    const box = find("stage");
    const element = elementOf(at);
    if (!box || !element || sent) return;
    const top = box.scrollTop;
    const from = element.offsetTop;
    const by = top < from - 1 ? -1 : top >= from + element.offsetHeight ? 1 : 0;
    if (by === 0 || !elementOf(at + by)) return;
    at += by;
    stand();
    updateStore(store, { chapter: at });
    need();
  };
  const onScroll = () => {
    if (drift.isMoving()) return;
    clearTimeout(resting);
    resting = setTimeout(settle, 140);
    cross();
  };

  /* Going on by itself. */
  const signsUpTo = (to: TextPlace | undefined) => {
    let sum = 0;
    for (const block of getAll()[at]?.blocks ?? []) {
      if (block.id === to?.block) return sum + (to?.offset ?? 0);
      sum += signsOf(block);
    }
    return to?.block === undefined ? 0 : sum;
  };
  /** Pixels a second: as fast as the letters of this chapter are read, whatever their size. */
  const getSpeed = () => {
    const speed = live(options.speed);
    if (speed) return Math.max(1, speed);
    const pace = live(options.pace);
    const signs = (getAll()[at]?.blocks ?? []).reduce((sum, block) => sum + signsOf(block), 0);
    if (!pace || !isScroll()) return undefined;
    const tall = elementOf(at)?.offsetHeight ?? 0;
    const height = find("stage")?.clientHeight ?? 0;
    if (tall === 0 || height === 0) return undefined;
    // A chapter of pictures says nothing of it.
    return clamp(((pace / 60) * tall) / Math.max(1, signs), 3, Math.max(3, height / 6));
  };
  const drift = createDrift({
    root: () => root,
    box: () => find("stage"),
    moved: () => find("track"),
    isPaused: () => live(options.paused) ?? false,
    getSpeed: () => (isScroll() && !isCalm() ? getSpeed() : undefined),
    getDelay: () => {
      const pace = live(options.pace);
      const speed = live(options.speed);
      if ((!pace && !speed) || (isScroll() && !isCalm())) return undefined;
      if (isScroll()) {
        const by = getSpeed();
        return by && ((find("stage")?.clientHeight ?? 600) * 0.9 * 1000) / by;
      }
      if (speed) return Math.max(2000, ((view.height * view.columns) / speed) * 1000);
      const end =
        page + 1 < pagesOf(at)
          ? signsUpTo(placeNow(page + 1))
          : signsUpTo({ chapter: "", block: "" });
      return Math.max(
        2000,
        (Math.max(0, end - signsUpTo(placeNow())) / Math.max(1, pace ?? 1)) * 60_000,
      );
    },
    step: () => {
      // One that is still on its way is not turned past.
      if (getAll()[at]?.blocks) turn(1);
    },
    begins: () => {
      cross();
      stand();
      tell();
    },
    isComing: () => {
      if (getAll()[at + 1]) return true;
      if (!isScroll()) return page + 1 < pagesOf(at);
      const box = find("stage");
      return isCalm() && !!box && box.scrollTop + box.clientHeight < box.scrollHeight - 2;
    },
    ended: () => options.onPastEnd?.(1),
  });

  /* What is selected. */
  const clearSelection = () => {
    if (store.getState().selection) updateStore(store, { selection: undefined });
  };
  let selecting: ReturnType<typeof setTimeout> | undefined;
  const lookAtSelection = () => {
    const selection = root?.ownerDocument.getSelection();
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : undefined;
    const words = selection?.toString().trim() ?? "";
    if (
      !root ||
      !range ||
      range.collapsed ||
      words === "" ||
      !root.contains(range.startContainer)
    ) {
      clearSelection();
      return;
    }
    const spans: TextSpan[] = [];
    for (const element of root.querySelectorAll<HTMLElement>(part("chapter")))
      for (const block of blocksOf(element)) {
        const chapter = element.dataset.chapter;
        const id = block.dataset.block;
        if (!chapter || !id || block.dataset.kind === "picture" || !range.intersectsNode(block))
          continue;
        const length = block.textContent?.length ?? 0;
        const from = block.contains(range.startContainer)
          ? offsetIn(block, range.startContainer, range.startOffset)
          : 0;
        const to = block.contains(range.endContainer)
          ? offsetIn(block, range.endContainer, range.endOffset)
          : length;
        if (to > from) spans.push({ chapter, block: id, from, to });
      }
    const box = root.getBoundingClientRect();
    const lines = [...range.getClientRects()].filter(
      ({ width, left, right }) => width > 0 && right > box.left && left < box.right,
    );
    const first = lines[0];
    const bottom = Math.max(...lines.map((each) => each.bottom));
    if (!first || spans.length === 0) return;
    updateStore(store, {
      selection: {
        text: words,
        spans,
        left: clamp(first.left + first.width / 2 - box.left, 0, box.width),
        top: first.top - box.top,
        bottom: bottom - box.top,
      },
    });
  };
  const onSelection = () => {
    clearTimeout(selecting);
    selecting = setTimeout(lookAtSelection, 160);
  };

  /* What is drawn on the words: by the browser where it can, else on a layer below them. */
  let drawn: { name: string; range: Range }[] = [];
  const registry = () => {
    const page = root?.ownerDocument.defaultView as (Window & HighlightView) | null | undefined;
    const highlights = page?.CSS?.highlights;
    return highlights && page.Highlight ? { highlights, Highlight: page.Highlight } : undefined;
  };
  const erase = () => {
    const held = registry();
    for (const { name, range } of drawn) held?.highlights.get(`wui-text-${name}`)?.delete(range);
    drawn = [];
  };
  const paint = () => {
    erase();
    if (!root) return;
    const spans: (TextSpan & { name: string })[] = [
      ...(live(options.marks) ?? []).map((mark) => ({ ...mark, name: mark.color ?? "yellow" })),
      ...(live(options.hits) ?? []).map((hit, index) => ({
        ...hit,
        name: index === live(options.hit) ? "current" : "found",
      })),
    ];
    const spoken = live(options.spoken);
    if (spoken) spans.push({ ...spoken, name: "spoken" });
    const held = registry();
    for (const element of root.querySelectorAll<HTMLElement>(part("chapter"))) {
      const layer = element.querySelector<HTMLElement>(part("layer"));
      const box = layer?.getBoundingClientRect();
      const pieces: HTMLElement[] = [];
      for (const span of spans) {
        if (span.chapter !== element.dataset.chapter) continue;
        const block = blockIn(element, span.block);
        const range = block && rangeOf(block, span.from, span.to);
        if (!range) continue;
        if (held) {
          const name = `wui-text-${span.name}`;
          let highlight = held.highlights.get(name);
          if (!highlight) {
            highlight = new held.Highlight();
            highlight.priority = PRIORITY[span.name] ?? 1;
            held.highlights.set(name, highlight);
          }
          highlight.add(range);
          drawn.push({ name: span.name, range });
        } else if (layer && box)
          for (const rect of range.getClientRects()) {
            const piece = layer.ownerDocument.createElement("span");
            piece.dataset.color = span.name;
            piece.style.cssText = `left:${rect.left - box.left}px;top:${rect.top - box.top}px;width:${rect.width}px;height:${rect.height}px`;
            pieces.push(piece);
          }
      }
      layer?.replaceChildren(...pieces);
    }
    follow(spoken);
  };
  let heard: TextSpan | undefined;
  /** Goes along with a voice, but where the reader just turned by hand. */
  const follow = (spoken: TextSpan | undefined) => {
    const before = heard;
    heard = spoken;
    if (!spoken || spoken === before || Date.now() - byHand < BY_HAND) return;
    const to = { chapter: spoken.chapter, block: spoken.block, offset: spoken.from };
    if (indexOf(spoken.chapter) !== at) {
      goTo(to);
      return;
    }
    const content = contentOf(at);
    const block = content && blockIn(content, spoken.block);
    if (!block) return;
    if (!isScroll()) {
      if (pageOf(to) !== page) goTo(to);
      return;
    }
    const box = find("stage");
    const line = boxAt(block, spoken.from);
    const seen = box?.getBoundingClientRect();
    if (box && seen && (line.top < seen.top || line.bottom > seen.top + seen.height * 0.72))
      box.scrollBy({
        top: line.top - seen.top - seen.height * 0.3,
        behavior: isCalm() ? "auto" : "smooth",
      });
  };

  /** A number for each object, for as long as it is there: another chapter is another text. */
  const names = new WeakMap<object, number>();
  let named = 0;
  const nameOf = (value: object | undefined): number => {
    if (!value) return 0;
    const known = names.get(value);
    if (known !== undefined) return known;
    named += 1;
    names.set(value, named);
    return named;
  };
  const getChapters = () => {
    const { chapter } = store.getState();
    return getAll().slice(Math.max(0, chapter - 1), chapter + 2);
  };
  const han = new WeakMap<TextChapter, boolean>();
  const isIndented = (chapter: TextChapter) => {
    const indent = live(options.indent) ?? "auto";
    if (indent !== "auto") return indent === "in";
    let known = han.get(chapter);
    if (known === undefined) {
      known = (chapter.blocks ?? []).some((block) => HAN.test(block.text ?? ""));
      han.set(chapter, known);
    }
    return known;
  };

  return {
    ...baseController(store),
    isScroll,
    turn: (by) => {
      byHand = Date.now();
      turn(by);
    },
    goTo: (to) => {
      byHand = Date.now();
      goTo(to);
    },
    goToShare: (id, share) => {
      const chapter = getAll()[indexOf(id)];
      if (!chapter) return;
      const blocks = chapter.blocks ?? [];
      let left = clamp(share, 0, 1) * blocks.reduce((sum, block) => sum + signsOf(block), 0);
      byHand = Date.now();
      if (share > 0)
        for (const block of blocks) {
          if (left < signsOf(block)) {
            goTo({ chapter: id, block: block.id, offset: Math.floor(left) });
            return;
          }
          left -= signsOf(block);
        }
      const end = blocks.at(-1);
      goTo(
        share >= 1 && end
          ? { chapter: id, block: end.id, offset: Math.max(0, signsOf(end) - 1) }
          : { chapter: id },
      );
    },
    getPlace: () => place,
    getProgress,
    observe: (element) => {
      root = (element as HTMLElement | null | undefined) ?? undefined;
      const held = root;
      const window = root?.ownerDocument?.defaultView;
      if (!held || !window) return () => {};
      const box = find("stage");
      const life = new window.AbortController();
      const { signal } = life;
      box?.addEventListener("pointerdown", onDown, { signal });
      box?.addEventListener("pointermove", onMove, { signal });
      box?.addEventListener("pointerup", onUp, { signal });
      box?.addEventListener("pointercancel", onUp, { signal });
      box?.addEventListener("click", onClick, { signal });
      box?.addEventListener("wheel", onWheel, { signal, passive: false });
      box?.addEventListener("scroll", () => isScroll() && onScroll(), { signal, passive: true });
      // A link reached by the keyboard is on the page that shows.
      box?.addEventListener(
        "focusin",
        (event) => {
          const target = event.target as HTMLElement;
          const content = contentOf(at);
          if (isScroll() || !content?.contains(target)) return;
          const left = target.getBoundingClientRect().left - content.getBoundingClientRect().left;
          const to = clamp(Math.floor((left + 1) / Math.max(1, view.width)), 0, pagesOf(at) - 1);
          if (to === page) return;
          page = to;
          draw();
          settleSoon();
        },
        { signal },
      );
      held.ownerDocument.addEventListener("selectionchange", onSelection, { signal });
      drift.listen(signal);
      // Another size of the view, or of the letters (the probe), from wherever that was set.
      const again = () => {
        relayout();
        paint();
      };
      const sizes = window.ResizeObserver ? new window.ResizeObserver(again) : undefined;
      if (box) sizes?.observe(box);
      const probe = find("probe");
      if (probe) sizes?.observe(probe);
      held.ownerDocument.fonts?.addEventListener?.("loadingdone", again, { signal });
      relayout();
      need();
      return () => {
        drift.stop();
        settle();
        erase();
        life.abort();
        sizes?.disconnect();
        clearTimeout(resting);
        clearTimeout(selecting);
        root = undefined;
      };
    },
    getRevision: () =>
      [
        ...getChapters().map(nameOf),
        live(options.layout),
        live(options.fontSize),
        live(options.lineHeight),
        live(options.fontFamily),
        live(options.measure),
        live(options.margin),
        live(options.indent),
      ].join(),
    rendered: () => {
      if (!root) return;
      // The chapter that is read keeps its ID, wherever it stands in a longer list now.
      if (place) {
        const index = indexOf(place.chapter);
        if (index >= 0 && index !== at && !getAll()[at]?.blocks) at = index;
      }
      relayout();
      need();
    },
    getPacing: () =>
      [live(options.pace), live(options.speed), live(options.paused), live(options.layout)].join(),
    setPacing: () => drift.update(),
    getPainted: () =>
      [
        nameOf(live(options.marks)),
        nameOf(live(options.hits)),
        live(options.hit),
        nameOf(live(options.spoken)),
        ...getChapters().map(nameOf),
        live(options.fontSize),
        live(options.layout),
      ].join(),
    paint,
    getChapters,
    getDrawn: (chapter) => [isIndented(chapter), text.strings().loading].join(),
    getLoadingText: () => text.strings().loading,
    getSelection: () => {
      const { selection } = store.getState();
      return selection ? [selection] : [];
    },
    clearSelection: () => {
      root?.ownerDocument.getSelection()?.removeAllRanges();
      clearSelection();
    },
    getRootProps: () => {
      const size = live(options.fontSize);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root"),
          role: "group",
          "aria-label": live(options.label) || text.strings().label,
          tabIndex: 0,
          "data-layout": live(options.layout) ?? "page",
        },
        style: {
          "--wui-paged-text-size": size === undefined ? undefined : `${size}px`,
          "--wui-paged-text-leading": live(options.lineHeight),
          "--wui-paged-text-font": live(options.fontFamily),
          "--wui-paged-text-measure":
            live(options.measure) === undefined ? undefined : `${live(options.measure)}em`,
        },
        listeners: {
          keydown: (event: WeiUIEvent) => {
            if (isShortcut(event) || isComposingKey(event)) return;
            const { key } = event;
            const back = (event as { shiftKey?: boolean }).shiftKey === true;
            if (key === " " && !targetIn(event, OWN)) return;
            if (!targetIn(event, "input, textarea, select, [contenteditable]")) return;
            const to =
              key === " "
                ? back
                  ? -1
                  : 1
                : key === "PageDown" || key === "ArrowRight"
                  ? 1
                  : key === "PageUp" || key === "ArrowLeft"
                    ? -1
                    : 0;
            if (back && key !== " ") return;
            byHand = Date.now();
            if (to !== 0 && !(isScroll() && key?.startsWith("Arrow"))) {
              prevent(event);
              turn(to);
            } else if (isScroll() && (key === "ArrowDown" || key === "ArrowUp")) {
              const box = find("stage");
              prevent(event);
              box?.scrollBy({ top: (key === "ArrowDown" ? 0.1 : -0.1) * box.clientHeight });
            } else if (key === "Home" || key === "End") {
              const chapter = getAll()[at];
              const end = chapter?.blocks?.at(-1);
              if (!chapter) return;
              prevent(event);
              goTo(
                key === "End" && end
                  ? { chapter: chapter.id, block: end.id, offset: Math.max(0, signsOf(end) - 1) }
                  : { chapter: chapter.id },
              );
            }
          },
        },
      };
    },
    getStageProps: () => ({ attributes: semanticPart(COMPONENT, "stage") }),
    getTrackProps: () => ({ attributes: semanticPart(COMPONENT, "track") }),
    getChapterProps: (chapter) => {
      const current = getAll()[store.getState().chapter]?.id === chapter.id;
      return {
        attributes: {
          ...semanticPart(COMPONENT, "chapter"),
          "data-chapter": chapter.id,
          "data-indent": isIndented(chapter) ? "" : undefined,
          // The pages beside it are there to be turned to: they are read once they are.
          "aria-hidden": current || isScroll() ? undefined : true,
        },
      };
    },
    getContentProps: () => ({ attributes: semanticPart(COMPONENT, "content") }),
    getLayerProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "layer"), "aria-hidden": true },
    }),
    getBlockProps: ({ id, kind = "text", ratio }) => ({
      attributes: { ...semanticPart(COMPONENT, "block"), "data-block": id, "data-kind": kind },
      style: ratio === undefined ? undefined : { "--wui-paged-text-ratio": ratio },
    }),
    getPictureProps: ({ src, alt }) => ({
      attributes: { ...semanticPart(COMPONENT, "picture"), src, alt: alt ?? "", decoding: "async" },
    }),
    getRetryProps: ({ id }) => ({
      attributes: { ...semanticPart(COMPONENT, "retry"), type: "button" },
      listeners: { click: () => options.onNeed?.(id) },
    }),
    getSelectionProps: ({ left, top, bottom }) => ({
      attributes: {
        ...semanticPart(COMPONENT, "selection"),
        "data-below": top < 64 ? "" : undefined,
      },
      style: {
        "--wui-paged-text-x": `${round(left)}px`,
        "--wui-paged-text-y": `${round(top < 64 ? bottom : top)}px`,
      },
    }),
  };
}
