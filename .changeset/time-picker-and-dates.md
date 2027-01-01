---
"@wx-dev/ui": minor
---

**Breaking:** DatePicker's and Calendar's `onRangeChange` is given a `CalendarRange`: with `openEnded`, and when a span is cleared, an end is `null`.

New: `TimePicker`, a time of day as `HH:mm`, typed into a field or chosen from a list of hours and one of minutes (`min`, `max`, `step`, `clearable`, `readOnly`, `required`).

DatePicker and Calendar: `granularity="month"` chooses a month; `openEnded` lets a span have one end only; the year choice goes from `min` to `max`. DatePicker also has `readOnly`, marks typed text that is no date as invalid, reads numbers in the order of its locale, takes two dates with a dash between them for a span, clears when its field is emptied, and its clear button is 44px. A press on a FieldLabel now goes to a composite control such as a date picker's button.

CommandPalette: `query`, `defaultQuery` and `onQueryChange`; `embedded` in a dialog that is open; `hotkey` (`"none"` for none); `numbered` for Alt+1 to Alt+9; `showStatus`; `closable`; and an item's `disabledReason`, shown and read out.

Card `padding` takes steps of the spacing scale; DialogContent, TabsTrigger, TabsContent, AppBar and Container take `padding="none"`; Button and BreadcrumbItem take `lines={1}`; Prose, and the labels of Checkbox, Switch and RadioGroupItem, take `wrap`. `wrap` on Text, Heading and Prose is what `wui-break-words` and `wui-pre-wrap` were written for: neither class has had a rule.

Every room says what lies over its end (a dock, a player, a safe area) in the public token `--wui-room-end`; `data-wui-room-end` on an element keeps that much clear.
