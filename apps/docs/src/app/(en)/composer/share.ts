/*
 * A design in a link's fragment, which a browser never sends to a server. The codec is the
 * engine's (`@weiui/composer-engine`, which the MCP server reads and writes the same links with);
 * this is the Composer's view of it: a link that unpacks too far is broken, as any other.
 */
import {
  type Design,
  decodeShare as decode,
  designJson,
  encodeShare,
  isLongLink,
  LONG_LINK,
  revisionOf,
  SHARE_KEY,
  type ShareStreams,
} from "@weiui/composer-engine";
import { format } from "../../../i18n/format";

export { encodeShare, isShare } from "@weiui/composer-engine";
export { LONG_LINK, SHARE_KEY };

export type Decoded =
  { ok: true; text: string } | { ok: false; reason: "version" | "unsupported" | "corrupt" };

/** The text a fragment carries, or why it cannot be read. Never throws. */
export async function decodeShare(hash: string, streams?: ShareStreams): Promise<Decoded> {
  const decoded = await decode(hash, streams);
  if (decoded.ok) return decoded;
  return { ok: false, reason: decoded.reason === "too-large" ? "corrupt" : decoded.reason };
}

/** Whether a whole link is long enough that some apps may cut it. */
export const isLong = isLongLink;

/**
 * What Copy for agent copies: `note` (the design's name, its revision, its accessibility
 * `diagnostics` as one line of JSON and the MCP tool that reads it) around a link to `page` that
 * carries the design, last. The MCP server's `link` takes the link, or this whole text.
 */
export async function agentHandoff(
  design: Design,
  page: string,
  note: string,
  diagnostics: string,
): Promise<{ url: string; text: string }> {
  const url = `${page}${await encodeShare(designJson(design))}`;
  const revision = revisionOf(design.document);
  return { url, text: format(note, { name: design.name, revision, diagnostics, url }) };
}
