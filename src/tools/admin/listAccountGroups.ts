import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface AccountGroup {
  accountGroupId: string;
  name: string;
  description?: string;
  accountId?: string;
}

const inputSchema = z.object({});

export function registerListAccountGroups(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_list_account_groups",
    "List account groups for organizational management. Account groups control user permissions at the account level.",
    inputSchema.shape,
    async () => {
      const groups = await client.rest<AccountGroup[]>("/accountgroups");

      const simplified = groups.map((group) => ({
        id: group.accountGroupId,
        name: group.name,
        description: group.description,
        accountId: group.accountId,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                count: groups.length,
                accountGroups: simplified,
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
