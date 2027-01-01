import type {
  CommandPaletteItem as CoreCommandPaletteItem,
  ListItemAction as CoreListItemAction,
  TreeNode as CoreTreeNode,
} from "@weiui/core";
import type { ReactNode } from "react";

// Provider

// New components

export type {
  AppShellDockPull,
  AppShellPartName,
  At,
  GridAt,
  GridItemAt,
  LyricsLine,
  ReorderMove,
  RoomSize,
  ScrollPlace,
  SpacingInset,
  StackAt,
  StackItemAt,
  ToastPosition,
} from "@weiui/core";
export {
  appShellPart,
  appShellParts,
  formatClock,
  imagePart,
  ROOM_SIZES,
  scrollViewportOf,
  sheetDrag,
} from "@weiui/core";
export { Alert, AlertDescription, type AlertProps, AlertTitle } from "./components/Alert";
export {
  AppShell,
  AppShellActions,
  type AppShellActionsProps,
  AppShellBar,
  type AppShellBarProps,
  AppShellDock,
  type AppShellDockProps,
  AppShellIndex,
  AppShellIndexGroup,
  type AppShellIndexGroupProps,
  AppShellIndexItem,
  type AppShellIndexItemProps,
  type AppShellIndexProps,
  AppShellMain,
  type AppShellMainProps,
  AppShellNav,
  AppShellNavItem,
  type AppShellNavItemProps,
  type AppShellNavProps,
  AppShellPane,
  type AppShellPaneProps,
  type AppShellProps,
} from "./components/AppShell";
export { AppShellNotice, type AppShellNoticeProps } from "./components/AppShellNotice";
export { AspectRatio, type AspectRatioProps } from "./components/AspectRatio";
export { AutoComplete, type AutoCompleteProps } from "./components/AutoComplete";
export {
  Avatar,
  AvatarFallback,
  AvatarImage,
  type AvatarProps,
} from "./components/Avatar";
export { AvatarGroup, type AvatarGroupProps } from "./components/AvatarGroup";
export { Badge, type BadgeProps } from "./components/Badge";
export {
  Breadcrumb,
  BreadcrumbEllipsis,
  type BreadcrumbEllipsisProps,
  BreadcrumbItem,
  type BreadcrumbItemProps,
  type BreadcrumbProps,
  BreadcrumbSeparator,
} from "./components/Breadcrumb";
// Components
export { Button, type ButtonProps } from "./components/Button";
// Date components
export { Calendar, type CalendarProps } from "./components/Calendar";
export { Card, CardContent, CardFooter, CardHeader, type CardProps } from "./components/Card";
// Form selection components
export { Checkbox, type CheckboxProps } from "./components/Checkbox";
export { Chip, type ChipProps } from "./components/Chip";
export { Code, type CodeProps } from "./components/Code";
export { Collapse, type CollapseProps } from "./components/Collapse";
export { ColorPicker, type ColorPickerProps } from "./components/ColorPicker";
export {
  Combobox,
  ComboboxContent,
  type ComboboxContentProps,
  ComboboxEmpty,
  type ComboboxEmptyProps,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  type ComboboxItemProps,
  type ComboboxProps,
} from "./components/Combobox";
export {
  CommentThread,
  type CommentThreadHandle,
  type CommentThreadProps,
} from "./components/CommentThread";
// Layout components
export { Container, type ContainerProps } from "./components/Container";
export { DatePicker, type DatePickerProps } from "./components/DatePicker";
// Overlay components (re-exported from headless)
export {
  Dialog,
  DialogClose,
  type DialogCloseProps,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  type DialogDescriptionProps,
  DialogOverlay,
  type DialogOverlayProps,
  type DialogProps,
  type DialogSize,
  DialogTitle,
  type DialogTitleProps,
  DialogTrigger,
  type DialogTriggerProps,
} from "./components/Dialog";
export { Divider, type DividerProps } from "./components/Divider";
export {
  Drawer,
  DrawerBody,
  type DrawerBodyProps,
  DrawerClose,
  type DrawerCloseProps,
  DrawerContent,
  type DrawerContentProps,
  DrawerFooter,
  DrawerHandle,
  type DrawerHandleProps,
  DrawerHeader,
  type DrawerProps,
  DrawerTrigger,
  type DrawerTriggerProps,
} from "./components/Drawer";
export { EmptyState, type EmptyStateProps } from "./components/EmptyState";
export { FeedCard, type FeedCardProps } from "./components/FeedCard";
// Form
export {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  type FieldProps,
} from "./components/Field";
export { FileUpload, type FileUploadProps } from "./components/FileUpload";
export {
  Form,
  FormErrorSummary,
  type FormErrorSummaryProps,
  type FormProps,
} from "./components/Form";
export { Grid, type GridProps } from "./components/Grid";
export { GridItem, type GridItemProps } from "./components/GridItem";
// Typography
export { Heading, type HeadingProps } from "./components/Heading";
export { HeroCard, type HeroCardProps } from "./components/HeroCard";
export { IconTile, type IconTileProps } from "./components/IconTile";
export { Image, type ImageProps } from "./components/Image";
export { Input, type InputProps } from "./components/Input";
export { InputNumber, type InputNumberProps } from "./components/InputNumber";
export { InputOTP, type InputOTPProps } from "./components/InputOTP";
export { Kbd, type KbdProps } from "./components/Kbd";
export { Label, type LabelProps } from "./components/Label";
export { Link, type LinkProps } from "./components/Link";
export { List, type ListProps } from "./components/List";
export { ListGroup, type ListGroupProps } from "./components/ListGroup";
export { ListItem, type ListItemProps } from "./components/ListItem";
export { Lyrics, type LyricsHandle, type LyricsProps } from "./components/Lyrics";
export { MediaBar, type MediaBarProps } from "./components/MediaBar";
export {
  MediaViewer,
  type MediaViewerHandle,
  type MediaViewerProps,
} from "./components/MediaViewer";
export {
  Menu,
  MenuCheckboxItem,
  type MenuCheckboxItemProps,
  MenuContent,
  type MenuContentProps,
  MenuContextTrigger,
  type MenuContextTriggerProps,
  MenuGroup,
  type MenuGroupProps,
  MenuItem,
  type MenuItemProps,
  MenuLabel,
  type MenuLabelProps,
  type MenuProps,
  MenuRadioItem,
  type MenuRadioItemProps,
  MenuSeparator,
  type MenuSeparatorProps,
  MenuTrigger,
  type MenuTriggerProps,
} from "./components/Menu";
export { MultiSelect, type MultiSelectProps } from "./components/MultiSelect";
export { PagedText, type PagedTextHandle, type PagedTextProps } from "./components/PagedText";
export { PlayingMark, type PlayingMarkProps } from "./components/PlayingMark";
export {
  Popover,
  PopoverArrow,
  type PopoverArrowProps,
  PopoverClose,
  type PopoverCloseProps,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./components/Popover";
export { LocalTheme, type LocalThemeProps, Portal, type PortalProps } from "./components/Portal";
export { PosterCard, type PosterCardProps } from "./components/PosterCard";
export { ProgressBar, type ProgressBarProps } from "./components/ProgressBar";
export { Prose, type ProseProps } from "./components/Prose";
export {
  RadioGroup,
  RadioGroupItem,
  type RadioGroupItemProps,
  type RadioGroupProps,
} from "./components/RadioGroup";
export { Rating, type RatingProps } from "./components/Rating";
export { ReaderProgress, type ReaderProgressProps } from "./components/ReaderProgress";
export { ScrollArea, type ScrollAreaProps } from "./components/ScrollArea";
export { SearchInput, type SearchInputProps } from "./components/SearchInput";
export { Shelf, type ShelfHandle, type ShelfProps } from "./components/Shelf";
// Layout components - Sidebar + Drawer
export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  type SidebarGroupLabelProps,
  type SidebarGroupProps,
  SidebarHeader,
  SidebarItem,
  type SidebarItemProps,
  type SidebarProps,
  SidebarTrigger,
  type SidebarTriggerProps,
} from "./components/Sidebar";
export { SidebarSubMenu, type SidebarSubMenuProps } from "./components/SidebarSubMenu";
export { Skeleton, type SkeletonProps } from "./components/Skeleton";
// Advanced input components
export { Slider, SliderMark, type SliderMarkProps, type SliderProps } from "./components/Slider";
export { Spacer } from "./components/Spacer";
export { Sparkline, type SparklineProps } from "./components/Sparkline";
export { Spinner, type SpinnerProps } from "./components/Spinner";
export { Stack, type StackProps } from "./components/Stack";
export { StackItem, type StackItemProps } from "./components/StackItem";
// Progress + display components
export {
  Step,
  type StepProps,
  Stepper,
  type StepperProps,
  StepSeparator,
  type StepSeparatorProps,
} from "./components/Step";
export { Switch, type SwitchProps } from "./components/Switch";
// Navigation
export {
  Tabs,
  TabsContent,
  type TabsContentProps,
  TabsList,
  type TabsListProps,
  type TabsProps,
  TabsTrigger,
  type TabsTriggerProps,
} from "./components/Tabs";
export { Text, type TextProps } from "./components/Text";
export { Textarea, type TextareaProps } from "./components/Textarea";
export {
  Timeline,
  TimelineItem,
  type TimelineItemProps,
  type TimelineProps,
} from "./components/Timeline";
export { TimePicker, type TimePickerProps } from "./components/TimePicker";
export { Toast, type ToastProps } from "./components/Toast";
export {
  addToast,
  getToasts,
  removeToast,
  subscribe,
  type ToastAction,
  toast,
  updateToast,
} from "./components/Toast/toast-store";
export { Toaster, type ToasterProps } from "./components/Toaster";
export {
  Tooltip,
  TooltipArrow,
  type TooltipArrowProps,
  TooltipContent,
  type TooltipContentProps,
  type TooltipProps,
  TooltipTrigger,
  type TooltipTriggerProps,
} from "./components/Tooltip";
export { TooltipProvider, type TooltipProviderProps } from "./components/TooltipProvider";
// Data components
// DataTable and Chart are exported from dedicated subpaths ("@weiui/react/data-table", "@weiui/react/chart")
// to keep the main barrel free of heavy deps (@tanstack/react-table, recharts).
export { TreeView, type TreeViewProps } from "./components/TreeView";
export {
  CollapsingHeader,
  type CollapsingHeaderHandle,
  type CollapsingHeaderProps,
} from "./compositions/CollapsingHeader";
export { FilterBar, type FilterBarItem, type FilterBarProps } from "./compositions/FilterBar";
export { LoadState, type LoadStateAction, type LoadStateProps } from "./compositions/LoadState";
export { type MediaFrame, MediaItem, type MediaItemProps } from "./compositions/MediaItem";
/** A node of `TreeView`'s `nodes`: Core's, with an `icon` React renders before its label. */
export type TreeNode = CoreTreeNode<ReactNode>;
/** A command of the palette; its `icon` is anything React renders. */
export type CommandPaletteItem = CoreCommandPaletteItem<ReactNode>;
/** What a swipe on a `ListItem` does; its `icon` is anything React renders. */
export type ListItemAction = CoreListItemAction<ReactNode>;
export {
  VirtualList,
  type VirtualListHandle,
  type VirtualListProps,
} from "./components/VirtualList";
// Utility
export { VisuallyHidden } from "./components/VisuallyHidden";
// Re-export headless Select for convenience
export {
  Select,
  SelectContent,
  type SelectContentProps,
  SelectItem,
  type SelectItemProps,
  type SelectProps,
  SelectTrigger,
  type SelectTriggerProps,
  SelectValue,
  type SelectValueProps,
} from "./headless";
export { useEnvironment } from "./headless/hooks/use-environment";
export { type UseAppShellReturn, useAppShell } from "./provider/use-app-shell";
export {
  useLocalizedOptions,
  useStrings,
  useWeiUI,
  type WeiUIConfig,
  WeiUIProvider,
  type WeiUIProviderProps,
} from "./provider/WeiUIProvider";
// Utils
export { cn } from "./utils/merge";
// Variants
export { type ButtonVariants, buttonVariants } from "./variants/button";

// Editor has an entry of its own, `@weiui/react/editor`, to keep Tiptap out of the main barrel.

// Command Palette
export type {
  CollectionItem as TransferItem,
  SpeedDialDirection,
  SpeedDialTriggerMode,
} from "@weiui/core";
// Diagnostics: what a component says when it is used wrongly. `configureDiagnostics({ silence })`
// turns off one code, several, or all of them; `DIAGNOSTIC_CODES` lists every code.
export {
  configureDiagnostics,
  DIAGNOSTIC_CODES,
  type DiagnosticCode,
  type DiagnosticsConfig,
} from "@weiui/core";
// Wave 2 components
export {
  Accordion,
  AccordionContent,
  type AccordionContentProps,
  AccordionItem,
  type AccordionItemProps,
  type AccordionProps,
  AccordionTrigger,
  type AccordionTriggerProps,
} from "./components/Accordion";
// Wave 3 components
export {
  AppBar,
  AppBarActions,
  AppBarBrand,
  AppBarLink,
  type AppBarLinkProps,
  AppBarNav,
  type AppBarProps,
} from "./components/AppBar";
export {
  BottomNav,
  BottomNavItem,
  type BottomNavItemProps,
  type BottomNavProps,
} from "./components/BottomNav";
export { ButtonGroup, type ButtonGroupProps } from "./components/ButtonGroup";
export { CommandPalette, type CommandPaletteProps } from "./components/CommandPalette";
export { Pagination, type PaginationProps } from "./components/Pagination";
export {
  SpeedDial,
  SpeedDialAction,
  type SpeedDialActionProps,
  SpeedDialMenu,
  type SpeedDialMenuProps,
  type SpeedDialProps,
} from "./components/SpeedDial";
export {
  Splitter,
  SplitterPanel,
  type SplitterPanelProps,
  type SplitterProps,
} from "./components/Splitter";
export {
  ToggleGroup,
  ToggleGroupItem,
  type ToggleGroupItemProps,
  type ToggleGroupProps,
} from "./components/ToggleGroup";
export { Transfer, type TransferProps } from "./components/Transfer";
