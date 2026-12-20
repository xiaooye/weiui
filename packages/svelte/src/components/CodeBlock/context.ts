// Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 1bfc79b784595280
import type { CodeBlockController } from "@weiui/core/ai";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What CodeBlock shares with its parts. */
export const CodeBlockContext = defineContext<
  CoreBinding<CodeBlockController> & {
    readonly ariaDescribedbyAttribute: string | null | undefined;
    readonly ariaLabelAttribute: string | null | undefined;
    readonly ariaLabelledbyAttribute: string | null | undefined;
  }
>("CodeBlock");
