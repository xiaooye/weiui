/** File exchange is independent of the renderer and of the host's command handlers. */

export {
  applyProposal,
  type ExchangePolicy,
  type ExchangeSave,
  projectDesign,
} from "./exchange/host";
export {
  type ExchangeChange,
  type ExchangeIssue,
  type ExchangeProposal,
  type ExchangeResult,
  type Projection,
  type ProjectionNode,
  proposeChanges,
  readProjection,
  readProposal,
  reviewProposal,
} from "./exchange/projection";
export {
  type ExchangeDiff,
  reviewSelection,
  type SelectionIssue,
  type SelectionResult,
} from "./exchange/selection";
export type { JsonValue } from "./format";
