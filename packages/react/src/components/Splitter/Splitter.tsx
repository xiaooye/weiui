"use client";
import { Children, forwardRef, isValidElement, type ReactElement, type ReactNode } from "react";
import { useSplitter } from "../../headless/components/Splitter/use-splitter";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** Sizes array — one entry per panel (percentage of total, summing to 100).
 *  Generalised to N panels in the multi-panel API; 2-panel callers can still
 *  treat it as `[number, number]`. */
export type SplitterSizes = number[];

export interface SplitterPanelProps {
  /** Panel content. */
  children: ReactNode;
  /** Minimum size as a percentage. @default 10 */
  minSize?: number;
  /** Maximum size as a percentage. @default 90 */
  maxSize?: number;
  /** Initial size as a percentage. If omitted, remaining space is split evenly. */
  defaultSize?: number;
  /** Whether the panel can be collapsed via double-click on an adjacent handle. @default false */
  collapsible?: boolean;
  /** Size when collapsed, as a percentage. @default 0 */
  collapsedSize?: number;
  /** Extra class names merged onto the panel element. */
  className?: string;
}

/** Declarative panel marker. Children of <Splitter> use this to declare per-panel
 * constraints. A Splitter may also be used without SplitterPanel children — in that
 * case each child is treated as a plain panel and top-level `minSize` applies. */
export function SplitterPanel(_props: SplitterPanelProps): ReactElement | null {
  // This component is a data-only marker — <Splitter> reads its props rather than
  // rendering it directly. A harmless render-as-children fallback lets it show up
  // correctly if used outside a <Splitter>.
  return null;
}
SplitterPanel.displayName = "SplitterPanel";

export interface SplitterProps {
  /** Split axis. @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /**
   * Initial pane sizes as percentages totaling 100.
   * @default evenly distributed
   */
  defaultSizes?: number[];
  /** Controlled sizes. Pair with `onSizesChange`. */
  sizes?: number[];
  /** Fires when the user drags or presses arrow keys on a separator. */
  onSizesChange?: (sizes: number[]) => void;
  /** Fallback minimum size per panel when SplitterPanel children don't override it. @default 10 */
  minSize?: number;
  /** Panel content. Accepts raw children (legacy 2-panel) or <SplitterPanel> elements. */
  children: ReactNode;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
}

interface ResolvedPanel {
  /** The child's React key: what keeps a panel's element its own when children are reordered. */
  key: string;
  node: ReactNode;
  minSize: number;
  maxSize: number;
  defaultSize: number | undefined;
  collapsible: boolean;
  collapsedSize: number;
  className?: string;
}

function isSplitterPanelElement(el: ReactNode): el is ReactElement<SplitterPanelProps> {
  return (
    isValidElement(el) &&
    typeof el.type !== "string" &&
    (el.type as { displayName?: string }).displayName === "SplitterPanel"
  );
}

/** Extract panel descriptors from children. Supports both <SplitterPanel> children
 * and raw nodes (legacy). Raw-node mode uses the top-level minSize and no max. */
function resolvePanels(children: ReactNode, defaultMinSize: number): ResolvedPanel[] {
  const childArray = Children.toArray(children);
  return childArray.map((child, index) => {
    // `Children.toArray` keys every element; text has no key, and only its place to go by.
    const key = isValidElement(child) && child.key !== null ? child.key : `text-${index}`;
    if (isSplitterPanelElement(child)) {
      const p = child.props;
      return {
        key,
        node: p.children,
        minSize: p.minSize ?? defaultMinSize,
        maxSize: p.maxSize ?? 100 - defaultMinSize,
        defaultSize: p.defaultSize,
        collapsible: p.collapsible ?? false,
        collapsedSize: p.collapsedSize ?? 0,
        className: p.className,
      };
    }
    return {
      key,
      node: child,
      minSize: defaultMinSize,
      maxSize: 100 - defaultMinSize,
      defaultSize: undefined,
      collapsible: false,
      collapsedSize: 0,
    };
  });
}

export const Splitter = forwardRef<HTMLDivElement, SplitterProps>(
  (
    {
      orientation = "horizontal",
      defaultSizes,
      sizes,
      onSizesChange,
      minSize = 10,
      children,
      className,
    },
    ref,
  ) => {
    const panels = resolvePanels(children, minSize);
    const controller = useSplitter({ panels, orientation, defaultSizes, sizes, onSizesChange });

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn(
          "wui-splitter",
          orientation === "vertical" && "wui-splitter--vertical",
          className,
        )}
      >
        {panels.flatMap((panel, i) => {
          const panelEl = (
            <div
              key={`panel-${panel.key}`}
              {...domProps(controller.getPanelProps(i))}
              className={cn("wui-splitter__panel", panel.className)}
            >
              {panel.node}
            </div>
          );

          if (i === panels.length - 1) {
            return [panelEl];
          }

          const handleEl = (
            <div
              key={`handle-${panel.key}`}
              {...domProps(controller.getHandleProps(i))}
              className="wui-splitter__handle"
            >
              <div className="wui-splitter__handle-dot" />
            </div>
          );

          return [panelEl, handleEl];
        })}
      </div>
    );
  },
);
Splitter.displayName = "Splitter";
