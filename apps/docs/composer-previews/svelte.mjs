import { mount, unmount } from "svelte";
import { listen, target } from "./bridge.mjs";
import View from "./View.svelte";

let instance;
listen((node) => {
  if (instance) unmount(instance);
  instance = mount(View, { target, props: { node } });
});
