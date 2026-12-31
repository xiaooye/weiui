---
"@wx-dev/ui": minor
---

New `Prose`: an article written as plain HTML, with its paragraphs, headings, lists, quotes, links, pictures, tables and code set as one. `size` is a step, or the number of pixels a reader picked; `measure` is the widest a line may be; `indent` sets it as Chinese books are. `mark` colors words of it, such as the sentence being read aloud, with no element around them, and `onPhrase` tells which sentence was pressed. What the `selection` slot holds stands beside the words a reader selects. **Breaking:** the `wui-prose` class is now this component's, and still sets plain HTML on an element of your own, but looks different: its headings and spacing are new, `h2` has no line under it, links keep the color of the text, and its words are a step larger, unless `wui-prose--base` is beside it.
