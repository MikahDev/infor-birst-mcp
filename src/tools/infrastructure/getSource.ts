import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface SourceColumn {
  name: string;
  dataType?: string;
  width?: number;
  attribute?: boolean;
  measure?: boolean;
  formula?: string;
  description?: string;
}

interface TableSourceDTO {
  Tables?: Array<{
    Table?: string;
    JoinClause?: string;
    Schema?: string;
  }>;
  Connection?: string;
  Schema?: string;
}

interface SourceDetails {
  id: string;
  name: string;
  type?: string;
  connectionId?: string;
  columns?: SourceColumn[];
  tableSourceDTO?: TableSourceDTO;
  description?: string;
  importedFromSpaceId?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the source"),
  sourceId: z.string().describe("The ID of the source to get details for"),
});

export function registerGetSource(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_get_source",
    "Get detailed information about a data source including its columns/schema. Note: For inherited/imported sources in Consumer spaces, use the Model space ID instead.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, sourceId } = inputSchema.parse(args);

      const source = await client.rest<SourceDetails>(
        `/spaces/${spaceId}/sources/${sourceId}`
      );

      // Format column information for readability
      const columns = source.columns?.map((col) => ({
        name: col.name,
        dataType: col.dataType,
        width: col.width,
        isAttribute: col.attribute,
        isMeasure: col.measure,
        formula: col.formula,
        description: col.description,
      }));

      // Format table source info
      const tableInfo = source.tableSourceDTO
        ? {
            schema: source.tableSourceDTO.Schema,
            connectionId: source.tableSourceDTO.Connection,
            tables: source.tableSourceDTO.Tables?.map((t) => ({
              table: t.Table,
              schema: t.Schema,
              joinClause: t.JoinClause,
            })),
          }
        : undefined;

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                source: {
                  id: source.id,
                  name: source.name,
                  type: source.type,
                  connectionId: source.connectionId,
                  description: source.description,
                  columnCount: columns?.length ?? 0,
                  columns,
                  tableInfo,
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
