"use client";

import { Breadcrumb, BreadcrumbItem, BreadcrumbSeparator, Link } from "@weiui/react";

import { useLocalizedHref, useMessages } from "../../i18n/client";

export function BreadcrumbDemo() {
  const localized = useLocalizedHref();
  const { breadcrumbs, header } = useMessages();
  return (
    <Breadcrumb>
      <BreadcrumbItem>
        <Link href={localized("/")}>{breadcrumbs.home}</Link>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem>
        <Link href={localized("/docs/components")}>{breadcrumbs.components}</Link>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem active>{header.navigation}</BreadcrumbItem>
    </Breadcrumb>
  );
}
