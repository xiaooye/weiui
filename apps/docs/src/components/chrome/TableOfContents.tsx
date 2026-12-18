"use client";

import { Heading, Link } from "@weiui/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useMessages } from "../../i18n/client";

interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
  /** The heading's language, where it is not the page's: an untranslated page's English outline. */
  lang?: string;
}

/** How far below the top of the window a heading counts as reached: under the sticky header. */
const REACHED_AT = 96;

/**
 * The page's own section headings: the ones the MDX pipeline gave an anchor (`rehype-slug`).
 * A heading inside a live demo is part of the demo, not of the page's outline.
 */
function pageHeadings(main: Element): HTMLElement[] {
  return Array.from(main.querySelectorAll<HTMLElement>("h2[id], h3[id]")).filter(
    (node) => node.closest(".wui-preview") === null,
  );
}

export function TableOfContents() {
  const pathname = usePathname();
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const [active, setActive] = useState<string>("");

  // The layout, and so this component, stays mounted from page to page: read the outline again
  // for each page, and again when the page's content changes under it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the pathname is what says the page changed
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    let nodes: HTMLElement[] = [];
    let seen: string | undefined;

    const mark = () => {
      let current = "";
      for (const node of nodes) {
        if (node.getBoundingClientRect().top <= REACHED_AT) current = node.id;
        else break;
      }
      // At the end of the page the last sections may never reach the top: the last one is current.
      const atEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atEnd && nodes.length > 0) current = nodes[nodes.length - 1]?.id ?? current;
      setActive(current);
    };

    const read = () => {
      nodes = pageHeadings(main);
      const next: TocHeading[] = nodes.map((node) => ({
        id: node.id,
        text: node.textContent ?? "",
        level: node.tagName === "H2" ? 2 : 3,
        lang: main.querySelector<HTMLElement>("[data-fallback-content]")?.contains(node)
          ? (node.closest("[lang]")?.getAttribute("lang") ?? undefined)
          : undefined,
      }));
      // A demo changing under the page is no change to its outline: keep the list as it is.
      const key = next.map((h) => `${h.level}:${h.id}:${h.text}:${h.lang ?? ""}`).join("\n");
      if (key !== seen) {
        seen = key;
        setHeadings(next);
      }
      mark();
    };

    read();
    let frame = 0;
    const onScroll = () => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        mark();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const observer = new MutationObserver(read);
    observer.observe(main, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  const messages = useMessages();
  if (headings.length === 0) return null;

  return (
    <nav className="wui-docs-toc" aria-label={messages.toc.title}>
      <Heading level={2} className="wui-docs-toc__title">
        {messages.toc.title}
      </Heading>
      <ul className="wui-docs-toc__list">
        {headings.map((h) => (
          <li key={h.id}>
            <Link
              href={`#${h.id}`}
              underline="none"
              className="wui-docs-toc__link"
              data-level={h.level}
              lang={h.lang}
              data-active={active === h.id || undefined}
              aria-current={active === h.id ? "location" : undefined}
            >
              {h.text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
