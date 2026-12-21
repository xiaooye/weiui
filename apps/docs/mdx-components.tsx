import type { MDXComponents } from "mdx/types";
import { ApiReference } from "./src/components/docs/ApiReference";
import { DocStructuredData } from "./src/components/docs/DocStructuredData";
import {
  ReactOnlyList,
  RuntimeCoverage,
  RuntimeList,
  RuntimeMatrix,
  Runtimes,
} from "./src/components/docs/Runtimes";
import { RuntimeTabs } from "./src/components/docs/RuntimeTabs";
import { ScenarioChecklists } from "./src/components/docs/ScenarioChecklists";
import { LibraryComparison } from "./src/components/landing/LibraryComparison";
import { CodeBlock } from "./src/components/mdx/CodeBlock";
import { ScrollTable } from "./src/components/mdx/ScrollTable";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    ApiReference,
    DocStructuredData,
    LibraryComparison,
    ReactOnlyList,
    Runtimes,
    RuntimeCoverage,
    RuntimeList,
    RuntimeMatrix,
    RuntimeTabs,
    ScenarioChecklists,
    pre: (props) => <CodeBlock {...props} />,
    table: (props) => <ScrollTable {...props} />,
  };
}
