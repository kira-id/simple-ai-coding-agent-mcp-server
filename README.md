# MCP Server for AI-Driven Next.js Project Management

A lightweight **Model Context Protocol (MCP)** server that helps AI coding agents manage Next.js projects by providing curated dependency categories, convention sets, and tools to read and update `package.json` files. This server enables AI agents to make informed decisions about project dependencies and conventions without manual intervention.

## Why This Repository

This repository provides a structured way for AI coding agents to:
- **Discover and select** appropriate dependency categories for Next.js projects.
- **Apply conventions** that align with project requirements and best practices.
- **Read and update** `package.json` files programmatically.
- **Run lint checks** to ensure code quality and consistency.

By using this MCP server, AI agents can focus on solving problems rather than managing project setup and configuration.

## Background

In AI-driven development workflows, agents often need to make decisions about project dependencies and conventions. This MCP server acts as a bridge between AI agents and the project's configuration, providing a structured way to manage dependencies and conventions.

The server is built with TypeScript and uses the `@modelcontextprotocol/sdk` to expose tools that AI agents can use to interact with the project's configuration.

## Use Cases

1. **Dependency Management**: AI agents can list available dependency categories, select the appropriate ones, and apply them to the project's `package.json` file.
2. **Convention Enforcement**: AI agents can list available convention sets, select the relevant ones, and apply them to the project's configuration.
3. **Code Quality**: AI agents can run lint checks to ensure code quality and consistency.
4. **Project Setup**: AI agents can create a new `package.json` file with the appropriate dependencies and conventions for a new project.

## Quick Start

To get started with the MCP Server for AI-Driven Next.js Project Management, follow these steps:

1. **Install Dependencies**:
   ```bash
   pnpm install
   ```

2. **Build the Server**:
   ```bash
   pnpm build
   ```

3. **Start the Server**:
   ```bash
   pnpm start
   ```

4. **Run in Development Mode**:
   ```bash
   pnpm dev
   ```

## Detailed Installation and Usage

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/simple-ai-coding-agent-mcp-server.git
   ```

2. Navigate to the project directory:
   ```bash
   cd simple-ai-coding-agent-mcp-server
   ```

3. Install dependencies:
   ```bash
   pnpm install
   ```

### Usage

1. **Build the Server**:
   ```bash
   pnpm build
   ```

2. **Start the Server**:
   ```bash
   pnpm start
   ```

3. **Run in Development Mode**:
   ```bash
   pnpm dev
   ```

### Command Line Options

You can control which tools are available by passing command line arguments when starting the server:

- `--disable-read-deps`: Disables the `read_current_dependencies` tool.
- `--disable-apply-deps`: Disables the `apply_dependencies_to_package_json` tool.

#### Examples

```bash
# Disable only the read dependencies tool
node ./dist/server.js --disable-read-deps

# Disable only the apply dependencies tool
node ./dist/server.js --disable-apply-deps

# Disable both tools
node ./dist/server.js --disable-read-deps --disable-apply-deps

# Default behavior (both tools enabled)
node ./dist/server.js
```

### Tooling Contracts

This server exposes the following MCP tools:

- **list_categories**: Returns the full catalog with per-category descriptions.
- **selection_prompt**: Returns a ready-to-use prompt to let the LLM pick categories from the catalog based on a task.
- **list_conventions**: Surfaces convention sets that encode project guardrails.
- **conventions_selection_prompt**: Provides a ready-to-use prompt to choose the right convention sets for a task.
- **conventions_prompt**: Formats the requested convention sets into markdown ready for `AGENTS.md` or general workflow prompts.
- **resolve_conventions**: Returns the structured guideline data for chosen convention keys.
- **resolve_dependencies**: Merges dependencies/devDependencies for selected categories and returns a single plan.
- **read_current_dependencies**: Reads dependencies/devDependencies from `package.json` (if present).
- **apply_dependencies_to_package_json**: Creates/updates `package.json` by merging the resolved plan.
- **run_lint_checks**: Runs lint-staged commands on changed files and returns error summary.

### LLM Flow (Suggested)

1. Call `list_categories` to retrieve the catalog.
2. Use the text from `selection_prompt` to decide which categories fit the user's task.
3. Call `resolve_dependencies` with the selected category keys to get a merged dependency plan.
4. (Optional) Call `read_current_dependencies` to see what is already present in the repository.
5. Call `apply_dependencies_to_package_json` with either `categories` or the `plan` from step 3.

### Convention Workflow

1. Call `list_conventions` to inspect the available guardrail sets.
2. Hand the `conventions_selection_prompt` text to your LLM so it can pick the relevant convention keys for the task.
3. Use `resolve_conventions` to fetch the structured guideline payload for the chosen keys (great for dashboards or auditing).
4. Feed the same keys into `conventions_prompt` to get richly formatted guidance for `AGENTS.md` or other docs.

## Development Progress

The MCP Server for AI-Driven Next.js Project Management is actively maintained and updated. Here are some of the recent developments:

- **Dependency Management**: AI agents can now list, select, and apply dependency categories to the project's `package.json` file.
- **Convention Enforcement**: AI agents can list, select, and apply convention sets to the project's configuration.
- **Code Quality**: AI agents can run lint checks to ensure code quality and consistency.
- **Project Setup**: AI agents can create a new `package.json` file with the appropriate dependencies and conventions for a new project.

## What This Repository Not Yet Solved

While the MCP Server for AI-Driven Next.js Project Management provides a robust set of tools for managing Next.js projects, there are still some areas that need improvement:

- **Automatic Dependency Installation**: The server currently does not install packages; it only maintains `package.json`. After applying, you need to run your package manager manually.
- **Advanced Convention Management**: While the server provides basic convention management, more advanced features like automatic convention enforcement and validation are still in development.
- **Integration with Other Tools**: The server is designed to work with Next.js projects, but integration with other tools and frameworks is still limited.

## Contributing

We welcome contributions from the community! If you'd like to contribute to the MCP Server for AI-Driven Next.js Project Management, please follow these steps:

1. **Fork the Repository**: Create a fork of the repository on GitHub.
2. **Create a Feature Branch**: Create a new branch for your feature or bug fix.
3. **Make Your Changes**: Implement your changes and ensure they are well-tested.
4. **Submit a Pull Request**: Submit a pull request with a clear description of your changes.

For more detailed information on contributing, please see the [CONTRIBUTING.md](CONTRIBUTING.md) file.

## License

The MCP Server for AI-Driven Next.js Project Management is licensed under the Apache License 2.0. For more information, please see the [LICENSE](LICENSE) file.
