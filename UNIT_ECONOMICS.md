# TokenDiet Unit Economics (`UNIT_ECONOMICS.md`)

> Draft stub grounded in verified TokenDiet provider costs (`data/pricing.json`, checked `2026-12-16`).

## Variable Cost per AI-Assisted Intake Request

- **Model**: `gemini-3.5-flash-lite` (`$0.30 / 1M` input tokens, `$2.50 / 1M` output tokens).
- **Typical request size**: ~`900` input tokens (system prompt + <=1,500-char user input) + ~`350` output tokens (max cap `1,024`).
- **Estimated API cost per intake**:
  - Input: `900 * $0.30 / 1,000,000 = $0.00027`
  - Output: `350 * $2.50 / 1,000,000 = $0.000875`
  - **Total**: ~`$0.00115` per extraction (~`1,700` extractions within the `$2.00/day` global cap).
- **Manual-only users**: `$0.00` LLM inference cost (100% client-side deterministic TypeScript).

## Fixed / Platform Costs (TODO: verify with active billing plans)

- Vercel Hosting: Hobby / Pro plan (`TODO`)
- Supabase (`reports` + `leads`): Free / Pro tier (`TODO`)
- Upstash Redis (rate limits + `$2/day` cap): Free / Pay-as-you-go (`TODO`)
- Resend (transactional report emails): Free / Pro tier (`TODO`)

## Revenue / Conversion Assumptions (TODO)

- Qualified Meterline funnel trigger: users with `>$1,000/month` identified savings.
- Target CAC / LTV and conversion rate from report -> Meterline call: `TODO`.
