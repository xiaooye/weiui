/*
 * `@weiui/svelte`: WeiUI's components for Svelte 5. Core (`@weiui/core`) owns their behavior,
 * state and accessibility; this package binds it to Svelte (`binding.svelte.ts`) and renders it with
 * the classes of `@weiui/css`. Components ship as `.svelte` sources, compiled by the consumer.
 */

export { bindController, type CoreBinding, partProps } from "./binding.svelte.ts";
export { default as Accordion } from "./components/Accordion/Accordion.svelte";
export { default as AccordionContent } from "./components/Accordion/AccordionContent.svelte";
export { default as AccordionItem } from "./components/Accordion/AccordionItem.svelte";
export { default as AccordionTrigger } from "./components/Accordion/AccordionTrigger.svelte";
export type {
  AccordionContentProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
} from "./components/Accordion/types.ts";
export { default as Checkbox } from "./components/Checkbox/Checkbox.svelte";
export type { CheckboxProps, ChoiceProps } from "./components/Checkbox/types.ts";
export { default as Combobox } from "./components/Combobox/Combobox.svelte";
export { default as ComboboxContent } from "./components/Combobox/ComboboxContent.svelte";
export { default as ComboboxEmpty } from "./components/Combobox/ComboboxEmpty.svelte";
export { default as ComboboxInput } from "./components/Combobox/ComboboxInput.svelte";
export { default as ComboboxItem } from "./components/Combobox/ComboboxItem.svelte";
export type {
  ComboboxContentProps,
  ComboboxEmptyProps,
  ComboboxInputProps,
  ComboboxItemProps,
  ComboboxProps,
} from "./components/Combobox/types.ts";
export { default as Dialog } from "./components/Dialog/Dialog.svelte";
export { default as DialogClose } from "./components/Dialog/DialogClose.svelte";
export { default as DialogContent } from "./components/Dialog/DialogContent.svelte";
export { default as DialogDescription } from "./components/Dialog/DialogDescription.svelte";
export { default as DialogTitle } from "./components/Dialog/DialogTitle.svelte";
export { default as DialogTrigger } from "./components/Dialog/DialogTrigger.svelte";
export type {
  DialogButtonProps,
  DialogCloseProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogProps,
  DialogTitleProps,
  DialogTriggerProps,
} from "./components/Dialog/types.ts";
export { default as Menu } from "./components/Menu/Menu.svelte";
export { default as MenuCheckboxItem } from "./components/Menu/MenuCheckboxItem.svelte";
export { default as MenuContent } from "./components/Menu/MenuContent.svelte";
export { default as MenuItem } from "./components/Menu/MenuItem.svelte";
export { default as MenuSeparator } from "./components/Menu/MenuSeparator.svelte";
export { default as MenuTrigger } from "./components/Menu/MenuTrigger.svelte";
export type {
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuItemProps,
  MenuProps,
  MenuSeparatorProps,
  MenuTriggerProps,
} from "./components/Menu/types.ts";
export { default as Popover } from "./components/Popover/Popover.svelte";
export { default as PopoverClose } from "./components/Popover/PopoverClose.svelte";
export { default as PopoverContent } from "./components/Popover/PopoverContent.svelte";
export { default as PopoverTrigger } from "./components/Popover/PopoverTrigger.svelte";
export type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverProps,
  PopoverTriggerProps,
} from "./components/Popover/types.ts";
export { default as Select } from "./components/Select/Select.svelte";
export { default as SelectContent } from "./components/Select/SelectContent.svelte";
export { default as SelectItem } from "./components/Select/SelectItem.svelte";
export { default as SelectTrigger } from "./components/Select/SelectTrigger.svelte";
export { default as SelectValue } from "./components/Select/SelectValue.svelte";
export type {
  SelectContentProps,
  SelectItemProps,
  SelectProps,
  SelectTriggerProps,
  SelectValueProps,
} from "./components/Select/types.ts";
export { default as Switch } from "./components/Switch/Switch.svelte";
export type { SwitchProps } from "./components/Switch/types.ts";
export { default as Tabs } from "./components/Tabs/Tabs.svelte";
export { default as TabsContent } from "./components/Tabs/TabsContent.svelte";
export { default as TabsList } from "./components/Tabs/TabsList.svelte";
export { default as TabsTrigger } from "./components/Tabs/TabsTrigger.svelte";
export type {
  TabsActivationMode,
  TabsContentProps,
  TabsListProps,
  TabsProps,
  TabsTriggerProps,
} from "./components/Tabs/types.ts";
export { default as Tooltip } from "./components/Tooltip/Tooltip.svelte";
export { default as TooltipContent } from "./components/Tooltip/TooltipContent.svelte";
export { default as TooltipTrigger } from "./components/Tooltip/TooltipTrigger.svelte";
export type {
  TooltipContentProps,
  TooltipProps,
  TooltipTriggerProps,
} from "./components/Tooltip/types.ts";
export { default as AspectRatio } from "./components/visual/AspectRatio.svelte";
export { default as Badge } from "./components/visual/Badge.svelte";
export { default as Button } from "./components/visual/Button.svelte";
export { default as Card } from "./components/visual/Card.svelte";
export { default as Container } from "./components/visual/Container.svelte";
export { default as Divider } from "./components/visual/Divider.svelte";
export { default as Grid } from "./components/visual/Grid.svelte";
export { default as Skeleton } from "./components/visual/Skeleton.svelte";
export { default as Spinner } from "./components/visual/Spinner.svelte";
export { default as Stack } from "./components/visual/Stack.svelte";
export type { ButtonProps, VisualOptions, VisualProps } from "./components/visual/types.ts";
