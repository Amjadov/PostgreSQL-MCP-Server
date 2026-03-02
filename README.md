# PostgreSQL MCP Server

A Model Context Protocol (MCP) server that provides LLMs with secure access to PostgreSQL databases. This server allows AI models to query, explore, and interact with PostgreSQL databases through a standardized interface.

## Features

- **Secure Database Access**: Connection pooling and parameterized queries
- **Database Exploration**: List schemas, tables, and describe table structures
- **Query Execution**: Support for SELECT, INSERT, UPDATE, DELETE operations
- **Schema Introspection**: Get detailed information about database structure
- **Table Analytics**: Get table sizes and row counts
- **Environment-based Configuration**: Secure credential management

## Available Tools

### `execute_query`
Execute SQL queries on the PostgreSQL database.
- **Parameters**: 
  - `query` (required): The SQL query to execute
  - `params` (optional): Parameters for parameterized queries
- **Supports**: SELECT, INSERT, UPDATE, DELETE operations

### `list_tables`
List all tables in a schema.
- **Parameters**:
  - `schema` (optional): Schema name (defaults to 'public')

### `describe_table`
Get detailed information about a table including columns, types, and constraints.
- **Parameters**:
  - `table_name` (required): Name of the table to describe
  - `schema` (optional): Schema name (defaults to 'public')

### `list_schemas`
List all schemas in the database.
- **Parameters**: None

### `get_table_size`
Get size information for a table.
- **Parameters**:
  - `table_name` (required): Name of the table
  - `schema` (optional): Schema name (defaults to 'public')

## Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   Edit the `.env` file with your PostgreSQL connection details.

3. **Build the server**:
   ```bash
   npm run build
   ```

## Configuration

The server supports multiple methods for database connection configuration:

### Option 1: DATABASE_URL (Recommended for Cloud Databases)
```env
DATABASE_URL=postgresql://username:password@host:port/database
```

**Examples:**
- Local: `DATABASE_URL=postgresql://postgres:password@localhost:5432/myapp`
- Supabase: `DATABASE_URL=postgresql://postgres.xyz:password@aws-0-eu-north-1.pooler.supabase.com:6543/postgres`
- Heroku: `DATABASE_URL=postgresql://user:pass@hostname:5432/dbname`

### Option 2: Individual Environment Variables
```env
PGUSER=postgres
PGPASSWORD=your_password
PGHOST=localhost
PGPORT=5432
PGDATABASE=your_database
PGSSL=false
```

### Option 3: Alternative Format
```env
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database
DB_SSL=false
```

**Priority Order:**
1. `DATABASE_URL` (highest priority - if present, individual variables are ignored)
2. Standard PostgreSQL variables (`PGUSER`, `PGPASSWORD`, etc.)
3. Alternative format (`DB_USER`, `DB_PASSWORD`, etc.)
4. Defaults (localhost:5432, postgres user, etc.)

## Usage

### Running the Server

Start the MCP server:
```bash
npm start
```

Or run in development mode:
```bash
npm run dev
```

### Using with MCP Clients

The server communicates over stdio and can be used with any MCP-compatible client. Here's an example configuration for popular MCP clients:

```json
{
  "mcpServers": {
    "postgresql": {
      "command": "node",
      "args": ["path/to/postgresql-mcp-server/dist/index.js"],
      "env": {
        "PGUSER": "your_username",
        "PGPASSWORD": "your_password",
        "PGHOST": "localhost",
        "PGPORT": "5432",
        "PGDATABASE": "your_database"
      }
    }
  }
}
```

## Security Features

- **Connection Pooling**: Efficient connection management with automatic cleanup
- **Parameterized Queries**: Protection against SQL injection attacks
- **Environment Variables**: Secure credential management
- **Input Validation**: Basic query validation and error handling
- **Connection Limits**: Configurable connection pool limits

## Example Usage

1. **List all tables**:
   ```
   Tool: list_tables
   ```

2. **Describe a specific table**:
   ```
   Tool: describe_table
   Args: {"table_name": "users"}
   ```

3. **Execute a SELECT query**:
   ```
   Tool: execute_query
   Args: {"query": "SELECT * FROM users WHERE active = $1", "params": ["true"]}
   ```

4. **Get table size information**:
   ```
   Tool: get_table_size
   Args: {"table_name": "orders"}
   ```

## Development

### Project Structure
```
postgresql-mcp-server/
├── src/
│   └── index.ts          # Main server implementation
├── dist/                 # Compiled JavaScript (generated)
├── .env.example          # Environment template
├── .env                  # Your environment config (create this)
├── package.json          # Project dependencies
├── tsconfig.json         # TypeScript configuration
└── README.md             # This file
```

### Building
```bash
npm run build
```

### Development Mode
```bash
npm run dev
```

## Troubleshooting

### Connection Issues
- Verify your database credentials in the `.env` file
- Ensure PostgreSQL is running and accessible
- Check firewall settings if connecting to a remote database
- For cloud databases, ensure SSL settings are correct

### Permission Issues
- Ensure the database user has appropriate permissions
- For read-only access, grant SELECT permissions only
- For full access, ensure INSERT, UPDATE, DELETE permissions

### Performance Considerations
- The server uses connection pooling (max 20 connections by default)
- Large result sets are formatted as tables in the response
- Consider using LIMIT clauses for large datasets

## License

ISC

## Contributing

Contributions are welcome! Please ensure all changes include appropriate error handling and security considerations.