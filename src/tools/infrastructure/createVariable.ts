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
  spaceId: z.string().describe("The ID of the space to create the variable in"),
  name: z.string().describe("Name of the variable (used as @{variableName} in queries)"),
  query: z.string().optional().describe("BQL query that provides values for the variable"),
  constant: z.boolean().optional().describe("If true, the variable has a fixed value (use defaultIfInvalid)"),
  defaultIfInvalid: z.string().optional().describe("Default value when query returns no results or for constant variables"),
  multiValue: z.boolean().optional().describe("If true, allows multiple values to be selected"),
  session: z.boolean().optional().describe("If true, variable persists across user session"),
  secured: z.boolean().optional().describe("If true, variable value is not visible to users"),
  connection: z.string().optional().describe("Connection ID for Live Access variables"),
});

export function registerCreateVariable(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_create_variable",
    "Create a new variable (parameter) in a Birst space. Variables enable dynamic filtering in queries and reports using @{variableName} syntax.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, ...variableData } = inputSchema.parse(args);

      const body: Record<string, unknown> = {
        name: variableData.name,
      };

      if (variableData.query !== undefined) body.query = variableData.query;
      if (variableData.constant !== undefined) body.constant = variableData.constant;
      if (variableData.defaultIfInvalid !== undefined) body.defaultIfInvalid = variableData.defaultIfInvalid;
      if (variableData.multiValue !== undefined) body.multiValue = variableData.multiValue;
      if (variableData.session !== undefined) body.session = variableData.session;
      if (variableData.secured !== undefined) body.secured = variableData.secured;
      if (variableData.connection !== undefined) body.connection = variableData.connection;

      const response = await client.rest<VariableResponse>(
        `/spaces/${spaceId}/variables`,
        {
          method: "POST",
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
                message: "Variable created successfully",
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
