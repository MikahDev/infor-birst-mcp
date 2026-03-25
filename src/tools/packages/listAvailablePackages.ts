import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface AvailablePackage {
  id: string;
  name: string;
  description?: string;
  parentSpaceId: string;
  parentSpaceName?: string;
  sources?: string[];
  imported?: boolean;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to check available packages for"),
});

export function registerListAvailablePackages(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_available_packages",
    "List packages available to import into a space. Shows packages from other spaces that can be imported.",
    inputSchema.shape,
    async (args) => {
      const { spaceId } = inputSchema.parse(args);

      const packages = await client.rest<AvailablePackage[]>(
        `/importedpackages/${spaceId}`
      );

      const simplified = packages.map((pkg) => ({
        id: pkg.id,
        name: pkg.name,
        description: pkg.description,
        parentSpaceId: pkg.parentSpaceId,
        parentSpaceName: pkg.parentSpaceName,
        sources: pkg.sources,
        imported: pkg.imported,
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
                availablePackages: simplified,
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
