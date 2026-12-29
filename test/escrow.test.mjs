import test from "node:test";
import assert from "node:assert/strict";
import { EscrowSimulator, computeCommitment } from "../src/simulator.mjs";

const base = {
  maker: "0x1111111111111111111111111111111111111111",
  taker: "0x2222222222222222222222222222222222222222",
  baseToken: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",
  quoteToken: "0x000000000000000000000000000000000000c05d",
  baseHandle: "0xenc_10_bnb",
  quoteHandle: "0xenc_6250_cusdt",
  salt: "0xdeadbeef"
};

test("creates and settles a sealed OTC deal with valid commitment", () => {
  const sim = new EscrowSimulator();
  const c = computeCommitment(base);
  const deal = sim.createDeal({ ...base, termsCommitment: c, ttlSeconds: 600, nowSec: 1000 });
  assert.equal(deal.status, "Open");

  const settled = sim.settleDeal({
    dealId: deal.id,
    caller: base.taker,
    baseHandle: base.baseHandle,
    quoteHandle: base.quoteHandle,
    salt: base.salt,
    nowSec: 1200
  });
  assert.equal(settled.status, "Settled");
});

test("rejects wrong taker, tampered salt, and expired deals", () => {
  const sim = new EscrowSimulator();
  const c = computeCommitment(base);
  const deal = sim.createDeal({ ...base, termsCommitment: c, ttlSeconds: 600, nowSec: 1000 });

  assert.throws(() => sim.settleDeal({ dealId: deal.id, caller: base.maker, baseHandle: base.baseHandle, quoteHandle: base.quoteHandle, salt: base.salt, nowSec: 1100 }), /ONLY_TAKER/);
  assert.throws(() => sim.settleDeal({ dealId: deal.id, caller: base.taker, baseHandle: base.baseHandle, quoteHandle: base.quoteHandle, salt: "0xbad", nowSec: 1100 }), /COMMITMENT_MISMATCH/);
  assert.throws(() => sim.settleDeal({ dealId: deal.id, caller: base.taker, baseHandle: base.baseHandle, quoteHandle: base.quoteHandle, salt: base.salt, nowSec: 1700 }), /EXPIRED/);

  const cancelled = sim.cancelDeal({ dealId: deal.id, caller: base.maker });
  assert.equal(cancelled.status, "Cancelled");
});
