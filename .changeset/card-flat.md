---
"@wx-dev/ui": minor
---

`Card variant="flat"` is the raised surface alone, with no line and no shadow. The card is padded itself, so `CardHeader`, `CardContent` and `CardFooter` add no padding in it.

`tint` lets a color shine over a card from one corner, `picture` fills it behind its content, and `scheme="dark"` keeps it dark on a light page. A picture that is the card's first child, or its last, has the card's corners. With `flush` the card has no padding, and cuts everything in it by its corners, such as a map or a frame.
