import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface DashboardWidget {
  id?: string;
  type?: string;
  reportId?: string;
  title?: string;
  position?: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  };
}

interface DashboardDetails {
  id: string;
  name: string;
  layout?: string;
  description?: string;
  widgets?: DashboardWidget[];
  filters?: Array<{
    name: string;
    expression?: string;
    values?: string[];
  }>;
  createdDate?: string;
  modifiedDate?: string;
  owner?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space"),
  collectionId: z.string().describe("The ID of the collection containing the dashboard"),
  dashboardId: z.string().describe("The ID of the dashboard to retrieve"),
});

export function registerGetDashboard(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_get_dashboard",
    "Get detailed information about a specific dashboard, including its widgets, layout, and filters.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, collectionId, dashboardId } = inputSchema.parse(args);

      const dashboard = await client.rest<DashboardDetails>(
        `/spaces/${spaceId}/collections/${collectionId}/dashboards/${encodeURIComponent(dashboardId)}`
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                spaceId,
                collectionId,
                dashboard: {
                  id: dashboard.id,
                  name: dashboard.name,
                  layout: dashboard.layout,
                  description: dashboard.description,
                  widgets: dashboard.widgets,
                  filters: dashboard.filters,
                  owner: dashboard.owner,
                  createdDate: dashboard.createdDate,
                  modifiedDate: dashboard.modifiedDate,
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
