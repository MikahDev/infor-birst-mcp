import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { registerListConnections } from "./listConnections.js";
import { registerListSources } from "./listSources.js";
import { registerGetSource } from "./getSource.js";
import { registerCreateSource } from "./createSource.js";
import { registerUpdateSource } from "./updateSource.js";
import { registerListJoins } from "./listJoins.js";
import { registerCreateJoin } from "./createJoin.js";
import { registerListVariables } from "./listVariables.js";
import { registerListHierarchies } from "./listHierarchies.js";
import { registerCreateHierarchy } from "./createHierarchy.js";
import { registerAddHierarchyLevel } from "./addHierarchyLevel.js";
import { registerGetDataflow } from "./getDataflow.js";

/**
 * Register all Tier 3 infrastructure tools
 */
export function registerInfrastructureTools(server: McpServer, client: BirstClient): void {
  registerListConnections(server, client);
  registerListSources(server, client);
  registerGetSource(server, client);
  registerCreateSource(server, client);
  registerUpdateSource(server, client);
  registerListJoins(server, client);
  registerCreateJoin(server, client);
  registerListVariables(server, client);
  registerListHierarchies(server, client);
  registerCreateHierarchy(server, client);
  registerAddHierarchyLevel(server, client);
  registerGetDataflow(server, client);
}
