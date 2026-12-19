"use client";

/*
 * Group C's adapters, the awkward ones: CommandPalette, Toast, Toaster, FileUpload, InputOTP.
 * What a document cannot say stays out (a palette's shortcut, a toast's queue, the files a person
 * chose): see each profile's reasons.
 */

import { useState } from "react";
import {
  type Adapter,
  type AdapterProps,
  collected,
  inlineIn,
  omit,
  open,
  plain,
  withAccessibleName,
} from "./adapters";

/**
 * A toast asks its owner to remove it (its close button, its time, its action). Here the owner is
 * the node: once asked, it is gone. A Toaster's own toasts come from the page's queue, which the
 * host fills; a document has no way to.
 */
function ToastNode({ C, props, attrs, fire }: AdapterProps) {
  const [gone, setGone] = useState(false);
  const Toast = open(C.Toast);
  if (gone) return null;
  return (
    <Toast {...props} {...attrs} onDismiss={() => setGone(true)} onAction={() => fire("press")} />
  );
}

export const hostAdapters: Readonly<Record<string, Adapter>> = {
  CommandPalette: {
    uses: ["CommandPalette"],
    collects: ["item"],
    render: ({ C, props, attrs, state, items, fireItem, container }) => {
      const Palette = open(C.CommandPalette);
      const commands = items("item");
      return (
        <Palette
          {...omit(props, "open")}
          {...inlineIn(container)}
          {...attrs}
          open={state?.value === true}
          onOpenChange={(next: boolean) => state?.set(next)}
          items={commands.map((command) => ({ ...command.props, id: command.key }))}
          onSelect={(chosen: { id: string }) => {
            const command = commands.find((candidate) => candidate.key === chosen.id);
            if (command !== undefined) fireItem(command, "press");
          }}
        />
      );
    },
  },
  "CommandPalette.item": collected,
  Toast: { uses: ["Toast"], render: ToastNode },
  Toaster: plain("Toaster", false),
  FileUpload: {
    uses: ["FileUpload"],
    render: ({ C, props, attrs, fire }) => {
      const FileUpload = open(C.FileUpload);
      // The files stay in the component: the event says only that the person chose some.
      return <FileUpload {...props} {...attrs} onFilesChange={() => fire("change")} />;
    },
  },
  InputOTP: {
    uses: ["InputOTP"],
    render: ({ C, props, attrs, state }) => {
      const InputOTP = open(C.InputOTP);
      return (
        <InputOTP
          {...withAccessibleName(omit(props, "value"))}
          {...attrs}
          value={typeof state?.value === "string" ? state.value : ""}
          onValueChange={(value: string) => state?.set(value)}
        />
      );
    },
  },
};
