import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface Workflow {
  workflowId: string;
  name: string;
  description?: string;
  enabled?: boolean;
  restricted?: boolean;
  createdByUsername?: string;
  modifiedByUsername?: string;
}

const inputSchema = z.object({
  offset: z.number().optional().default(0).describe("Number of workflows to skip (for pagination)"),
  limit: z.number().optional().default(50).describe("Maximum number of workflows to return"),
  search: z.string().optional().describe(
    "Search by name or type (e.g., 'text:WorkflowName' or 'type:Default')"
  ),
  filter: z.string().optional().describe(
    "Filter workflows (e.g., 'creator', 'isScheduled', 'running', 'failed')"
  ),
});

export function registerListWorkflows(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_workflows",
    "List workflows in the Birst account. Supports filtering by creator, status, and scheduling.",
    inputSchema.shape,
    async (args) => {
      const { offset, limit, search, filter } = inputSchema.parse(args);

      const workflows = await client.rest<Workflow[]>("/workflows", {
        queryParams: {
          offset: offset.toString(),
          limit: limit.toString(),
          search,
          filter,
        },
      });

      const simplified = workflows.map((wf) => ({
        id: wf.workflowId,
        name: wf.name,
        description: wf.description,
        enabled: wf.enabled,
        restricted: wf.restricted,
        createdBy: wf.createdByUsername,
        modifiedBy: wf.modifiedByUsername,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                count: workflows.length,
                offset,
                limit,
                workflows: simplified,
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
