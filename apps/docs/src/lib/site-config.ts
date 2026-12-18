export const siteConfig = {
  name: "WeiUI",
  /** The site's own address, without a trailing slash: the one place the app takes it from. */
  url: "https://ui.wei-dev.com",
  description:
    "An accessibility-first, layered design system: WCAG 2.2 AA guaranteed for its own components",
  githubUrl: "https://github.com/xiaooye/weiui",
  version: "0.1.0",
  primaryNav: [
    { href: "/docs/getting-started", label: "Docs" },
    { href: "/docs/components", label: "Components" },
    { href: "/playground", label: "Playground" },
    { href: "/composer", label: "Composer" },
    { href: "/themes", label: "Themes" },
  ],
  sidebarGroups: [
    {
      title: "Getting Started",
      items: [
        { href: "/docs/getting-started", label: "Choose a runtime" },
        { href: "/docs/getting-started/react", label: "React" },
        { href: "/docs/getting-started/vue", label: "Vue" },
        { href: "/docs/getting-started/svelte", label: "Svelte" },
        { href: "/docs/getting-started/elements", label: "Elements (HTML)" },
        { href: "/docs/installation", label: "Package Install" },
        { href: "/docs/theming", label: "Theming" },
        { href: "/docs/tokens", label: "Design Tokens" },
        { href: "/docs/css", label: "CSS Layer" },
        { href: "/docs/accessibility", label: "Accessibility" },
        { href: "/docs/accessibility-statement", label: "Accessibility Statement" },
        { href: "/docs/browser-support", label: "Browser Support" },
        { href: "/docs/diagnostics", label: "Diagnostics" },
      ],
    },
    {
      title: "Foundations",
      items: [
        { href: "/docs/typography", label: "Typography" },
        { href: "/docs/colors", label: "Colors" },
        { href: "/docs/icons", label: "Icons" },
      ],
    },
    {
      title: "Components",
      items: [
        { href: "/docs/components", label: "Overview" },
        { href: "/docs/components/accordion", label: "Accordion" },
        { href: "/docs/components/advanced-inputs", label: "Advanced Inputs" },
        { href: "/docs/components/button", label: "Button" },
        { href: "/docs/components/code", label: "Code" },
        { href: "/docs/components/color-picker", label: "Color Picker" },
        { href: "/docs/components/command-palette", label: "Command Palette" },
        { href: "/docs/components/data", label: "Data Components" },
        { href: "/docs/components/data-display", label: "Data Display" },
        { href: "/docs/components/date-time", label: "Date & Time" },
        { href: "/docs/components/editor", label: "Editor" },
        { href: "/docs/components/feedback", label: "Feedback" },
        { href: "/docs/components/form", label: "Form Controls" },
        { href: "/docs/components/input", label: "Input" },
        { href: "/docs/components/kbd", label: "Kbd" },
        { href: "/docs/components/layout", label: "Layout" },
        { href: "/docs/components/navigation", label: "Navigation" },
        { href: "/docs/components/overlays", label: "Overlays" },
        { href: "/docs/components/portal", label: "Portal" },
        { href: "/docs/components/sidebar-drawer", label: "Sidebar & Drawer" },
        { href: "/docs/components/stepper-timeline", label: "Stepper & Timeline" },
        { href: "/docs/components/toast-chip-progress", label: "Toast & Chips" },
        { href: "/docs/components/typography", label: "Text Primitives" },
        { href: "/docs/components/visually-hidden", label: "Visually Hidden" },
      ],
    },
    {
      title: "Patterns",
      items: [
        { href: "/docs/patterns/form-decisions", label: "Form Decisions" },
        { href: "/docs/patterns/overlay-decisions", label: "Overlay Decisions" },
        { href: "/docs/patterns/layout-decisions", label: "Layout Decisions" },
        { href: "/docs/patterns/forms", label: "Full-form Example" },
        { href: "/docs/patterns/layouts", label: "Layout Recipes" },
      ],
    },
    {
      title: "Resources",
      items: [
        { href: "/docs/cli", label: "CLI" },
        { href: "/docs/ai-components", label: "AI Components" },
        { href: "/docs/ai-guide", label: "Building with AI Agents" },
        { href: "/docs/changelog", label: "Changelog" },
        { href: "/docs/migration", label: "Migrating to WeiUI" },
        { href: "/docs/migration/upgrading", label: "Upgrading (renames)" },
      ],
    },
    {
      title: "Tools",
      items: [
        { href: "/playground", label: "Playground" },
        { href: "/composer", label: "Composer" },
        { href: "/themes", label: "Theme Builder" },
      ],
    },
  ],
} as const;

export type SidebarGroup = (typeof siteConfig.sidebarGroups)[number];
export type SidebarItem = SidebarGroup["items"][number];
