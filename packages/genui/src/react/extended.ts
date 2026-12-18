/*
 * `@weiui/genui/react/extended`: what the opt-in components (`OPT_IN_COMPONENTS`) render with, kept
 * off `@weiui/genui/react/standard` so that a host that never allows them never bundles them. A
 * host that does passes both, beside the standard ones:
 *
 *   <GenUI
 *     catalog={createCatalog({ components: [...DEFAULT_COMPONENTS, "Dialog"] })}
 *     components={{ ...standardComponents, ...extendedComponents }}
 *     adapters={extendedAdapters}
 *   />
 */

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@weiui/react";
import type { Adapter, ReactComponents } from "./adapters";
import { overlayAdapters } from "./overlays";

/** Every `@weiui/react` component the opt-in components render with, by export name. */
export const extendedComponents: ReactComponents = {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
};

/** The opt-in components' adapters, by catalog name: `<GenUI adapters>`. */
export const extendedAdapters: Readonly<Record<string, Adapter>> = { ...overlayAdapters };
