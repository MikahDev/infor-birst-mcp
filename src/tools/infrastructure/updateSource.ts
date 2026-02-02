import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

// Column update schema
const columnUpdateSchema = z.object({
  name: z.string().describe("Column name"),
  dataType: z.string().optional().describe("Data type (Varchar, Integer, Float, Date, DateTime)"),
  width: z.number().optional().describe("Column width"),
  attribute: z.boolean().optional().describe("Set to true if this is a dimension/attribute"),
  measure: z.boolean().optional().describe("Set to true if this is a measure/fact"),
  analyzeMeasure: z.boolean().optional().describe("Enable measure analysis"),
  auditable: z.boolean().optional().describe("Track changes to this column"),
  analyzeByDate: z.boolean().optional().describe("Enable date-based analysis"),
  analyzeByDateLevel: z.string().optional().describe("Date analysis level (Day, Month, Quarter, Year)"),
  hierarchy: z.string().optional().describe("Hierarchy name to assign this column to"),
  level: z.string().optional().describe("Level name within the hierarchy"),
  newName: z.string().optional().describe("Rename the column"),
});

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space"),
  sourceId: z.string().describe("The ID of the source to update"),
  name: z.string().optional().describe("New name for the source"),
  columns: z.array(columnUpdateSchema).optional()
    .describe("Column updates - only include columns you want to modify"),
  disabled: z.boolean().optional().describe("Disable/enable the source"),
  excludeFromWarehouse: z.boolean().optional().describe("Exclude from warehouse processing"),
});

interface SourceResponse {
  id: string;
  name: string;
  type?: string;
  columns?: ColumnResponse[];
}

interface ColumnResponse {
  name: string;
  dataType: string;
  attribute?: boolean;
  measure?: boolean;
  hierarchy?: string;
  level?: string;
}

export function registerUpdateSource(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_update_source",
    "Update an existing source in a Birst space. Can modify source name, column properties (attribute/measure flags, hierarchy assignment), and processing settings.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, sourceId, ...updates } = inputSchema.parse(args);

      // First get the current source to merge updates
      const current = await client.rest<SourceResponse>(
        `/spaces/${spaceId}/sources/${sourceId}`
      );

      // Build update body
      const body: Record<string, unknown> = {
        ...current,
        id: sourceId,
      };

      // Apply name update
      if (updates.name) {
        body.name = updates.name;
      }

      // Apply column updates
      if (updates.columns && current.columns) {
        const columnMap = new Map(updates.columns.map(c => [c.name, c]));
        body.columns = current.columns.map((col) => {
          const update = columnMap.get(col.name);
          if (update) {
            return {
              ...col,
              ...(update.dataType !== undefined && { dataType: update.dataType }),
              ...(update.width !== undefined && { width: update.width }),
              ...(update.attribute !== undefined && { attribute: update.attribute }),
              ...(update.measure !== undefined && { measure: update.measure }),
              ...(update.analyzeMeasure !== undefined && { analyzeMeasure: update.analyzeMeasure }),
              ...(update.auditable !== undefined && { auditable: update.auditable }),
              ...(update.analyzeByDate !== undefined && { analyzeByDate: update.analyzeByDate }),
              ...(update.analyzeByDateLevel !== undefined && { analyzeByDateLevel: update.analyzeByDateLevel }),
              ...(update.hierarchy !== undefined && { hierarchy: update.hierarchy }),
              ...(update.level !== undefined && { level: update.level }),
              ...(update.newName !== undefined && { newName: update.newName }),
            };
          }
          return col;
        });
      }

      // Apply other settings
      if (updates.disabled !== undefined) {
        body.disabled = updates.disabled;
      }
      if (updates.excludeFromWarehouse !== undefined) {
        body.excludeFromWarehouse = updates.excludeFromWarehouse;
      }

      const response = await client.rest<SourceResponse>(
        `/spaces/${spaceId}/sources/${sourceId}`,
        {
          method: "PUT",
          body,
        }
      );

      // Summarize column types
      const columnSummary = response.columns?.map(c => ({
        name: c.name,
        attribute: c.attribute,
        measure: c.measure,
        hierarchy: c.hierarchy,
        level: c.level,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: "Source updated successfully",
                spaceId,
                source: {
                  id: response.id,
                  name: response.name,
                  type: response.type,
                  columns: columnSummary,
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
