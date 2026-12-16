# TokenDiet Pricing Sources

> Auto-generated from `data/models.json` and `data/pricing.json` via `scripts/generate-pricing-sources.mjs`.
> Last verified on: **2026-12-16** | Currency: **USD** (per_1m_tokens)

## Official Provider Pricing Pages

| Provider      | Type               | Official Pricing URL                                     | Checked On |
| :------------ | :----------------- | :------------------------------------------------------- | :--------- |
| OpenAI        | proprietary        | https://developers.openai.com/api/docs/pricing           | 2026-12-16 |
| Anthropic     | proprietary        | https://platform.claude.com/docs/en/about-claude/pricing | 2026-12-16 |
| Google Gemini | proprietary        | https://ai.google.dev/gemini-api/docs/pricing            | 2026-12-16 |
| Mistral AI    | proprietary        | https://docs.mistral.ai/inference/pricing                | 2026-12-16 |
| DeepSeek      | proprietary        | https://api-docs.deepseek.com/quick_start/pricing/       | 2026-12-16 |
| Together AI   | hosted_open_weight | https://www.together.ai/pricing                          | 2026-12-16 |

## Verified Model Pricing (Per 1M Tokens)

| Provider      | Model                                                | Tier     | Input | Output | Cache Write | Cache Read | Cache TTL | Batch Discount | Checked On | Source                                                                      |
| :------------ | :--------------------------------------------------- | :------- | ----: | -----: | ----------: | ---------: | --------: | -------------: | :--------- | :-------------------------------------------------------------------------- |
| OpenAI        | `gpt-6.3-astra` (GPT-6.3 Astra)                      | flagship |    $8 |    $40 |         $10 |       $0.4 |    30 min |            50% | 2026-12-16 | [link](https://developers.openai.com/api/docs/pricing)                      |
| OpenAI        | `gpt-6.2-sol` (GPT-6.2 Sol)                          | mid      |    $2 |    $10 |        $2.5 |       $0.1 |    30 min |            50% | 2026-12-16 | [link](https://developers.openai.com/api/docs/pricing)                      |
| OpenAI        | `gpt-6-luna` (GPT-6 Luna)                            | smallest |  $0.1 |   $0.5 |      $0.125 |      $0.01 |    30 min |            50% | 2026-12-16 | [link](https://developers.openai.com/api/docs/pricing)                      |
| Anthropic     | `claude-opus-5-5` (Claude Opus 5.5)                  | flagship |    $4 |    $20 |          $5 |       $0.2 |     5 min |            50% | 2026-12-16 | [link](https://platform.claude.com/docs/en/about-claude/pricing)            |
| Anthropic     | `claude-sonnet-5-5` (Claude Sonnet 5.5)              | mid      |    $2 |    $10 |        $2.5 |       $0.1 |     5 min |            50% | 2026-12-16 | [link](https://platform.claude.com/docs/en/about-claude/pricing)            |
| Anthropic     | `claude-haiku-5-5` (Claude Haiku 5.5)                | smallest |  $0.1 |   $0.5 |      $0.125 |      $0.01 |     5 min |            50% | 2026-12-16 | [link](https://platform.claude.com/docs/en/about-claude/pricing)            |
| Google Gemini | `gemini-4-carbon` (Gemini 4 Carbon)                  | flagship |    $4 |    $20 |          $0 |       $0.2 |         — |            50% | 2026-12-16 | [link](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon)       |
| Google Gemini | `gemini-4-hydrogen` (Gemini 4 Hydrogen)              | mid      |  $1.5 |   $7.5 |          $0 |     $0.075 |         — |            50% | 2026-12-16 | [link](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen)     |
| Google Gemini | `gemini-3.5-flash-lite` (Gemini 3.5 Flash-Lite)      | smallest |  $0.3 |   $2.5 |          $0 |      $0.03 |         — |            50% | 2026-12-16 | [link](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite) |
| Mistral AI    | `mistral-large-4-0` (Mistral Large 4)                | flagship |  $0.7 |   $2.1 |          $0 |      $0.07 |         — |            50% | 2026-12-16 | [link](https://docs.mistral.ai/inference/pricing)                           |
| Mistral AI    | `mistral-small-2603` (Mistral Small 4)               | mid      | $0.15 |   $0.6 |           — |          — |         — |            50% | 2026-12-16 | [link](https://docs.mistral.ai/inference/pricing)                           |
| Mistral AI    | `ministral-3b-2512` (Ministral 3 (3B))               | smallest |  $0.1 |   $0.1 |           — |          — |         — |            50% | 2026-12-16 | [link](https://docs.mistral.ai/inference/pricing)                           |
| DeepSeek      | `deepseek-v4-pro` (DeepSeek-V4-Pro-0813)             | flagship | $1.32 |  $3.96 |          $0 |     $0.044 |         — |              — | 2026-12-16 | [link](https://api-docs.deepseek.com/quick_start/pricing/)                  |
| DeepSeek      | `deepseek-flash` (DeepSeek-V4.1-Flash-1214)          | mid      |  $0.3 |   $1.2 |          $0 |     $0.006 |         — |              — | 2026-12-16 | [link](https://api-docs.deepseek.com/quick_start/pricing/)                  |
| Together AI   | `moonshotai/Kimi-K3` (Kimi K3)                       | flagship |    $3 |    $15 |          $0 |       $0.3 |    60 min |             0% | 2026-12-16 | [link](https://www.together.ai/pricing)                                     |
| Together AI   | `reflection/Beam-1.0-501B-A23B` (Beam 1.0 501B A23B) | mid      |  $0.4 |   $1.2 |          $0 |      $0.04 |    60 min |             0% | 2026-12-16 | [link](https://www.together.ai/pricing)                                     |
| Together AI   | `MiniMaxAI/MiniMax-M3.1-Flash` (MiniMax M3.1 Flash)  | smallest | $0.15 |   $0.6 |          $0 |     $0.015 |    60 min |             0% | 2026-12-16 | [link](https://www.together.ai/pricing)                                     |

## Model & Pricing Notes

- **`gpt-6.3-astra`**: Short-context rates apply up to 272,000 input tokens; long-context (>272K) billed at 2x input / 1.5x output across the entire request. Flex not supported. 30m write ($10.00) shown as default cache_write_per_1m; 12h write is $20.00/1M. Batch table shows $4.00/$20.00/$0.20 (50% off Standard), though prose does not state a % figure. Long context (>272K) is 2x input / 1.5x output.
- **`gpt-6.2-sol`**: Mid-tier GPT-6 model. Flex not supported; Batch API rates are 50% below Standard. 30m write ($2.50) shown as default cache_write_per_1m; 12h write is $5.00/1M. Batch table shows $1.00/$5.00/$0.05 (50% off Standard).
- **`gpt-6-luna`**: Smallest GPT-6 tier model; supports both Batch and Flex. 30m write ($0.125) shown as default cache_write_per_1m; 12h write is $0.25/1M. Batch table shows $0.05/$0.25/$0.005 (50% off Standard).
- **`claude-opus-5-5`**: Flagship Claude 5.5 model. Note: Claude Fable 5.2 is also offered at $8/$40 per MTok above Opus 5.5. 5-minute cache write ($5.00, 1.25x) and 5m TTL used as default; 1-hour cache write is $8.00/1M (2x). Batch API gives 50% off input, output, and cache tokens.
- **`claude-sonnet-5-5`**: Mid-tier Claude 5.5 model with 5m and 1h prompt caching and 50% Batch API discount. 5-minute cache write ($2.50, 1.25x) and 5m TTL used as default; 1-hour cache write is $4.00/1M (2x). Batch API gives 50% off.
- **`claude-haiku-5-5`**: Smallest Claude 5.5 model. Standard pricing listed for prompts <=100K tokens ($0.50/$2.50 above 100K tokens). Rates for prompts <=100,000 tokens; >100K prompts are $0.50 input / $2.50 output / $0.625 5m write / $0.05 read. 1-hour cache write <=100K is $0.20/1M.
- **`gemini-4-carbon`**: Verified via official gemini-api-docs MCP pricing.md (ai.google.dev redirected to accounts.google.com in browser). Implicit caching only; post-Nov 30, 2026 rates shown. Implicit caching only (no cache write surcharge as of 2026-12-16). TODO: Official caching.md does not publish a fixed implicit cache TTL in minutes.
- **`gemini-4-hydrogen`**: Verified via official gemini-api-docs MCP pricing.md. Implicit caching only. Implicit caching only (no cache write surcharge as of 2026-12-16). TODO: Official caching.md does not publish a fixed implicit cache TTL in minutes.
- **`gemini-3.5-flash-lite`**: Verified via official gemini-api-docs MCP pricing.md. Supports explicit context caching ($1.00/1M tokens/hour storage). Explicit caching storage is $1.00 / 1M tokens / hour (no per-write surcharge). TODO: Default explicit cache TTL not verified in official caching docs.
- **`mistral-large-4-0`**: Flagship Mistral model with explicit cached input price ($0.07/1M) and 50% Batch discount. No separate cache write fee stated on Mistral prompt-caching docs. TODO: Cache TTL is not stated on Mistral pricing or prompt-caching docs. Batch discount 50% verified on docs.mistral.ai/inference/batch-processing.
- **`mistral-small-2603`**: TODO: Cached input shows '-' on docs.mistral.ai/inference/pricing while prompt-caching docs say 10% unless specified; treated as caching unavailable until verified. TODO: Cached input column shows '-' on docs.mistral.ai/inference/pricing; cache_read_per_1m and cache_ttl_minutes left null until verified.
- **`ministral-3b-2512`**: Smallest Ministral 3 edge model. TODO: Cached input shows '-' on pricing table; treated as caching unavailable until verified. TODO: Cached input column shows '-' on docs.mistral.ai/inference/pricing; cache_read_per_1m and cache_ttl_minutes left null until verified.
- **`deepseek-v4-pro`**: DeepSeek only lists 2 models on its official pricing page (no 3rd tier exists). Peak rates used as baseline; off-peak (outside 01:00-04:00 & 06:00-10:00 UTC Mon-Fri) is 50% lower. Peak rates shown (off-peak is 50% lower: $0.66/$1.98/$0.022). Disk KV cache has no separate write surcharge. TODO: Exact cache TTL ('a few hours to a few days') and Batch discount (not offered) could not be verified.
- **`deepseek-flash`**: Also serves as DeepSeek's smallest model. TODO: No 3rd model tier or Batch API exists on api-docs.deepseek.com/quick_start/pricing/. Peak rates used as baseline; off-peak is 50% lower. Peak rates shown (off-peak is 50% lower: $0.15/$0.60/$0.003). Disk KV cache has no separate write surcharge. TODO: Exact cache TTL ('a few hours to a few days') and Batch discount (not offered) could not be verified.
- **`moonshotai/Kimi-K3`**: Hosted open-weight flagship on Together AI serverless. Batch API for text models runs at standard rates (0% discount). Cache write has no charge and TTL is 'about an hour' best-effort per docs.together.ai/docs/inference/chat/prompt-caching. Batch API runs text models at standard rates (0% discount) per docs.together.ai/docs/inference/batch/overview.
- **`reflection/Beam-1.0-501B-A23B`**: Hosted open-weight mid-tier model on Together AI serverless. No batch discount for text models. Cache write has no charge; ~1 hour best-effort TTL. Text models have 0% batch discount on Together AI.
- **`MiniMaxAI/MiniMax-M3.1-Flash`**: Hosted open-weight budget model on Together AI serverless with prompt caching support. Cache write has no charge; ~1 hour best-effort TTL. Text models have 0% batch discount on Together AI.

## Unverified Fields & TODOs

- **[models / deepseek] `smallest_model`**: Official DeepSeek pricing page (https://api-docs.deepseek.com/quick_start/pricing/) only lists two models: deepseek-v4-pro and deepseek-flash. No third tier exists.
- **[models / google] `browser_access_to_ai_google_dev`**: Navigating to https://ai.google.dev/gemini-api/docs/pricing in browser redirected to accounts.google.com (auth-gated). Verified instead via the official gemini-api-docs MCP pricing.md and caching.md.
- **[models / openai] `context_windows`**: Exact context_window token limits were not printed on https://developers.openai.com/api/docs/pricing (pricing page notes >272K input long-context threshold only).
- **[models / anthropic] `context_windows_for_opus_sonnet_haiku_5_5`**: Pricing page https://platform.claude.com/docs/en/about-claude/pricing lists Haiku 100K prompt threshold but does not display full context_window numbers for all 5.5 models.
- **[models / mistral] `ministral_3_3b_context_window`**: Not listed on https://docs.mistral.ai/inference/pricing.
- **[models / together] `context_windows`**: Context window sizes were not shown in the pricing table at https://www.together.ai/pricing.
- **[pricing / openai] `batch_discount_prose`**: Batch table values on https://developers.openai.com/api/docs/pricing are exactly 50% of Standard rates, though prose only explicitly states 30%/40% background discounts and not a prose '50%' label.
- **[pricing / google] `cache_ttl_minutes`**: Implicit caching TTL for Gemini 4 models is not published as a fixed minute duration in official caching.md; Gemini 3.5 Flash-Lite explicit cache TTL is caller-specified without a verified default in the read docs.
- **[pricing / mistral] `cache_ttl_minutes_and_small_cached_input`**: Mistral pricing and prompt-caching docs do not state a cache TTL. Mistral Small 4 and Ministral 3 (3B) display '-' in the Cached input column on https://docs.mistral.ai/inference/pricing.
- **[pricing / deepseek] `cache_ttl_minutes_and_batch_discount`**: DeepSeek KV cache docs state 'usually within a few hours to a few days' without a fixed TTL, and no Batch API or batch discount is listed on https://api-docs.deepseek.com/quick_start/pricing/.
