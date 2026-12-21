"use client";

import { useEffect, useState } from "react";

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AnimatedCurrency({
  amount,
  className = "",
}: {
  amount: number;
  className?: string;
}) {
  const [displayAmount, setDisplayAmount] = useState(amount);

  useEffect(() => {
    if (amount <= 0 || typeof window === "undefined") {
      return;
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return;
    }

    let rafId = 0;
    const durationMs = 550;
    let startTime: number | null = null;

    const tick = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayAmount(Number((amount * eased).toFixed(2)));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [amount]);

  const finalLabel = formatMoney(amount);

  return (
    <span aria-label={finalLabel} className={className}>
      {formatMoney(displayAmount)}
    </span>
  );
}
