/*
 * Takes the lists in `:is()` and `:where()` apart, so that a browser finds a rule by a name of the
 * element it is for. It keeps rules by id, by class, by attribute and by tag; one that names nothing
 * is tried on every element of the page. `:where(h1, h2)` names nothing, `:where(h1)` does. And
 * where a rule is for any element (`:is(.a, .b) *`), it knows that there is no `.a` around one
 * without looking, but not for a list.
 *
 * What a selector matches, and how much it weighs, stays the same.
 */
import { selectorSpecificity } from "@csstools/selector-specificity";
import parser from "postcss-selector-parser";

/** The most selectors that one is made into: the file grows with them. */
const MOST = 16;
/** Attributes that nearly all of a component has. */
const COMMON = new Set(["class", "data-part", "data-wui-component", "hidden"]);
const BARE = new Set(["attribute", "class", "id", "tag", "universal"]);

const isWhere = (node) => node.value.toLowerCase() === ":where";
const isList = (node) =>
  node.type === "pseudo" && (isWhere(node) || node.value.toLowerCase() === ":is");
const isElement = (node) => node?.type === "tag" || node?.type === "universal";

/** What stands between the combinators of a selector. The last is the element it is for. */
function compounds(selector) {
  const all = [[]];
  for (const node of selector.nodes) {
    if (node.type === "combinator") all.push([]);
    else all.at(-1).push(node);
  }
  return all;
}

const isNamed = (nodes) =>
  nodes.some(
    (node) =>
      ["class", "id", "tag"].includes(node.type) ||
      (node.type === "attribute" && !COMMON.has(node.attribute)) ||
      (isList(node) && node.nodes.length === 1 && isNamed(compounds(node.first).at(-1))),
  );

/** `:is(.a)` says no more than `.a`. */
function unwrap(selector, node) {
  if (isWhere(node) || node.nodes.length !== 1) return false;
  const inner = node.first;
  const at = selector.index(node);
  const isWhole = inner.nodes.some(({ type }) => type === "combinator");
  // Several elements only at the front; one element's type only where nothing stands before it.
  if (isWhole && at !== 0) return false;
  if (!isWhole && !inner.every(({ type }) => BARE.has(type))) return false;
  const isFirst = at === 0 || selector.at(at - 1).type === "combinator";
  if (!isFirst && isElement(inner.first)) return false;
  if (isElement(selector.at(at + 1))) return false;
  inner.first.spaces.before = node.spaces.before;
  inner.last.spaces.after = node.spaces.after;
  selector.nodes.splice(at, 1, ...inner.nodes);
  for (const each of inner.nodes) each.parent = selector;
  return true;
}
function tidy(selector) {
  while ([...selector.nodes].some((node) => isList(node) && unwrap(selector, node)));
  return selector;
}

/** How often a class of `inner` is said again for it to weigh as much as the list, if it can. */
function missing(inner, list) {
  if (isWhere(list)) return 0;
  const own = selectorSpecificity(inner);
  const all = selectorSpecificity(list);
  if (own.a !== all.a || own.c !== all.c) return undefined;
  if (own.b === all.b) return 0;
  return compounds(inner)
    .at(-1)
    .some(({ type }) => type === "class")
    ? all.b - own.b
    : undefined;
}
const canSplit = (node) =>
  isList(node) &&
  node.nodes.length > 1 &&
  node.every((inner) => missing(inner, node) !== undefined);

/** The selector once for each of the list's. */
const split = (selector, list) =>
  list.map((inner) => {
    const copy = selector.clone();
    const own = inner.clone();
    own.first.spaces.before = "";
    own.last.spaces.after = "";
    for (let left = missing(inner, list); left > 0; left -= 1) {
      const named = compounds(own)
        .at(-1)
        .find(({ type }) => type === "class");
      own.insertAfter(named, parser.className({ value: named.value }));
    }
    const only = copy.at(selector.index(list));
    only.removeAll();
    only.append(own);
    return tidy(copy);
  });

function spread(selector) {
  let done = [tidy(selector)];
  for (;;) {
    let next;
    for (const one of done) {
      const parts = compounds(one);
      if (isNamed(parts.at(-1))) continue;
      // Its own names first, then those of what it stands in.
      const list = parts.at(-1).find(canSplit) ?? parts.slice(0, -1).flat().find(canSplit);
      if (list === undefined || done.length - 1 + list.nodes.length > MOST) continue;
      next = done.flatMap((each) => (each === one ? split(one, list) : [each]));
      break;
    }
    if (next === undefined) return done;
    done = next;
  }
}

const isFrame = ({ parent }) => parent?.type === "atrule" && /keyframes$/i.test(parent.name);

export default () => ({
  postcssPlugin: "weiui-spread",
  OnceExit(root) {
    root.walkRules(/:(?:is|where)\(/i, (rule) => {
      if (isFrame(rule)) return;
      const all = parser()
        .astSync(rule.selector)
        .nodes.flatMap((each) => spread(each.clone()));
      rule.selector = [...new Set(all.map((each) => String(each).trim()))].join(",\n");
    });
  },
});
