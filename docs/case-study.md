# Case study: evaluation-driven AI developer tooling

## Problem and approach

The original VS Code extension created Flutter feature scaffolds. To make that capability available to coding agents, a separate TypeScript stdio MCP prototype exposes deterministic preview and creation operations. A project-specific skill gives agents guidance on when to use them. The project asks whether tool-assisted generation improves reliability and efficiency relative to ordinary filesystem tools.

## Engineering design

The server separates read-only planning from exclusive-write creation. It validates snake_case names, requires a configured project and a bloc prerequisite, refuses existing feature directories and rejects symlink directories. These controls reduce accidental writes in trusted local projects, but are not a hardened concurrent filesystem sandbox. The legacy VS Code generator remains separate.

The evaluation harness uses the same pinned model and fresh synthetic workspaces across three configurations: filesystem tools alone, filesystem tools plus MCP, and both plus the skill. It records task outcomes, token usage, latency, tool traces and agent responses. Static analysis is independent of agent claims. The manually triggered workflow enforces task and safety thresholds without making paid API calls on pull requests.

## Iteration and failure analysis

1. Early experiments used exact filenames, which favoured the deterministic generator. Later scoring accepted alternative architectural filenames and directory conventions.
2. The first skill instructed agents to plan and confirm, which sometimes caused them to stop without generating files. Tool traces motivated a shorter skill: authorised creation executes; preview requests remain read-only; ambiguous names require clarification.
3. Static analysis exposed undeclared imports in baseline-generated files. Dependency-aware generation mattered more than merely creating expected paths.
4. Repeated extended evaluations failed the strict negative-case gate. A punctuation-based clarification heuristic rejected valid polite requests. The rubric was corrected rather than weakening the safety threshold. Regression tests preserve the discovered failure mode. The fresh extended benchmark passed after this change.

## Results

The [verified 450-trial benchmark](benchmarks/v4-46638017294.md) used 50 prompts with three repetitions per arm. MCP + skill completed 150/150 tasks under the rubric, compared with 113/150 for baseline and 148/150 for MCP alone. All 48 MCP + skill creation tasks passed static analysis. Mean agent latency declined 63.0% and token consumption 55.7% against baseline. MCP alone used fewer tokens, so instructions have a measurable overhead as well as potential reliability benefits.

## Decisions and trade-offs

- Prefer deterministic operations for predictable, bounded tasks rather than unrestricted generated boilerplate.
- Keep read-only and write operations distinct; preserve existing files.
- Evaluate the evaluator: tests and archived results can reveal false negatives without paying for repeated model calls.
- Report static and behavioural success separately; do not equate a scaffold with completed business logic.
- Preserve failed experiments and the precise source commit rather than selecting only favourable outcomes.

## Limitations and next steps

The benchmark is synthetic, has repeated scenarios and minimal functionality, and uses heuristic response grading. No statistical significance, production deployment, universal accuracy or billed-cost savings is claimed. Dependency lockfiles, independent held-out tasks, functional testing and cost reconciliation remain worthwhile improvements. A database-aware prototype should be evaluated separately rather than counted as part of the Flutter experiment.
