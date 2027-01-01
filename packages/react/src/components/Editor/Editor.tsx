"use client";
import CharacterCount from "@tiptap/extension-character-count";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  EditorContent,
  type Extensions,
  type Editor as TipTapEditor,
  useEditor,
} from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import { editorStrings } from "@weiui/core";
import { common, createLowlight } from "lowlight";
import {
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Markdown } from "tiptap-markdown";
import { useFormat, useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

export type ToolbarItem =
  | "bold"
  | "italic"
  | "strike"
  | "h1"
  | "h2"
  | "h3"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "code"
  | "codeBlock"
  | "link"
  | "image"
  | "undo"
  | "redo"
  | "separator";

const DEFAULT_TOOLBAR: ToolbarItem[] = [
  "bold",
  "italic",
  "strike",
  "separator",
  "h1",
  "h2",
  "h3",
  "separator",
  "bulletList",
  "orderedList",
  "blockquote",
  "separator",
  "code",
  "codeBlock",
  "link",
  "image",
  "separator",
  "undo",
  "redo",
];

const MINIMAL_TOOLBAR: ToolbarItem[] = ["bold", "italic", "link"];

export interface EditorHandle {
  /** The underlying Tiptap editor instance (null until mounted). */
  editor: TipTapEditor | null;
  /** Serialize the current document to markdown. */
  getMarkdown: () => string;
  /** Serialize the current document to HTML. */
  getHTML: () => string;
}

export interface EditorProps {
  /** Controlled HTML content. Pair with `onValueChange`. */
  value?: string;
  /** Uncontrolled initial HTML content. */
  defaultValue?: string;
  /** Called when the document changes with the serialized HTML. */
  onValueChange?: (html: string) => void;
  /** Called when the document changes with the serialized markdown. */
  onMarkdownChange?: (markdown: string) => void;
  /** Text shown when the editor is empty. */
  placeholder?: string;
  /** Disables editing and dims the editor. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the editor root. */
  className?: string;
  /** The editor's accessible name: of the group around it and of the editable area itself. */
  label?: string;
  /** Additional Tiptap extensions to merge with the built-ins. */
  extensions?: Extensions;
  /** Toolbar configuration: item list, `"default"`, or `"minimal"`. */
  toolbar?: ToolbarItem[] | "default" | "minimal";
  /** When provided, the image toolbar button opens a file picker and calls this. Must resolve with a URL. */
  onImageUpload?: (file: File) => Promise<string>;
  /** Show a floating toolbar above selected text. */
  bubbleMenu?: boolean;
  /** Syntax-highlight code blocks with lowlight. Defaults to `true`. */
  codeHighlighting?: boolean;
  /** Show character / word count below the editor. */
  showCount?: boolean;
}

interface ToolbarBtnProps {
  /** What the button does. What it returns (a command's success, say) is not read. */
  action: () => unknown;
  isActive?: boolean;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  children: ReactNode;
}

function ToolbarBtn({ action, isActive, label, shortcut, disabled, children }: ToolbarBtnProps) {
  const fullLabel = shortcut ? `${label} (${shortcut})` : label;
  return (
    <button
      type="button"
      className="wui-editor__toolbar-btn"
      data-active={isActive ? "" : undefined}
      aria-label={fullLabel}
      aria-pressed={isActive}
      title={fullLabel}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => action()}
    >
      {/* The label includes visible abbreviations before the localized action and shortcut. */}
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

type Lowlight = ReturnType<typeof createLowlight>;

/** A text lowlight has highlighted. */
interface Highlighted {
  readonly text: string;
  readonly root: ReturnType<Lowlight["highlight"]>;
  /** For a text given no language: its length when lowlight last worked one out. */
  readonly detectedLength?: number;
}

/** How many characters of code `remembering` keeps the highlighting of. */
const REMEMBERED = 100_000;

/** Whether two texts differ in one place, by less than a fifth: one block edited, not two. */
function edited(a: string, b: string): boolean {
  const shorter = Math.min(a.length, b.length);
  let start = 0;
  while (start < shorter && a[start] === b[start]) start += 1;
  let end = 0;
  while (end < shorter - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end += 1;
  return (shorter - start - end) * 5 < shorter;
}

/**
 * lowlight, keeping what it made: each key typed in a code block asks for every block again. One
 * without a language, slow to detect, keeps the one detected until its length changes by a fifth.
 */
function remembering(base: Lowlight): Lowlight {
  const kept = new Map<string, Highlighted>();
  let size = 0;
  const recall = (key: string, make: () => Highlighted) => {
    const known = kept.get(key);
    const made = known ?? make();
    // Asked for last, dropped last: the blocks nobody edits stay.
    if (known === undefined) size += key.length;
    else kept.delete(key);
    kept.set(key, made);
    for (const oldest of kept.keys()) {
      if (size <= REMEMBERED || oldest === key) break;
      kept.delete(oldest);
      size -= oldest.length;
    }
    return made.root;
  };
  return {
    ...base,
    highlight: (language, text) =>
      recall(`${language}\n${text}`, () => ({ text, root: base.highlight(language, text) })),
    highlightAuto: (text) =>
      recall(`\n${text}`, () => {
        const before = [...kept.values()]
          .reverse()
          .find(
            ({ text: known, detectedLength }) =>
              detectedLength !== undefined &&
              Math.abs(text.length - detectedLength) * 5 < detectedLength &&
              edited(known, text),
          );
        if (before === undefined)
          return { text, root: base.highlightAuto(text), detectedLength: text.length };
        const language = before.root.data?.language;
        // Taken for none, nothing in it is marked: the same empty answer fits the new text.
        const root = language === undefined ? before.root : base.highlight(language, text);
        return { ...before, text, root };
      }),
  };
}

const lowlightInstance = remembering(createLowlight(common));

/** Each document's HTML, written once: a document never changes, an edit makes a new one. */
const htmlByDocument = new WeakMap<object, string>();
function htmlOf(editor: TipTapEditor): string {
  const { doc } = editor.state;
  const html = htmlByDocument.get(doc) ?? editor.getHTML();
  htmlByDocument.set(doc, html);
  return html;
}

// tiptap-markdown attaches a `markdown` storage entry with a `getMarkdown`
// function, but does not augment Tiptap's Storage type. Narrow it locally.
interface MarkdownStorageShape {
  getMarkdown: () => string;
}
function getMarkdownStorage(e: TipTapEditor): MarkdownStorageShape | undefined {
  const storage = e.storage as unknown as Record<string, unknown>;
  const md = storage.markdown as MarkdownStorageShape | undefined;
  return md && typeof md.getMarkdown === "function" ? md : undefined;
}

function resolveToolbar(toolbar: ToolbarItem[] | "default" | "minimal" | undefined): ToolbarItem[] {
  if (toolbar === undefined || toolbar === "default") return DEFAULT_TOOLBAR;
  if (toolbar === "minimal") return MINIMAL_TOOLBAR;
  return toolbar;
}

/** What the editable area says of itself: a multi-line textbox with the editor's name. */
const editableAttributes = (name: string) => ({
  role: "textbox",
  "aria-multiline": "true",
  "aria-label": name,
});

export const Editor = forwardRef<EditorHandle, EditorProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      onMarkdownChange,
      placeholder: ownPlaceholder,
      disabled,
      className,
      label,
      extensions,
      toolbar,
      onImageUpload,
      bubbleMenu = false,
      codeHighlighting = true,
      showCount = false,
    },
    ref,
  ) => {
    const strings = useGroupStrings("editor", editorStrings);
    const format = useFormat();
    const placeholder = ownPlaceholder ?? strings.placeholder;
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [, forceRender] = useState(0);

    const builtInExtensions = useMemo(() => {
      const base = codeHighlighting
        ? [
            StarterKit.configure({ codeBlock: false }),
            CodeBlockLowlight.configure({ lowlight: lowlightInstance }),
          ]
        : [StarterKit];
      return [
        ...base,
        Placeholder.configure({ placeholder }),
        Image,
        Markdown.configure({ html: true, transformPastedText: false }),
        ...(showCount ? [CharacterCount.configure({})] : []),
      ];
    }, [codeHighlighting, placeholder, showCount]);

    // The editable area is the textbox a person types in: the name goes on it, not only on the
    // group around it and its toolbar.
    const name = label || "Rich text editor";
    const editor = useEditor({
      extensions: [...builtInExtensions, ...(extensions ?? [])],
      content: value ?? defaultValue ?? "",
      editable: !disabled,
      editorProps: { attributes: editableAttributes(name) },
      onUpdate: ({ editor: e }) => {
        onValueChange?.(htmlOf(e));
        if (onMarkdownChange) {
          onMarkdownChange(getMarkdownStorage(e)?.getMarkdown() ?? "");
        }
      },
    });

    useEffect(() => {
      if (editor && value !== undefined && htmlOf(editor) !== value) {
        editor.commands.setContent(value);
      }
    }, [editor, value]);

    useEffect(() => {
      if (editor) {
        editor.setEditable(!disabled);
      }
    }, [editor, disabled]);

    // A label that changes renames the editable area.
    useEffect(() => {
      editor?.setOptions({ editorProps: { attributes: editableAttributes(name) } });
    }, [editor, name]);

    // Force re-render on selection / state change so toolbar active states update.
    useEffect(() => {
      if (!editor) return;
      const update = () => forceRender((n) => n + 1);
      editor.on("selectionUpdate", update);
      editor.on("transaction", update);
      return () => {
        editor.off("selectionUpdate", update);
        editor.off("transaction", update);
      };
    }, [editor]);

    useImperativeHandle(
      ref,
      () => ({
        editor,
        getMarkdown: () => (editor ? (getMarkdownStorage(editor)?.getMarkdown() ?? "") : ""),
        getHTML: () => (editor ? htmlOf(editor) : ""),
      }),
      [editor],
    );

    if (!editor) return null;

    const handleInsertLink = () => {
      const current = editor.getAttributes("link").href as string | undefined;
      const url =
        typeof window !== "undefined" ? window.prompt("Enter URL", current ?? "https://") : null;
      if (url === null) return;
      if (url === "") {
        editor.chain().focus().extendMarkRange("link").unsetLink().run();
        return;
      }
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    };

    const handleInsertImage = () => {
      if (onImageUpload) {
        fileInputRef.current?.click();
        return;
      }
      const url =
        typeof window !== "undefined" ? window.prompt("Enter image URL", "https://") : null;
      if (!url) return;
      editor.chain().focus().setImage({ src: url }).run();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !onImageUpload) return;
      try {
        const url = await onImageUpload(file);
        editor.chain().focus().setImage({ src: url }).run();
      } finally {
        // Reset so the same file can be re-selected.
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };

    const items = resolveToolbar(toolbar);
    const chars = showCount ? (editor.storage.characterCount?.characters?.() ?? 0) : 0;
    const words = showCount ? (editor.storage.characterCount?.words?.() ?? 0) : 0;

    const renderToolbarItem = (item: ToolbarItem, idx: number): ReactNode => {
      switch (item) {
        case "separator":
          return <div key={`sep-${idx}`} className="wui-editor__toolbar-sep" aria-hidden="true" />;
        case "bold":
          return (
            <ToolbarBtn
              key="bold"
              action={() => editor.chain().focus().toggleBold().run()}
              isActive={editor.isActive("bold")}
              label={strings.bold}
              shortcut="Ctrl/Cmd+B"
            >
              <strong>B</strong>
            </ToolbarBtn>
          );
        case "italic":
          return (
            <ToolbarBtn
              key="italic"
              action={() => editor.chain().focus().toggleItalic().run()}
              isActive={editor.isActive("italic")}
              label={strings.italic}
              shortcut="Ctrl/Cmd+I"
            >
              <em>I</em>
            </ToolbarBtn>
          );
        case "strike":
          return (
            <ToolbarBtn
              key="strike"
              action={() => editor.chain().focus().toggleStrike().run()}
              isActive={editor.isActive("strike")}
              label={strings.strike}
              shortcut="Ctrl/Cmd+Shift+X"
            >
              <s>S</s>
            </ToolbarBtn>
          );
        case "h1":
          return (
            <ToolbarBtn
              key="h1"
              action={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              isActive={editor.isActive("heading", { level: 1 })}
              label={`H1 ${strings.heading(1, format)}`}
              shortcut="Ctrl/Cmd+Alt+1"
            >
              H1
            </ToolbarBtn>
          );
        case "h2":
          return (
            <ToolbarBtn
              key="h2"
              action={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              isActive={editor.isActive("heading", { level: 2 })}
              label={`H2 ${strings.heading(2, format)}`}
              shortcut="Ctrl/Cmd+Alt+2"
            >
              H2
            </ToolbarBtn>
          );
        case "h3":
          return (
            <ToolbarBtn
              key="h3"
              action={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              isActive={editor.isActive("heading", { level: 3 })}
              label={`H3 ${strings.heading(3, format)}`}
              shortcut="Ctrl/Cmd+Alt+3"
            >
              H3
            </ToolbarBtn>
          );
        case "bulletList":
          return (
            <ToolbarBtn
              key="bulletList"
              action={() => editor.chain().focus().toggleBulletList().run()}
              isActive={editor.isActive("bulletList")}
              label={strings.bulletList}
              shortcut="Ctrl/Cmd+Shift+8"
            >
              &bull;
            </ToolbarBtn>
          );
        case "orderedList":
          return (
            <ToolbarBtn
              key="orderedList"
              action={() => editor.chain().focus().toggleOrderedList().run()}
              isActive={editor.isActive("orderedList")}
              label={`1. ${strings.orderedList}`}
              shortcut="Ctrl/Cmd+Shift+7"
            >
              1.
            </ToolbarBtn>
          );
        case "blockquote":
          return (
            <ToolbarBtn
              key="blockquote"
              action={() => editor.chain().focus().toggleBlockquote().run()}
              isActive={editor.isActive("blockquote")}
              label={strings.blockquote}
              shortcut="Ctrl/Cmd+Shift+B"
            >
              &ldquo;
            </ToolbarBtn>
          );
        case "code":
          return (
            <ToolbarBtn
              key="code"
              action={() => editor.chain().focus().toggleCode().run()}
              isActive={editor.isActive("code")}
              label={strings.code}
              shortcut="Ctrl/Cmd+E"
            >
              {"</>"}
            </ToolbarBtn>
          );
        case "codeBlock":
          return (
            <ToolbarBtn
              key="codeBlock"
              action={() => editor.chain().focus().toggleCodeBlock().run()}
              isActive={editor.isActive("codeBlock")}
              label={strings.codeBlock}
              shortcut="Ctrl/Cmd+Alt+C"
            >
              {"{ }"}
            </ToolbarBtn>
          );
        case "link":
          return (
            <ToolbarBtn
              key="link"
              action={handleInsertLink}
              isActive={editor.isActive("link")}
              label={strings.link}
              shortcut="Ctrl/Cmd+K"
            >
              <span aria-hidden="true">&#128279;</span>
            </ToolbarBtn>
          );
        case "image":
          return (
            <ToolbarBtn key="image" action={handleInsertImage} label={strings.image}>
              <span aria-hidden="true">&#128247;</span>
            </ToolbarBtn>
          );
        case "undo":
          return (
            <ToolbarBtn
              key="undo"
              action={() => editor.chain().focus().undo().run()}
              label={strings.undo}
              shortcut="Ctrl/Cmd+Z"
              disabled={!editor.can().undo()}
            >
              <span aria-hidden="true">&#8630;</span>
            </ToolbarBtn>
          );
        case "redo":
          return (
            <ToolbarBtn
              key="redo"
              action={() => editor.chain().focus().redo().run()}
              label={strings.redo}
              shortcut="Ctrl/Cmd+Shift+Z"
              disabled={!editor.can().redo()}
            >
              <span aria-hidden="true">&#8631;</span>
            </ToolbarBtn>
          );
        default:
          return null;
      }
    };

    return (
      // biome-ignore lint/a11y/useSemanticElements: the element Biome offers for role="group" is <fieldset>, which groups form controls and joins `form.elements`; this groups a toolbar and a contenteditable document under one name, which the ARIA group on a div does without that.
      <div
        ref={rootRef}
        className={cn("wui-editor", className)}
        data-wui-component="editor"
        data-disabled={disabled ? "" : undefined}
        role="group"
        aria-label={name}
      >
        <div className="wui-editor__toolbar" role="toolbar" aria-label={strings.toolbar}>
          {items.map((item, idx) => renderToolbarItem(item, idx))}
        </div>
        {onImageUpload ? (
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="wui-editor__file-input"
            aria-hidden="true"
            tabIndex={-1}
            onChange={handleFileChange}
          />
        ) : null}
        <div className="wui-editor__content">
          <EditorContent editor={editor} />
        </div>
        {bubbleMenu ? (
          <BubbleMenu editor={editor} className="wui-editor__bubble" options={{ placement: "top" }}>
            <div
              className="wui-editor__bubble-inner"
              role="toolbar"
              aria-label={strings.selectionToolbar}
            >
              <ToolbarBtn
                action={() => editor.chain().focus().toggleBold().run()}
                isActive={editor.isActive("bold")}
                label={strings.bold}
                shortcut="Ctrl/Cmd+B"
              >
                <strong>B</strong>
              </ToolbarBtn>
              <ToolbarBtn
                action={() => editor.chain().focus().toggleItalic().run()}
                isActive={editor.isActive("italic")}
                label={strings.italic}
                shortcut="Ctrl/Cmd+I"
              >
                <em>I</em>
              </ToolbarBtn>
              <ToolbarBtn
                action={handleInsertLink}
                isActive={editor.isActive("link")}
                label={strings.link}
                shortcut="Ctrl/Cmd+K"
              >
                <span aria-hidden="true">&#128279;</span>
              </ToolbarBtn>
            </div>
          </BubbleMenu>
        ) : null}
        {showCount ? (
          <div className="wui-editor__count" aria-live="polite" data-testid="editor-count">
            {strings.count(chars, words, format)}
          </div>
        ) : null}
      </div>
    );
  },
);
Editor.displayName = "Editor";
