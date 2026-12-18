import type { ComponentScenarios } from "../scenario";
import { alertScenarios, toastScenarios } from "./navigation-messages";
import { drawerScenarios, speedDialScenarios } from "./navigation-overlays";
import { sidebarScenarios, stepperScenarios } from "./navigation-sidebar";
import { treeViewScenarios } from "./navigation-tree";

/** The scenarios of the navigation group, one `defineScenarios` per component. */
export const navigationScenarios: readonly ComponentScenarios[] = [
  alertScenarios,
  drawerScenarios,
  sidebarScenarios,
  speedDialScenarios,
  stepperScenarios,
  toastScenarios,
  treeViewScenarios,
];
