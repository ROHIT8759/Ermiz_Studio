# Evaluating context retrieval for code generation

The code generation endpoint checks model-proposed paths and descriptions before dispatching per-file calls. It keeps the list of planned paths for import consistency, then selects up to three other files to describe in detail within a 1,500-character budget. The lexical ranker compares distinct tokens in names and responsibilities, with extra weight on path matches. Inverse document frequency reduces the influence of common words. It runs without a model, external search service or embedding index.

## Reproduce

Install the development dependencies with Node 22 or 24, generate the Prisma client with `npm run prisma:generate`, then run:

- `npm run eval:offline` for the fixture benchmark and input validation tests
- `npx vitest run tests/unit/api-gen.test.ts` for mocked provider requests, including checks that the selected context reaches the prompt and ambiguous plans stop before code generation
- `npx vitest run tests/unit` for the unit suite

## Results

The [fixture set](../tests/fixtures/plan-retrieval.ts) has six synthetic projects with ten distinct files each. Every file takes one turn as the target. The last field in each fixture names one reference dependency and is stripped before ranking. A hit means the reference path appears among the first three results. The baseline takes the first three other paths in the original plan order. The test also checks that reversing the input order leaves the ranked selection unchanged.

| Method | Hits out of 60 | Hit rate at 3 |
| --- | ---: | ---: |
| First three other files | 23 | 38.3% |
| Same ranker with filenames alone | 34 | 56.7% |
| Ranked path and description overlap | 55 | 91.7% |

Five misses were check-in, appointment reminders, seat holds, seat maps and notification webhooks. Related files that use different vocabulary can score poorly. The fixture labels were authored for this project and are not an independent evaluation of model quality. A file may have more than one useful dependency.

The benchmark reports p95 local lookup time over 1,200 calls. A local Node 24 run measured 0.038 ms. The chosen descriptions used 6,088 characters overall versus 24,579 for including every other description. The previous implementation listed paths alone, so this comparison does not imply cost savings over that version. No provider calls are made by the benchmark. Token costs, inference latency and generated code correctness require separate model evaluations.

## Separate source-tree stress test

The [repository test](../tests/unit/repository-retrieval.test.ts) extracts direct internal imports with the TypeScript parser. It uses import edges solely as reference labels. The ranker receives filenames with blank descriptions. It considers 77 candidates per target, well beyond the normal generation plan limit. There are 78 files, 60 targets with at least one local import and 138 distinct dependency edges.

| Method | Targets with a direct dependency in the first three results |
| --- | ---: |
| Alphabetical first three | 0 of 60 |
| Uniform random triple, mathematical expectation | 5.06 of 60 |
| Original token overlap | 7 of 60 |
| Frequency-weighted overlap | 8 of 60 |

One target had no overlapping terms. Filename-only predictions are weak when the candidate set is large. The ranking weights were revised after inspecting this stress test. The second result is exploratory, not a blind generalization estimate. The paired synthetic comparison above keeps the same candidates when removing descriptions. It provides a more direct check of the value of descriptions. Neither test evaluates generated code correctness.

## Optional usage estimates on generated ZIP responses

The route sums input and output tokens across completed provider calls, including Gemini thinking tokens where reported. It omits token totals when any response lacks complete metadata. Configure both GEMINI_INPUT_USD_PER_MILLION and GEMINI_OUTPUT_USD_PER_MILLION for the selected model. For the optional fallback, use GROQ_INPUT_USD_PER_MILLION and GROQ_OUTPUT_USD_PER_MILLION. All four variables are optional and server-side.

X-AI-Input-Tokens and X-AI-Output-Tokens report complete totals. X-AI-Estimated-USD appears only if every participating provider also has valid rates. Estimates use flat per-million rates and omit discounts, cached-input pricing, additional fees and failed attempts. Check actual bills with the provider. Unit tests use fixture usage and example rates. No paid model calls were made to produce the evaluation.
