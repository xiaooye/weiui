"use client";

import { Bookmark, Download, MoreHorizontal, Trash } from "@weiui/icons/react";
import {
  Button,
  Image,
  ListItem,
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  toast,
} from "@weiui/react";
import { landscape } from "./landscape";

export function MenuContextDemo() {
  return (
    <Menu>
      <MenuContextTrigger asChild>
        <ListItem
          variant="bare"
          style={{ inlineSize: "11rem" }}
          title="Harbour lights"
          onSelect={() => toast("Harbour lights")}
          leading={<Image src={landscape(210, 300, 400)} alt="" ratio="3 / 4" />}
          meta="12 pages left"
          trailing={
            <>
              <MenuTrigger asChild>
                <Button
                  variant="ghost"
                  color="neutral"
                  iconOnly
                  aria-label="More for Harbour lights"
                >
                  <MoreHorizontal />
                </Button>
              </MenuTrigger>
              <MenuContent narrow="sheet" title="Harbour lights">
                <MenuItem icon={<Bookmark />} onSelect={() => toast("Saved for later")}>
                  Save for later
                </MenuItem>
                <MenuItem
                  icon={<Download />}
                  dim
                  description="No connection"
                  onSelect={() => toast("Connect to download it")}
                >
                  Download
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  icon={<Trash />}
                  color="destructive"
                  onSelect={() => toast.destructive("Removed from the shelf")}
                >
                  Remove from the shelf
                </MenuItem>
              </MenuContent>
            </>
          }
        />
      </MenuContextTrigger>
    </Menu>
  );
}
