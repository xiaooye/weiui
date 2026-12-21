"use client";

import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Grid,
  Input,
  Label,
  Stack,
} from "@weiui/react";
import { useId, useState } from "react";
import { useLocale } from "../../i18n/client";

const copy = {
  en: {
    name: "Display name",
    team: "Team",
    edit: "Edit profile",
    cancel: "Cancel",
    save: "Apply",
    note: "Changes only appear in this example.",
  },
  zh: {
    name: "显示名称",
    team: "团队",
    edit: "编辑资料",
    cancel: "取消",
    save: "应用",
    note: "修改仅在当前示例中生效。",
  },
};

export function AdaptiveSettings() {
  const locale = useLocale();
  const t = copy[locale];
  const [name, setName] = useState("Lin");
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack gap={4}>
          <Grid data-layout="settings">
            <Stack gap={1}>
              <strong>{t.name}</strong>
              <span>{name}</span>
            </Stack>
            <Stack gap={1}>
              <strong>{t.team}</strong>
              <span>WeiUI</span>
            </Stack>
          </Grid>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="wui-button wui-button--outline">{t.edit}</DialogTrigger>
            <DialogContent data-narrow="sheet">
              <DialogTitle>{t.edit}</DialogTitle>
              <DialogDescription>{t.note}</DialogDescription>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = String(new FormData(event.currentTarget).get("name") ?? "").trim();
                  if (!value) return;
                  setName(value);
                  setOpen(false);
                }}
              >
                <Stack gap={3}>
                  <Label htmlFor={id}>{t.name}</Label>
                  <Input
                    id={id}
                    name="name"
                    defaultValue={name}
                    required
                    pattern=".*\S.*"
                    maxLength={60}
                  />
                  <Stack direction="row" gap={2} wrap="wrap">
                    <Button type="submit">{t.save}</Button>
                    <DialogClose type="button" className="wui-button wui-button--outline">
                      {t.cancel}
                    </DialogClose>
                  </Stack>
                </Stack>
              </form>
            </DialogContent>
          </Dialog>
        </Stack>
      </CardContent>
    </Card>
  );
}
