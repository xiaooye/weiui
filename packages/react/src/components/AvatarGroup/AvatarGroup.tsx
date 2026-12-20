// Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated f5d92f9cbf9ea1f5
"use client";
import { avatarStrings as avatarDefaults, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import {
  createRegistryContext,
  useRegistry,
  useRegistryKinds,
} from "../../headless/utils/registry";
import { useFormat, useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What AvatarGroup gives the parts inside it. */
export const AvatarGroupContext = /* @__PURE__ */ createContext<{ readonly max: number } | null>(
  null,
);

/** The parts registered with AvatarGroup, in page order. */
export const AvatarGroupRegistry = /* @__PURE__ */ createRegistryContext("AvatarGroup registry");

export interface AvatarGroupProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "max"> {
  /** At most how many it shows. */
  max?: number;
  /** Avatar instances displayed together, subject to the maximum visible count. */
  children?: ReactNode;
}

export const AvatarGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AvatarGroupProps>(function AvatarGroup(
    { max = 3, children, className, ...rest },
    ref,
  ) {
    const registry = useRegistry();
    const avatarStrings = useGroupStrings("avatar", avatarDefaults);
    const registryKinds = useRegistryKinds(registry);
    const format = useFormat();
    return (
      <AvatarGroupRegistry.Provider value={registry}>
        <AvatarGroupContext.Provider value={{ max }}>
          <div
            ref={ref}
            {...semanticPart("avatar-group", "root")}
            {...rest}
            className={cn("wui-avatar-group", className)}
          >
            {children}
            {registryKinds?.length - max > 0 ? (
              <span
                role="img"
                aria-label={avatarStrings?.more(registryKinds?.length - max, format)}
                className={cn("wui-avatar", "wui-avatar--overflow")}
              >
                {registryKinds?.length - max === undefined
                  ? undefined
                  : `+${registryKinds?.length - max}`}
              </span>
            ) : null}
          </div>
        </AvatarGroupContext.Provider>
      </AvatarGroupRegistry.Provider>
    );
  }),
  { displayName: "AvatarGroup" },
);
