import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the variable"),
  variableId: z.string().describe("The GUID of the variable to delete (from birst_list_variables guid field)"),
});

export function registerDeleteVariable(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_delete_variable",
    "Delete a variable (parameter) from a Birst space. This permanently removes the variable and may affect queries/reports that reference it.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, variableId } = inputSchema.parse(args);

      await client.rest(
        `/spaces/${spaceId}/variables/${encodeURIComponent(variableId)}`,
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
                message: "Variable deleted successfully",
                spaceId,
                variableId,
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
