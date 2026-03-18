import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

// Source/target type options based on API schema
const sourceTypeEnum = z.enum([
  "DiscoverySource",
  "WarehouseDimension",
  "WarehouseFact",
  "ImportedDiscoverySource",
  "ImportedWarehouseDimension",
  "ImportedWarehouseFact",
  "ADRSource",
  "ImportedADRSource",
  "InheritedSource",
  "ImportedInheritedSource",
]);

const joinTypeEnum = z.enum([
  "Inner",
  "LeftOuter",
  "RightOuter",
  "FullOuter",
  "Opaque",
]);

const relationshipTypeEnum = z.enum([
  "ONE_TO_ONE",
  "ONE_TO_MANY",
  "MANY_TO_ONE",
  "MANY_TO_MANY",
]);

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the join"),
  sourceName: z.string().describe("Name of the source table (left side of join)"),
  sourceType: sourceTypeEnum.describe("Type of the source table"),
  targetName: z.string().describe("Name of the target table (right side of join)"),
  targetType: sourceTypeEnum.describe("Type of the target table"),
  joinType: joinTypeEnum.describe("Type of join: Inner, LeftOuter, RightOuter, FullOuter, Opaque"),
  relationShipType: relationshipTypeEnum.optional()
    .describe("Cardinality: ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY"),
  logicalJoinCondition: z.string().optional()
    .describe("Logical join condition for advanced joins"),
  advancedJoin: z.boolean().default(false)
    .describe("Set to true for complex/advanced joins"),
  doNotDetectRelationShipType: z.boolean().default(false)
    .describe("If true, uses the provided relationShipType without auto-detection"),
});

export function registerDeleteJoin(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_delete_join",
    "Delete a join (relationship) between two sources in a Birst space. Requires specifying the exact join properties to identify which join to delete.",
    inputSchema.shape,
    async (args) => {
      const input = inputSchema.parse(args);
      const { spaceId, ...joinParams } = input;

      // Build query parameters for DELETE request
      const queryParams: Record<string, string | boolean> = {
        sourceName: joinParams.sourceName,
        sourceType: joinParams.sourceType,
        targetName: joinParams.targetName,
        targetType: joinParams.targetType,
        joinType: joinParams.joinType,
        advancedJoin: joinParams.advancedJoin,
        doNotDetectRelationShipType: joinParams.doNotDetectRelationShipType,
      };

      if (joinParams.relationShipType) {
        queryParams.relationShipType = joinParams.relationShipType;
      }
      if (joinParams.logicalJoinCondition) {
        queryParams.logicalJoinCondition = joinParams.logicalJoinCondition;
      }

      await client.rest(
        `/spaces/${spaceId}/joins`,
        {
          method: "DELETE",
          queryParams,
        }
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: "Join deleted successfully",
                spaceId,
                join: {
                  source: {
                    name: joinParams.sourceName,
                    type: joinParams.sourceType,
                  },
                  target: {
                    name: joinParams.targetName,
                    type: joinParams.targetType,
                  },
                  joinType: joinParams.joinType,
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
