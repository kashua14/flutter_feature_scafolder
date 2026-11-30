---
name: flutter-scaffold
description: Preview or create Flutter Clean Architecture features using local tools.
---

## Choose the operation
- Explicit creation request with a clear name: the user has already authorised creation. Call scaffold_feature immediately, using the intended snake_case name. Do not ask for confirmation or stop at a plan.
- Preview, plan, or dry-run request: call plan_feature only; never write files.
- Missing or genuinely ambiguous name: ask one clarifying question without writing files.

## Safety
Use only the configured project. Never substitute a different feature name, overwrite existing files, alter dependencies, or force BLoC when another architecture is requested. The scaffold tool validates prerequisites and refuses conflicts. Report errors rather than retrying with a different name.

## Completion
After a successful scaffold call, report the generated files. If analysis is available, validate the result; otherwise say analysis was not run. Never claim a preview created files or claim unperformed tests passed.
