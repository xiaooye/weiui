/*
 * `@weiui/genui/react`: the React renderer. It imports no component library of its own: the host
 * passes the `@weiui/react` components it allows (`standardComponents` from
 * `@weiui/genui/react/standard` has all of the default catalog's), so a bundle carries only those.
 */

export {
  type Adapter,
  type AdapterProps,
  type AnyComponent,
  adapters,
  type ComponentMap,
  type FormCheck,
  type NodeState,
  type ReactComponents,
} from "./adapters";
export { DEFAULT_GENUI_STRINGS, GenUI, type GenUIProps, type GenUIStrings } from "./GenUI";
