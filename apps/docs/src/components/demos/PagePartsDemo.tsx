"use client";

import { Bookmark, Trash } from "@weiui/icons/react";
import {
  Button,
  Card,
  CardContent,
  Collapse,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTrigger,
  ListGroup,
  ListItem,
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuTrigger,
  ScrollArea,
  Stack,
  Text,
} from "@weiui/react";
import { useState } from "react";

/** One list of actions behind a button, a right press and a long press. */
export function MenuActionsDemo() {
  const [sort, setSort] = useState("new");
  const [said, say] = useState("");
  return (
    <Menu
      align="end"
      actions={[
        { id: "save", label: "Save", icon: <Bookmark />, description: "Kept on this device" },
        {
          id: "sort",
          label: "Sort by",
          group: "view",
          actions: [
            { id: "new", label: "Newest", checked: sort === "new", onSelect: () => setSort("new") },
            {
              id: "top",
              label: "Most read",
              checked: sort === "top",
              onSelect: () => setSort("top"),
            },
          ],
        },
        {
          id: "move",
          label: "Move",
          group: "view",
          disabled: true,
          disabledReason: "It has no folder",
        },
        { id: "delete", label: "Delete", icon: <Trash />, group: "danger", color: "destructive" },
      ]}
      onAction={(action) => say(action.label)}
    >
      <MenuContextTrigger>
        <Card variant="outlined">
          <CardContent>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={4}>
              <Text>{said ? `Chosen: ${said}` : "Right press here, or hold a finger down"}</Text>
              <MenuTrigger asChild>
                <Button variant="ghost" color="neutral">
                  Actions
                </Button>
              </MenuTrigger>
            </Stack>
          </CardContent>
        </Card>
      </MenuContextTrigger>
      <MenuContent narrow="sheet" title="Weekly report" />
    </Menu>
  );
}

/** From below on a phone, a dialog on a wide window; two steps in one drawer. */
export function DrawerWideDemo() {
  const [step, setStep] = useState<"list" | "about">("list");
  return (
    <Drawer side="bottom" wide="center">
      <DrawerTrigger asChild>
        <Button variant="outline">Open the panel</Button>
      </DrawerTrigger>
      <DrawerContent
        size="sm"
        step={step}
        title={step === "list" ? "Account" : "About"}
        onBack={step === "about" ? () => setStep("list") : undefined}
      >
        <DrawerHandle />
        <DrawerBody>
          {step === "list" ? (
            <ListGroup aria-label="Account">
              <ListItem title="About" value="1.0" chevron onSelect={() => setStep("about")} />
              <ListItem title="Language" value="English" />
              <ListItem title="Region" value="Canada" />
            </ListGroup>
          ) : (
            <Stack paddingInline={4} paddingBlock={2}>
              <Text>The same panel, one step on. Its height follows what it holds.</Text>
            </Stack>
          )}
        </DrawerBody>
        <DrawerClose />
      </DrawerContent>
    </Drawer>
  );
}

/** Settings: a switch, a value, a link and an action. */
export function SettingsDemo() {
  const [mail, setMail] = useState(true);
  const [how, setHow] = useState("day");
  return (
    <ListGroup label="Notifications" description="Sent once a day at most.">
      <ListItem title="By mail" checked={mail} onCheckedChange={setMail} />
      <ListItem title="Time" value="08:00" chevron onSelect={() => {}} />
      <ListItem
        title="How often"
        options={[
          { value: "day", label: "Daily" },
          { value: "week", label: "Weekly" },
        ]}
        choice={how}
        onChoiceChange={setHow}
      />
      <ListItem title="Help" href="#listgroup" chevron />
      <ListItem
        title="Test message"
        trailing={
          <Button size="sm" variant="soft">
            Send
          </Button>
        }
      />
    </ListGroup>
  );
}

export function CollapseDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Stack gap={2}>
      <Button
        variant="outline"
        aria-expanded={open}
        aria-controls="collapse-demo"
        onClick={() => setOpen(!open)}
      >
        {open ? "Show less" : "Show more"}
      </Button>
      <Collapse id="collapse-demo" open={open}>
        <Text>It opens in its place, and what stands below moves along.</Text>
      </Collapse>
      <Text color="muted">What stands below.</Text>
    </Stack>
  );
}

const cards = Array.from({ length: 40 }, (_, index) => index + 1);

export function LaneDemo() {
  return (
    <ScrollArea
      axis="x"
      label="Forty cards"
      gap={4}
      itemWidth="min(70cqi, 14rem)"
      snap="start"
      fade
      controls
    >
      {cards.map((card) => (
        <Card key={card} variant="outlined">
          <CardContent>
            <Button variant="ghost" fullWidth>{`Card ${card}`}</Button>
          </CardContent>
        </Card>
      ))}
    </ScrollArea>
  );
}
