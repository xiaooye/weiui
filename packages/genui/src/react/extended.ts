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
  AppBar,
  AppBarActions,
  AppBarBrand,
  AppBarLink,
  AppBarNav,
  AspectRatio,
  AvatarGroup,
  BottomNav,
  BottomNavItem,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbSeparator,
  CommandPalette,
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
  FileUpload,
  InputOTP,
  Label,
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
  Portal,
  SearchInput,
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarSubMenu,
  SidebarTrigger,
  Spacer,
  SpeedDial,
  SpeedDialAction,
  Toast,
  Toaster,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  VisuallyHidden,
} from "@weiui/react";
import type { Adapter, ReactComponents } from "./adapters";
import { hostAdapters } from "./host";
import { layoutAdapters } from "./layout";
import { navigationAdapters } from "./navigation";
import { overlayAdapters } from "./overlays";

/** Every `@weiui/react` component the opt-in components render with, by export name. */
export const extendedComponents: ReactComponents = {
  CommandPalette,
  FileUpload,
  InputOTP,
  Toast,
  Toaster,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbSeparator,
  AppBar,
  AppBarActions,
  AppBarBrand,
  AppBarLink,
  AppBarNav,
  BottomNav,
  BottomNavItem,
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarSubMenu,
  SidebarTrigger,
  SpeedDial,
  SpeedDialAction,
  AspectRatio,
  AvatarGroup,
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
  Label,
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
  Portal,
  SearchInput,
  Spacer,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  VisuallyHidden,
};

/** The opt-in components' adapters, by catalog name: `<GenUI adapters>`. */
export const extendedAdapters: Readonly<Record<string, Adapter>> = {
  ...hostAdapters,
  ...layoutAdapters,
  ...navigationAdapters,
  ...overlayAdapters,
};
