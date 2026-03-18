import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface VariableResponse {
  name: string;
  query?: string;
  defaultIfInvalid?: string;
  multiValue?: boolean;
  constant?: boolean;
  session?: boolean;
  secured?: boolean;
  connection?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space containing the variable"),
  variableId: z.string().describe("The GUID of the variable to update (from birst_list_variables guid field)"),
  name: z.string().optional().describe("New name for the variable"),
  query: z.string().optional().describe("BQL query that provides values for the variable"),
  constant: z.boolean().optional().describe("If true, the variable has a fixed value"),
  defaultIfInvalid: z.string().optional().describe("Default value when query returns no results"),
  multiValue: z.boolean().optional().describe("If true, allows multiple values to be selected"),
  session: z.boolean().optional().describe("If true, variable persists across user session"),
  secured: z.boolean().optional().describe("If true, variable value is not visible to users"),
  connection: z.string().optional().describe("Connection ID for Live Access variables"),
});

export function registerUpdateVariable(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_update_variable",
    "Update an existing variable (parameter) in a Birst space. Can modify the variable's query, default value, and behavior settings.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, variableId, ...updates } = inputSchema.parse(args);

      // Fetch current variable to merge updates
      const current = await client.rest<VariableResponse>(
        `/spaces/${spaceId}/variables/${encodeURIComponent(variableId)}`
      );

      const body: Record<string, unknown> = {
        ...current,
      };

      // Apply updates
      if (updates.name !== undefined) body.name = updates.name;
      if (updates.query !== undefined) body.query = updates.query;
      if (updates.constant !== undefined) body.constant = updates.constant;
      if (updates.defaultIfInvalid !== undefined) body.defaultIfInvalid = updates.defaultIfInvalid;
      if (updates.multiValue !== undefined) body.multiValue = updates.multiValue;
      if (updates.session !== undefined) body.session = updates.session;
      if (updates.secured !== undefined) body.secured = updates.secured;
      if (updates.connection !== undefined) body.connection = updates.connection;

      const response = await client.rest<VariableResponse>(
        `/spaces/${spaceId}/variables/${encodeURIComponent(variableId)}`,
        {
          method: "PUT",
          body,
        }
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                success: true,
                message: "Variable updated successfully",
                spaceId,
                variable: {
                  name: response.name,
                  query: response.query,
                  default: response.defaultIfInvalid,
                  multiValue: response.multiValue,
                  isConstant: response.constant,
                  isSession: response.session,
                  isSecured: response.secured,
                  connection: response.connection,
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
