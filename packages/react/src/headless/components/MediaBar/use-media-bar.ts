import { createMediaBarController, type MediaBarController } from "@weiui/core";
import { useRef } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useLatest } from "../../hooks/use-core-controller";
import { readDirection } from "../../utils/page";
export interface UseMediaBarOptions {
  /** Where it was, in seconds, as it last started, stopped or jumped. */
  position?: number;
  /** How long it is, in seconds. */
  duration?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. @default 0 */
  rate?: number;
  onPrevious?: () => void;
  onNext?: () => void;
  /** Called with where a reader puts its line, in seconds. */
  onSeek?: (seconds: number) => void;
}

/** Core's bar of what plays, bound to the calling component. It always reads the options of the latest render. */
export function useMediaBar(options: UseMediaBarOptions): MediaBarController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("mediaBar");
  const controller = useRef<MediaBarController | null>(null);
  controller.current ??= createMediaBarController({
    ...text,
    position: () => latest.current.position,
    duration: () => latest.current.duration,
    rate: () => latest.current.rate,
    get onPrevious() {
      return latest.current.onPrevious;
    },
    get onNext() {
      return latest.current.onNext;
    },
    onSeek: (seconds) => latest.current.onSeek?.(seconds),
    direction: readDirection,
  });
  return controller.current;
}
