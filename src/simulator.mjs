import { createHash } from "node:crypto";

export function computeCommitment({ maker, taker, baseToken, quoteToken, baseHandle, quoteHandle, salt }) {
  const payload = [maker, taker, baseToken, quoteToken, baseHandle, quoteHandle, salt].map(s => String(s).toLowerCase()).join("|");
  return "0x" + createHash("sha256").update(payload).digest("hex");
}

export class EscrowSimulator {
  constructor() {
    this.nextDealId = 1;
    this.deals = new Map();
  }

  createDeal({ maker, taker, baseToken, quoteToken, termsCommitment, ttlSeconds, nowSec = Math.floor(Date.now() / 1000) }) {
    if (!taker || taker.toLowerCase() === maker.toLowerCase()) throw new Error("INVALID_TAKER");
    if (!baseToken || !quoteToken) throw new Error("INVALID_TOKEN");
    if (!termsCommitment) throw new Error("EMPTY_COMMITMENT");
    if (ttlSeconds < 300 || ttlSeconds > 7 * 86400) throw new Error("INVALID_TTL");

    const id = this.nextDealId++;
    const deal = {
      id,
      maker,
      taker,
      baseToken,
      quoteToken,
      termsCommitment,
      expiresAt: nowSec + ttlSeconds,
      status: "Open"
    };
    this.deals.set(id, deal);
    return deal;
  }

  settleDeal({ dealId, caller, baseHandle, quoteHandle, salt, nowSec = Math.floor(Date.now() / 1000) }) {
    const d = this.deals.get(dealId);
    if (!d || d.status !== "Open") throw new Error("NOT_OPEN");
    if (caller.toLowerCase() !== d.taker.toLowerCase()) throw new Error("ONLY_TAKER");
    if (nowSec > d.expiresAt) throw new Error("EXPIRED");

    const expected = computeCommitment({
      maker: d.maker,
      taker: d.taker,
      baseToken: d.baseToken,
      quoteToken: d.quoteToken,
      baseHandle,
      quoteHandle,
      salt
    });
    if (expected !== d.termsCommitment) throw new Error("COMMITMENT_MISMATCH");

    d.status = "Settled";
    d.settledAt = nowSec;
    return d;
  }

  cancelDeal({ dealId, caller }) {
    const d = this.deals.get(dealId);
    if (!d || d.status !== "Open") throw new Error("NOT_OPEN");
    if (caller.toLowerCase() !== d.maker.toLowerCase()) throw new Error("ONLY_MAKER");
    d.status = "Cancelled";
    return d;
  }
}
