import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space"),
  hierarchyId: z.string().describe("The ID (Guid) of the hierarchy to add the level to"),
  name: z.string().describe("Name of the new level"),
  levelKeys: z.array(z.string()).optional()
    .describe("Column(s) that uniquely identify records at this level, e.g. ['Source.ColumnName']"),
  cardinality: z.number().default(1)
    .describe("Priority for query optimization. Default 1 lets Birst auto-optimize"),
  scdType: z.number().default(1)
    .describe("Slowly changing dimension type (1 or 2)"),
  parentLevelName: z.string().optional()
    .describe("Name of the parent level. If not specified, level is added at the top"),
});

interface HierarchyResponse {
  Guid: string;
  Name: string;
  Levels?: LevelResponse[];
}

interface LevelResponse {
  Name: string;
  LevelKeys?: string[];
  Levels?: LevelResponse[];
}

export function registerAddHierarchyLevel(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_add_hierarchy_level",
    "Add a new level to an existing hierarchy. Use parentLevelName to specify where in the hierarchy to insert the level.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, hierarchyId, name, levelKeys, cardinality, scdType, parentLevelName } = inputSchema.parse(args);

      const body: Record<string, unknown> = {
        Name: name,
        Cardinality: cardinality,
        SCDType: scdType,
      };

      if (levelKeys && levelKeys.length > 0) {
        body.LevelKeys = levelKeys;
      }

      if (parentLevelName) {
        body.parentLevelName = parentLevelName;
      }

      const response = await client.rest<HierarchyResponse>(
        `/spaces/${spaceId}/hierarchies/${hierarchyId}/levels`,
        {
          method: "POST",
          body,
        }
      );

      // Flatten levels for readable output
      const flattenLevels = (lvls?: LevelResponse[]): string[] => {
        if (!lvls) return [];
        const result: string[] = [];
        for (const l of lvls) {
          result.push(l.Name);
          if (l.Levels) result.push(...flattenLevels(l.Levels));
        }
        return result;
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: "Level added successfully",
                spaceId,
                hierarchy: {
                  id: response.Guid,
                  name: response.Name,
                  levels: flattenLevels(response.Levels),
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
