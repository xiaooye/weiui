---
"@wx-dev/ui": minor
---

`Tabs` and `ToggleGroup` take `variant="plain"`: no tray, the selected tab darker and bolder with its panel right under it, a pressed toggle on a light tint. `TabsList overflow="scroll"` keeps its tabs in one row that scrolls sideways, fades where there is more, and brings the selected tab into view. `Tabs detached` is for tabs whose content is elsewhere on the page: they name no panel. `ToggleGroup deselectable={false}` keeps the last pressed item pressed, and `fullWidth` lets the buttons share all of the width. A toggle that looks lower than the target now takes a press over the whole target.
