"use client";
import type { ReactNode } from "react";
import {
  ConfirmationActions,
  ConfirmationDescription,
  ConfirmationDetails,
  ConfirmationResult,
  Confirmation as ConfirmationRoot,
  type ConfirmationProps as ConfirmationRootProps,
  ConfirmationTitle,
} from "../../../headless/activity/Confirmation";

export interface ConfirmationProps extends ConfirmationRootProps {
  /** What the action would do — its arguments, a diff — shown above the buttons (default anatomy only). */
  details?: ReactNode;
}

/**
 * An approval request, styled by ai.css. Without children it renders its whole anatomy — title,
 * description and warning, details, Deny · Edit · Approve, the result; with children, the parts
 * given.
 */
export function Confirmation({ details, children, ...props }: ConfirmationProps) {
  return (
    <ConfirmationRoot {...props}>
      {children ?? (
        <>
          <ConfirmationTitle />
          <ConfirmationDescription />
          {details === undefined ? null : <ConfirmationDetails>{details}</ConfirmationDetails>}
          <ConfirmationActions />
          <ConfirmationResult />
        </>
      )}
    </ConfirmationRoot>
  );
}
