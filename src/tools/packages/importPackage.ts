import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

interface ImportResponse {
  id?: string;
  name?: string;
  status?: string;
}

const inputSchema = z.object({
  spaceId: z.string().describe("The ID of the space to import the package into"),
  packageId: z.string().describe("The ID of the package to import"),
  packageParentSpaceId: z.string().describe("The ID of the space that owns the package"),
});

export function registerImportPackage(server: McpServer, client: BirstClient): void {
  server.tool(
    "birst_import_package",
    "Import a package from another space. This makes the package's sources available in the target space.",
    inputSchema.shape,
    async (args) => {
      const { spaceId, packageId, packageParentSpaceId } = inputSchema.parse(args);

      const body = {
        packageId,
        packageParentSpaceId,
      };

      const response = await client.rest<ImportResponse>(
        `/importedpackages/${spaceId}`,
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
                message: "Package imported successfully",
                spaceId,
                packageId,
                packageParentSpaceId,
                response,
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
