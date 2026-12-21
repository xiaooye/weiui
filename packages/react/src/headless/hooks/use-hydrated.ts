import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

/**
 * Whether this render may use the page: `false` on the server and in the render that hydrates
 * the server's markup, `true` from then on and in any render that does not hydrate. What a
 * component renders only in a browser (a portal into `document.body`) waits for it, so the
 * render that hydrates matches what the server sent.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscription, inBrowser, onServer);
}
