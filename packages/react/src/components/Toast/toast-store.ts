import {
  type PageToast,
  toast as pageToast,
  type ShowToast,
  type ToastAction,
  toastQueue,
} from "@weiui/core";
import type { ReactNode } from "react";

export type { ToastAction };

/** A toast of the page's queue, as React renders it: its title and description are nodes. */
type ToastItem = PageToast<ReactNode>;

type Listener = () => void;

/*
 * The page's one queue, Core's (`toastQueue`): every `toast()` call writes to it and every
 * `<Toaster>` shows it. Creating it reads no clock and touches no page, so importing this module
 * is safe anywhere.
 */

export function addToast(
  props: Omit<ToastItem, "id" | "duration"> & { duration?: number },
): string {
  return toastQueue.add(props);
}

export function updateToast(id: string, partial: Partial<Omit<ToastItem, "id">>) {
  toastQueue.update(id, partial);
}

export function removeToast(id: string) {
  toastQueue.dismiss(id);
}

export function getToasts(): ToastItem[] {
  // The queue hands out a read-only view of what `toast()` was given, React's nodes; this
  // function's signature has always said a plain array.
  return toastQueue.getToasts() as ToastItem[];
}
export function subscribe(listener: Listener): () => void {
  return toastQueue.subscribe(() => listener());
}

/** Core's `toast()`, its content React's nodes: `toast.success`, `.destructive`, `.warning`, `.dismiss`, `.promise`. */
export const toast: ShowToast<ReactNode> = pageToast;
