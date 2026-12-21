import { createCatalog } from "../../catalog/catalog";
import type { GenDocumentInput, GenNodeInput } from "../../format";

/** The host of every test: the default components, four actions, one of them destructive. */
export const catalog = createCatalog({
  actions: {
    "send-message": {
      description: "Send the contact form.",
      params: {
        type: "object",
        properties: { topic: { type: "string", enum: ["sales", "support"] } },
        additionalProperties: false,
      },
    },
    "open-project": {
      description: "Open a project.",
      params: {
        type: "object",
        properties: { id: { type: "string", pattern: "^p[0-9]+$" } },
        required: ["id"],
        additionalProperties: false,
      },
    },
    "save-settings": { description: "Save the settings." },
    "delete-account": {
      description: "Delete the account.",
      destructive: true,
      confirm: {
        title: "Delete your account?",
        description: "Your projects and settings are removed for good.",
      },
    },
  },
});

export const contactForm: GenDocumentInput = {
  version: 1,
  root: "contact",
  nodes: [
    {
      id: "contact",
      component: "Card",
      props: { variant: "outlined" },
      children: ["contact-head", "contact-body", "contact-foot"],
      on: { submit: { action: "send-message", params: { topic: "support" } } },
    },
    { id: "contact-head", component: "Card.header", children: ["contact-title"] },
    { id: "contact-title", component: "Heading", props: { level: 2 }, children: "Contact us" },
    {
      id: "contact-body",
      component: "Card.content",
      children: ["name-field", "email-field", "topic-field", "message-field", "newsletter"],
    },
    { id: "name-field", component: "Field", children: ["name-label", "name"] },
    { id: "name-label", component: "Field.label", children: "Name" },
    {
      id: "name",
      component: "Input",
      props: { placeholder: "Ada Lovelace", name: "name" },
      bind: { value: "/form/name" },
    },
    {
      id: "email-field",
      component: "Field",
      props: { required: true },
      children: ["email-label", "email", "email-help"],
    },
    { id: "email-label", component: "Field.label", children: "Email" },
    {
      id: "email",
      component: "Input",
      props: { type: "email", name: "email" },
      bind: { value: "/form/email" },
    },
    { id: "email-help", component: "Field.description", children: "We reply within a day." },
    { id: "topic-field", component: "Field", children: ["topic-label", "topic"] },
    { id: "topic-label", component: "Field.label", children: "Topic" },
    {
      id: "topic",
      component: "RadioGroup",
      props: { label: "Topic", name: "topic" },
      children: ["topic-sales", "topic-support"],
      bind: { value: "/form/topic" },
    },
    { id: "topic-sales", component: "RadioGroup.item", props: { value: "sales", label: "Sales" } },
    {
      id: "topic-support",
      component: "RadioGroup.item",
      props: { value: "support", label: "Support" },
    },
    { id: "message-field", component: "Field", children: ["message-label", "message"] },
    { id: "message-label", component: "Field.label", children: "Message" },
    {
      id: "message",
      component: "Textarea",
      props: { minRows: 3 },
      bind: { value: "/form/message" },
    },
    {
      id: "newsletter",
      component: "Checkbox",
      props: { label: "Send me news" },
      bind: { checked: "/form/newsletter" },
    },
    { id: "contact-foot", component: "Card.footer", children: ["send"] },
    { id: "send", component: "Button", props: { type: "submit" }, children: "Send" },
  ],
  data: { form: { name: "", email: "", topic: "support", message: "", newsletter: false } },
};

const project = (n: number, name: string, description: string, status: string): GenNodeInput[] => [
  {
    id: `p${n}-card`,
    component: "Card",
    props: { variant: "outlined" },
    children: [`p${n}-head`, `p${n}-body`, `p${n}-foot`],
  },
  { id: `p${n}-head`, component: "Card.header", children: [`p${n}-name`] },
  { id: `p${n}-name`, component: "Heading", props: { level: 3 }, children: name },
  { id: `p${n}-body`, component: "Card.content", children: [`p${n}-desc`, `p${n}-status`] },
  { id: `p${n}-desc`, component: "Text", props: { color: "muted" }, children: description },
  {
    id: `p${n}-status`,
    component: "Badge",
    props: { color: status === "Active" ? "success" : "warning" },
    children: status,
  },
  { id: `p${n}-foot`, component: "Card.footer", children: [`p${n}-open`] },
  {
    id: `p${n}-open`,
    component: "Button",
    props: { variant: "outline" },
    children: `Open ${name}`,
    on: { press: { action: "open-project", params: { id: `p${n}` } } },
  },
];

export const cardList: GenDocumentInput = {
  version: 1,
  root: "projects",
  nodes: [
    {
      id: "projects",
      component: "Stack",
      props: { gap: 4 },
      children: ["projects-title", "project-grid", "docs"],
    },
    { id: "projects-title", component: "Heading", props: { level: 2 }, children: "Projects" },
    {
      id: "project-grid",
      component: "Grid",
      props: { columns: 3, gap: 3 },
      children: ["p1-card", "p2-card", "p3-card"],
    },
    ...project(1, "Atlas", "Design system migration.", "Active"),
    ...project(2, "Beacon", "Status page rewrite.", "Paused"),
    ...project(3, "Comet", "Release automation.", "Active"),
    { id: "docs", component: "Text", children: ["docs-intro", "docs-link"] },
    { id: "docs-intro", component: "Text", children: "New here? " },
    {
      id: "docs-link",
      component: "Link",
      props: { href: "https://ui.wei-dev.com/docs" },
      children: "Read the docs",
    },
  ],
};

export const settingsPanel: GenDocumentInput = {
  version: 1,
  root: "settings",
  nodes: [
    {
      id: "settings",
      component: "Container",
      props: { maxWidth: "40rem" },
      children: ["settings-stack"],
    },
    { id: "settings-stack", component: "Stack", props: { gap: 5 }, children: ["title", "tabs"] },
    { id: "title", component: "Heading", props: { level: 1 }, children: "Settings" },
    {
      id: "tabs",
      component: "Tabs",
      children: ["tab-list", "general", "danger"],
      bind: { value: "/ui/tab" },
    },
    { id: "tab-list", component: "Tabs.list", children: ["tab-general", "tab-danger"] },
    {
      id: "tab-general",
      component: "Tabs.trigger",
      props: { value: "general" },
      children: "General",
    },
    {
      id: "tab-danger",
      component: "Tabs.trigger",
      props: { value: "danger" },
      children: "Danger zone",
    },
    {
      id: "general",
      component: "Tabs.content",
      props: { value: "general" },
      children: ["general-stack"],
    },
    {
      id: "general-stack",
      component: "Stack",
      props: { gap: 4 },
      children: ["theme-field", "notify", "volume", "save"],
    },
    { id: "theme-field", component: "Field", children: ["theme-label", "theme"] },
    { id: "theme-label", component: "Field.label", children: "Theme" },
    {
      id: "theme",
      component: "Select",
      props: { placeholder: "Choose a theme", label: "Theme" },
      children: ["theme-light", "theme-dark", "theme-system"],
      bind: { value: "/settings/theme" },
    },
    { id: "theme-light", component: "Select.item", props: { value: "light" }, children: "Light" },
    { id: "theme-dark", component: "Select.item", props: { value: "dark" }, children: "Dark" },
    {
      id: "theme-system",
      component: "Select.item",
      props: { value: "system" },
      children: "System",
    },
    {
      id: "notify",
      component: "Switch",
      props: { label: "Email notifications" },
      bind: { checked: "/settings/notify" },
    },
    {
      id: "volume",
      component: "Slider",
      props: { min: 0, max: 100, label: "Volume" },
      bind: { value: "/settings/volume" },
    },
    {
      id: "save",
      component: "Button",
      children: "Save",
      on: { press: { action: "save-settings" } },
    },
    {
      id: "danger",
      component: "Tabs.content",
      props: { value: "danger" },
      children: ["danger-alert"],
    },
    {
      id: "danger-alert",
      component: "Alert",
      props: { color: "destructive" },
      children: ["danger-text", "delete"],
    },
    { id: "danger-text", component: "Text", children: "Deleting your account cannot be undone." },
    {
      id: "delete",
      component: "Button",
      slot: "action",
      props: { color: "destructive" },
      children: "Delete account",
      on: { press: { action: "delete-account" } },
    },
  ],
  data: { ui: { tab: "general" }, settings: { theme: "system", notify: true, volume: [40] } },
};

export const documents = { contactForm, cardList, settingsPanel };
