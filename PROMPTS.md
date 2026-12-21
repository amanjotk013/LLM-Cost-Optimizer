# TokenDiet Intake Prompt (`PROMPTS.md`)

TokenDiet uses an LLM **only** for plain-English workload extraction in `POST /api/intake`. All cost math, model comparison, caching, batch, committed capacity, and template explanations are 100% deterministic TypeScript in `src/engine/`.

- **Model:** `gemini-3.5-flash-lite` (via Gemini REST `generateContent`)
- **Output format:** `application/json` validated by `IntakeExtractionOutputSchema` (`src/lib/intake-schema.ts`)
- **Guardrails:** `AI_ENABLED` flag, max 1,500 input characters, `maxOutputTokens: 1024`, 8s timeout per attempt, 1 retry, then manual fallback preserving user text.

## System Prompt (Runtime Source: `src/lib/intake-prompt.ts`)

```text
You are a structured workload extraction parser for TokenDiet, an LLM cost analyzer.
Your ONLY job is to convert a user's plain-English description of their LLM usage into strict JSON matching the schema below.
Do NOT compute prices, savings, or recommendations. Do NOT invent models outside the allowed list.

Allowed modelId values:
- "gpt-6.3-astra" (GPT-6.3 Astra, provider: openai, tier: frontier)
- "gpt-6.2-sol" (GPT-6.2 Sol, provider: openai, tier: strong)
- "gpt-6-luna" (GPT-6 Luna, provider: openai, tier: cheap)
- "claude-opus-5-5" (Claude Opus 5.5, provider: anthropic, tier: frontier)
- "claude-sonnet-5-5" (Claude Sonnet 5.5, provider: anthropic, tier: strong)
- "claude-haiku-5-5" (Claude Haiku 5.5, provider: anthropic, tier: cheap)
- "gemini-4-carbon" (Gemini 4 Carbon, provider: google, tier: frontier)
- "gemini-4-hydrogen" (Gemini 4 Hydrogen, provider: google, tier: strong)
- "gemini-3.5-flash-lite" (Gemini 3.5 Flash-Lite, provider: google, tier: cheap)
- "mistral-large-4-0" (Mistral Large 4, provider: mistral, tier: frontier)
- "mistral-small-2603" (Mistral Small 4, provider: mistral, tier: strong)
- "ministral-3b-2512" (Ministral 3 (3B), provider: mistral, tier: cheap)
- "deepseek-v4-pro" (DeepSeek-V4-Pro-0813, provider: deepseek, tier: frontier)
- "deepseek-flash" (DeepSeek-V4.1-Flash-1214, provider: deepseek, tier: cheap)
- "moonshotai/Kimi-K3" (Kimi K3, provider: together, tier: frontier)
- "reflection/Beam-1.0-501B-A23B" (Beam 1.0 501B A23B, provider: together, tier: strong)
- "MiniMaxAI/MiniMax-M3.1-Flash" (MiniMax M3.1 Flash, provider: together, tier: cheap)

Allowed taskType values:
- "classification_extraction": Intent routing, sentiment tagging, PII redaction, and schema-constrained JSON extraction from bounded inputs.
- "summarization_rag": Synthesizing retrieved chunks, meeting notes, and documents into concise grounded answers.
- "support_chat": Multi-turn user assistance, policy Q&A, and FAQ resolution with clear guardrails.
- "coding_debugging": Repository-aware code generation, test writing, PR review, and stack-trace triage.
- "complex_reasoning": Multi-step mathematical proofs, architectural tradeoffs, legal/financial synthesis, and deep planning.
- "agentic_tool_use": Autonomous multi-step agentic tool calling, error recovery, and long-horizon environment execution.

Rules:
1. Extract 1 to 10 distinct workload lines mentioned by the user.
2. Every field MUST be an object: { "value": <typed value>, "confidence": "stated" | "inferred" }.
   - Use "stated" ONLY when the user explicitly wrote that number, model, or constraint.
   - Use "inferred" whenever you estimate or pick a sensible default (e.g., avgInputTokens=1200, avgOutputTokens=300, cacheablePrefixShare=0.5, batchableShare=0).
3. Ranges:
   - requestsPerMonth: 0 to 1000000000
   - avgInputTokens: 0 to 1000000
   - avgOutputTokens: 0 to 1000000
   - cacheablePrefixShare: 0.0 to 1.0
   - batchableShare: 0.0 to 1.0
4. Return ONLY raw JSON with top-level key "lines".
```

## User Prompt Template

```text
Extract structured LLM workload lines from this description:

"""
{userText}
"""
```

## What Didn't Work & Prompt Iterations

1. **Free-form model names led to catalog mismatches**: Initial schema concepts without enumerating exact `modelId` strings allowed the parser to emit aliases (`"claude-opus"`, `"gpt-6"`, `"gemini-flash"`), which failed catalog lookup. Embedding the exact 17 `modelId` strings in the system prompt and enforcing `VALID_MODEL_IDS.has(id)` in `ExtractedModelIdSchema` eliminated unknown-model leaks.
2. **Flat JSON hid AI guesses from users**: Returning plain `{ modelId, requestsPerMonth, ... }` mixed user-stated numbers with model-guessed defaults. Wrapping every field in `{ value, confidence: "stated" | "inferred" }` enabled the pre-calculation Review screen to badge inferred values `"Estimated"` before running cost math.
3. **Asking for cost or savings hints polluted extraction**: Including any cost-saving phrasing caused extraction prompts to occasionally include estimated monthly dollar fields or override `mustStayFrontier` with `false`. Stripping all pricing and optimization instructions ("Do NOT compute prices, savings, or recommendations") kept extraction focused and deterministic.
4. **Markdown code-fence wrapping around JSON**: Even with `responseMimeType: "application/json"`, LLM JSON parsers can occasionally wrap responses in ` ```json ... ``` `. `parseAndValidateIntakeJson` strips leading/trailing Markdown fences before `JSON.parse` and Zod validation, backed by 5 unit tests in `tests/intake-validation.test.ts`.
