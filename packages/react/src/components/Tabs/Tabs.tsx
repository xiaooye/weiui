"use client";
import { forwardRef } from "react";
import {
  Tabs as HeadlessTabs,
  TabsContent as HeadlessTabsContent,
  type TabsContentProps as HeadlessTabsContentProps,
  TabsList as HeadlessTabsList,
  type TabsListProps as HeadlessTabsListProps,
  type TabsProps as HeadlessTabsProps,
  TabsTrigger as HeadlessTabsTrigger,
  type TabsTriggerProps as HeadlessTabsTriggerProps,
} from "../../headless";
import { cn } from "../../utils/cn";

export interface TabsProps extends HeadlessTabsProps {}
export interface TabsListProps extends HeadlessTabsListProps {}
export interface TabsTriggerProps extends HeadlessTabsTriggerProps {}
export interface TabsContentProps extends HeadlessTabsContentProps {}

export function Tabs({ className, ...props }: TabsProps) {
  return <HeadlessTabs className={cn("wui-tabs", className)} {...props} />;
}

export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, ...props }, ref) => (
    <HeadlessTabsList ref={ref} className={cn("wui-tabs__list", className)} {...props} />
  ),
);
TabsList.displayName = "TabsList";

export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, ...props }, ref) => (
    <HeadlessTabsTrigger ref={ref} className={cn("wui-tabs__trigger", className)} {...props} />
  ),
);
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, ...props }, ref) => (
    <HeadlessTabsContent ref={ref} className={cn("wui-tabs__content", className)} {...props} />
  ),
);
TabsContent.displayName = "TabsContent";
