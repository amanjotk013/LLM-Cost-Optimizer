# TokenDiet Metrics (`METRICS.md`)

> Draft stub defining product, reliability, and funnel metrics for TokenDiet.

## Core Product Funnel

1. **Intake Start Rate**: % of `/` visitors submitting plain-English intake or editing manual workload lines.
2. **Review-to-Report Rate**: % of extracted workloads confirmed on the Review screen (`mode === "review"` -> `"report"`).
3. **Estimated Field Edit Rate**: % of `"Estimated"` (`inferred`) fields modified by users prior to calculation (measures intake prompt accuracy).
4. **Snapshot Share Rate**: `POST /api/reports` & `/r/[id]` views per calculated report.

## Conversion & Efficiency Signals

- **High-Spend Meterline CTA Rate**: % of reports with `>$1,000/month` savings submitting work email.
- **Price-Drop Alert Signup Rate**: % of `<$50/month` `"efficient"` reports opting into `"Tell me when prices drop"`.

## Reliability & Cost Guardrails

- `/api/intake` timeout / retry / manual fallback rate.
- Daily AI intake spend vs. `$2.00` UTC daily cap (`UPSTASH_REDIS_REST_URL`).
- Honeypot-filtered bot submission count on `POST /api/leads`.
- Resend email delivery success vs. fallback link-copy rate.
