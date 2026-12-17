import { Switch } from "@weiui/vue";
import { defineComponent, ref } from "vue";

export default defineComponent({
  components: { Switch },
  setup() {
    const on = ref(false);
    return { on };
  },
  template: `
    <div>
      <Switch v-model:checked="on" label="Airplane mode" />
      <p>Airplane mode is {{ on ? "on" : "off" }}</p>
    </div>
  `,
});
