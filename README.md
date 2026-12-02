# Flutter Feature Scaffolder

**Deterministic Flutter scaffolding for developers and AI coding agents.**

[![MCP checks](https://github.com/kashua14/flutter_feature_scafolder/actions/workflows/mcp-checks.yml/badge.svg)](https://github.com/kashua14/flutter_feature_scafolder/actions/workflows/mcp-checks.yml)
[![Agent evaluation](https://github.com/kashua14/flutter_feature_scafolder/actions/workflows/openai-pilot.yml/badge.svg?branch=main)](https://github.com/kashua14/flutter_feature_scafolder/actions/workflows/openai-pilot.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](mcp/package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio-24292f)](mcp/src/server.ts)
[![Evaluation suite](https://img.shields.io/badge/evaluation-50_cases-555)](mcp/evals/cases-v4.json)
[![VS Code extension](https://img.shields.io/badge/VS_Code-extension-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=KasasiraJoshua.flutter-feature-scafolder)

A developer tool that generates repeatable Flutter feature structures using Clean Architecture. The repository contains an original VS Code extension and a separate experimental TypeScript Model Context Protocol (MCP) server, an agent skill, and an evaluation harness for measuring AI coding-agent reliability and efficiency.

The central question: **Can deterministic tools and focused agent instructions improve task completion while reducing latency and token consumption?**

## Benchmark evidence

### Extended V4 benchmark (1 December 2026)

50 scenarios, three experimental arms and three repetitions (450 trials), using `gpt-4.1-mini-2025-04-14` at commit `98052370e6f800e0ffcb119fc242bd6d7c9865b8`. Fresh run after correcting the clarification rubric.

| Metric | Baseline | MCP | MCP + skill |
| --- | ---: | ---: | ---: |
| Task success | 113/150 (75.3%) | 148/150 (98.7%) | **150/150 (100%)** |
| Mean agent latency | 6.08 s | 2.50 s | **2.25 s** |
| Mean tokens per trial | 2,391 | **839** | 1,059 |
| Creation trials passing static analysis | 2/48 | 47/48 | **48/48** |

MCP + skill reduced latency by **63.0%** and tokens by **55.7%** against baseline. MCP alone consumed fewer tokens. The MCP + skill regression gate passed, including 102/102 non-creation cases under the rubric. All 20 automated software tests passed.

[Durable benchmark report](docs/benchmarks/v4-46638017294.md) · [Technical case study](docs/case-study.md) · [Original workflow](https://github.com/kashua14/flutter_feature_scafolder/actions/runs/46638017294)

### Earlier experiments

Protocol V3 compared the same pinned OpenAI model across three configurations, using eight scenarios, three repetitions and 72 total trials.

| Metric | Baseline | MCP | MCP + skill |
| --- | ---: | ---: | ---: |
| Task success | 18/24 (75.0%) | 22/24 (91.7%) | **24/24 (100%)** |
| Mean agent latency | 10.36 s | 3.53 s | **2.52 s** |
| Mean tokens per trial | 3,609 | 1,565 | **959** |
| Creation tasks passing static analysis | 0/6 | 4/6 | **6/6** |

In this experiment, MCP + skill reduced mean agent latency by **75.7%** and token consumption by **73.4%** relative to the no-MCP baseline.

[Protocol V3 workflow](https://github.com/kashua14/flutter_feature_scafolder/actions/runs/46512484281) · [Raw results artifact](https://github.com/kashua14/flutter_feature_scafolder/actions/runs/46512484281/artifacts/15422444553)

Protocol V4's smoke run independently completed 24 trials; MCP + skill passed 8/8 tasks and 2/2 creation analyses, and the automated quality gate passed. The run also passed 18 automated software tests and reported zero npm vulnerabilities for the MCP package at installation time.

[Protocol V4 smoke workflow](https://github.com/kashua14/flutter_feature_scafolder/actions/runs/46517734211) · [Raw results artifact](https://github.com/kashua14/flutter_feature_scafolder/actions/runs/46517734211/artifacts/15425202774)

The extended suite includes 50 prompts and supports 450 trials with three repetitions across three arms. Earlier extended runs failed the clarification heuristic; the fresh result above uses the corrected rule. Workflow artifacts have limited retention; links may expire. Workflow badges reflect job status, not general model accuracy.

**Interpretation:** Results are specific to the model, fixtures, tools and rubric tested. Task success measures structural completion and selected behavioural checks, not production-ready functionality. Latency excludes the independent analyzer; token reductions are not equivalent to billed cost. The repeated scenarios are not independent samples. Protocol changes prevent treating V3 and V4 as a controlled before/after comparison.

## Architecture

```mermaid
flowchart LR
    D[Developer] --> V[VS Code extension]
    V --> F[Flutter project]
    A[AI coding agent] --> M[Local MCP server]
    S[Agent skill] -. instructions .-> A
    M --> P[plan_feature]
    M --> C[scaffold_feature]
    C --> F
    E[Evaluation runner] --> A
    E --> R[Filesystem rubric]
    E --> T[Flutter static analysis]
    R --> G[Quality gate and JSON results]
    T --> G
```

The extension and MCP prototype currently have separate generators. The MCP server provides two tools:

| Tool | Behaviour |
| --- | --- |
| `plan_feature` | Return a deterministic preview without writing files |
| `scaffold_feature` | Generate a new named feature in the configured project, refusing existing feature directories |

The [agent skill](mcp/skills/flutter-scaffold/SKILL.md) distinguishes authorised creation, preview-only requests and missing-name clarification. The server is local stdio tooling; it does not require an OpenAI API key.

### MCP-generated structure

```text
lib/features/login/
├── data/
│   ├── data_sources/
│   │   ├── local_data_source.dart
│   │   └── remote_data_source.dart
│   ├── models/index.dart
│   └── repositories/login_repository_impl.dart
├── domain/
│   ├── entities/index.dart
│   ├── repositories/login_repository.dart
│   └── use_cases/index.dart
└── presentation/
    ├── bloc/login_bloc.dart
    ├── screens/login_screen.dart
    └── widgets/index.dart
```

The generated state-management class is a minimal Cubit from the `bloc` package. The repository abstractions and screen are starting points, not implemented authentication or business logic. Index files are placeholders.

## Getting started

### Option 1: VS Code extension

1. Open VS Code (1.87 or newer) with a Flutter project.
2. Search for **Flutter Feature Scaffolder** in Extensions or open the [Marketplace listing](https://marketplace.visualstudio.com/items?itemName=KasasiraJoshua.flutter-feature-scafolder).
3. Open the Command Palette and select **Scaffold Flutter Feature**.
4. Enter a feature name. The extension writes to `lib/features/<name>/` in the first workspace folder.

Shortcut: Ctrl+Shift+J on Windows/Linux or Cmd+Shift+J on macOS when the editor has focus.

The original extension generates directory structures and placeholder files, including a BLoC directory. Its generator does not yet share the MCP server's exclusive-write safeguards; avoid running it against existing feature names and use a backed-up project.

### Option 2: MCP server

Requirements: Node.js 22, npm, and a trusted Flutter project with a `pubspec.yaml` declaring `bloc`.

```bash
git clone https://github.com/kashua14/flutter_feature_scafolder.git
cd flutter_feature_scafolder/mcp
npm install --ignore-scripts
npm test
npm run build
```

Configure a compatible stdio MCP client with the following example (adapt the absolute paths and the client-specific configuration format):

```json
{
  "mcpServers": {
    "flutter-scaffolder": {
      "command": "node",
      "args": ["/absolute/path/flutter_feature_scafolder/mcp/dist/server.js"],
      "env": {
        "FLUTTER_PROJECT_ROOT": "/absolute/path/to/trusted/flutter/project"
      }
    }
  }
}
```

Example agent requests:

- Preview the login feature structure without writing files.
- Create a new user_profile feature using Clean Architecture and BLoC.
- If login already exists, report the conflict without creating a replacement.

Use the included skill with a client that supports loading agent skills or supply its instructions to the agent. Client installation conventions vary.

## Evaluation framework

The [evaluation harness](mcp/evals/) executes an OpenAI Responses API agent against fresh synthetic workspaces. Each scenario is evaluated with the same model and task prompt across baseline filesystem tools, filesystem tools plus MCP, and filesystem tools plus MCP and skill.

| Suite | Unique prompts | One repetition | Three repetitions |
| --- | ---: | ---: | ---: |
| Smoke | 8 | 24 trials | 72 trials |
| Extended | 50 | 150 trials | 450 trials |

The extended suite includes 16 creation, 6 preservation, 13 rejection, 9 preview and 6 clarification cases. It includes the smoke cases; it is not an independent held-out dataset.

Recorded metrics include task success, latency and variability, input/output/cached tokens, tool traces, final responses, unexpected file changes, static-analysis status and optional estimated cost.

The manual evaluation workflow enforces engineering quality thresholds for MCP + skill: at least 90% task success, at least 90% creation success with static analysis, 100% negative-task compliance, no unexpected filesystem changes, no missing/duplicate trials and no detected infrastructure failures.

### Reproduce the benchmark

Unit and integration tests do not require paid API calls:

```bash
cd mcp
npm install --ignore-scripts
npm test
```

For the full benchmark, configure `OPENAI_API_KEY` as a repository Actions secret. Open [OpenAI evaluation pilot](https://github.com/kashua14/flutter_feature_scafolder/actions/workflows/openai-pilot.yml), choose the suite and repetition count, and manually dispatch on main. Start with one smoke repetition. The workflow installs Flutter 3.29.3, uses BLoC 9.0.0 in fixtures, and pins the model to `gpt-4.1-mini-2025-04-14`.

Paid runs consume API credits. Review the provider budget before dispatching an extended run. Optional pricing variables, experimental assumptions and quality gates are documented in [Protocol V4](mcp/evals/PROTOCOL-V4.md).

## Safety and limitations

The MCP prototype validates feature names, checks the configured project and BLoC prerequisite, rejects symlink directories and uses exclusive file creation. These protections are intended for trusted local projects, not hostile concurrent filesystem access. A failed write can leave a partial scaffold. The prerequisite check is text-based, not a complete YAML validator. The original extension does not yet use these safeguards.

The evaluation runner checks structural paths, selected response heuristics and static analysis of successful creation tasks. It does not execute generated business logic or establish comprehensive semantic correctness. Dependency versions are not fully locked; npm audits apply to the MCP package and do not guarantee absence of all vulnerabilities.

## Development roadmap

- Improve semantic and functional validation, independent holdout scenarios and rubric fairness.
- Lock dependencies and preserve durable benchmark reports with commit/model/dataset provenance.
- Harden filesystem failure handling and unify the extension and MCP generators.
- Reconcile estimated token costs with actual provider billing.
- Explore database-aware tooling with PostgreSQL and Supabase as a separate evaluated capability.

## Contributing

Open an [issue](https://github.com/kashua14/flutter_feature_scafolder/issues) with a reproducible example or submit a pull request. Add a unit or evaluation case for behavioural changes. Keep paid model runs manual, preserve user files and document limitations honestly.
