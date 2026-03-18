import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface Package {
  id: string;
  name: string;
  description?: string;
  sources?: string[];
  createdDate?: string;
  modifiedDate?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to list packages from"),
});

export function registerListPackages(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_packages",
    "List packages defined in a Birst space. Packages bundle sources for sharing with other spaces (alternative to source inheritance).",
    inputSchema.shape,
    async (args) => {
      const { spaceId } = inputSchema.parse(args);

      const packages = await client.rest<Package[]>(
        `/packages/space/${spaceId}`
      );

      const simplified = packages.map((pkg) => ({
        id: pkg.id,
        name: pkg.name,
        description: pkg.description,
        sources: pkg.sources,
        createdDate: pkg.createdDate,
        modifiedDate: pkg.modifiedDate,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                spaceId,
                count: packages.length,
                packages: simplified,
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
