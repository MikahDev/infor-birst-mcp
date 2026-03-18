import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface JobStatus {
  jobId: string;
  status: string;
  statusMessage?: string;
  progress?: number;
  startTime?: string;
  endTime?: string;
  spaceId?: string;
  workflowId?: string;
  workflowName?: string;
  error?: string;
  warnings?: string[];
}

const inputSchema = z.object({
  jobId: z.string().describe("The ID of the job to check status for"),
});

export function registerGetJobStatus(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_get_job_status",
    "Get the status of a running or completed job. Use this to track progress of workflow runs, data loads, and other background operations.",
    inputSchema.shape,
    async (args) => {
      const { jobId } = inputSchema.parse(args);

      const job = await client.rest<JobStatus>(
        `/jobs/${encodeURIComponent(jobId)}`
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                job: {
                  jobId: job.jobId,
                  status: job.status,
                  statusMessage: job.statusMessage,
                  progress: job.progress,
                  startTime: job.startTime,
                  endTime: job.endTime,
                  spaceId: job.spaceId,
                  workflowId: job.workflowId,
                  workflowName: job.workflowName,
                  error: job.error,
                  warnings: job.warnings,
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
