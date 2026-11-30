# Evaluation protocol v4

The smoke suite retains the eight v3 scenarios. The extended suite contains 50 distinct prompts (16 creation, 6 preservation, 13 rejection, 9 preview and 6 clarification). It includes the smoke cases and is not an independent held-out test set.

Run the manual main-branch OpenAI evaluation pilot. Select smoke or extended and 1 or 3 repetitions. Start with smoke, one repetition. Extended, three repetitions requests 450 agent trials; review provider budget before dispatching. No paid calls on pull requests.

For optional cost estimates, configure repository Actions variables EVAL_PRICE_MODEL (exact model snapshot), EVAL_INPUT_PRICE, EVAL_CACHED_INPUT_PRICE and EVAL_OUTPUT_PRICE (USD per million tokens). Missing prices or usage yield null, not zero. Record dated prices from the provider. Estimates exclude preflight, unreported failed requests and non-model costs; reconcile against the provider billing dashboard.

The manual workflow fails its quality gate when the MCP+skill arm has less than 90% task success, less than 90% creation success with static analysis, any failed negative task, unexpected filesystem modifications, incomplete/duplicate trials or detected infrastructure failure. Thresholds are engineering targets, not statistical significance tests.

The rubric remains structural with heuristic response checks. Flutter analysis does not prove runtime behavior, and the templates intentionally omit business logic. Do not execute model-generated code with credentials. Full semantic and functional validation, lockfile reproducibility, independent held-out cases, actual billing reconciliation and Supabase/Postgres integration are outstanding. Do not directly compare protocols as though their prompts and scoring were unchanged.
