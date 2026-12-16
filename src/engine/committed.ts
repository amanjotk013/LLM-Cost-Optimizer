import { toCents } from "./baseline";
import { NormalizedWorkloadInput } from "./types";

export const COMMITTED_CAPACITY_DISCOUNT = 0.2;

export interface CommittedOutcome {
  afterCents: number;
  details: string;
}

export function computeCommittedLever(
  input: NormalizedWorkloadInput,
  afterBatchCents: number,
): CommittedOutcome {
  if (!input.committedEligible || afterBatchCents <= 0) {
    return {
      afterCents: afterBatchCents,
      details: input.committedEligible
        ? "Zero remaining spend; committed capacity not applicable."
        : "Committed capacity discount disabled for this workload.",
    };
  }

  const afterCents = Math.min(
    afterBatchCents,
    toCents((afterBatchCents / 100) * (1 - COMMITTED_CAPACITY_DISCOUNT)),
  );

  return {
    afterCents,
    details: "Applied flat 20% committed capacity discount on remaining spend (applied last).",
  };
}
