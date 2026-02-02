import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BirstClient } from "../../client/birstClient.js";
import { z } from "zod";

// Map user-friendly dataType values to API format
const DATA_TYPE_MAP: Record<string, string> = {
  String: "Varchar",
  Integer: "Integer",
  Numeric: "Float",
  Date: "Date",
  DateTime: "DateTime",
  Boolean: "Integer", // Birst uses Integer for boolean
};

// Column definition for scripted sources
const columnSchema = z.object({
  name: z.string().describe("Column name"),
  dataType: z.enum(["String", "Integer", "Numeric", "Date", "DateTime", "Boolean"])
    .describe("Data type of the column"),
  width: z.number().optional().describe("Column width (for String type)"),
  attribute: z.boolean().optional().describe("Whether this column is an attribute/dimension"),
  measure: z.boolean().optional().describe("Whether this column is a measure/fact"),
  analyzeMeasure: z.boolean().optional().describe("Enable measure analysis"),
  auditable: z.boolean().optional().describe("Track changes to this column"),
  analyzeByDate: z.boolean().optional().describe("Enable date-based analysis"),
  analyzeByDateLevel: z.enum(["Day", "Month", "Quarter", "Year"]).optional()
    .describe("Date analysis granularity level"),
  hierarchy: z.string().optional().describe("Hierarchy to assign this column to"),
  level: z.string().optional().describe("Level within the hierarchy"),
});

// Script definition for scripted sources
const scriptSchema = z.object({
  inputQuery: z.string().describe("BQL query providing input data for the script"),
  scriptBody: z.string().describe("The transformation script (JavaScript-like syntax)"),
});

// Compound table metadata for Live Access compound tables
const compoundTableMetadataSchema = z.object({
  tables: z.array(z.object({
    table: z.string().describe("Table name"),
    schema: z.string().optional().describe("Schema name"),
    joinClause: z.string().optional().describe("JOIN clause for this table"),
  })).describe("Tables to join together"),
});

// Base fields shared by all source types
const baseSchema = z.object({
  spaceId: z.string().describe("The ID of the space to create the source in"),
  name: z.string().describe("Name for the new source"),
});

// Scripted source variant
const scriptedSourceSchema = baseSchema.extend({
  sourceType: z.literal("scripted").describe("Create a scripted source"),
  script: scriptSchema.describe("Script configuration with input query and script body"),
  columns: z.array(columnSchema).min(1).describe("Column definitions for the output"),
});

// Live Access Catalog source variant (schema-based)
const liveAccessCatalogSchema = baseSchema.extend({
  sourceType: z.literal("liveAccessCatalog").describe("Create a Live Access source from catalog schema"),
  connectionId: z.string().describe("ID of the Live Access connection to use"),
  schema: z.string().describe("Database schema to access"),
  tableName: z.string().describe("Table name in the schema"),
});

// Live Access Query source variant (query-based)
const liveAccessQuerySchema = baseSchema.extend({
  sourceType: z.literal("liveAccessQuery").describe("Create a Live Access source from a SQL query"),
  connectionId: z.string().describe("ID of the Live Access connection to use"),
  query: z.string().describe("SQL query to execute against the connection"),
});

// Live Access Compound Table source variant
const liveAccessCompoundTableSchema = baseSchema.extend({
  sourceType: z.literal("liveAccessCompoundTable").describe("Create a Live Access compound table source"),
  connectionId: z.string().describe("ID of the Live Access connection to use"),
  compoundTableMetadata: compoundTableMetadataSchema.describe("Compound table join configuration"),
});

// Discriminated union of all source types
const inputSchema = z.discriminatedUnion("sourceType", [
  scriptedSourceSchema,
  liveAccessCatalogSchema,
  liveAccessQuerySchema,
  liveAccessCompoundTableSchema,
]);

type InputType = z.infer<typeof inputSchema>;

interface CreatedSourceResponse {
  id: string;
  name: string;
  type?: string;
  connectionId?: string;
}

// Build the API request body based on source type
function buildRequestBody(input: InputType): Record<string, unknown> {
  switch (input.sourceType) {
    case "scripted":
      return {
        name: input.name,
        type: "SCRIPTED",
        script: {
          InputQuery: input.script.inputQuery,
          ScriptBody: input.script.scriptBody,
        },
        columns: input.columns.map((col) => ({
          name: col.name,
          dataType: DATA_TYPE_MAP[col.dataType] || col.dataType,
          width: col.width,
          attribute: col.attribute ?? false,
          measure: col.measure ?? false,
          analyzeMeasure: col.analyzeMeasure ?? false,
          auditable: col.auditable ?? false,
          analyzeByDate: col.analyzeByDate ?? false,
          analyzeByDateLevel: col.analyzeByDateLevel ?? "Day",
          hierarchy: col.hierarchy ?? null,
          level: col.level ?? null,
          replacementForNull: null,
        })),
      };

    case "liveAccessCatalog":
      return {
        name: input.name,
        type: "LIVE_ACCESS",
        connectionId: input.connectionId,
        tableSourceDTO: {
          Schema: input.schema,
          Tables: [{ Table: input.tableName, Schema: input.schema }],
          Connection: input.connectionId,
        },
      };

    case "liveAccessQuery":
      return {
        name: input.name,
        type: "LIVE_ACCESS",
        connectionId: input.connectionId,
        query: input.query,
      };

    case "liveAccessCompoundTable":
      return {
        name: input.name,
        type: "LIVE_ACCESS",
        connectionId: input.connectionId,
        tableSourceDTO: {
          Tables: input.compoundTableMetadata.tables.map((t) => ({
            Table: t.table,
            Schema: t.schema,
            JoinClause: t.joinClause,
          })),
          Connection: input.connectionId,
        },
      };
  }
}

export function registerCreateSource(server: McpServer, client: BirstClient): void {
  // For MCP tool registration, we need to provide a flat schema description
  // We'll use the base schema with additional properties for the union types
  const toolSchema = {
    spaceId: z.string().describe("The ID of the space to create the source in"),
    name: z.string().describe("Name for the new source"),
    sourceType: z.enum(["scripted", "liveAccessCatalog", "liveAccessQuery", "liveAccessCompoundTable"])
      .describe("Type of source to create: 'scripted' for transformation sources, 'liveAccessCatalog' for schema-based Live Access, 'liveAccessQuery' for query-based Live Access, 'liveAccessCompoundTable' for joined tables"),

    // Scripted source fields
    script: scriptSchema.optional().describe("Required for 'scripted' type: script configuration"),
    columns: z.array(columnSchema).optional().describe("Required for 'scripted' type: column definitions"),

    // Live Access shared fields
    connectionId: z.string().optional().describe("Required for Live Access types: connection ID"),

    // Live Access Catalog fields
    schema: z.string().optional().describe("Required for 'liveAccessCatalog': database schema name"),
    tableName: z.string().optional().describe("Required for 'liveAccessCatalog': table name"),

    // Live Access Query fields
    query: z.string().optional().describe("Required for 'liveAccessQuery': SQL query"),

    // Live Access Compound Table fields
    compoundTableMetadata: compoundTableMetadataSchema.optional()
      .describe("Required for 'liveAccessCompoundTable': table join configuration"),
  };

  server.tool(
    "birst_create_source",
    "Create a new data source in a Birst space. Supports Scripted sources (transformation via script) and Live Access sources (catalog/query/compound table). Note: RAW, Prep-generated, and Inherited sources cannot be created via API.",
    toolSchema,
    async (args) => {
      // Parse and validate using the discriminated union
      const input = inputSchema.parse(args);
      const { spaceId } = input;

      // Build the appropriate request body
      const body = buildRequestBody(input);

      // Create the source
      const response = await client.rest<CreatedSourceResponse>(
        `/spaces/${spaceId}/sources`,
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
                message: "Source created successfully",
                source: {
                  id: response.id,
                  name: response.name,
                  type: response.type,
                  connectionId: response.connectionId,
                },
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
