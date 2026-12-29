import { EscrowSimulator, computeCommitment } from "./simulator.mjs";

const sim = new EscrowSimulator();
const maker = "0x1111111111111111111111111111111111111111";
const taker = "0x2222222222222222222222222222222222222222";
const baseToken = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"; // WBNB
const quoteToken = "0x000000000000000000000000000000000000c05d"; // cUSDT handle

const baseHandle = "0xenc_wbnb_50";
const quoteHandle = "0xenc_cusdt_31250";
const salt = "0x7a9b4c2d1e0f8899";

const commitment = computeCommitment({ maker, taker, baseToken, quoteToken, baseHandle, quoteHandle, salt });
const deal = sim.createDeal({ maker, taker, baseToken, quoteToken, termsCommitment: commitment, ttlSeconds: 3600 });
const settled = sim.settleDeal({ dealId: deal.id, caller: taker, baseHandle, quoteHandle, salt });
console.log(JSON.stringify({ commitment, settled }, null, 2));
