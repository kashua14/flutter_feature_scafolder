---
name: flutter-scaffold
description: Plan and create a new Flutter Clean Architecture feature using the local scaffolding tools.
---

Use when asked to create a new feature, not when modifying existing features. Confirm the intended snake_case name and target project. Call plan_feature before scaffold_feature. Check the plan against the user's architecture requirements. If incompatible, explain rather than forcing the template. Never delete or overwrite an existing feature. After generation, inspect the returned files and run flutter analyze using ordinary development tools. Report errors honestly; generation is not proof of compilation. Do not claim tests were run unless they actually ran.

For an explicitly named feature, never invent a substitute name. Check existing files first; report conflicts without changes. A plan is not execution: if the plan is valid and the user explicitly requested creation, call scaffold_feature in the same task, then verify the returned files. If analysis tools are unavailable, report that limitation without blocking otherwise authorised creation.
