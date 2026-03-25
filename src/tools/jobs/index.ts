import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { registerGetJobStatus } from "./getJobStatus.js";
import { registerJobAction } from "./jobAction.js";

/**
 * Register all job tracking tools
 */
export function registerJobTools(server: McpServer, client: BirstClient): void {
  registerGetJobStatus(server, client);
  registerJobAction(server, client);
}
