import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface Hierarchy {
  Guid?: string;
  Name: string;
  Levels?: HierarchyLevel[];
}

interface HierarchyLevel {
  Name: string;
  Cardinality?: number;
  LevelKeys?: string[];
  SCDType?: number;
  Levels?: HierarchyLevel[];
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to list hierarchies from"),
});

export function registerListHierarchies(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_hierarchies",
    "List dimensional hierarchies in a Birst space. Hierarchies define drill-down paths for analytics.",
    inputSchema.shape,
    async (args) => {
      const { spaceId } = inputSchema.parse(args);

      const hierarchies = await client.rest<Hierarchy[]>(
        `/spaces/${spaceId}/hierarchies`
      );

      // Recursively flatten nested levels
      const flattenLevels = (levels?: HierarchyLevel[]): { name: string; levelKeys?: string[] }[] => {
        if (!levels) return [];
        const result: { name: string; levelKeys?: string[] }[] = [];
        for (const level of levels) {
          result.push({ name: level.Name, levelKeys: level.LevelKeys });
          if (level.Levels) {
            result.push(...flattenLevels(level.Levels));
          }
        }
        return result;
      };

      const simplified = hierarchies.map((hierarchy) => ({
        id: hierarchy.Guid,
        name: hierarchy.Name,
        levels: flattenLevels(hierarchy.Levels),
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                spaceId,
                count: hierarchies.length,
                hierarchies: simplified,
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
