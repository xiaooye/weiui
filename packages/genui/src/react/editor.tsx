"use client";

/*
 * `@weiui/genui/react/editor`: what Editor (opt-in, React only) renders with. It imports only
 * `@weiui/react/editor`, so a host that opts in to anything else never bundles Tiptap:
 *
 *   <GenUI components={{ ...standardComponents, ...editorComponents }} adapters={editorAdapters} />
 */

import { Editor } from "@weiui/react/editor";
import { type Adapter, Contents, open, type ReactComponents } from "./adapters";

export const editorComponents: ReactComponents = { Editor };

export const editorAdapters: Readonly<Record<string, Adapter>> = {
  Editor: {
    uses: ["Editor"],
    render: ({ C, props, attrs, fire }) => {
      const Component = open(C.Editor);
      return (
        <Contents attrs={attrs}>
          <Component {...props} onValueChange={() => fire("change")} />
        </Contents>
      );
    },
  },
};
