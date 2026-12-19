import { mount, unmount } from "svelte";
import { parts } from "../src/generated/composer/svelte";
import { listen, target } from "./bridge.mjs";
import View from "./View.svelte";

let instance;
listen(parts, (node) => {
  if (instance) unmount(instance);
  instance = mount(View, { target, props: { node } });
});
