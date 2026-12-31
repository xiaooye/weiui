/*
 * `@weiui/vue`: WeiUI for Vue 3. Each component binds Core's controller (`@weiui/core`) to Vue —
 * state, ARIA and keys are Core's; `v-model`, slots, provide/inject and Teleport are Vue's — and
 * is styled by `@weiui/css` from its classes. The components with a blueprint in Core are
 * generated from it (`packages/vue/scripts/generate.ts`); this list of exports is not.
 */
// The page's toasts are Core's: `toast()` adds one to the queue every `Toaster` shows.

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
} from "@weiui/core";
export {
  appShellPart,
  appShellParts,
  formatClock,
  imagePart,
  ROOM_SIZES,
  scrollViewportOf,
  sheetDrag,
  toast,
} from "@weiui/core";
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./Accordion";
export { Alert, AlertDescription, AlertTitle } from "./Alert";
export { AppBar, AppBarActions, AppBarBrand, AppBarLink, AppBarNav } from "./AppBar";
export {
  AppShell,
  AppShellActions,
  AppShellBar,
  AppShellDock,
  AppShellIndex,
  AppShellIndexGroup,
  AppShellIndexItem,
  AppShellMain,
  AppShellNav,
  AppShellNavItem,
  AppShellPane,
} from "./AppShell";
export { AppShellNotice } from "./AppShellNotice";
export { AspectRatio } from "./AspectRatio";
export { AutoComplete, AutoCompleteList } from "./AutoComplete";
export { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
export { AvatarGroup } from "./AvatarGroup";
export { Badge } from "./Badge";
export { BottomNav, BottomNavItem } from "./BottomNav";
export { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbSeparator } from "./Breadcrumb";
export { Button } from "./Button";
export { ButtonGroup } from "./ButtonGroup";
export { type UseAppShellReturn, useAppShell } from "./binding/app-shell";
export { partProps } from "./binding/part-props";
export { Portal, type PortalProps } from "./binding/portal";
export { useWeiUI, type WeiUIConfig, WeiUIProvider } from "./binding/provider";
export { type CoreBinding, useCoreController } from "./binding/use-core-controller";
export { Calendar } from "./Calendar";
export { Card, CardContent, CardFooter, CardHeader } from "./Card";
export { Checkbox } from "./Checkbox";
export { Chip } from "./Chip";
export { Code } from "./Code";
export { Collapse } from "./Collapse";
export { ColorPicker } from "./ColorPicker";
export {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
} from "./Combobox";
export { CommandPalette } from "./CommandPalette";
export { CommentThread } from "./CommentThread";
export { Container } from "./Container";
export { DatePicker } from "./DatePicker";
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
} from "./Dialog";
export { Divider } from "./Divider";
export {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTrigger,
} from "./Drawer";
export { EmptyState } from "./EmptyState";
export { FeedCard } from "./FeedCard";
export { Field, FieldControl, FieldDescription, FieldLabel } from "./Field";
export { FileUpload } from "./FileUpload";
export { Form, FormErrorSummary } from "./Form";
export { Grid } from "./Grid";
export { GridItem } from "./GridItem";
export { Heading } from "./Heading";
export { HeroCard } from "./HeroCard";
export { IconTile } from "./IconTile";
export { Image } from "./Image";
export { Input } from "./Input";
export { InputNumber } from "./InputNumber";
export { InputOTP } from "./InputOTP";
export { Kbd } from "./Kbd";
export { Label } from "./Label";
export { Link } from "./Link";
export { List } from "./List";
export { ListGroup } from "./ListGroup";
export { ListItem } from "./ListItem";
export { Lyrics } from "./Lyrics";
export { MediaBar } from "./MediaBar";
export { MediaViewer } from "./MediaViewer";
export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "./Menu";
export { MultiSelect, MultiSelectList } from "./MultiSelect";
export { PagedText } from "./PagedText";
export { Pagination } from "./Pagination";
export { PlayingMark } from "./PlayingMark";
export {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "./Popover";
export { PosterCard } from "./PosterCard";
export { ProgressBar } from "./ProgressBar";
export { Prose } from "./Prose";
export { RadioGroup, RadioGroupItem } from "./RadioGroup";
export { Rating } from "./Rating";
export { ReaderProgress } from "./ReaderProgress";
export { ScrollArea } from "./ScrollArea";
export { SearchInput } from "./SearchInput";
export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
export { Shelf } from "./Shelf";
export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarTrigger,
} from "./Sidebar";
export { SidebarSubMenu } from "./SidebarSubMenu";
export { Skeleton } from "./Skeleton";
export { Slider, SliderMark } from "./Slider";
export { Spacer } from "./Spacer";
export { Sparkline } from "./Sparkline";
export { SpeedDial, SpeedDialAction, SpeedDialMenu } from "./SpeedDial";
export { Spinner } from "./Spinner";
export { Splitter, SplitterPanel } from "./Splitter";
export { Stack } from "./Stack";
export { StackItem } from "./StackItem";
export { Step, Stepper, StepSeparator } from "./Step";
export { Switch } from "./Switch";
export { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";
export { Text } from "./Text";
export { Textarea } from "./Textarea";
export { Timeline, TimelineItem } from "./Timeline";
export { TimePicker } from "./TimePicker";
export { Toast } from "./Toast";
export { Toaster } from "./Toaster";
export { ToggleGroup, ToggleGroupItem } from "./ToggleGroup";
export { Tooltip, TooltipArrow, TooltipContent, TooltipTrigger } from "./Tooltip";
export { TooltipProvider } from "./TooltipProvider";
export { Transfer } from "./Transfer";
export { TreeView } from "./TreeView";
export { VirtualList } from "./VirtualList";
export { VisuallyHidden } from "./VisuallyHidden";
