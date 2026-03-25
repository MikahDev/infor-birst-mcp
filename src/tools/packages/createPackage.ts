import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface PackageResponse {
  id: string;
  name: string;
  description?: string;
  sources?: string[];
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to create the package in"),
  name: z.string().describe("Name for the new package"),
  description: z.string().optional().describe("Description of the package"),
  sources: z.array(z.string()).describe("Array of source names to include in the package"),
});

export function registerCreatePackage(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_create_package",
    "Create a new package in a space. Packages bundle sources for sharing with other spaces.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, name, description, sources } = inputSchema.parse(args);

      const body: Record<string, unknown> = {
        name,
        sources,
      };

      if (description) {
        body.description = description;
      }

      const response = await client.rest<PackageResponse>(
        `/packages/space/${spaceId}`,
        {
          method: "POST",
          body,
        }
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: "Package created successfully",
                spaceId,
                package: {
                  id: response.id,
                  name: response.name,
                  description: response.description,
                  sources: response.sources,
                },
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
