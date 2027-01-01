import type { Language } from "@weiui/composer-engine";
import { createCatalog, type GenDocumentInput } from "@weiui/genui";
import {
  applyProposal,
  type ExchangeIssue,
  type ExchangePolicy,
  type ExchangeProposal,
  type ExchangeResult,
  projectDesign,
} from "@weiui/genui/exchange";
import { musicChoices } from "../../../components/workflows/exchange-stage";
import { composerMessages } from "../../../i18n/composer";
import { siteConfig } from "../../../lib/site-config";

export interface SampleHost {
  opening: ExchangeResult;
  verify(
    proposal: ExchangeProposal,
  ):
    | { ok: true; revision: string; changed: string[]; issues: ExchangeIssue[] }
    | { ok: false; issues: ExchangeIssue[] };
}

/**
 * A self-contained fictional host. The original and grants never leave this closure.
 * A successful save is re-opened under a new revision; only public evidence reaches Composer.
 */
export function musicHost(locale: Language): SampleHost {
  const t = composerMessages(locale).exchange;
  const rules = createCatalog({
    components: ["Stack", "Text", "Button", "Divider"],
    layout: true,
    actions: { "music.play": {} },
  });
  const targets = ["react", "vue", "svelte", "elements"];
  const original: GenDocumentInput = {
    version: "1.1",
    root: "workspace",
    locale,
    data: { lyrics: t.sampleLyrics, spectrum: "4 / 8" },
    nodes: [
      {
        id: "workspace",
        component: "Stack",
        children: ["workspaceA", "stage", "controls", "workspaceC"],
      },
      { id: "workspaceA", component: "Stack", children: ["aTitle"] },
      { id: "aTitle", component: "Text", children: t.sampleA },
      {
        id: "stage",
        component: "Stack",
        props: { gap: 4 },
        children: ["cover", "lyrics", "spectrum"],
      },
      { id: "cover", component: "Text", children: t.sampleCover },
      { id: "lyrics", component: "Text", props: { size: "lg" }, bind: { children: "/lyrics" } },
      { id: "spectrum", component: "Text", bind: { children: "/spectrum" } },
      {
        id: "controls",
        component: "Button",
        children: t.sampleControls,
        props: { variant: "solid" },
        on: { press: { action: "music.play" } },
      },
      { id: "workspaceC", component: "Stack", children: ["cTitle"] },
      { id: "cTitle", component: "Text", children: t.sampleC },
    ],
  };
  const policy: ExchangePolicy = {
    scope: "B",
    packageVersion: siteConfig.version,
    revision: "17",
    catalog: "music",
    catalogRevision: "2",
    choices: musicChoices,
    rules,
    editable: {
      stage: ["children", "props.gap"],
      lyrics: ["props.size"],
      controls: ["props.variant"],
    },
    protectedNodes: ["workspaceA", "workspaceC", "spectrum"],
    insertable: { Divider: [] },
    mappings: { Stack: targets, Text: targets, Button: targets, Divider: targets },
  };
  const opening = projectDesign(original, policy);
  return {
    opening,
    verify(proposal) {
      const result = applyProposal(original, policy, proposal);
      if (!result.ok) return result;
      const saved = result.file as unknown as GenDocumentInput;
      const preserve = [
        "workspace",
        "workspaceA",
        "aTitle",
        "workspaceC",
        "cTitle",
        "spectrum",
        "cover",
      ];
      const before = new Map(original.nodes.map((node) => [node.id, node]));
      const after = new Map(saved.nodes.map((node) => [node.id, node]));
      const same = (left: unknown, right: unknown) =>
        JSON.stringify(left) === JSON.stringify(right);
      const preserved =
        preserve.every((id) => same(before.get(id), after.get(id))) &&
        same(original.data, saved.data) &&
        same(before.get("lyrics")?.bind, after.get("lyrics")?.bind) &&
        same(before.get("controls")?.on, after.get("controls")?.on);
      if (!preserved)
        return {
          ok: false,
          issues: [
            {
              code: "sample-preservation",
              path: "nodes",
              message: "A protected node or binding changed.",
              hint: "Discard this save and review the proposal.",
            },
          ],
        };
      const revision = String(Number(policy.revision) + 1);
      const reopened = projectDesign(result.file, { ...policy, revision });
      return reopened.ok
        ? { ok: true, revision, changed: result.changed, issues: reopened.issues }
        : reopened;
    },
  };
}
