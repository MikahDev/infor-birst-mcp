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
  spaceId: z.string().describe("The ID of the space to create the join in"),
  sourceName: z.string().describe("Name of the source table (left side of join)"),
  sourceType: sourceTypeEnum.describe("Type of the source table"),
  targetName: z.string().describe("Name of the target table (right side of join)"),
  targetType: sourceTypeEnum.describe("Type of the target table"),
  joinType: joinTypeEnum.default("Inner").describe("Type of join: Inner, LeftOuter, RightOuter, FullOuter, Opaque"),
  relationShipType: relationshipTypeEnum.optional()
    .describe("Cardinality: ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY"),

  // Simple join (column-based)
  sourceColumnName: z.string().optional()
    .describe("Column name in source table for simple join"),
  targetColumnName: z.string().optional()
    .describe("Column name in target table for simple join"),

  // Advanced join (logical condition)
  logicalJoinCondition: z.string().optional()
    .describe("Logical join condition for advanced joins, e.g. \"Orders\".CustomerID$=\"Customers\".CustomerID$"),
  advancedJoin: z.boolean().default(false)
    .describe("Set to true for complex/advanced joins using logical conditions"),

  // Additional options
  doNotDetectRelationShipType: z.boolean().default(false)
    .describe("If true, uses the provided relationShipType without auto-detection"),
});

interface CreateJoinResponse {
  sourceName: string;
  sourceType: string;
  targetName: string;
  targetType: string;
  joinType: string;
  relationShipType?: string;
  logicalJoinCondition?: string;
  invalid?: boolean;
  redundant?: boolean;
  warningMessage?: string;
}

export function registerCreateJoin(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_create_join",
    "Create a join (relationship) between two sources in a Birst space. Supports simple column-based joins and advanced logical joins.",
    inputSchema.shape,
    async (args) => {
      const input = inputSchema.parse(args);
      const { spaceId, ...joinData } = input;

      // Build request body
      const body: Record<string, unknown> = {
        sourceName: joinData.sourceName,
        sourceType: joinData.sourceType,
        targetName: joinData.targetName,
        targetType: joinData.targetType,
        joinType: joinData.joinType,
        isNewJoin: true,
        advancedJoin: joinData.advancedJoin,
        reverseJoin: false,
      };

      // Add relationship type if provided
      if (joinData.relationShipType) {
        body.relationShipType = joinData.relationShipType;
        body.doNotDetectRelationShipType = joinData.doNotDetectRelationShipType;
      }

      // Add join condition
      if (joinData.advancedJoin && joinData.logicalJoinCondition) {
        body.logicalJoinCondition = joinData.logicalJoinCondition;
        body.isLogicalCondition = true;
      } else if (joinData.sourceColumnName && joinData.targetColumnName) {
        // Simple column-based join
        body.sourceColumnName = joinData.sourceColumnName;
        body.targetColumnName = joinData.targetColumnName;
        body.isLogicalCondition = false;
      }

      // Determine if complex mode is needed
      const queryParams = joinData.advancedJoin ? { mode: "complex" } : undefined;

      const response = await client.rest<CreateJoinResponse>(
        `/spaces/${spaceId}/joins`,
        {
          method: "POST",
          body,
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
                message: "Join created successfully",
                spaceId,
                join: {
                  source: {
                    name: response.sourceName,
                    type: response.sourceType,
                  },
                  target: {
                    name: response.targetName,
                    type: response.targetType,
                  },
                  joinType: response.joinType,
                  relationShipType: response.relationShipType,
                  logicalJoinCondition: response.logicalJoinCondition,
                  invalid: response.invalid,
                  redundant: response.redundant,
                  warningMessage: response.warningMessage,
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
