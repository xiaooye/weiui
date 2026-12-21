import { siteConfig } from "../../../lib/site-config";

const card = {
  name: "WeiUI Docs",
  version: siteConfig.version,
  description:
    "Find WeiUI components and integration guides in English or Chinese, with excerpts and source URLs.",
  documentationUrl: `${siteConfig.url}/docs/ai-guide`,
  supportedInterfaces: [
    { url: `${siteConfig.url}/a2a`, protocolBinding: "JSONRPC", protocolVersion: "1.0" },
  ],
  capabilities: { streaming: false, pushNotifications: false },
  defaultInputModes: ["text/plain"],
  defaultOutputModes: ["text/markdown"],
  skills: [
    {
      id: "search-docs",
      name: "Search WeiUI documentation",
      description:
        "Send a component name or short query to retrieve up to five ranked passages from the public documentation.",
      tags: ["weiui", "documentation", "accessibility", "components"],
      examples: ["Vue dialog focus", "设计令牌"],
    },
  ],
};

export function GET() {
  return Response.json(card, {
    headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=300" },
  });
}
