"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/react";

const SHELVES = [
  { name: "All", holds: "64 titles, the last one opened first." },
  { name: "Novels", holds: "21 titles, two of them unfinished." },
  { name: "Travel", holds: "12 titles." },
  { name: "Sea and coast", holds: "9 titles, among them the tide tables." },
  { name: "Science", holds: "8 titles." },
  { name: "Letters", holds: "6 titles." },
  { name: "Maps", holds: "5 titles." },
  { name: "Poetry", holds: "3 titles." },
];

export function TabsPlainDemo() {
  return (
    <Tabs
      variant="plain"
      defaultValue="Novels"
      style={{ inlineSize: "100%", maxInlineSize: "24rem" }}
    >
      <TabsList overflow="scroll" aria-label="Shelves">
        {SHELVES.map(({ name }) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {SHELVES.map(({ name, holds }) => (
        <TabsContent key={name} value={name}>
          {holds}
        </TabsContent>
      ))}
    </Tabs>
  );
}
