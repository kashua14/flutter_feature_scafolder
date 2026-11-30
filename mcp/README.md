# Experimental Flutter Feature Scaffolder MCP

An additive prototype; the existing VS Code extension is unchanged. Requires Node 22+, npm, and a trusted local Flutter project with the bloc dependency. Run npm install, npm test, npm run build inside mcp. Configure an MCP client to launch node with the absolute path to dist/server.js and set FLUTTER_PROJECT_ROOT to the trusted project directory. Tools: plan_feature (read-only) and scaffold_feature (writes a new feature; rejects an existing target).

Security boundary: this is a local single-user prototype, not a sandbox for hostile concurrent filesystem changes. A failed write can leave a partial feature. No network credentials or remote service are needed. Templates are starter classes, not complete business logic. The VS Code adapter has not yet been migrated to this core. Dart analysis and MCP transport integration are not yet verified.

## Evaluation protocol (pre-results)

Compare the same model and ordinary file tools with (A) no MCP, (B) MCP, and (C) MCP plus project guidance. Use isolated identical fixtures, fixed model version and budget, randomized order, at least three trials per case. Record task completion, exact required paths, Dart analysis exit code, unexpected file modifications, latency and token usage. Report per-arm denominators, failures and paired differences; don't claim an improvement before running the trials. Include invalid names, existing features, missing dependencies and conflicting architecture. Unit tests are not agent evaluations. No agent benchmark results yet.
