"use client";

/*
 * `@weiui/genui/react/view`: a view, an application's own screen as a document, drawn at run time,
 * for one its owner may change without a release. It draws what the compiled form
 * (`@weiui/genui/compile`) does. Its document is checked once; the application's data is read by
 * reference, neither copied, limited nor checked, and every change goes to the application's `set`.
 *
 *   <GenView document={overview} data={data} actions={actions} set={set} blocks={{ weather }} />
 */

import {
  Alert,
  AppShellIndex,
  AppShellIndexGroup,
  AppShellIndexItem,
  AppShellNotice,
  AppShellPane,
  CollapsingHeader,
  FilterBar,
  GridItem,
  IconTile,
  Image,
  List,
  ListGroup,
  ListItem,
  LoadState,
  LocalTheme,
  MediaItem,
  Prose,
  ScrollArea,
  Skeleton,
  StackItem,
  VirtualList,
} from "@weiui/react";
import { PresenceGroup, Shift } from "@weiui/react/motion";
import { useMemo } from "react";
import type { Catalog } from "../catalog/catalog";
import type { GenDocumentInput, GenTree } from "../format";
import { createViewCatalog } from "../host";
import type { Adapter, AnyComponent, ReactComponents } from "./adapters";
import { extendedComponents } from "./extended";
import { Renderer, type ViewHost } from "./GenUI";
import { standardComponents } from "./standard";
import { viewAdapters } from "./view-adapters";

/** Every component a view draws with, by export name. */
export const viewComponents: ReactComponents = {
  ...standardComponents,
  ...extendedComponents,
  AppShellIndex,
  AppShellIndexGroup,
  AppShellIndexItem,
  AppShellNotice,
  AppShellPane,
  CollapsingHeader,
  FilterBar,
  GridItem,
  IconTile,
  Image,
  List,
  ListGroup,
  ListItem,
  LoadState,
  LocalTheme,
  MediaItem,
  Prose,
  ScrollArea,
  StackItem,
  VirtualList,
};

const parts = { PresenceGroup, Shift, StackItem, GridItem, Skeleton, Alert } as ViewHost["parts"];

export interface GenViewProps<Data = unknown> {
  /** The view: a document, or a tree already checked against `catalog`. */
  readonly document: GenDocumentInput | GenTree;
  /** The application's data, any value the view's references lead into. */
  readonly data?: Data;
  /** Functions by the names the view gives; each gets its `params`, `change` the new `value` too. */
  readonly actions?: Readonly<Record<string, ((params?: never) => unknown) | undefined>>;
  /** The user changed something bound to `pointer`: the application decides. */
  readonly set?: (pointer: string, value: never) => void;
  /** The application's own components, by the names a Block gives. */
  readonly blocks?: Readonly<Record<string, AnyComponent>>;
  /** What the document is checked against. @default a view's, with these `blocks` */
  readonly catalog?: Catalog;
  /** More components and their adapters (`chartComponents`, `chartAdapters`). */
  readonly components?: ReactComponents;
  readonly adapters?: Readonly<Record<string, Adapter>>;
  /** The language dates and numbers are formatted in when the document names none. @default "en" */
  readonly locale?: string;
  readonly timeZone?: string;
}

export function GenView<Data>({
  document,
  data,
  actions,
  set,
  blocks,
  catalog,
  components,
  adapters,
  locale,
  timeZone,
}: GenViewProps<Data>) {
  const names = Object.keys(blocks ?? {}).join("\n");
  const checked = useMemo(
    () => catalog ?? createViewCatalog({ blocks: names.split("\n") }),
    [catalog, names],
  );
  const allComponents = useMemo(
    () => (components === undefined ? viewComponents : { ...viewComponents, ...components }),
    [components],
  );
  const allAdapters = useMemo(
    () => (adapters === undefined ? viewAdapters : { ...viewAdapters, ...adapters }),
    [adapters],
  );
  return (
    <Renderer
      catalog={checked}
      components={allComponents}
      adapters={allAdapters}
      document={document}
      view={{ data, actions, set, blocks, parts }}
      {...(locale === undefined ? {} : { locale })}
      {...(timeZone === undefined ? {} : { timeZone })}
    />
  );
}
