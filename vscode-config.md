# VS Code Settings Configuration for MCP Server

## GitHub Copilot Chat Configuration

Configure MCP servers in the `mcp.json` file (create this in your workspace root or VS Code will prompt you):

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

Then use in Copilot Chat with: `#query SELECT * FROM users LIMIT 5`

## Cline Extension Configuration

Add this to your VS Code settings.json:

```json
{
  "cline.mcpServers": {
    "postgresql": {
      "command": "node",
      "args": ["/path/to/postgresql-mcp-server/dist/index.js"],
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

## Alternative: Using workspace settings

Create `.vscode/settings.json` in your project:

```json
{
  "cline.mcpServers": {
    "postgresql": {
      "command": "node", 
      "args": ["./dist/index.js"],
      "cwd": "${workspaceFolder}",
      "env": {
        "PGUSER": "postgres",
        "PGPASSWORD": "password",
        "PGHOST": "localhost",
        "PGPORT": "5432", 
        "PGDATABASE": "myapp"
      }
    }
  }
}