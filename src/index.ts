import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { Client, Pool, PoolConfig } from 'pg';
import * as dotenv from 'dotenv';
import { 
  validateQuery, 
  validateParams, 
  sanitizeIdentifier, 
  isReadOnlyQuery,
  shouldLimitResults,
  getRecommendedLimit
} from './security.js';

// Load environment variables
dotenv.config();

// PostgreSQL connection pool
let pool: Pool | null = null;

// Server instance
const server = new Server(
  {
    name: 'postgresql-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Database connection management
function getConnectionConfig(): PoolConfig {
  // Check for DATABASE_URL first (common in cloud environments)
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSL === 'true' || process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20, // maximum number of clients in the pool
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };
  }

  // Fall back to individual environment variables
  return {
    user: process.env.PGUSER || process.env.DB_USER || 'postgres',
    password: process.env.PGPASSWORD || process.env.DB_PASSWORD,
    host: process.env.PGHOST || process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.PGPORT || process.env.DB_PORT || '5432'),
    database: process.env.PGDATABASE || process.env.DB_NAME || 'postgres',
    ssl: process.env.PGSSL === 'true' || process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    max: 20, // maximum number of clients in the pool
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  };
}

function getPool(): Pool {
  if (!pool) {
    pool = new Pool(getConnectionConfig());
    
    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      process.exit(-1);
    });
  }
  return pool;
}

// Tool definitions
const TOOLS: Tool[] = [
  {
    name: 'execute_query',
    description: 'Execute a SQL query on the PostgreSQL database. Use for SELECT, INSERT, UPDATE, DELETE operations.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The SQL query to execute',
        },
        params: {
          type: 'array',
          items: { type: 'string' },
          description: 'Parameters for parameterized queries (optional)',
          optional: true,
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'health_check',
    description: 'Check the health of the database connection',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'list_tables',
    description: 'List all tables in the database',
    inputSchema: {
      type: 'object',
      properties: {
        schema: {
          type: 'string',
          description: 'Schema name (optional, defaults to public)',
          optional: true,
        },
      },
    },
  },
  {
    name: 'describe_table',
    description: 'Get detailed information about a table including columns, types, and constraints',
    inputSchema: {
      type: 'object',
      properties: {
        table_name: {
          type: 'string',
          description: 'Name of the table to describe',
        },
        schema: {
          type: 'string',
          description: 'Schema name (optional, defaults to public)',
          optional: true,
        },
      },
      required: ['table_name'],
    },
  },
  {
    name: 'list_schemas',
    description: 'List all schemas in the database',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_table_size',
    description: 'Get the size information for a table',
    inputSchema: {
      type: 'object',
      properties: {
        table_name: {
          type: 'string',
          description: 'Name of the table',
        },
        schema: {
          type: 'string',
          description: 'Schema name (optional, defaults to public)',
          optional: true,
        },
      },
      required: ['table_name'],
    },
  },
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'health_check':
        return await healthCheck();
        
      case 'execute_query':
        return await executeQuery(args as { query: string; params?: string[] });
      
      case 'list_tables':
        return await listTables(args as { schema?: string });
      
      case 'describe_table':
        return await describeTable(args as { table_name: string; schema?: string });
      
      case 'list_schemas':
        return await listSchemas();
      
      case 'get_table_size':
        return await getTableSize(args as { table_name: string; schema?: string });
      
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
});

// Tool implementations
async function healthCheck() {
  try {
    const client = await getPool().connect();
    const startTime = Date.now();
    
    const result = await client.query('SELECT version(), current_database(), current_user, now()');
    const endTime = Date.now();
    
    client.release();
    
    const responseText = `Database connection healthy!\n\n` +
      `Response time: ${endTime - startTime}ms\n` +
      `Database info:\n` +
      formatTableResults(result.rows);

    return {
      content: [
        {
          type: 'text',
          text: responseText,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Database connection failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }
}

async function executeQuery(args: { query: string; params?: string[] }) {
  const client = await getPool().connect();
  
  try {
    // Validate the query
    const validation = validateQuery(args.query);
    if (!validation.isValid) {
      throw new Error(`Query validation failed: ${validation.errors.join(', ')}`);
    }

    // Validate parameters if provided
    if (args.params) {
      const paramValidation = validateParams(args.params);
      if (!paramValidation.isValid) {
        throw new Error(`Parameter validation failed: ${paramValidation.errors.join(', ')}`);
      }
    }

    // Log warnings for risky queries
    if (validation.isRisky) {
      console.error(`Warning - Risky query executed: ${args.query.substring(0, 100)}...`);
      console.error(`Warnings: ${validation.warnings.join(', ')}`);
    }

    const query = args.query.trim();

    // Check if we should suggest limiting results
    if (shouldLimitResults(query)) {
      console.error(`Note: Query may return large result set. Consider adding LIMIT ${getRecommendedLimit()}`);
    }

    // Execute query with optional parameters
    const result = args.params && args.params.length > 0 
      ? await client.query(query, args.params)
      : await client.query(query);

    let responseText = '';
    
    if (result.command === 'SELECT') {
      responseText = `Query executed successfully. Found ${result.rowCount} rows.\n\n`;
      if (result.rows.length > 0) {
        // Limit displayed results to prevent overwhelming output
        const displayRows = result.rows.length > 100 ? result.rows.slice(0, 100) : result.rows;
        responseText += formatTableResults(displayRows);
        
        if (result.rows.length > 100) {
          responseText += `\n\n... and ${result.rows.length - 100} more rows (truncated for display)`;
        }
      }
    } else {
      responseText = `Query executed successfully. ${result.command} affected ${result.rowCount} rows.`;
    }

    return {
      content: [
        {
          type: 'text',
          text: responseText,
        },
      ],
    };
  } finally {
    client.release();
  }
}

async function listTables(args: { schema?: string }) {
  const client = await getPool().connect();
  
  try {
    const schema = sanitizeIdentifier(args.schema || 'public');
    const query = `
      SELECT 
        schemaname,
        tablename,
        tableowner,
        hasindexes,
        hasrules,
        hastriggers
      FROM pg_tables 
      WHERE schemaname = $1
      ORDER BY tablename;
    `;
    
    const result = await client.query(query, [schema]);
    
    let responseText = `Tables in schema '${schema}':\n\n`;
    if (result.rows.length === 0) {
      responseText += 'No tables found.';
    } else {
      responseText += formatTableResults(result.rows);
    }

    return {
      content: [
        {
          type: 'text',
          text: responseText,
        },
      ],
    };
  } finally {
    client.release();
  }
}

async function describeTable(args: { table_name: string; schema?: string }) {
  const client = await getPool().connect();
  
  try {
    const schema = sanitizeIdentifier(args.schema || 'public');
    const tableName = sanitizeIdentifier(args.table_name);
    
    // Get column information
    const columnQuery = `
      SELECT 
        column_name,
        data_type,
        is_nullable,
        column_default,
        character_maximum_length,
        numeric_precision,
        numeric_scale
      FROM information_schema.columns
      WHERE table_schema = $1 AND table_name = $2
      ORDER BY ordinal_position;
    `;
    
    const columnResult = await client.query(columnQuery, [schema, tableName]);
    
    if (columnResult.rows.length === 0) {
      throw new Error(`Table '${tableName}' not found in schema '${schema}'`);
    }

    // Get constraints
    const constraintQuery = `
      SELECT 
        constraint_name,
        constraint_type,
        column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.constraint_column_usage ccu
        ON tc.constraint_name = ccu.constraint_name
      WHERE tc.table_schema = $1 AND tc.table_name = $2;
    `;
    
    const constraintResult = await client.query(constraintQuery, [schema, tableName]);

    let responseText = `Table: ${schema}.${tableName}\n\n`;
    responseText += 'Columns:\n';
    responseText += formatTableResults(columnResult.rows);
    
    if (constraintResult.rows.length > 0) {
      responseText += '\n\nConstraints:\n';
      responseText += formatTableResults(constraintResult.rows);
    }

    return {
      content: [
        {
          type: 'text',
          text: responseText,
        },
      ],
    };
  } finally {
    client.release();
  }
}

async function listSchemas() {
  const client = await getPool().connect();
  
  try {
    const query = `
      SELECT 
        schema_name,
        schema_owner
      FROM information_schema.schemata
      WHERE schema_name NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
      ORDER BY schema_name;
    `;
    
    const result = await client.query(query);
    
    let responseText = 'Schemas in database:\n\n';
    responseText += formatTableResults(result.rows);

    return {
      content: [
        {
          type: 'text',
          text: responseText,
        },
      ],
    };
  } finally {
    client.release();
  }
}

async function getTableSize(args: { table_name: string; schema?: string }) {
  const client = await getPool().connect();
  
  try {
    const schema = sanitizeIdentifier(args.schema || 'public');
    const tableName = sanitizeIdentifier(args.table_name);
    const fullTableName = `${schema}.${tableName}`;
    
    // Use parameterized query for table size information
    const query = `
      SELECT 
        pg_size_pretty(pg_total_relation_size(($1||'.'||$2)::regclass)) as total_size,
        pg_size_pretty(pg_relation_size(($1||'.'||$2)::regclass)) as table_size,
        pg_size_pretty(pg_indexes_size(($1||'.'||$2)::regclass)) as indexes_size
    `;
    
    const result = await client.query(query, [schema, tableName]);
    
    // Get row count separately for better security
    const countQuery = `SELECT COUNT(*) as row_count FROM ${schema}.${tableName}`;
    const countResult = await client.query(countQuery);
    
    const combinedResult = {
      ...result.rows[0],
      row_count: countResult.rows[0].row_count
    };
    
    let responseText = `Size information for table '${fullTableName}':\n\n`;
    responseText += formatTableResults([combinedResult]);

    return {
      content: [
        {
          type: 'text',
          text: responseText,
        },
      ],
    };
  } finally {
    client.release();
  }
}

// Helper function to format query results as a table
function formatTableResults(rows: any[]): string {
  if (rows.length === 0) {
    return 'No data found.';
  }

  const columns = Object.keys(rows[0]);
  const columnWidths = columns.map(col => 
    Math.max(col.length, ...rows.map(row => String(row[col] || '').length))
  );

  // Create header
  let result = columns.map((col, i) => col.padEnd(columnWidths[i])).join(' | ') + '\n';
  result += columnWidths.map(width => '-'.repeat(width)).join('-+-') + '\n';

  // Add data rows
  rows.forEach(row => {
    result += columns.map((col, i) => 
      String(row[col] || '').padEnd(columnWidths[i])
    ).join(' | ') + '\n';
  });

  return result;
}

// Start the server
async function main() {
  try {
    // Test database connection
    console.error('Testing database connection...');
    const testClient = await getPool().connect();
    await testClient.query('SELECT 1');
    testClient.release();
    console.error('Database connection successful!');

    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('PostgreSQL MCP Server running on stdio');
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.error('Shutting down...');
  if (pool) {
    await pool.end();
  }
  process.exit(0);
});

if (require.main === module) {
  main().catch(console.error);
}

export { server };