import { defaultLoadComponent } from "@weiui/mcp/registry-loader";
import { getComponent } from "@weiui/mcp/tools/get-component";

/** The same compact description the MCP `get_component` tool returns. */
export async function describeCommand(name: string): Promise<string> {
  return getComponent({ loadComponent: defaultLoadComponent() }, { name });
}
