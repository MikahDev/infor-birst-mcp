import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

const actionEnum = z.enum(["cancel", "clearJobStatus"]);

const inputSchema = z.object({
  jobId: z.string().describe("The ID of the job to perform the action on"),
  action: actionEnum.describe("Action to perform: 'cancel' to stop a running job, 'clearJobStatus' to clear completed job status"),
  spaceId: z.string().optional().describe("The space ID (required for some actions)"),
});

export function registerJobAction(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_job_action",
    "Perform an action on a job, such as canceling a running job or clearing job status.",
    inputSchema.shape,
    async (args) => {
      const { jobId, action, spaceId } = inputSchema.parse(args);

      const body: Record<string, unknown> = {
        action,
      };

      if (spaceId) {
        body.spaceId = spaceId;
      }

      await client.rest(
        `/jobs/${encodeURIComponent(jobId)}`,
        {
          method: "POST",
          body,
        }
      );

      const actionMessages: Record<string, string> = {
        cancel: "Job cancellation requested",
        clearJobStatus: "Job status cleared",
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: actionMessages[action] || `Action '${action}' completed`,
                jobId,
                action,
                spaceId,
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
