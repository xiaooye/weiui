/*
 * An article: what its words do that plain HTML cannot. Some of them are marked (the sentence being
 * read aloud), a press on them tells which sentence it was, and something of the consumer's stands
 * beside the ones a person selected, through a press on it.
 *
 * The words are counted as their text runs on: one block's after another's with nothing between
 * them, without the white space that only lays out the markup. So a phrase is where it is in the
 * consumer's own text, its paragraphs put end to end. Everything that reads the page is called
 * from a runtime's event or effect.
 */
import { partSelector, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { type LocalizedOptions, localizedStrings, type ProseStrings, proseStrings } from "../i18n";
import { listen } from "../listen";
import { targetIn } from "../press";
import { sentencesOf } from "../sentences";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  type Live,
  live,
  type Point,
  pageTimers,
  pointOf,
  prevent,
  roundTo,
  sameNumbers,
  updateStore,
} from "./shared";

/** Words of an article: its characters from `from` up to `to`, counted from the first, 0. */
export interface ProsePhrase {
  from: number;
  to: number;
}
/** How big an article's words are: a step of the scale, or the pixels its reader picked. */
export type ProseSize = "base" | "lg" | "xl" | number;

export interface ProseState {
  /** The selected words something stands beside, while it does. */
  selected: string | undefined;
  /** Where that is, in pixels from the article's corner: the middle of its edge by the words. */
  x: number;
  y: number;
  /** Whether it is above the words: below them there is no room. */
  above: boolean;
  /** How wide the article is, which it stays inside of. */
  width: number;
}
export interface ProseOptions extends LocalizedOptions<ProseStrings> {
  /**
   * The words to mark, as the sentence being read aloud: `from` one character up to another,
   * counted through the article's text, where a paragraph follows another with nothing between.
   */
  mark?: Live<ProsePhrase | undefined>;
  /**
   * Its phrases, counted as `mark` is, for one that comes with them: `onPhrase` then tells the
   * place in this list. Without them, each sentence of a block is one.
   */
  phrases?: Live<readonly ProsePhrase[] | undefined>;
  /**
   * Called when a phrase is pressed, with which it is, from 0, and where: not for a press on a link
   * or a control in it, nor for one that selects words or lets go of them. The keyboard has no part
   * in it: give those who use one a button that does the same.
   */
  onPhrase?: (index: number, phrase: ProsePhrase) => void;
}
export interface ProseController extends Controller<ProseState> {
  /** What is marked, as a list that is the same one while it says the same: a runtime follows it. */
  getMark(): readonly number[];
  /**
   * Marks the words over `article`, for a runtime to call as `getMark` changes, and keeps them
   * marked as its content does. Painted by the browser (`CSS.highlights`), so that no element is
   * put around them; where it cannot, nothing is.
   */
  drawMark(article: unknown): void;
  /** Takes the mark off, as the article goes. */
  clearMark(): void;
  /** Follows what is selected in `article`, while something is shown beside it. Returns what stops. */
  watchSelection(article: unknown): () => void;
  /** Whether words are selected to show something beside. */
  isSelectionShown(): boolean;
  /** The words that are selected, as the page shows them. */
  getSelectedText(): string;
  getRootProps(): WeiDOMProps;
  /** What stands beside the selected words. A press in it leaves them selected. */
  getSelectionProps(): WeiDOMProps;
}

/** The name the marked words are painted under: `::highlight(wui-prose-mark)`. */
const MARK = "wui-prose-mark";
/** How long a selection has to stay as it is before something shows beside it, in milliseconds. */
const SETTLED = 150;
/** The room a row of buttons takes beside the words, in pixels. */
const ROOM = 60;
/** What stands beside the selected words: no part of the article's text. */
const ASIDE = `${partSelector("prose", "selection")}, [slot="selection"]`;
/** A press in one of these is its own. */
const CONTROLS = `a[href], button, input, select, textarea, label, summary, audio, video, [role="button"], [contenteditable], ${ASIDE}`;
const FIELDS = "input, select, textarea, [contenteditable]";

const NOTHING: ProseState = { selected: undefined, x: 0, y: 0, above: false, width: 0 };

/** The font size a number of pixels stands for, in `rem`: it grows with the reader's own. */
export function proseFontSize(size: ProseSize | undefined): string | undefined {
  const pixels = Number(size);
  return pixels > 0 ? `${roundTo(pixels / 16, 4)}rem` : undefined;
}

/** A text node of an article. */
interface Run {
  readonly node: Text;
  /** Where in the article it begins. */
  readonly from: number;
  /** Its text, a line break of the markup as the space the page shows for it. */
  readonly words: string;
  /** Which stretch of running text it is in, where those were asked for. */
  readonly line: number;
}

/** White space, and none that is there to be seen (a no-break space, an ideographic one). */
const BLANK = /^[ \t\r\n\f]*$/;

/**
 * The text of `article`, node by node. With `lines`, the ones that run on in one line share its
 * number: a new one begins with each block and after each `<br>`.
 */
function readRuns(article: Element, view: Window, lines = false): Run[] {
  const runs: Run[] = [];
  let from = 0;
  let line = 0;
  const isBlock = (node: Node | null) =>
    node?.nodeType === 1 &&
    !/^(inline|ruby|contents|none)/.test(view.getComputedStyle(node as Element).display);
  const keepsLines = (text: Text) =>
    text.parentElement !== null &&
    /^(pre|break)/.test(view.getComputedStyle(text.parentElement).whiteSpace);
  /** Whether `text` only lays out the markup: white space next to a block, or at the edge of one. */
  const isLayout = (text: Text) =>
    BLANK.test(text.data) &&
    !keepsLines(text) &&
    (["previousSibling", "nextSibling"] as const).some((side) => {
      let beside: Node | null = text[side];
      while (
        beside?.nodeType === 8 ||
        (beside?.nodeType === 3 && BLANK.test((beside as Text).data))
      )
        beside = beside[side];
      return isBlock(beside ?? text.parentNode);
    });
  const read = (parent: Node) => {
    for (let node = parent.firstChild; node !== null; node = node.nextSibling) {
      if (node.nodeType === 3) {
        const text = node as Text;
        if (text.data === "" || isLayout(text)) continue;
        const words =
          text.data.includes("\n") && !keepsLines(text) ? text.data.replace(/\n/g, " ") : text.data;
        runs.push({ node: text, from, words, line });
        from += words.length;
      } else if (node.nodeType === 1 && !(node as Element).matches(ASIDE)) {
        const breaks = lines && ((node as Element).localName === "br" || isBlock(node));
        if (breaks) line += 1;
        read(node);
        if (breaks) line += 1;
      }
    }
  };
  read(article);
  return runs;
}

/** The words of `phrase` on the page; none where the article has none there. */
function rangeOf(runs: readonly Run[], { from, to }: ProsePhrase): Range | undefined {
  const held = runs.filter((run) => run.from < to && run.from + run.words.length > from);
  const first = held[0];
  const last = held.at(-1);
  if (first === undefined || last === undefined || from >= to) return undefined;
  const range = first.node.ownerDocument.createRange();
  range.setStart(first.node, Math.max(from - first.from, 0));
  range.setEnd(last.node, Math.min(to - last.from, last.words.length));
  return range;
}

/** Each sentence of the text: none goes on from one line to the next. */
function sentencesIn(runs: readonly Run[], locale: string): ProsePhrase[] {
  let text = "";
  /** Where in `text` a line break was put that the article does not count. */
  const breaks: number[] = [];
  for (const [at, run] of runs.entries()) {
    if (at > 0 && run.line !== runs[at - 1]?.line) {
      breaks.push(text.length);
      text += "\n";
    }
    text += run.words;
  }
  const phrases: ProsePhrase[] = [];
  let at = 0;
  let passed = 0;
  for (const sentence of sentencesOf(text, locale)) {
    const words = sentence.trim();
    const from = at + sentence.indexOf(words) - passed;
    if (words !== "") phrases.push({ from, to: from + words.length });
    at += sentence.length;
    while ((breaks[passed] ?? at) < at) passed += 1;
  }
  return phrases;
}

/** Which character is at `point`, counted from the article's first; none beside the words. */
function characterAt(page: Document, runs: readonly Run[], { x, y }: Point): number | undefined {
  // The standard one is not in every browser yet.
  const caret = page.caretPositionFromPoint?.(x, y);
  const range = caret ? null : page.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? range?.startContainer;
  const offset = caret?.offset ?? range?.startOffset ?? 0;
  const run = runs.find((each) => each.node === node);
  if (run === undefined) return undefined;
  // The caret goes to the nearer edge of the character pressed, which is before it or after it.
  for (const at of [offset - 1, offset]) {
    if (at < 0 || at >= run.words.length) continue;
    const character = page.createRange();
    character.setStart(run.node, at);
    character.setEnd(run.node, at + 1);
    for (const box of character.getClientRects()) {
      // Between two lines, a press is on the one it is nearer to.
      const leading = box.height / 3;
      if (x >= box.left && x <= box.right && y >= box.top - leading && y <= box.bottom + leading)
        return run.from + at;
    }
  }
  return undefined;
}

/** Whether words are selected on `page`. */
const selects = (page: Document | null | undefined) =>
  page?.getSelection?.()?.isCollapsed === false;

/** Whether `selection` still is the one `range` was. */
function isSelected(selection: Selection | null, range: Range | undefined): boolean {
  if (range === undefined || !selection?.rangeCount) return false;
  const now = selection.getRangeAt(0);
  return (
    now.startContainer === range.startContainer &&
    now.startOffset === range.startOffset &&
    now.endContainer === range.endContainer &&
    now.endOffset === range.endOffset
  );
}

/**
 * What of `range` is in `article`: none where it begins before it, or goes on to words after it.
 * One made by pressing three times on the last paragraph ends in what follows, with none of it.
 */
function partIn(article: Element, range: Range): Range | undefined {
  if (!article.contains(range.startContainer)) return undefined;
  if (article.contains(range.endContainer)) return range;
  const rest = range.cloneRange();
  rest.setStartAfter(article);
  if (!BLANK.test(rest.toString())) return undefined;
  const part = range.cloneRange();
  part.setEnd(article, article.childNodes.length);
  return part;
}

/** Where something goes beside the words of `range`: below them, or above where that is in view. */
function placeBeside(
  article: HTMLElement,
  range: Range,
  view: Window,
): Omit<ProseState, "selected"> | undefined {
  const lines = Array.from(range.getClientRects()).filter(({ width }) => width > 0);
  const first = lines[0];
  const last = lines.at(-1);
  if (first === undefined || last === undefined) return undefined;
  const page = article.ownerDocument;
  let top = 0;
  let bottom = page.documentElement.clientHeight;
  for (
    let around: Element | null = article;
    around !== null && around !== page.body && around !== page.documentElement;
    around = around.parentElement
  ) {
    if (view.getComputedStyle(around).overflowY === "visible") continue;
    const seen = around.getBoundingClientRect();
    top = Math.max(top, seen.top);
    bottom = Math.min(bottom, seen.bottom);
  }
  const above = last.bottom + ROOM > bottom && first.top - ROOM >= top;
  const line = above ? first : last;
  // With room on neither side, more is selected than is in view: it stands over the last of that.
  const edge = above ? first.top : Math.min(last.bottom, Math.max(first.top, bottom - ROOM));
  const box = article.getBoundingClientRect();
  return {
    x: Math.round(line.left + line.width / 2 - box.left - article.clientLeft),
    y: Math.round(edge - box.top - article.clientTop),
    above,
    width: article.clientWidth,
  };
}

/** An article: marks some of its words, hears which are pressed, and which are selected. */
export function createProseController(options: ProseOptions = {}): ProseController {
  const store = createStore<ProseState>(NOTHING);
  const text = localizedStrings(proseStrings, options);

  let followed: readonly number[] = [];
  const getMark = () => {
    const mark = live(options.mark);
    const given = mark ? [mark.from, mark.to] : [];
    if (!sameNumbers(given, followed)) followed = given;
    return followed;
  };
  /** Takes off what is painted, and stops following the article's content. */
  let unmark = () => {};
  const clearMark = () => {
    unmark();
    unmark = () => {};
  };

  /** Whether the press under way began with words selected: it lets go of them, and says no more. */
  let letsGo = false;
  const press = (event: WeiUIEvent) => {
    const article = event.currentTarget as Element | null;
    const page = article?.ownerDocument;
    const at = pointOf(event);
    if (!article || !page?.defaultView || at === undefined || letsGo || selects(page)) return;
    if (targetIn(event, CONTROLS) === undefined) return;
    const runs = readRuns(article, page.defaultView, true);
    const character = characterAt(page, runs, at);
    if (character === undefined) return;
    const phrases = live(options.phrases) ?? sentencesIn(runs, text.locale());
    const index = phrases.findIndex(({ from, to }) => character >= from && character < to);
    const phrase = phrases[index];
    if (phrase !== undefined) options.onPhrase?.(index, phrase);
  };

  return {
    ...baseController(store),
    getMark,
    drawMark: (element) => {
      clearMark();
      const article = element as Element | null | undefined;
      const view = article?.ownerDocument?.defaultView;
      const painted = view?.CSS?.highlights;
      if (!article || !view || !painted || getMark().length === 0) return;
      // One of the page's, for every article on it.
      const marks = painted.get(MARK) ?? new view.Highlight();
      painted.set(MARK, marks);
      let drawn: Range | undefined;
      const draw = () => {
        if (drawn !== undefined) marks.delete(drawn);
        const [from = 0, to = 0] = getMark();
        drawn = rangeOf(readRuns(article, view), { from, to });
        if (drawn !== undefined) marks.add(drawn);
      };
      draw();
      const content = new view.MutationObserver(draw);
      content.observe(article, { childList: true, characterData: true, subtree: true });
      unmark = () => {
        content.disconnect();
        if (drawn !== undefined) marks.delete(drawn);
      };
    },
    clearMark,
    watchSelection: (element) => {
      const article = element as HTMLElement | null | undefined;
      const page = article?.ownerDocument;
      const view = page?.defaultView;
      if (!article || !view || typeof page?.getSelection !== "function") return () => {};
      /** The selection something is shown beside. */
      let shown: Range | undefined;
      /** Whether a person is at what is shown: it stays, whatever becomes of the selection. */
      let held = false;
      /** Whether a mouse is still selecting. */
      let selecting = false;
      let settle = () => {};
      const hide = () => {
        shown = undefined;
        store.setState(NOTHING);
      };
      const look = () => {
        const selection = page.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
        const range = selection.getRangeAt(0).cloneRange();
        const part = partIn(article, range);
        const selected = selection.toString().trim();
        const place = part && selected !== "" ? placeBeside(article, part, view) : undefined;
        if (place === undefined) return;
        shown = range;
        store.setState({ selected, ...place });
      };
      const lookSoon = () => {
        settle();
        settle = pageTimers(look, SETTLED);
      };
      const changed = () => {
        if (held || isSelected(page.getSelection(), shown)) return;
        settle();
        if (shown !== undefined) hide();
        if (!selecting) lookSoon();
      };
      const began = (event: Event) => {
        const aside = (event.target as Partial<Element> | null)?.closest?.(ASIDE);
        held = shown !== undefined && !!aside && article.contains(aside);
        if (event.type === "pointerdown") {
          selecting = !held && (event as PointerEvent).pointerType === "mouse";
          if (selecting) settle();
        }
        // A press at what is shown may have cost the selection: it was kept until now.
        if (!held && shown !== undefined && !isSelected(page.getSelection(), shown)) hide();
      };
      const ended = () => {
        if (!selecting) return;
        selecting = false;
        if (shown === undefined) lookSoon();
      };
      // Its lines break anew as the article changes its width, or its words their size.
      const resized = () => {
        const part = shown && partIn(article, shown);
        const place = part && placeBeside(article, part, view);
        if (place !== undefined) updateStore(store, place);
      };
      const sizes = view.ResizeObserver && new view.ResizeObserver(resized);
      sizes?.observe(article);
      const stops = [
        listen(page, "selectionchange", changed),
        ...["pointerdown", "focusin", "keydown"].map((type) => listen(page, type, began, true)),
        ...["pointerup", "pointercancel"].map((type) => listen(page, type, ended, true)),
      ];
      return () => {
        settle();
        sizes?.disconnect();
        for (const stop of stops) stop();
        hide();
      };
    },
    isSelectionShown: () => store.getState().selected !== undefined,
    getSelectedText: () => store.getState().selected ?? "",
    getRootProps: () => ({
      attributes: semanticPart("prose", "root"),
      listeners: options.onPhrase && {
        pointerdown: (event) => {
          letsGo = selects((event.currentTarget as Element | null)?.ownerDocument);
        },
        click: press,
      },
    }),
    getSelectionProps: () => {
      const { x, y, above, width } = store.getState();
      return {
        attributes: {
          ...semanticPart("prose", "selection"),
          role: "group",
          "aria-label": text.strings().selection,
        },
        listeners: {
          // What the browser does at a press lets go of the selected words.
          mousedown: (event) => {
            if (!(event.target as Partial<Element> | null)?.closest?.(FIELDS)) prevent(event);
          },
        },
        style: {
          left: `${x}px`,
          top: `${y}px`,
          translate: `clamp(${-x}px, -50%, ${width - x}px - 100%) ${
            above ? "calc(-100% - var(--wui-prose-beside))" : "var(--wui-prose-beside)"
          }`,
        },
      };
    },
  };
}
