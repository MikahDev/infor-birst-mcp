import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface WorkflowRun {
  runId: string;
  scheduleId?: string;
  triggerType?: string;
  status?: string;
  startTime?: string;
  endTime?: string;
}

const inputSchema = z.object({
  workflowId: z.string().describe("The ID of the workflow to get runs for"),
  offset: z.number().optional().default(0).describe("Number of runs to skip"),
  limit: z.number().optional().default(25).describe("Maximum number of runs to return"),
});

export function registerListWorkflowRuns(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_workflow_runs",
    "Get the execution history of a workflow. Shows past runs with their status and timing.",
    inputSchema.shape,
    async (args) => {
      const { workflowId, offset, limit } = inputSchema.parse(args);

      const runs = await client.rest<WorkflowRun[]>(
        `/workflows/${workflowId}/runs`,
        {
          queryParams: {
            offset,
            limit,
          },
        }
      );

      const simplified = runs.map((run) => ({
        runId: run.runId,
        scheduleId: run.scheduleId,
        triggerType: run.triggerType,
        status: run.status,
        startTime: run.startTime,
        endTime: run.endTime,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                workflowId,
                count: runs.length,
                offset,
                limit,
                runs: simplified,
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
