/*
 * Links in untrusted content (docs/design/ai-components.md §11): model output, source URLs. A URL
 * is parsed with `new URL(raw)` and no base, so a relative link is not a link; its protocol must be
 * one the policy allows; it may carry no user name or password. Anything else renders as its text.
 */

import type { WeiAttributeValue } from "../dom";

export interface LinkPolicy {
  /** Protocols a link may use, with their colon. @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
}

/** The protocols a link may use when the policy names none. */
export const DEFAULT_ALLOWED_PROTOCOLS: readonly string[] = ["https:", "http:", "mailto:"];

/** The `rel` of every link to untrusted content. */
export const LINK_REL = "noopener noreferrer nofollow ugc";

/** A link that passed the policy. */
export interface CheckedLink {
  /** The URL as the parser wrote it back: what goes into `href`. */
  readonly href: string;
  /** Its protocol, lower case, with the colon. */
  readonly protocol: string;
  /**
   * Its host name as the parser wrote it: an internationalized name in punycode (`xn--…`), so a
   * look-alike host shows as what it is. Empty for a `mailto:` link.
   */
  readonly host: string;
  /** Whether it opens a page (`http:`, `https:`) rather than another application. */
  readonly external: boolean;
}

/**
 * `raw` as a link, or `undefined` when it must render as text: unparsable without a base
 * (relative), a protocol the policy does not allow (`javascript:`, `data:`…), or credentials in it.
 */
export function checkLink(raw: string, policy: LinkPolicy = {}): CheckedLink | undefined {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  const allowed = (policy.allowedProtocols ?? DEFAULT_ALLOWED_PROTOCOLS).map((protocol) =>
    protocol.toLowerCase(),
  );
  const protocol = url.protocol.toLowerCase();
  if (!allowed.includes(protocol)) return undefined;
  if (url.username !== "" || url.password !== "") return undefined;
  return {
    href: url.href,
    protocol,
    host: url.hostname,
    external: protocol === "http:" || protocol === "https:",
  };
}

/**
 * The attributes of an `a` for a checked link: `href`, `rel`, and `target="_blank"` when `target`
 * asks for it and the link opens a page. (The runtime adds the hidden "(opens in a new tab)" when
 * `target` is in the result.)
 */
export function linkAttributes(
  link: CheckedLink,
  target: "_blank" | "_self" = "_blank",
): Record<string, WeiAttributeValue> {
  return {
    href: link.href,
    rel: LINK_REL,
    ...(target === "_blank" && link.external ? { target: "_blank" } : {}),
  };
}
