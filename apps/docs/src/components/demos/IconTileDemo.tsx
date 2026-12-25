"use client";

import { Bell, Globe, Lock } from "@weiui/icons/react";
import { IconTile, ListGroup, ListItem, toast } from "@weiui/react";

export function IconTileDemo() {
  return (
    <ListGroup label="This device" style={{ inlineSize: "100%", maxInlineSize: "28rem" }}>
      <ListItem
        title="Language"
        meta="English"
        onSelect={() => toast("Language")}
        leading={
          <IconTile color="#0a7d5a">
            <Globe />
          </IconTile>
        }
      />
      <ListItem
        title="Privacy"
        onSelect={() => toast("Privacy")}
        leading={
          <IconTile color="#7c3aed">
            <Lock />
          </IconTile>
        }
      />
      <ListItem
        title="Notifications"
        description="On for replies"
        status="success"
        onSelect={() => toast("Notifications")}
        leading={
          <IconTile variant="soft">
            <Bell />
          </IconTile>
        }
      />
    </ListGroup>
  );
}
