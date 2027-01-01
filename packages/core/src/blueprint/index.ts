/*
 * The blueprints: one per component, the single source every runtime's components are generated
 * from (`docs/design/blueprints.md`). `blueprints` is the list the generators read; a blueprint
 * that is not in it is not generated.
 */
import { accordion } from "./components/accordion";
import { aiBlueprintFiles } from "./components/ai";
import { alert } from "./components/alert";
import { appBar } from "./components/app-bar";
import { appShell } from "./components/app-shell";
import { appShellNotice } from "./components/app-shell-notice";
import { aspectRatio } from "./components/aspect-ratio";
import { autocomplete } from "./components/autocomplete";
import { avatar } from "./components/avatar";
import { avatarGroup } from "./components/avatar-group";
import { badge } from "./components/badge";
import { bottomNav } from "./components/bottom-nav";
import { breadcrumb } from "./components/breadcrumb";
import { button } from "./components/button";
import { buttonGroup } from "./components/button-group";
import { calendar } from "./components/calendar";
import { card } from "./components/card";
import { checkbox } from "./components/checkbox";
import { chip } from "./components/chip";
import { code } from "./components/code";
import { collapse } from "./components/collapse";
import { colorPicker } from "./components/color-picker";
import { combobox } from "./components/combobox";
import { commandPalette } from "./components/command-palette";
import { commentThread } from "./components/comment-thread";
import { container } from "./components/container";
import { datePicker } from "./components/date-picker";
import { dialog } from "./components/dialog";
import { divider } from "./components/divider";
import { drawer } from "./components/drawer";
import { emptyState } from "./components/empty-state";
import { feedCard } from "./components/feed-card";
import { field } from "./components/field";
import { fileUpload } from "./components/file-upload";
import { form } from "./components/form";
import { grid } from "./components/grid";
import { gridItem } from "./components/grid-item";
import { heading } from "./components/heading";
import { heroCard } from "./components/hero-card";
import { iconTile } from "./components/icon-tile";
import { image } from "./components/image";
import { input } from "./components/input";
import { inputNumber } from "./components/input-number";
import { inputOTP } from "./components/input-otp";
import { kbd } from "./components/kbd";
import { label } from "./components/label";
import { link } from "./components/link";
import { list } from "./components/list";
import { listGroup } from "./components/list-group";
import { listItem } from "./components/list-item";
import { lyrics } from "./components/lyrics";
import { mediaBar } from "./components/media-bar";
import { mediaViewer } from "./components/media-viewer";
import { menu } from "./components/menu";
import { multiSelect } from "./components/multi-select";
import { pagedText } from "./components/paged-text";
import { pagination } from "./components/pagination";
import { playingMark } from "./components/playing-mark";
import { popover } from "./components/popover";
import { posterCard } from "./components/poster-card";
import { progressBar } from "./components/progress-bar";
import { prose } from "./components/prose";
import { radioGroup } from "./components/radio-group";
import { rating } from "./components/rating";
import { readerProgress } from "./components/reader-progress";
import { scrollArea } from "./components/scroll-area";
import { searchInput } from "./components/search-input";
import { select } from "./components/select";
import { shelf } from "./components/shelf";
import { sidebar } from "./components/sidebar";
import { sidebarSubMenu } from "./components/sidebar-submenu";
import { skeleton } from "./components/skeleton";
import { slider } from "./components/slider";
import { spacer } from "./components/spacer";
import { sparkline } from "./components/sparkline";
import { speedDial } from "./components/speed-dial";
import { spinner } from "./components/spinner";
import { splitter } from "./components/splitter";
import { stack } from "./components/stack";
import { stackItem } from "./components/stack-item";
import { stepper } from "./components/stepper";
import { switchBlueprint } from "./components/switch";
import { tabs } from "./components/tabs";
import { textBlueprint } from "./components/text";
import { textarea } from "./components/textarea";
import { timePicker } from "./components/time-picker";
import { timeline } from "./components/timeline";
import { toast } from "./components/toast";
import { toaster } from "./components/toaster";
import { toggleGroup } from "./components/toggle-group";
import { tooltip } from "./components/tooltip";
import { tooltipProvider } from "./components/tooltip-provider";
import { transfer } from "./components/transfer";
import { treeView } from "./components/tree-view";
import { virtualList } from "./components/virtual-list";
import { visuallyHidden } from "./components/visually-hidden";
import type { Blueprint } from "./format";

export { type EscapeHatch, escapeHatches, fragmentNames } from "./escape-hatch";
export * from "./format";
export * from "./plan";
export { type AliasKinds, type OptionShape, optionShape, valueType } from "./types-text";

/** Every blueprint, by the file it is written in (`components/<file>.ts`). */
export const blueprintFiles: Readonly<Record<string, Blueprint>> = {
  accordion,
  "aspect-ratio": aspectRatio,
  autocomplete,
  code,
  "color-picker": colorPicker,
  container,
  divider,
  "empty-state": emptyState,
  grid,
  "grid-item": gridItem,
  heading,
  kbd,
  label,
  "progress-bar": progressBar,
  prose,
  skeleton,
  spacer,
  spinner,
  text: textBlueprint,
  timeline,
  "visually-hidden": visuallyHidden,
  badge,
  alert,
  "app-bar": appBar,
  "app-shell": appShell,
  "app-shell-notice": appShellNotice,
  avatar,
  "avatar-group": avatarGroup,
  "bottom-nav": bottomNav,
  breadcrumb,
  chip,
  "icon-tile": iconTile,
  image,
  link,
  list,
  "list-group": listGroup,
  "list-item": listItem,
  button,
  "button-group": buttonGroup,
  calendar,
  card,
  checkbox,
  combobox,
  "command-palette": commandPalette,
  collapse,
  lyrics,
  "media-bar": mediaBar,
  "playing-mark": playingMark,
  sparkline,
  "date-picker": datePicker,
  "time-picker": timePicker,
  dialog,
  field,
  input,
  menu,
  "multi-select": multiSelect,
  popover,
  "radio-group": radioGroup,
  "search-input": searchInput,
  select,
  stack,
  "stack-item": stackItem,
  switch: switchBlueprint,
  tabs,
  tooltip,
  "tooltip-provider": tooltipProvider,
  textarea,
  transfer,
  "input-number": inputNumber,
  "input-otp": inputOTP,
  "file-upload": fileUpload,
  form,
  slider,
  rating,
  "toggle-group": toggleGroup,
  splitter,
  pagination,
  "scroll-area": scrollArea,
  "virtual-list": virtualList,
  "comment-thread": commentThread,
  "feed-card": feedCard,
  "hero-card": heroCard,
  "poster-card": posterCard,
  shelf,
  "media-viewer": mediaViewer,
  "paged-text": pagedText,
  "reader-progress": readerProgress,
  drawer,
  sidebar,
  "sidebar-submenu": sidebarSubMenu,
  "speed-dial": speedDial,
  stepper,
  toast,
  toaster,
  "tree-view": treeView,
  ...aiBlueprintFiles,
};

export const blueprints: readonly Blueprint[] = Object.values(blueprintFiles);
