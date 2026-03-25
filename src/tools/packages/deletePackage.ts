import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the package"),
  packageId: z.string().describe("The ID of the package to delete"),
});

export function registerDeletePackage(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_delete_package",
    "Delete a package from a space. This removes the package definition but does not affect spaces that have already imported it.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, packageId } = inputSchema.parse(args);

      await client.rest(
        `/packages/space/${spaceId}/package/${encodeURIComponent(packageId)}`,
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
                message: "Package deleted successfully",
                spaceId,
                packageId,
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
