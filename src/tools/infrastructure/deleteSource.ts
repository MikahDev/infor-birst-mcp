import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the source"),
  sourceId: z.string().describe("The ID of the source to delete"),
});

export function registerDeleteSource(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_delete_source",
    "Delete a source from a Birst space. This permanently removes the source and its data. Use with caution as this may break dependent joins, reports, and dashboards.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, sourceId } = inputSchema.parse(args);

      await client.rest(
        `/spaces/${spaceId}/sources/${encodeURIComponent(sourceId)}`,
        {
          method: "DELETE",
        }
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: "Source deleted successfully",
                spaceId,
                sourceId,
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
