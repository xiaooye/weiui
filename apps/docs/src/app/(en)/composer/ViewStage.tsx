"use client";

import { type Document as DesignDocument, viewRules } from "@weiui/composer-engine";
import type { GenDocumentInput } from "@weiui/genui";
import { GenView } from "@weiui/genui/react/view";
import { type ComponentProps, type ReactNode, type Ref, useMemo } from "react";

type ViewProps = ComponentProps<typeof GenView>;
type Placeholder = (props: { children?: ReactNode; ref?: Ref<HTMLDivElement> }) => ReactNode;

/** One placeholder per name, for the page's life: a new one each time would remount the block. */
const placeholders = new Map<string, Placeholder>();
function placeholderOf(name: string): Placeholder {
  const known = placeholders.get(name);
  if (known) return known;
  const made: Placeholder = ({ children, ref }) => (
    <div ref={ref} className="wc-block">
      <span className="wc-block-name">{`Block · ${name}`}</span>
      {children}
    </div>
  );
  placeholders.set(name, made);
  return made;
}

/**
 * A view on the canvas, drawn as an application draws it: with its sample data in place of the
 * application's, and a labelled box for each component the application wrote itself.
 */
export function ViewStage({
  doc,
  locale,
  components,
  adapters,
}: {
  doc: DesignDocument;
  locale: string;
  components: ViewProps["components"];
  adapters: ViewProps["adapters"];
}) {
  const blocks = useMemo(
    () =>
      Object.fromEntries(
        doc.nodes.flatMap((node) => {
          const name = node.component === "Block" ? node.props?.name : undefined;
          return typeof name === "string" ? [[name, placeholderOf(name)]] : [];
        }),
      ) as NonNullable<ViewProps["blocks"]>,
    [doc],
  );
  // Overlays stay in the frame, out of the page's top layer.
  const surface = { contained: true } as object;
  return (
    <GenView
      {...surface}
      document={doc as unknown as GenDocumentInput}
      catalog={viewRules}
      data={doc.data ?? {}}
      blocks={blocks}
      components={components}
      adapters={adapters}
      locale={locale}
    />
  );
}
