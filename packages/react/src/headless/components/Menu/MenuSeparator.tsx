"use client";
import type { HTMLAttributes } from "react";
import { domProps } from "../../utils/dom-props";
import { useMenuContext } from "./MenuContext";

export interface MenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {}

export function MenuSeparator({ ...props }: MenuSeparatorProps) {
  const { controller } = useMenuContext();
  return <div {...domProps(controller.getSeparatorProps(), props)} />;
}

MenuSeparator.isSeparator = true;
