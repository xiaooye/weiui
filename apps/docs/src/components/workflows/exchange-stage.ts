import type { Projection } from "@weiui/genui/exchange";
import type { ButtonProps, StackProps, TextProps } from "@weiui/react";

type PartKind = "cover" | "lyrics" | "spectrum" | "controls" | "divider";
type Part = { key: string; kind: PartKind };

interface MusicStage {
  parts: readonly Part[];
  gap: StackProps["gap"];
  lyricsSize: TextProps["size"];
  controlVariant: ButtonProps["variant"];
}

const initialStage: MusicStage = {
  parts: [
    { key: "cover", kind: "cover" },
    { key: "lyrics", kind: "lyrics" },
    { key: "spectrum", kind: "spectrum" },
    { key: "controls", kind: "controls" },
  ],
  gap: 4,
  lyricsSize: "lg",
  controlVariant: "solid",
};
const gapValues = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12, 16, 20, 24] as const;
const textSizes = ["xs", "sm", "base", "lg", "xl"] as const;
const buttonVariants = ["solid", "outline", "ghost", "soft", "link"] as const;

export const musicChoices = {
  stage: { "props.gap": gapValues },
  lyrics: { "props.size": textSizes },
  controls: { "props.variant": buttonVariants },
};

/** Only this fictional host's public layout fields can influence the local sample. */
export function musicStage(projection: Projection | undefined): MusicStage {
  if (
    projection?.format !== "weiui-projection" ||
    projection.version !== 1 ||
    projection.scope !== "B" ||
    projection.catalog !== "music" ||
    !["1", "2"].includes(projection.catalogRevision) ||
    projection.root !== "workspace"
  )
    return initialStage;

  const nodes = new Map(projection.nodes.map((node) => [node.id, node]));
  const stage = nodes.get("stage");
  if (
    stage?.component !== "Stack" ||
    !stage.children ||
    new Set(stage.children).size !== stage.children.length ||
    nodes.get("cover")?.component !== "Text" ||
    nodes.get("lyrics")?.component !== "Text" ||
    nodes.get("spectrum")?.component !== "ProtectedView" ||
    nodes.get("controls")?.component !== "Button"
  )
    return initialStage;

  const parts: Part[] = [];
  for (const key of stage.children) {
    if (key === "cover" || key === "lyrics" || key === "spectrum" || key === "controls") {
      parts.push({ key, kind: key });
    } else if (nodes.get(key)?.component === "Divider") {
      parts.push({ key, kind: "divider" });
    }
  }
  if (projection.catalogRevision === "2") {
    if (
      !nodes.get("workspace")?.children?.includes("controls") ||
      stage.children.includes("controls")
    )
      return initialStage;
    parts.push({ key: "controls", kind: "controls" });
  }
  if (!initialStage.parts.every((part) => parts.some((entry) => entry.kind === part.kind))) {
    return initialStage;
  }

  const gap = stage.props?.gap;
  const lyricsSize = nodes.get("lyrics")?.props?.size;
  const controlVariant = nodes.get("controls")?.props?.variant;
  return {
    parts,
    gap: gap === undefined ? undefined : (gapValues.find((value) => value === gap) ?? 4),
    lyricsSize: textSizes.find((value) => value === lyricsSize) ?? "base",
    controlVariant: buttonVariants.find((value) => value === controlVariant) ?? "solid",
  };
}
