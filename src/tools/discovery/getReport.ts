import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface ReportColumn {
  name: string;
  displayName?: string;
  dataType?: string;
  expression?: string;
}

interface ReportFilter {
  name: string;
  expression?: string;
  values?: string[];
}

interface ReportDetails {
  id: string;
  name: string;
  type?: string;
  tags?: string[];
  directoryPath?: string;
  description?: string;
  columns?: ReportColumn[];
  filters?: ReportFilter[];
  query?: string;
  createdDate?: string;
  modifiedDate?: string;
  owner?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the report"),
  reportId: z.string().describe("The ID of the report to retrieve"),
});

export function registerGetReport(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_get_report",
    "Get detailed information about a specific report in a Birst space, including columns, filters, and query definition.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, reportId } = inputSchema.parse(args);

      const report = await client.rest<ReportDetails>(
        `/spaces/${spaceId}/reports/${encodeURIComponent(reportId)}`
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                spaceId,
                report: {
                  id: report.id,
                  name: report.name,
                  type: report.type,
                  path: report.directoryPath,
                  description: report.description,
                  tags: report.tags,
                  columns: report.columns,
                  filters: report.filters,
                  query: report.query,
                  owner: report.owner,
                  createdDate: report.createdDate,
                  modifiedDate: report.modifiedDate,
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
