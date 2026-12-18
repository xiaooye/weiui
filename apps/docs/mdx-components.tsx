import type { MDXComponents } from "mdx/types";
import { ApiReference } from "./src/components/docs/ApiReference";
import {
  RuntimeCoverage,
  RuntimeList,
  RuntimeMatrix,
  Runtimes,
} from "./src/components/docs/Runtimes";
import { RuntimeTabs } from "./src/components/docs/RuntimeTabs";
import { CodeBlock } from "./src/components/mdx/CodeBlock";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    ApiReference,
    Runtimes,
    RuntimeCoverage,
    RuntimeList,
    RuntimeMatrix,
    RuntimeTabs,
    pre: (props) => <CodeBlock {...props} />,
  };
}
