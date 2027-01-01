import { createReaderProgressController, type ReaderProgressController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseReaderProgressOptions {
  /** How far of all the reader is, 0 to 1. */
  value: number;
  /** What stands at a share of all: the name of its chapter. */
  formatValue?: (value: number) => string;
  /** The line was let go at a share of all. Without it, it cannot be pulled. */
  onSeek?: (value: number) => void;
  /** Called with where it is pulled to, and with nothing once it is let go. */
  onPull?: (value: number | undefined) => void;
  /** The least it is moved by, as a share of all. @default 0.001 */
  step?: number;
}

/** Core's reader progress, bound to the calling component. */
export function useReaderProgress(options: UseReaderProgressOptions): ReaderProgressController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("readerProgress");
  const [controller] = useCoreController(() =>
    createReaderProgressController({
      ...text,
      value: () => latest.current.value,
      // Read as they are now: whether there is one decides what the line is.
      get formatValue() {
        return latest.current.formatValue;
      },
      onPull: (value) => latest.current.onPull?.(value),
      step: () => latest.current.step,
      get onSeek() {
        return latest.current.onSeek;
      },
    }),
  );
  return controller;
}
