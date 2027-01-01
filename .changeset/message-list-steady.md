---
"@wx-dev/ui": patch
---

React `MessageList` and `Message` no longer make every message render again when a key is typed beside the list, text streams into the last message or the reader scrolls away from the end. Messages whose elements your code keeps between renders (`useMemo`) now render again only when the list's length, its Tab stop or the provider's configuration changes. In the headless `MessageList` such messages also tell a screen reader the list's new length; they used to keep the old one.
