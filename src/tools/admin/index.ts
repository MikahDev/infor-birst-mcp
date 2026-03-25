import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { registerListUsers } from "./listUsers.js";
import { registerListSpaceUsers } from "./listSpaceUsers.js";
import { registerListAccountGroups } from "./listAccountGroups.js";
import { registerListSpaceGroups } from "./listSpaceGroups.js";
import { registerSpaceAction } from "./spaceAction.js";

/**
 * Register all Tier 5 administration tools
 */
export function registerAdminTools(server: McpServer, client: BirstClient): void {
  registerListUsers(server, client);
  registerListSpaceUsers(server, client);
  registerListAccountGroups(server, client);
  registerListSpaceGroups(server, client);
  registerSpaceAction(server, client);
}
