# Contributing to MCP Dependencies Catalog Server

Thank you for your interest in contributing to the MCP Dependencies Catalog Server! This document outlines how to contribute to the project, including adding new categories, modifying existing ones, and maintaining the codebase.

## Project Structure

```
├── data/categories/          # YAML files containing dependency categories
├── src/                      # TypeScript source code
│   ├── data/
│   │   ├── loader.ts        # Loads categories from YAML files
│   │   ├── validator.ts     # Validates YAML data structure
│   │   └── index.ts         # Main data export
│   ├── tools/               # MCP tools implementation
│   └── server.ts            # MCP server entry point
├── prompts/                 # Prompt templates for LLMs
├── dist/                    # Built TypeScript output
└── README.md               # Project documentation
```

## Data Format

Categories are stored as YAML files in `data/categories/`. Each category file must follow this structure:

```yaml
key: "category-unique-key"
description: "Human-readable description of the category"
dependencies:
  package-name:
    version: "^1.0.0"
    mainUse: "Brief description of what this package is used for"
    docs: "https://example.com/docs"
devDependencies:
  package-name:
    version: "^1.0.0"
    mainUse: "Brief description of what this package is used for"
    docs: "https://example.com/docs"
```

### Field Descriptions

- **key**: A unique identifier for the category (kebab-case recommended)
- **description**: A human-readable description of what this category provides
- **dependencies**: Runtime dependencies (optional)
- **devDependencies**: Development-only dependencies (optional)
- **version**: Package version with semver range (e.g., "^1.0.0", "~2.1.0")
- **mainUse**: Brief description of the package's primary purpose
- **docs**: Link to the package's documentation

## Adding a New Category

1. **Create a new YAML file** in `data/categories/` with the format shown above
2. **Use a descriptive filename** (e.g., `web-performance.yaml`)
3. **Run validation** to ensure the file is correctly formatted:
   ```bash
   npm run validate-data
   ```
4. **Test the change** by building and running the server:
   ```bash
   npm run build
   npm run dev
   ```

## Modifying Existing Categories

1. **Edit the appropriate YAML file** in `data/categories/`
2. **Update dependencies** to latest stable versions when possible
3. **Validate your changes**:
   ```bash
   npm run validate-data
   ```
4. **Test thoroughly** to ensure no breaking changes

## Validation

The project includes automatic validation for YAML files:

- **Schema validation**: Ensures all required fields are present and correctly typed
- **Structure validation**: Checks that dependencies follow the correct format
- **Link validation**: (Planned) Verify documentation URLs are accessible

Run validation with:
```bash
npm run validate-data
```

## Development Workflow

1. **Fork the repository** and create a feature branch
2. **Make your changes** following the guidelines above
3. **Run validation** to ensure data integrity
4. **Test your changes** by building and running the server
5. **Submit a pull request** with a clear description of changes

## Code Style

- **TypeScript**: Follow standard TypeScript conventions
- **YAML**: Use consistent indentation (2 spaces)
- **Comments**: Add helpful comments for complex logic
- **Error handling**: Include appropriate error handling and logging

## Testing

The project includes both automated and manual testing:

- **Automated**: Data validation and TypeScript compilation
- **Manual**: Test MCP tools with actual clients
- **Integration**: Verify dependency resolution works correctly

## Getting Help

If you need help or have questions:

1. Check the existing documentation
2. Look at similar categories for examples
3. Run validation to identify issues
4. Ask in GitHub issues for clarification

## License

By contributing to this project, you agree that your contributions will be licensed under the same license as the original project (MIT).