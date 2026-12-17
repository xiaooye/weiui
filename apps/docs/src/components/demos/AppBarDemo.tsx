"use client";

import { AppBar, AppBarActions, AppBarBrand, AppBarLink, AppBarNav, Button } from "@weiui/react";
import { useState } from "react";

const NAV_ITEMS = ["Dashboard", "Projects", "Team", "Settings"];

export function AppBarDemo() {
  const [active, setActive] = useState("Dashboard");

  return (
    <div style={{ width: "100%" }}>
      <AppBar>
        <AppBarBrand>
          <strong>WeiUI</strong>
        </AppBarBrand>
        <AppBarNav aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <AppBarLink key={item} active={active === item} onClick={() => setActive(item)}>
              {item}
            </AppBarLink>
          ))}
        </AppBarNav>
        <AppBarActions>
          <Button variant="ghost" size="sm">
            Sign out
          </Button>
        </AppBarActions>
      </AppBar>
    </div>
  );
}
