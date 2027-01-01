---
"@wx-dev/ui": minor
---

A bottom `Drawer` can be a sheet. `DrawerHandle`, `DrawerBody` or a `title` on `DrawerContent` make it one: as tall as what it holds, lifted by an on-screen keyboard, pulled down by a finger from the top of what scrolls. `snapPoints={[0.65, "full"]}` gives it heights to stop at, `snap` and `onSnapChange` hold the one it is at, `dragFrom="handle"` leaves the rest to its content, and `onBack` puts a way back at the start of its bar. **Breaking:** `title` on `DrawerContent` was an HTML attribute, a tooltip; it now names the drawer and shows in it. A drawer that uses none of these looks and works as before.
