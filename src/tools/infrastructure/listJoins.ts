import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface Join {
  sourceName: string;
  sourceType: string;
  targetName: string;
  targetType: string;
  joinType: string;
  relationShipType?: string;
  advancedJoin?: boolean;
  logicalJoinCondition?: string;
  invalid?: boolean;
  redundant?: boolean;
  readOnly?: boolean;
}

interface JoinSourcesResponse {
  joins: Join[];
  localSources?: unknown[];
  importedSources?: unknown[];
  timeDimensionName?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to list joins from"),
});

export function registerListJoins(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_joins",
    "List all joins (relationships) between sources in a Birst space. Shows how tables are connected in the data model.",
    inputSchema.shape,
    async (args) => {
      const { spaceId } = inputSchema.parse(args);

      const response = await client.rest<JoinSourcesResponse>(
        `/spaces/${spaceId}/joins/sources`
      );

      const joins = (response.joins || []).map((join) => ({
        source: {
          name: join.sourceName,
          type: join.sourceType,
        },
        target: {
          name: join.targetName,
          type: join.targetType,
        },
        joinType: join.joinType,
        relationShipType: join.relationShipType,
        logicalJoinCondition: join.logicalJoinCondition,
        advancedJoin: join.advancedJoin,
        invalid: join.invalid,
        redundant: join.redundant,
        readOnly: join.readOnly,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                spaceId,
                count: joins.length,
                joins,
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
