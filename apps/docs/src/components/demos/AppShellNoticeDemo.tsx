"use client";

import { AppShellNotice, Button } from "@weiui/react";
import { useEffect, useState } from "react";

/** How long it is left there: it stands still while a pointer or focus is on it. */
const SHOWN = 6000;

export function AppShellNoticeDemo() {
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!open || held) return;
    const timer = setTimeout(() => setOpen(false), SHOWN);
    return () => clearTimeout(timer);
  }, [open, held]);
  const change = (to: boolean) => {
    setSaved(to);
    setOpen(to);
  };
  return (
    <>
      <Button variant="soft" color="neutral" onClick={() => change(!saved)}>
        {saved ? "Remove from saved" : "Save for later"}
      </Button>
      <AppShellNotice
        open={open}
        label="Saved for later"
        action="Undo"
        onAction={() => change(false)}
        onHold={setHeld}
      />
    </>
  );
}
