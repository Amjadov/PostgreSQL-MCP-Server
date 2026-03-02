# GitHub Copilot Chat MCP Integration

## Quick Setup for Copilot Chat

1. **Configure MCP server in mcp.json** (VS Code will create this file or you can find it in your workspace):
```json
{
  "mcpServers": {
    "postgresql": {
      "command": "node",
      "args": ["/path/to/postgresql-mcp-server/dist/index.js"],
      "cwd": "/path/to/postgresql-mcp-server"
    }
  }
}
```

2. **Create .env file** (copy from .env.example):
```env
PGUSER=your_username
PGPASSWORD=your_password
PGHOST=localhost
PGPORT=5432
PGDATABASE=your_database
```

3. **Build the server** (if not already done):
```bash
npm run build
```

## Usage Examples

### Direct SQL Queries
```
#query SELECT * FROM users WHERE active = true LIMIT 10
```

### Schema Exploration
```
#query Show me all tables in the database
#query Describe the users table structure
#query What are all the schemas available?
```

### Data Analysis
```
#query How many total orders do we have?
#query What's the size of the products table?
#query Show me the foreign key relationships in the orders table
```

### Health Checks
```
#query Can you check if the database connection is working?
```

## Available Tools

When using `#query`, these MCP tools are available:

- **`health_check`** - Test database connectivity and get system info
- **`execute_query`** - Run any SQL query (SELECT, INSERT, UPDATE, DELETE)
- **`list_tables`** - List all tables in a schema
- **`describe_table`** - Get detailed table structure including columns and constraints
- **`list_schemas`** - List all database schemas
- **`get_table_size`** - Get table size and row count information

## Security Features

✅ All queries are validated for dangerous patterns
✅ Parameterized queries prevent SQL injection
✅ Connection pooling with automatic cleanup
✅ Large result sets are automatically truncated for display
✅ Risky operations are logged for auditing