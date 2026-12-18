import { createLiveText, type LiveText } from "@weiui/core";
import { useCallback, useEffect, useRef } from "react";

/**
 * Binds a status part — a live region the component renders with no children of its own — to
 * Core's `createLiveText`: returns the ref to give the region, which then says `text` (written a
 * frame after the region is added, at once after that). React never renders the region's
 * children; Core writes its text.
 */
export function useLiveText(text: string): (region: HTMLElement | null) => void {
  const latest = useRef(text);
  latest.current = text;
  const live = useRef<LiveText | null>(null);
  const ref = useCallback((region: HTMLElement | null) => {
    live.current?.dispose();
    live.current = region === null ? null : createLiveText(region);
    live.current?.say(latest.current);
  }, []);
  useEffect(() => {
    live.current?.say(text);
  }, [text]);
  useEffect(
    () => () => {
      live.current?.dispose();
      live.current = null;
    },
    [],
  );
  return ref;
}
