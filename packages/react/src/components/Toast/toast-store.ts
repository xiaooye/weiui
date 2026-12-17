import { createToastQueue } from "@weiui/core";
import type { ReactNode } from "react";

type ToastVariant = "default" | "success" | "destructive" | "warning" | "loading";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastItem {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  variant: ToastVariant;
  duration: number;
  action?: ToastAction;
}

type Listener = () => void;

/**
 * The one queue every `toast()` call writes to and every `<Toaster>` shows. Creating it reads no
 * clock and touches no page, so importing this module is safe anywhere.
 */
const queue = createToastQueue<ToastItem>();

export function addToast(
  props: Omit<ToastItem, "id" | "duration"> & { duration?: number },
): string {
  return queue.add(props);
}

export function updateToast(id: string, partial: Partial<Omit<ToastItem, "id">>) {
  queue.update(id, partial);
}

export function removeToast(id: string) {
  queue.dismiss(id);
}

export function getToasts(): ToastItem[] {
  // The queue hands out a read-only view; this function's signature has always said a plain array.
  return queue.getToasts() as ToastItem[];
}
export function subscribe(listener: Listener): () => void {
  return queue.subscribe(() => listener());
}

// Convenience functions
export function toast(title: ReactNode, opts?: Partial<Omit<ToastItem, "id" | "title">>) {
  return addToast({ title, variant: "default", ...opts });
}
toast.success = (title: ReactNode, opts?: Partial<Omit<ToastItem, "id" | "title" | "variant">>) =>
  addToast({ title, variant: "success", ...opts });
toast.destructive = (
  title: ReactNode,
  opts?: Partial<Omit<ToastItem, "id" | "title" | "variant">>,
) => addToast({ title, variant: "destructive", ...opts });
toast.warning = (title: ReactNode, opts?: Partial<Omit<ToastItem, "id" | "title" | "variant">>) =>
  addToast({ title, variant: "warning", ...opts });
toast.dismiss = (id?: string) => {
  if (id) {
    removeToast(id);
    return;
  }
  queue.dismissAll();
};

type PromiseMessages<T> = {
  loading: ReactNode;
  success: ReactNode | ((value: T) => ReactNode);
  error: ReactNode | ((err: unknown) => ReactNode);
};

toast.promise = function promise<T>(p: Promise<T>, messages: PromiseMessages<T>): Promise<T> {
  const id = addToast({
    title: messages.loading,
    variant: "loading",
    duration: 0, // persistent until resolved
  });
  p.then(
    (value) => {
      const title =
        typeof messages.success === "function"
          ? (messages.success as (v: T) => ReactNode)(value)
          : messages.success;
      updateToast(id, { title, variant: "success", duration: 4000 });
      queue.dismissAfter(id, 4000);
    },
    (err) => {
      const title =
        typeof messages.error === "function"
          ? (messages.error as (e: unknown) => ReactNode)(err)
          : messages.error;
      updateToast(id, { title, variant: "destructive", duration: 6000 });
      queue.dismissAfter(id, 6000);
    },
  );
  return p;
};
