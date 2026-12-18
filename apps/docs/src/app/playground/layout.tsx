import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Component Playground — WeiUI",
  description:
    "Tweak props interactively and copy the generated code. Explore every variant of every WeiUI component.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
