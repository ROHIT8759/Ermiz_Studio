# Offline planned-file context retrieval

`npm run eval:offline` evaluates lexical retrieval used by `genCodeAi` in `app/api/gen/route.ts`. For each generated target file, `retrievePlanContext` ranks other planned files using token overlap from target path/responsibility and candidate path/description, then respects a character budget. The selected paths and descriptions are inserted into that file's generation prompt.

The deterministic benchmark has six project scenarios, 60 candidate files, and 12 hand-labeled relevant-context judgments. Recall@3 is compared with the first-three-in-plan baseline. The report also includes p95 local retrieval latency and selected versus whole-plan description characters. An API route unit test verifies the retrieved descriptions reach the actual generation prompt. No model or external API is called by these tests.

The labels are small, manually authored examples, and the lexical ranker does not understand code semantics. Benchmark results are not evidence of production quality or model output quality. Character counts are a prompt-size proxy, not tokenizer counts or monetary costs; latency is local and machine-dependent. No inference cost is estimated.
