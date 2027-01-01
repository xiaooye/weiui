/*
 * `@weiui/genui`: generative UI for WeiUI, framework-neutral. A document format a model emits,
 * a catalog derived from the component specification, JSON Schema for it, validation and repair,
 * incremental reading of a stream, repeats and expressions over data (JSON, never code), plain
 * text and canonical forms, and actions as the only effect. Renderers live on subpaths
 * (`@weiui/genui/react`).
 */

export {
  type ActionContext,
  type ActionDispatcher,
  type ActionDispatcherOptions,
  type ActionDispatcherState,
  type ActionHandler,
  type ConfirmationRequest,
  createActionDispatcher,
  type DispatchResult,
  type DispatchWhere,
} from "./actions";
export {
  type CanonicalizeOptions,
  canonicalize,
  canonicalJson,
  toDocument,
} from "./canonical";
export {
  type ActionDefinition,
  ALL_COMPONENTS,
  type Catalog,
  type CatalogOptions,
  createCatalog,
  DEFAULT_COMPONENTS,
} from "./catalog/catalog";
export type {
  CatalogComponent,
  ChildrenRule,
  ComponentKind,
  PropDef,
  PropType,
} from "./catalog/types";
export { fromNestedTree, type NestedNode } from "./convert";
export { createDataStore, type DataStore } from "./data";
export {
  DATE_PATTERN,
  type DateRange,
  formatDates,
  fromLocalDate,
  isCalendarDate,
  isDateRange,
  toLocalDate,
} from "./dates";
export { describeCatalog } from "./describe";
export {
  canonicalLocale,
  describeOps,
  EVALUATION_BUDGET,
  EXPRESSION_OPS,
  type ExprContext,
  evaluate,
  isComputed,
  truthy,
} from "./expr";
export { AT_PROPS, MOTION_WORDS } from "./fields";
export {
  DEFAULT_LIMITS,
  GEN_EVENTS,
  GENUI_FORMAT,
  GENUI_MINOR_VERSION,
  GENUI_VERSION,
  type GenAt,
  type GenBinding,
  type GenDocumentInput,
  type GenError,
  type GenErrorCode,
  type GenEvent,
  type GenExpr,
  type GenHandler,
  type GenLimits,
  type GenLive,
  type GenMotion,
  type GenNode,
  type GenNodeInput,
  type GenRepeat,
  type GenShow,
  type GenTree,
  type GenVersion,
  ID_PATTERN,
  isValidId,
  type JsonObject,
  type JsonValue,
  parseVersion,
  ROOM_SIZE_NAMES,
  type RoomSize,
  VIEW_EVENTS,
} from "./format";
export {
  type CollectedForm,
  type CollectedItem,
  collectForm,
  collectItems,
  contextOf,
  type Expansion,
  expandTree,
  findInstance,
  type Instance,
  type InvalidControl,
  instanceKey,
  itemScope,
  type RenderEnv,
  type RepeatList,
  type ResolvedNode,
  readBinding,
  readList,
  resolveNode,
  walkInstances,
} from "./instances";
export { getAt, parsePointer } from "./json";
export type { ParamsSchema } from "./params";
export {
  type Anchor,
  anchorsOf,
  type DataRef,
  itemKeys,
  parseRef,
  REF_PATTERN,
  type Resolved,
  resolveRef,
  type Scope,
} from "./refs";
export { documentSchema, patchSchema, type SchemaOptions } from "./schema";
export {
  applyOp,
  createDocumentStream,
  createPatchStream,
  GEN_FIELDS,
  GEN_OPS,
  type GenField,
  type GenOp,
  type GenPatchStream,
  type GenSource,
  type GenStream,
  OP_EXAMPLES,
  type PatchStreamOptions,
  sameNode,
  staticSource,
} from "./stream";
export { type PlainTextOptions, toPlainText } from "./text";
export {
  buildTree,
  type DocumentHeader,
  readHeader,
  type ValidateOptions,
  type ValidationResult,
  validateDocument,
  validateNode,
} from "./validate";
