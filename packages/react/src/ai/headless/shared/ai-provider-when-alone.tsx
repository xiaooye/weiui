"use client";
import type { AnnounceMode } from "@weiui/core/ai";
import type { ReactNode } from "react";
import { AiProvider, useAiConfig } from "./ai-provider";

export interface AiProviderWhenAloneProps {
  /** How the provider it renders speaks, when it renders one. */
  announce?: AnnounceMode | undefined;
  children?: ReactNode;
}

/**
 * Its children, inside an `AiProvider` given `announce` when none is around them: what a
 * component that owns the announcer when it stands alone renders around itself (a blueprint's
 * `provider: "ai"`, a message list). (What generated components call.)
 */
export function AiProviderWhenAlone({ announce, children }: AiProviderWhenAloneProps) {
  const { provided } = useAiConfig();
  return provided ? children : <AiProvider announce={announce}>{children}</AiProvider>;
}
