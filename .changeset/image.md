---
"@wx-dev/ui": minor
---

New `Image`: a picture in a frame that keeps its size while the picture is on its way, once it is there, and when it never comes. `ratio` sets the frame, and `fit="auto"` fills it with a picture of nearly the same shape and shows any other whole. `fallbackText` writes a name in the place of a missing picture, on a color of its own with `fallbackTone="name"`; `onRetry` lets the reader ask for a picture again. `badge`, `progress`, `scrim`, `fade` and children lie on the picture, cut to its corners. A picture that was shown before is there with the first frame when it comes back. `soft` puts it out of focus, as a ground for words, and `ground="white"` is what goods taken on white rest on.
