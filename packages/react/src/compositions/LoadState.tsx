"use client";

import type { ReactNode } from "react";
import { Button } from "../components/Button";
import { Heading, type HeadingProps } from "../components/Heading";
import { Spinner } from "../components/Spinner";
import { Stack } from "../components/Stack";
import { Text } from "../components/Text";

export interface LoadStateAction {
  /** Supply a stable identity when the visible label changes between states. */
  id?: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export type LoadStateProps =
  | { state: "ready"; children: ReactNode }
  | {
      state: "loading" | "empty" | "error" | "offline";
      title: string;
      /** Omit for a message inside an existing section. */
      headingLevel?: HeadingProps["level"];
      description?: string;
      /** Use the same retry action while retrying, so its keyboard focus survives. */
      retry?: LoadStateAction;
      retrying?: boolean;
      /** Other actions remain available, e.g. cancel or return to the list. */
      actions?: readonly LoadStateAction[];
      compact?: boolean;
      /** For an existing live region, opt out of nested announcements. */
      announce?: boolean;
      /** An illustration or a skeleton. Loading defaults to a decorative spinner. */
      visual?: ReactNode;
    };

/** No timers, fetching or automatic retries. The caller owns data and transitions. */
export function LoadState(props: LoadStateProps) {
  if (props.state === "ready") return <>{props.children}</>;
  const {
    state,
    title,
    headingLevel,
    description,
    compact,
    actions,
    retry,
    retrying,
    announce = true,
    visual,
  } = props;
  const loading = state === "loading";
  const role = state === "error" && !retrying ? "alert" : "status";
  const size = compact ? "sm" : "md";
  return (
    <Stack
      gap={2}
      alignItems={compact ? "start" : "center"}
      paddingBlock={compact ? 0 : 4}
      data-state={state}
    >
      {visual === undefined && loading ? <Spinner aria-hidden="true" size={size} /> : visual}
      <Stack
        gap={1}
        role={announce ? role : undefined}
        aria-atomic={announce || undefined}
        className={compact ? undefined : "wui-text-center"}
      >
        {headingLevel ? (
          <Heading level={headingLevel} size={compact ? 5 : 4} className="wui-lines">
            {title}
          </Heading>
        ) : (
          <Text weight="semibold" size={compact ? "sm" : "base"} className="wui-lines">
            {title}
          </Text>
        )}
        {description && (
          <Text color="muted" size="sm" className="wui-lines">
            {description}
          </Text>
        )}
      </Stack>
      {(retry || !!actions?.length) && (
        <Stack direction="row" wrap="wrap" gap={2} justifyContent={compact ? "start" : "center"}>
          {retry && (
            <Button
              size={size}
              variant="soft"
              title={retry.label}
              className="wui-truncate"
              loading={loading || retrying}
              disabled={retry.disabled}
              onClick={retry.onClick}
            >
              {retry.label}
            </Button>
          )}
          {actions?.map((action, index) => (
            <Button
              key={action.id ?? action.label}
              title={action.label}
              className="wui-truncate"
              size={size}
              variant={retry || index ? "ghost" : "soft"}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
