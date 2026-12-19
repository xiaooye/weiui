"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/react";
import { useEffect, useState } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { readStorage, writeStorage } from "../../lib/safe-storage";
import { CodeBlock } from "../mdx/CodeBlock";

export interface RuntimeTab {
  runtime: string;
  label: string;
  code: string;
  language: string;
  origin: string;
}

const STORAGE_KEY = "wui-runtime";

/** The primary example of one component, a tab per runtime; the choice follows the reader across pages. */
export function RuntimeTabsView({ component, tabs }: { component: string; tabs: RuntimeTab[] }) {
  const [active, setActive] = useState(tabs[0]?.runtime ?? "react");
  const t = useMessages().runtimes;

  useEffect(() => {
    const stored = readStorage(STORAGE_KEY);
    if (stored && tabs.some((tab) => tab.runtime === stored)) setActive(stored);
  }, [tabs]);

  const choose = (runtime: string) => {
    setActive(runtime);
    writeStorage(STORAGE_KEY, runtime);
  };

  return (
    <Tabs value={active} onValueChange={choose} className="wui-runtime-tabs">
      <TabsList aria-label={format(t.tabs, { component })}>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.runtime} value={tab.runtime}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.runtime} value={tab.runtime}>
          <CodeBlock>
            <code data-language={tab.language}>{tab.code}</code>
          </CodeBlock>
          <p className="wui-runtime-tabs__origin">{format(t.origin, { origin: tab.origin })}</p>
        </TabsContent>
      ))}
    </Tabs>
  );
}
