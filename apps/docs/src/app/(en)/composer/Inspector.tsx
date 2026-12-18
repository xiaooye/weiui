"use client";

import {
  type Command,
  canPlace,
  catalog,
  childrenOf,
  type Document as DesignDocument,
  type DesignNode,
  isContainer,
  parentOf,
} from "@weiui/composer-engine";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from "@weiui/react";
import type { ReactNode } from "react";
import { messagesOf } from "../../../i18n";

function Choice({
  label,
  value,
  onValueChange,
  children,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <span>{label}</span>
      <SelectTrigger aria-label={label} className="wui-select__trigger">
        <SelectValue />
        <span aria-hidden="true">▾</span>
      </SelectTrigger>
      <SelectContent className="wui-select__content">{children}</SelectContent>
    </Select>
  );
}

export function Inspector({
  node,
  doc,
  zh,
  run,
}: {
  node: DesignNode;
  doc: DesignDocument;
  zh: boolean;
  run: (command: Command) => void;
}) {
  const t = messagesOf(zh ? "zh" : "en").composer;
  const entry = catalog[node.component];
  const labels: Readonly<Record<string, string>> = t.labels;
  const label = (key: string) => labels[key] ?? key;
  const parent = parentOf(doc, node.id);
  const siblings = parent ? childrenOf(parent) : [];
  const index = siblings.indexOf(node.id);
  const stacks = doc.nodes.filter(
    (item) =>
      isContainer(item.component) &&
      (item.id === parent?.id ||
        canPlace(doc, { parent: item.id, index: childrenOf(item).length }, node.id)),
  );
  return (
    <>
      <h2 className="wui-composer__props-heading">
        {node.component} · {t.properties}
      </h2>
      {entry.children === "text" && (
        <label htmlFor="wc-content">
          {t.content}
          <Textarea
            id="wc-content"
            rows={3}
            value={typeof node.children === "string" ? node.children : ""}
            onValueChange={(value) => run({ type: "text", id: node.id, value })}
          />
        </label>
      )}
      {entry.fields.map((field) => {
        const value = node.props?.[field.key] ?? field.default;
        const change = (value?: string | boolean | number) =>
          run({ type: "prop", id: node.id, key: field.key, value });
        if (field.type === "boolean")
          return (
            <Switch
              key={field.key}
              label={label(field.key)}
              checked={value === true}
              onCheckedChange={change}
            />
          );
        const options =
          field.enum ??
          (field.type === "integer"
            ? Array.from(
                { length: (field.maximum ?? 0) - (field.minimum ?? 0) + 1 },
                (_, i) => i + (field.minimum ?? 0),
              )
            : undefined);
        if (options)
          return (
            <Choice
              key={field.key}
              label={label(field.key)}
              value={String(value ?? "default")}
              onValueChange={(raw) =>
                change(raw === "default" ? undefined : field.type === "string" ? raw : Number(raw))
              }
            >
              <SelectItem className="wui-select__item" value="default">
                {t.default}
              </SelectItem>
              {options.map((item) => (
                <SelectItem className="wui-select__item" key={item} value={String(item)}>
                  {label(String(item))}
                </SelectItem>
              ))}
            </Choice>
          );
        return (
          <label key={field.key} htmlFor={`wc-${field.key}`}>
            {label(field.key)}
            <Input id={`wc-${field.key}`} value={String(value ?? "")} onValueChange={change} />
          </label>
        );
      })}
      {parent && (
        <>
          <h2>{t.position}</h2>
          <Choice
            label={t.moveTo}
            value={parent.id}
            onValueChange={(id) => {
              const stack = stacks.find((s) => s.id === id);
              if (stack)
                run({
                  type: "move",
                  id: node.id,
                  at: { parent: stack.id, index: childrenOf(stack).length },
                });
            }}
          >
            {stacks.map((s) => (
              <SelectItem className="wui-select__item" key={s.id} value={s.id}>
                {`${s.component} · ${s.id}`}
              </SelectItem>
            ))}
          </Choice>
          <div className="wc-row">
            <Button
              variant="outline"
              disabled={index < 1}
              onClick={() =>
                run({ type: "move", id: node.id, at: { parent: parent.id, index: index - 1 } })
              }
            >
              {t.earlier}
            </Button>
            <Button
              variant="outline"
              disabled={index >= siblings.length - 1}
              onClick={() =>
                run({ type: "move", id: node.id, at: { parent: parent.id, index: index + 2 } })
              }
            >
              {t.later}
            </Button>
          </div>
          <Button
            color="destructive"
            variant="ghost"
            onClick={() => run({ type: "remove", id: node.id })}
          >
            {t.remove}
          </Button>
        </>
      )}
    </>
  );
}
