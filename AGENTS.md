# Agent Guidelines

## Build/Test Commands
- Compile TypeScript: `tsc hello.ts`
- Run compiled executable: `./hello`
- Direct execution: `node hello.ts`
- Lint: No linter configured (consider adding ESLint/TypeScript ESLint)
- Test: No test framework configured (consider adding Jest/Vitest)

## Code Style Guidelines
- Use TypeScript for all new code
- Use semicolons and double quotes
- Keep console.log statements for simple scripts
- Use ES6+ syntax and modern JavaScript features
- File naming: kebab-case for files, PascalCase for classes/types
- No external dependencies currently - keep it minimal
- Error handling: Use try/catch blocks for async operations
- Import style: Use ES6 import/export syntax when modules are added