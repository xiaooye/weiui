---
"@wx-dev/ui": patch
---

`FileUpload` takes the same file twice in a row, such as one that was removed or refused before. Browsers report no choice of a file their input already holds.
