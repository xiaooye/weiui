import { packageName } from "./distribution";
import type { MotionMode, MotionPreset } from "./motion";
import type { WeiFramework } from "./registry";

/** The caller supplies its own build version, never the version fetched from the docs site. */
export function workflowCatalog(version: string) {
  const runtimes: Record<WeiFramework, string> = {
    react: "Presence",
    vue: "Presence",
    svelte: "Presence",
    elements: "defineMotionPresence (wui-motion-presence)",
  };
  const modes: MotionMode[] = ["full", "reduced", "none"];
  const presets: MotionPreset[] = ["fade", "slide", "scale", "collapse"];
  return {
    version,
    package: packageName,
    status: "preview",
    motion: {
      module: `${packageName}/core/motion`,
      dom: `${packageName}/core/motion-dom`,
      adapters: Object.entries(runtimes).map(([target, entry]) => ({
        target,
        entry,
        module: `${packageName}/${target}/motion`,
      })),
      modes,
      presets,
      speed: ["instant", "fast", "base", "slow", "entrance"],
      startDelay: [0, 400],
      preference: "Strictest system, ancestor, trigger or local mode wins. off means none.",
      fallback: "Reduced fades. None is immediate. Only reorder stable keys in one container.",
      ownership: "One owner per element. Cancel on teardown. Keep actions independent of playback.",
    },
    exchange: {
      module: `${packageName}/genui/exchange`,
      version: 1,
      input: "weiui-projection",
      output: "weiui-proposal",
      identity: ["version", "catalog", "catalogRevision", "scope", "revision"],
      source: ["formatVersion", "designVersion", "packageVersion"],
      policy: [
        "rules",
        "editable",
        "choices",
        "insertable",
        "containers",
        "protectedNodes",
        "mappings",
        "packageVersion",
      ],
      grants: ["editable", "insertable", "containers"],
      exportSupport: { host: "mappings", projection: "targets" },
      operations: ["set", "unset", "move", "insert", "remove"],
      fields: ["props.<name>", "layout.<name>", "children", "remove"],
      host: ["projectDesign", "applyProposal"],
      editor: ["readProjection", "readProposal", "proposeChanges", "reviewProposal"],
      selection: "reviewSelection",
      rules: [
        "Share projections only. Keep originals, bindings, handlers, private views and live data on the host.",
        "Reorder siblings by ID. Preserve slots. Insert approved nodes. Remove authorized leaves first.",
        "Enable layout in createCatalog before granting layout fields. Hide private subtrees with protectedNodes.",
        "Grant fields explicitly. Rotate scope on permission changes and catalogRevision on catalog changes.",
        "readProposal checks shape and revision. Pass selected operations in order to proposeChanges. Replay with reviewProposal. Revalidate on host.",
        "Refresh stale projections. Migrate unknown formats separately. Preserve originals on failure.",
        "Save by revision. Check mappings per export target. Missing mappings still allow edits.",
      ],
    },
    recipes: [
      {
        name: "List and detail",
        inputs: ["stable row IDs", "selection", "focus return"],
        host: "queries and persistence",
      },
      {
        name: "Grouped settings",
        inputs: ["field descriptors", "pending state"],
        host: "authorization and writes",
      },
      {
        name: "Async status",
        inputs: ["state", "progress", "retry intent"],
        host: "cancellation and deduplication",
      },
      {
        name: "Media controls",
        inputs: ["track ID", "playback state", "intent"],
        host: "playback and queue",
      },
    ],
    guide: "/docs/patterns/layouts",
    editor: "/composer",
  } as const;
}

/** Versioned metadata shared by the registry, CLI and MCP consumers. */
export type WorkflowCatalog = ReturnType<typeof workflowCatalog>;
