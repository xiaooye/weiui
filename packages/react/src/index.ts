// Provider

export { Alert, AlertDescription, type AlertProps, AlertTitle } from "./components/Alert";
export { AspectRatio, type AspectRatioProps } from "./components/AspectRatio";
export { AutoComplete, type AutoCompleteProps } from "./components/AutoComplete";
export {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  type AvatarGroupProps,
  AvatarImage,
  type AvatarProps,
} from "./components/Avatar";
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
export { ColorPicker, type ColorPickerProps } from "./components/ColorPicker";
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
  DrawerClose,
  type DrawerCloseProps,
  DrawerContent,
  type DrawerContentProps,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  DrawerTrigger,
  type DrawerTriggerProps,
} from "./components/Drawer";
export { EmptyState, type EmptyStateProps } from "./components/EmptyState";
// Form
export {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  type FieldProps,
} from "./components/Field";
export { FileUpload, type FileUploadProps } from "./components/FileUpload";
export { Grid, type GridProps } from "./components/Grid";
// Typography
export { Heading, type HeadingProps } from "./components/Heading";
export { Input, type InputProps, SearchInput, type SearchInputProps } from "./components/Input";
export { InputNumber, type InputNumberProps } from "./components/InputNumber";
export { InputOTP, type InputOTPProps } from "./components/InputOTP";
export { Kbd } from "./components/Kbd";
export { Label, type LabelProps } from "./components/Label";
export { Link, type LinkProps } from "./components/Link";
export {
  Menu,
  MenuCheckboxItem,
  type MenuCheckboxItemProps,
  MenuContent,
  type MenuContentProps,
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
export { Portal, type PortalProps } from "./components/Portal";
export { ProgressBar, type ProgressBarProps } from "./components/ProgressBar";
export {
  RadioGroup,
  RadioGroupItem,
  type RadioGroupItemProps,
  type RadioGroupProps,
} from "./components/RadioGroup";
export { Rating, type RatingProps } from "./components/Rating";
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
  SidebarSubMenu,
  type SidebarSubMenuProps,
  SidebarTrigger,
  type SidebarTriggerProps,
} from "./components/Sidebar";
export { Skeleton, type SkeletonProps } from "./components/Skeleton";
// Advanced input components
export { Slider, type SliderProps } from "./components/Slider";
export { Spacer } from "./components/Spacer";
export { Spinner, type SpinnerProps } from "./components/Spinner";
export { Stack, type StackProps } from "./components/Stack";
// Progress + display components
export {
  Step,
  type StepProps,
  Stepper,
  type StepperProps,
  StepSeparator,
  type StepSeparatorProps,
} from "./components/Stepper";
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
// New components
export {
  addToast,
  getToasts,
  removeToast,
  subscribe,
  type ToastAction,
  Toaster,
  type ToasterPosition,
  type ToasterProps,
  toast,
  updateToast,
} from "./components/Toast";
export {
  Tooltip,
  TooltipArrow,
  type TooltipArrowProps,
  TooltipContent,
  type TooltipContentProps,
  type TooltipProps,
  TooltipProvider,
  type TooltipProviderProps,
  TooltipTrigger,
  type TooltipTriggerProps,
} from "./components/Tooltip";
// Data components
// DataTable and Chart are exported from dedicated subpaths ("@weiui/react/data-table", "@weiui/react/chart")
// to keep the main barrel free of heavy deps (@tanstack/react-table, recharts).
export { type TreeNode, TreeView, type TreeViewProps } from "./components/TreeView";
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
export {
  useWeiUI,
  type WeiUILocale,
  WeiUIProvider,
  type WeiUIProviderProps,
} from "./provider/WeiUIProvider";
// Utils
export { cn } from "./utils/cn";
// Variants
export { type ButtonVariants, buttonVariants } from "./variants/button";

// Editor is exported from "@weiui/react/editor" to keep Tiptap out of the main barrel.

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
// Command Palette
export {
  type CommandItem,
  CommandPalette,
  type CommandPaletteProps,
} from "./components/CommandPalette";
export { Pagination, type PaginationProps } from "./components/Pagination";
export {
  SpeedDial,
  type SpeedDialAction,
  type SpeedDialDirection,
  type SpeedDialProps,
  type SpeedDialTrigger,
} from "./components/SpeedDial";
export {
  Splitter,
  SplitterPanel,
  type SplitterPanelProps,
  type SplitterProps,
  type SplitterSizes,
} from "./components/Splitter";
export {
  ToggleGroup,
  ToggleGroupItem,
  type ToggleGroupItemProps,
  type ToggleGroupProps,
} from "./components/ToggleGroup";
export { Transfer, type TransferItem, type TransferProps } from "./components/Transfer";
