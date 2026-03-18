import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

const actionEnum = z.enum([
  "replicate",
  "copy",
  "merge",
  "clearcacheinspace",
  "rebuildindices",
  "swapproduction",
  "publish",
  "refreshdatastorage",
]);

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to perform the action on"),
  action: actionEnum.describe(
    "Action to perform: 'replicate' (copy space structure), 'copy' (full copy), 'merge' (merge data), 'clearcacheinspace' (clear query cache), 'rebuildindices' (rebuild search indices), 'swapproduction' (swap with production), 'publish' (publish space), 'refreshdatastorage' (refresh data storage)"
  ),
  targetSpaceId: z.string().optional().describe("Target space ID for replicate, copy, or merge actions"),
  options: z.record(z.unknown()).optional().describe("Additional options specific to the action"),
});

interface ActionResponse {
  jobId?: string;
  status?: string;
  message?: string;
}

export function registerSpaceAction(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_space_action",
    "Perform administrative actions on a Birst space such as replication, publishing, cache clearing, and index rebuilding.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, action, targetSpaceId, options } = inputSchema.parse(args);

      const body: Record<string, unknown> = {
        action,
      };

      if (targetSpaceId) {
        body.targetSpaceId = targetSpaceId;
      }

      if (options) {
        Object.assign(body, options);
      }

      const response = await client.rest<ActionResponse>(
        `/spaces/${spaceId}/action`,
        {
          method: "POST",
          body,
        }
      );

      const actionDescriptions: Record<string, string> = {
        replicate: "Space replication initiated",
        copy: "Space copy initiated",
        merge: "Space merge initiated",
        clearcacheinspace: "Cache cleared successfully",
        rebuildindices: "Index rebuild initiated",
        swapproduction: "Production swap initiated",
        publish: "Space publish initiated",
        refreshdatastorage: "Data storage refresh initiated",
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: actionDescriptions[action] || `Action '${action}' completed`,
                spaceId,
                action,
                targetSpaceId,
                jobId: response.jobId,
                status: response.status,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );
}
