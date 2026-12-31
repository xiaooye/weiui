// Generated from packages/core/src/blueprint/components/list-group.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 0480898bca5808df
"use client";
import type { ListGroupController } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useListGroup } from "../../headless/components/ListGroup/use-list-group";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** What ListGroup gives its parts: a new object each render, so that each reads the controller afresh. */
export const ListGroupContext = /* @__PURE__ */ createContext<{
  readonly controller: ListGroupController;
} | null>(null);

/**
 * Items that belong together, under a name, on one raised surface: the settings of one thing,
 * each a ListItem with its `value`, `checked`, `href` or an action in `trailing`. In an
 * AppShellPane, a surface already, it draws none.
 */
export interface ListGroupProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "description" | "label"> {
  /**
   * The name over the items, theirs for a screen reader too; the `label` slot can stand in for it
   * (a Heading).
   */
  label?: string | ReactNode;
  /**
   * What is said of them, under the items: what the settings do. The `description` slot can stand
   * in for it.
   */
  description?: string | ReactNode;
  /** ListItem parts, each alone or in the context trigger of its menu. */
  children?: ReactNode;
}

/**
 * Items that belong together, under a name, on one raised surface: the settings of one thing,
 * each a ListItem with its `value`, `checked`, `href` or an action in `trailing`. In an
 * AppShellPane, a surface already, it draws none.
 */
export const ListGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ListGroupProps>(function ListGroup(
    { label, description, children, className, ...rest },
    ref,
  ) {
    const controller = useListGroup({
      described: description != null || description != null,
      id: rest.id,
      labelled: label != null || label != null,
    });
    return (
      <ListGroupContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-list-group", className)}
        >
          {label != null || label != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getLabelProps())}
              className="wui-list-group__label"
            >
              {label ?? label}
            </div>
          ) : null}
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getItemsProps())}
            className="wui-list-group__items"
          >
            {children}
          </div>
          {description != null || description != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getDescriptionProps())}
              className="wui-list-group__description"
            >
              {description ?? description}
            </div>
          ) : null}
        </div>
      </ListGroupContext.Provider>
    );
  }),
  { displayName: "ListGroup" },
);
