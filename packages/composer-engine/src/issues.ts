import type { Issue, Language } from "./document.js";

/*
 * An issue in the language of the person reading it. The engine writes each issue in English,
 * for the model or the person that wrote the command: that text is the issue's own and goes out
 * as it is (an agent's tools give it). In Chinese, each code has its own sentence, said once
 * here, of the facts the issue carries (the node, the prop or layout key, the command's field);
 * names of components, props and keys stay as they are written.
 */

interface Facts {
  readonly node?: string;
  readonly prop?: string;
  readonly layout?: string;
  /** The command's own field the issue is about (`key`, `at`), for a command's issue. */
  readonly field?: string;
}
type Words = (facts: Facts) => readonly [message: string, hint: string];

/** What an issue says where, read off its `path` and `nodeId`. */
function factsOf(issue: Issue): Facts {
  const parts = issue.path.split(".");
  const command = parts[0] === "commands" && /^\d+$/.test(parts[1] ?? "");
  const own = command ? parts.slice(2) : parts;
  const after = (key: string) => {
    const index = own.indexOf(key);
    return index === -1 ? undefined : own[index + 1];
  };
  const named = own[0] === "nodes" && !/^\d+$/.test(own[1] ?? "") ? own[1] : undefined;
  const node = issue.nodeId ?? named;
  const prop = after("props");
  const layout = after("layout");
  return {
    ...(node === undefined ? {} : { node }),
    ...(prop === undefined ? {} : { prop }),
    ...(layout === undefined ? {} : { layout }),
    ...(command && own[0] !== undefined ? { field: own[0] } : {}),
  };
}

/** The node, as the subject of a sentence. */
const it = ({ node }: Facts) => (node === undefined ? "这个节点" : `节点 "${node}" `);
/** Of the node: before what it has, nothing when the issue names none. */
const its = ({ node }: Facts) => (node === undefined ? "" : `节点 "${node}" 的`);
/** The prop, as the subject of a sentence: its name as written. */
const propOf = (facts: Facts) =>
  facts.prop === undefined ? `${its(facts)}属性` : `${its(facts)}属性 ${facts.prop} `;

/** A command's issue, by the field of the command it is about. */
const commandWords: Words = (facts) => {
  switch (facts.field) {
    case "type":
      return [
        "这不是一条可用的命令，或它不能和别的命令放在一批里。",
        "按命令的写法写；撤销和重做单独发送。",
      ];
    case "id":
    case "ids":
      return [
        `${it(facts)}不能这样改，或这个 id 不是文档里的节点。`,
        "从文档里取一个能这样改的节点 id。",
      ];
    case "at":
      return ["放不到这个位置：父节点不接受它，或位置不存在。", "换一个接受它的容器或位置。"];
    case "component":
      return ["这里不能用这个组件，或目录里没有它。", "用目录里、这个位置接受的组件。"];
    case "key":
      return [`${its(facts)}组件没有这个属性。`, "用该组件自己的属性。"];
    case "props":
    case "value":
      return [
        "值的形状不对：只能是布尔值、文字、数字、它们的列表，或由它们组成的对象的列表（行数据）。",
        "按属性的类型写 JSON；不写值即恢复默认。",
      ];
    case "text":
      return ["这里不放文字，或文字不是字符串。", "去掉文字，或改到放文字的节点上。"];
    case "layout":
      return [
        "布局要写成要设置的键组成的对象，或 null。",
        '例如 { "width": "fill" }；设为 null 的键会被去掉。',
      ];
    case "root":
    case "nodes":
      return ["子树的节点写得不对。", "按文档里节点的写法写，并让 root 指向其中一个。"];
    default:
      return ["这条命令不合要求。", "检查命令的写法。"];
  }
};

/** Every code an engine issue has, each with its sentence in Chinese. */
const ZH: { readonly [code in Issue["code"]]: Words } = {
  "invalid-json": () => ["这不是合法的 JSON。", "检查括号、引号和逗号。"],
  "invalid-document": () => ["这不是一份设计文档。", "写成 { version, root, nodes }。"],
  "invalid-id": (facts) => [
    `${its(facts)} id 不合要求。`,
    "id 以字母开头，最多 64 个字母、数字、_ 和 -。",
  ],
  "duplicate-id": (facts) => [`${its(facts)} id 用了不止一次。`, "每个节点用不同的 id。"],
  "unknown-component": (facts) => [`${its(facts)}组件不在目录里。`, "换成目录里的组件。"],
  "unknown-prop": (facts) => [`${propOf(facts)}不存在。`, "去掉它，或换成该组件的属性。"],
  "invalid-prop": (facts) => [
    `${propOf(facts)}的值不合要求。`,
    "按该属性的类型和范围填写，或清空以恢复默认。",
  ],
  "missing-prop": (facts) => [`缺少必填的${propOf(facts).trimEnd()}。`, "给它一个值。"],
  "invalid-children": (facts) => [
    `${its(facts)}内容不合要求：它放的子节点或文字不对。`,
    "按它接受的内容放：文字、子节点，或一个子节点。",
  ],
  "disallowed-child": (facts) => [`${it(facts)}不能放在这里。`, "把它放进接受它的容器。"],
  "unknown-slot": (facts) => [`${it(facts)}要放的插槽不存在。`, "去掉 slot，或用父节点有的插槽。"],
  "dangling-child": (facts) => [`${it(facts)}列出的子节点不存在。`, "去掉它，或先加上那个节点。"],
  "multiple-parents": (facts) => [
    `${it(facts)}出现在不止一个父节点下。`,
    "每个节点只放在一个父节点下。",
  ],
  cycle: (facts) => [`${it(facts)}和它的子节点互相包含。`, "让每个节点只在根节点下出现一次。"],
  "missing-root": () => ["找不到根节点。", "让 root 指向文档里的一个容器。"],
  unreachable: () => ["有节点列了两次，或从根节点到不了。", "每个节点只列一次，放在一个父节点下。"],
  "too-many-nodes": () => ["节点太多。", "删掉一些节点。"],
  "too-many-children": (facts) => [`${its(facts)}子节点太多。`, "把一部分移到别的容器里。"],
  "too-deep": (facts) => [`${it(facts)}嵌套得太深。`, "减少容器的层数。"],
  "too-long": (facts) => [
    facts.prop === undefined ? `${its(facts)}文字太长。` : `${propOf(facts)}太长。`,
    "缩短它；行数据只留展示设计所需的部分。",
  ],
  "document-too-large": () => ["文档太大。", "删掉一些内容。"],
  "unsafe-key": (facts) => [`${propOf(facts)}用了不允许的键名。`, "换一个键名。"],
  "unsafe-url": (facts) => [
    `${propOf(facts)}的链接或图片地址被拒绝。`,
    "用允许的绝对地址（图片只能是 https），或去掉它。",
  ],
  "invalid-binding": (facts) => [
    `${propOf(facts)}的数据绑定不合要求。`,
    "改成文档数据里有的路径。",
  ],
  "invalid-event": (facts) => [`${its(facts)}事件不合要求。`, "用该组件有的事件。"],
  "unknown-action": (facts) => [`${it(facts)}用的动作不存在。`, "用宿主提供的动作。"],
  "invalid-params": (facts) => [`${its(facts)}动作参数不合要求。`, "按该动作的参数写。"],
  "invalid-data": () => ["文档的数据不合要求。", "检查 data 的写法和大小。"],
  "invalid-op": () => ["这条补丁操作不合要求。", "检查操作的写法。"],
  "invalid-expression": (facts) => [`${propOf(facts)}的表达式不合要求。`, "检查表达式的写法。"],
  "invalid-repeat": (facts) => [`${its(facts)}重复设置不合要求。`, "让它指向数据里的一个列表。"],
  "too-many-items": (facts) => [`${its(facts)}条目太多，多出的没有显示。`, "减少条目。"],
  "unsupported-version": () => ["不支持这个文档版本。", "用当前的格式版本。"],
  "unknown-field": () => ["文档里有不认识的字段。", "去掉它。"],
  "invalid-layout": (facts) => [
    `${its(facts)}布局${facts.layout === undefined ? "" : ` ${facts.layout} `}不合要求。`,
    "长度写间距单位的整数（0–480）或百分比，或设为 null 去掉它。",
  ],
  "invalid-command": commandWords,
  "stale-revision": () => ["文档在你读取之后已经变了。", "重新读取，按现在的内容再写命令。"],
  "not-in-runtime": (facts) => [
    `${its(facts)}组件在这个运行时里没有。`,
    "换一个运行时，或换掉这个组件。",
  ],
};

/** Every code an issue of the engine may have. */
export const issueCodes = Object.keys(ZH) as readonly Issue["code"][];

/**
 * The issue with its `message` and `hint` in `language`: English is the issue's own words; in
 * Chinese, the sentence for its code. Its code, path and the rest stay.
 */
export function explain(issue: Issue, language: Language): Issue {
  if (language === "en") return issue;
  const [message, hint] = ZH[issue.code](factsOf(issue));
  return { ...issue, message: message.trim(), hint };
}
