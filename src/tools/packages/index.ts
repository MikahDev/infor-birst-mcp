import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { registerListPackages } from "./listPackages.js";
import { registerListAvailablePackages } from "./listAvailablePackages.js";
import { registerImportPackage } from "./importPackage.js";
import { registerCreatePackage } from "./createPackage.js";
import { registerDeletePackage } from "./deletePackage.js";

/**
 * Register all package management tools
 */
export function registerPackageTools(server: McpServer, client: BirstClient): void {
  registerListPackages(server, client);
  registerListAvailablePackages(server, client);
  registerImportPackage(server, client);
  registerCreatePackage(server, client);
  registerDeletePackage(server, client);
}
