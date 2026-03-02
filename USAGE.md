# Using PostgreSQL MCP Server with VS Code and AI Tools

This guide shows how to integrate the PostgreSQL MCP server with various VS Code extensions and AI tools.

## Setup for Different MCP Clients

### 1. Claude Desktop (Most Common)

#### Installation
1. Install [Claude Desktop](https://claude.ai/download) from Anthropic
2. Configure the MCP server in Claude's settings

#### Configuration
Add this to Claude Desktop's MCP configuration file:

**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
**Mac**: `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "postgresql": {
      "command": "node",
      "args": ["C:\\development\\postgresql-mcp-server\\dist\\index.js"],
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

### 2. Cline Extension (VS Code)

#### Installation
1. Install the [Cline extension](https://marketplace.visualstudio.com/items?itemName=saoudrizwan.claude-dev) from VS Code marketplace
2. Configure MCP servers in Cline settings

#### Configuration
1. Open VS Code Settings (Ctrl+,)
2. Search for "Cline"
3. Find "Cline: MCP Servers" setting
4. Add the server configuration:

```json
{
  "postgresql": {
    "command": "node",
    "args": ["C:\\development\\postgresql-mcp-server\\dist\\index.js"],
    "env": {
      "PGUSER": "your_username", 
      "PGPASSWORD": "your_password",
      "PGHOST": "localhost",
      "PGPORT": "5432",
      "PGDATABASE": "your_database"
    }
  }
}
```

### 3. Continue Extension (VS Code)

#### Installation
1. Install the [Continue extension](https://marketplace.visualstudio.com/items?itemName=Continue.continue)
2. Configure in Continue's config file

#### Configuration
Add to `~/.continue/config.json`:

```json
{
  "models": [...],
  "mcpServers": [
    {
      "name": "postgresql",
      "command": "node",
      "args": ["C:\\development\\postgresql-mcp-server\\dist\\index.js"],
      "env": {
        "PGUSER": "your_username",
        "PGPASSWORD": "your_password", 
        "PGHOST": "localhost",
        "PGPORT": "5432",
        "PGDATABASE": "your_database"
      }
    }
  ]
}
```

## Environment Setup

### Option 1: Using .env File (Recommended)
1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your database credentials:
   ```env
   PGUSER=your_username
   PGPASSWORD=your_password
   PGHOST=localhost
   PGPORT=5432
   PGDATABASE=your_database
   ```

3. Update MCP configuration to not include env variables (they'll be read from .env):
   ```json
   {
     "postgresql": {
       "command": "node",
       "args": ["C:\\development\\postgresql-mcp-server\\dist\\index.js"],
       "cwd": "C:\\development\\postgresql-mcp-server"
     }
   }
   ```

### Option 2: Direct Environment Variables
Include credentials directly in the MCP configuration (less secure but simpler for testing).

## Usage Examples

Once configured, you can ask the AI assistant to interact with your database:

### Basic Queries
- "Show me all tables in the database"
- "Describe the structure of the users table"
- "Get the first 10 rows from the products table"

### Data Analysis
- "Count how many active users we have"
- "Find the top 5 customers by order total"
- "Show me the schema for all tables"

### Database Management
- "Check the size of all tables"
- "List all schemas in the database"
- "Show me the constraints on the orders table"

## Troubleshooting

### Common Issues

1. **Connection Failed**
   - Verify PostgreSQL is running
   - Check credentials in .env file
   - Ensure database allows connections from localhost

2. **MCP Server Not Found**
   - Verify the path to `dist/index.js` is correct
   - Ensure the project was built (`npm run build`)
   - Check Node.js is installed and accessible

3. **Permission Denied**
   - Verify database user has appropriate permissions
   - Check PostgreSQL `pg_hba.conf` configuration

4. **SSL Issues**
   - Set `PGSSL=true` in .env for cloud databases
   - Set `PGSSL=false` for local development

### Testing the Server

You can test the MCP server directly:

1. **Manual Test**:
   ```bash
   cd C:\development\postgresql-mcp-server
   npm start
   ```
   
2. **Health Check**: The server includes a health_check tool to verify connectivity

3. **Logs**: Check the terminal output for connection status and any errors

## Security Best Practices

1. **Use Environment Variables**: Never commit credentials to version control
2. **Limit Permissions**: Create a dedicated database user with minimal required permissions
3. **Network Security**: Use SSL for remote connections
4. **Query Limits**: The server automatically limits large result sets
5. **Audit Logs**: Monitor the server logs for unusual query patterns

## Integration with GitHub Copilot Chat

GitHub Copilot Chat now supports MCP servers! You can use special tags to invoke your PostgreSQL MCP server directly in Copilot Chat.

### Setup for GitHub Copilot Chat

1. **Install GitHub Copilot Chat extension** (if not already installed)
2. **Create or edit `mcp.json`** in your workspace root:

```json
{
  "mcpServers": {
    "postgresql": {
      "command": "node",
      "args": ["C:\\development\\postgresql-mcp-server\\dist\\index.js"],
      "cwd": "C:\\development\\postgresql-mcp-server"
    }
  }
}
```

3. **Ensure your .env file is configured** with database credentials

### Usage with Tags

Once configured, you can use these tags in GitHub Copilot Chat:

#### **Database Queries**
```
#query SELECT * FROM users LIMIT 5
```

#### **Schema Exploration**
```
#query Can you show me all tables in the database?
```

#### **Table Analysis** 
```
#query Describe the structure of the orders table
```

#### **Data Insights**
```
#query What's the total number of active users in the system?
```

### Available MCP Tools via Copilot Chat

When you use `#query`, Copilot Chat can access all your MCP server tools:

- **`health_check`** - Test database connectivity
- **`execute_query`** - Run any SQL query 
- **`list_tables`** - Show all tables
- **`describe_table`** - Get table structure
- **`list_schemas`** - List database schemas
- **`get_table_size`** - Get table size info

### Example Conversations

**You:** `#query Show me the top 10 customers by total orders`

**Copilot:** *Uses execute_query tool to run the SQL and shows results*

**You:** `#query What columns does the products table have?`

**Copilot:** *Uses describe_table tool to show table structure*

### Benefits of This Integration

1. **Direct Database Access**: Query your database without leaving VS Code
2. **Context-Aware Responses**: Copilot understands your data structure
3. **Code Generation**: Generate application code based on actual database schema
4. **Data-Driven Development**: Make decisions based on real data insights

This creates a seamless workflow where GitHub Copilot Chat becomes your intelligent database assistant!