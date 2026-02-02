import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

// Level definition schema
const levelSchema = z.object({
  name: z.string().describe("Name of the level"),
  levelKeys: z.array(z.string()).optional()
    .describe("Column(s) that uniquely identify records at this level, e.g. ['Source.ColumnName']"),
  cardinality: z.number().default(1)
    .describe("Priority for query optimization. Default 1 lets Birst auto-optimize"),
  scdType: z.number().default(1)
    .describe("Slowly changing dimension type (1 or 2)"),
});

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to create the hierarchy in"),
  name: z.string().describe("Name of the hierarchy"),
  levels: z.array(levelSchema).min(1)
    .describe("Levels in the hierarchy, ordered from top (broadest) to bottom (most granular)"),
});

interface HierarchyResponse {
  Guid: string;
  Name: string;
  Levels?: LevelResponse[];
}

interface LevelResponse {
  Name: string;
  LevelKeys?: string[];
  Cardinality?: number;
  Levels?: LevelResponse[];
}

// Build nested level structure required by API
function buildNestedLevels(
  levels: { name: string; levelKeys?: string[]; cardinality: number; scdType: number }[]
): Record<string, unknown> | null {
  if (levels.length === 0) return null;

  const [first, ...rest] = levels;
  const level: Record<string, unknown> = {
    Name: first.name,
    Cardinality: first.cardinality,
    SCDType: first.scdType,
  };

  if (first.levelKeys && first.levelKeys.length > 0) {
    level.LevelKeys = first.levelKeys;
  }

  if (rest.length > 0) {
    level.Levels = [buildNestedLevels(rest)];
  }

  return level;
}

export function registerCreateHierarchy(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_create_hierarchy",
    "Create a dimensional hierarchy in a Birst space. Hierarchies define drill-down paths (e.g., Year > Quarter > Month > Day).",
    inputSchema.shape,
    async (args) => {
      const { spaceId, name, levels } = inputSchema.parse(args);

      // Build the nested level structure
      const nestedLevels = buildNestedLevels(levels);

      const body: Record<string, unknown> = {
        Name: name,
      };

      if (nestedLevels) {
        body.Levels = [nestedLevels];
      }

      const response = await client.rest<HierarchyResponse>(
        `/spaces/${spaceId}/hierarchies`,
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
                message: "Hierarchy created successfully",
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
