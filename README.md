# shielded-otc-bnb

Confidential P2P OTC escrow starter for BNB Chain and Zama FHEVM confidential ERC-20 (`cUSDT`) settlement.

## Problem

On public EVM chains, large OTC swaps leak counterparty size and pricing in the mempool and block history, inviting front-running and copy-trading.

## Architecture

- `contracts/ConfidentialOTCEscrow.sol` - commit-reveal OTC escrow contract that binds `maker`, `taker`, token addresses, encrypted amount handles, and blinding salt into a single `termsCommitment`, settling via `IConfidentialERC20.transferFrom` with reentrancy protection and expiry bounds.
- `src/simulator.mjs` - deterministic Node.js simulator mirroring the contract state machine for local testing.
- `web/index.html` - offline static UI to seal an OTC commitment and verify settlement in any desktop browser.

## Quick start

```bash
npm test
npm run demo
```

Open `web/index.html` in a browser to try the interactive commitment flow locally.

## License

MIT. Built by `type33dev` for the BNB Chain Privacy Hackathon 2026/27 (Zama Confidential Track).
