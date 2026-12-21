/*
 * The AI components' blueprints (the `ai` entry: docs/design/ai-components.md), by the file each
 * is written in, `ai/<file>`: spread into `blueprintFiles`.
 */
import type { Blueprint } from "../../format";
import { citations } from "./citations";
import { codeBlock } from "./code-block";
import { confirmation } from "./confirmation";
import { message } from "./message";
import { messageFeedback } from "./message-feedback";
import { messageList } from "./message-list";
import { promptAttachments } from "./prompt-attachments";
import { promptInput } from "./prompt-input";
import { promptSuggestions } from "./prompt-suggestions";
import { promptTrigger } from "./prompt-trigger";
import { reasoning } from "./reasoning";
import { responseError } from "./response-error";
import { sourceCard } from "./source-card";
import { streamingText } from "./streaming-text";
import { taskList } from "./task-list";
import { toolCall } from "./tool-call";
import { usageMeter } from "./usage-meter";
import { workingStatus } from "./working-status";

export const aiBlueprintFiles: Readonly<Record<string, Blueprint>> = {
  "ai/citations": citations,
  "ai/code-block": codeBlock,
  "ai/confirmation": confirmation,
  "ai/message": message,
  "ai/message-feedback": messageFeedback,
  "ai/message-list": messageList,
  "ai/prompt-attachments": promptAttachments,
  "ai/prompt-input": promptInput,
  "ai/prompt-suggestions": promptSuggestions,
  "ai/prompt-trigger": promptTrigger,
  "ai/reasoning": reasoning,
  "ai/response-error": responseError,
  "ai/source-card": sourceCard,
  "ai/streaming-text": streamingText,
  "ai/task-list": taskList,
  "ai/tool-call": toolCall,
  "ai/usage-meter": usageMeter,
  "ai/working-status": workingStatus,
};
