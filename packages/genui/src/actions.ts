/*
 * Actions: the only way a generated interface affects anything. A node names an action the host
 * declared, with parameters written out or computed from data by expressions; when the user
 * presses, changes or submits, the dispatcher computes the parameters (in the scope of the item the
 * node shows, inside a repeat), checks the name and the parameters again, and calls the host's
 * handler with them, the current data and, for a submit, the values of the form's controls. An action the host marks destructive waits for the user's approval in a
 * confirmation (docs/design/ai-components.md §8.4): the safe choice first, nothing automatic, the
 * host's words in it and never the model's. No handler is ever code from the document.
 */

import type { Catalog } from "./catalog/catalog";
import { evaluate, isComputed } from "./expr";
import type { GenError, GenEvent, GenNode, JsonObject, JsonValue } from "./format";
import { genError } from "./format";
import { defineOwn, isPlainObject } from "./json";
import { checkParams } from "./params";
import type { Scope } from "./refs";

export interface ActionContext {
  readonly action: string;
  readonly event: GenEvent;
  readonly nodeId: string;
  /** The data when the user acted: form values, open sections, everything bound. */
  readonly data: JsonObject;
  /**
   * For a submit: the values of the controls inside the submitting node, by name (or id when it
   * has none); a control repeated inside it gives a list.
   */
  readonly values?: JsonObject;
  /** Inside a repeat: the key of the item whose node the user acted on. */
  readonly itemKey?: string;
}

/** Where the user acted: what parameter expressions read, and what a submit collected. */
export interface DispatchWhere {
  readonly scope?: Scope;
  readonly locale?: string;
  readonly timeZone?: string;
  readonly values?: JsonObject;
}

export type ActionHandler = (params: JsonObject, context: ActionContext) => unknown;

/** A destructive action waiting for the user. Its text is the host's. */
export interface ConfirmationRequest {
  readonly id: number;
  readonly action: string;
  readonly params: JsonObject;
  readonly context: ActionContext;
  readonly title: string;
  readonly description?: string;
  readonly approveLabel?: string;
  readonly denyLabel?: string;
  readonly status: "pending" | "approved" | "denied";
}

export type DispatchResult =
  | { readonly status: "none" }
  | { readonly status: "ran"; readonly result: unknown }
  | { readonly status: "confirming"; readonly request: ConfirmationRequest }
  | { readonly status: "busy" }
  | { readonly status: "rejected"; readonly errors: readonly GenError[] };

export interface ActionDispatcherOptions {
  readonly catalog: Catalog;
  /** Handlers by action name. */
  readonly handlers?: Readonly<Record<string, ActionHandler>>;
  /** Called for an action with no handler of its own (and the place to log every one). */
  readonly onAction?: (action: string, params: JsonObject, context: ActionContext) => unknown;
  /** Called when the document names an action badly: errors to send back to the model. */
  readonly onReject?: (errors: readonly GenError[]) => void;
}

export interface ActionDispatcherState {
  /** The confirmation shown now, if any; it stays, decided, until the next one. */
  readonly request: ConfirmationRequest | undefined;
}

export interface ActionDispatcher {
  /** The user did `event` on `node`. */
  dispatch(node: GenNode, event: GenEvent, data: JsonObject, where?: DispatchWhere): DispatchResult;
  /** Runs the waiting action. Anything but the pending request's id does nothing. */
  approve(id: number): DispatchResult;
  deny(id: number): void;
  getState(): ActionDispatcherState;
  subscribe(listener: () => void): () => void;
}

export function createActionDispatcher(options: ActionDispatcherOptions): ActionDispatcher {
  const { catalog } = options;
  let state: ActionDispatcherState = { request: undefined };
  let nextId = 1;
  const listeners = new Set<() => void>();
  const set = (next: ActionDispatcherState) => {
    state = next;
    for (const listener of [...listeners]) listener();
  };
  const reject = (errors: GenError[]): DispatchResult => {
    options.onReject?.(errors);
    return { status: "rejected", errors };
  };
  const run = (action: string, params: JsonObject, context: ActionContext): DispatchResult => {
    const handler = options.handlers?.[action];
    const result =
      handler !== undefined && Object.hasOwn(options.handlers ?? {}, action)
        ? handler(params, context)
        : options.onAction?.(action, params, context);
    return { status: "ran", result };
  };

  return {
    dispatch(node, event, data, where = {}) {
      const handler = Object.hasOwn(node.on, event) ? node.on[event] : undefined;
      if (handler === undefined) return { status: "none" };
      const at = `nodes.${node.id}.on.${event}`;
      const definition = catalog.actions.get(handler.action);
      if (definition === undefined) {
        return reject([
          genError(
            "unknown-action",
            `${at}.action`,
            `"${handler.action}" is not an action of this host.`,
            `Use one of: ${[...catalog.actions.keys()].join(", ")}.`,
            node.id,
          ),
        ]);
      }
      const params = computeParams(handler.params ?? {}, data, where, catalog);
      const problems =
        definition.params === undefined
          ? Object.keys(params).length > 0
            ? [
                genError(
                  "invalid-params",
                  `${at}.params`,
                  `"${handler.action}" takes no parameters.`,
                  "Leave params out.",
                  node.id,
                ),
              ]
            : []
          : checkParams(params, definition.params, `${at}.params`, node.id);
      if (problems.length > 0) return reject(problems);
      const context: ActionContext = {
        action: handler.action,
        event,
        nodeId: node.id,
        data,
        ...(where.values === undefined ? {} : { values: where.values }),
        ...(where.scope === undefined ? {} : { itemKey: where.scope.key }),
      };
      if (definition.destructive !== true) return run(handler.action, params, context);
      if (state.request?.status === "pending") return { status: "busy" };
      const request: ConfirmationRequest = {
        id: nextId++,
        action: handler.action,
        params,
        context,
        title: definition.confirm?.title ?? definition.description ?? handler.action,
        ...(definition.confirm?.description === undefined
          ? {}
          : { description: definition.confirm.description }),
        ...(definition.confirm?.approveLabel === undefined
          ? {}
          : { approveLabel: definition.confirm.approveLabel }),
        ...(definition.confirm?.denyLabel === undefined
          ? {}
          : { denyLabel: definition.confirm.denyLabel }),
        status: "pending",
      };
      set({ request });
      return { status: "confirming", request };
    },
    approve(id) {
      const request = state.request;
      if (request === undefined || request.id !== id || request.status !== "pending") {
        return { status: "none" };
      }
      set({ request: { ...request, status: "approved" } });
      return run(request.action, request.params, request.context);
    },
    deny(id) {
      const request = state.request;
      if (request === undefined || request.id !== id || request.status !== "pending") return;
      set({ request: { ...request, status: "denied" } });
    },
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Parameters as the handler gets them: every expression in them computed where the user acted.
 * The top-level object is the parameters themselves, never an expression.
 */
function computeParams(
  params: JsonObject,
  data: JsonObject,
  where: DispatchWhere,
  catalog: Catalog,
): JsonObject {
  const context = {
    data,
    scope: where.scope,
    locale: where.locale ?? "en",
    ...(where.timeZone === undefined ? {} : { timeZone: where.timeZone }),
    maxString: catalog.limits.maxStringLength,
  };
  const compute = (value: JsonValue): JsonValue => {
    if (isComputed(value)) return evaluate(value, context);
    if (Array.isArray(value)) return value.map(compute);
    if (isPlainObject(value)) {
      const out: JsonObject = {};
      for (const [key, item] of Object.entries(value))
        defineOwn(out, key, compute(item as JsonValue));
      return out;
    }
    return value;
  };
  const out: JsonObject = {};
  for (const [key, value] of Object.entries(params)) {
    const computed = compute(value);
    // A computed parameter that came to nothing is left out, as if not given.
    if (!(computed === null && isComputed(value))) defineOwn(out, key, computed);
  }
  return out;
}
