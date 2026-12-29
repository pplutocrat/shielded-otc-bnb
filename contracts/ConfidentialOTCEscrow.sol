// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Minimal interface for Zama FHEVM confidential ERC-20 (e.g. cUSDT).
interface IConfidentialERC20 {
    function transferFrom(address from, address to, bytes32 encryptedAmountHandle) external returns (bool);
}

/// @title ConfidentialOTCEscrow
/// @notice Commit-reveal and confidential-handle P2P OTC escrow for BNB Chain privacy workflows.
contract ConfidentialOTCEscrow {
    enum Status { None, Open, Settled, Cancelled }

    struct Deal {
        address maker;
        address taker;
        address baseToken;
        address quoteToken;
        bytes32 termsCommitment;
        uint64 expiresAt;
        Status status;
    }

    uint256 public nextDealId = 1;
    mapping(uint256 => Deal) public deals;
    uint256 private locked = 1;

    event DealCreated(uint256 indexed dealId, address indexed maker, address indexed taker, bytes32 termsCommitment, uint64 expiresAt);
    event DealSettled(uint256 indexed dealId, address indexed taker, bytes32 baseHandle, bytes32 quoteHandle);
    event DealCancelled(uint256 indexed dealId, address indexed maker);

    modifier nonReentrant() {
        require(locked == 1, "REENTRANT");
        locked = 2;
        _;
        locked = 1;
    }

    function computeCommitment(
        address maker,
        address taker,
        address baseToken,
        address quoteToken,
        bytes32 baseHandle,
        bytes32 quoteHandle,
        bytes32 salt
    ) public pure returns (bytes32) {
        return keccak256(abi.encode(maker, taker, baseToken, quoteToken, baseHandle, quoteHandle, salt));
    }

    function createDeal(
        address taker,
        address baseToken,
        address quoteToken,
        bytes32 termsCommitment,
        uint64 ttlSeconds
    ) external returns (uint256 dealId) {
        require(taker != address(0) && taker != msg.sender, "INVALID_TAKER");
        require(baseToken != address(0) && quoteToken != address(0), "INVALID_TOKEN");
        require(termsCommitment != bytes32(0), "EMPTY_COMMITMENT");
        require(ttlSeconds >= 300 && ttlSeconds <= 7 days, "INVALID_TTL");

        dealId = nextDealId++;
        uint64 exp = uint64(block.timestamp) + ttlSeconds;
        deals[dealId] = Deal({
            maker: msg.sender,
            taker: taker,
            baseToken: baseToken,
            quoteToken: quoteToken,
            termsCommitment: termsCommitment,
            expiresAt: exp,
            status: Status.Open
        });

        emit DealCreated(dealId, msg.sender, taker, termsCommitment, exp);
    }

    function settleDeal(
        uint256 dealId,
        bytes32 baseHandle,
        bytes32 quoteHandle,
        bytes32 salt
    ) external nonReentrant {
        Deal storage d = deals[dealId];
        require(d.status == Status.Open, "NOT_OPEN");
        require(msg.sender == d.taker, "ONLY_TAKER");
        require(block.timestamp <= d.expiresAt, "EXPIRED");

        bytes32 expected = computeCommitment(d.maker, d.taker, d.baseToken, d.quoteToken, baseHandle, quoteHandle, salt);
        require(expected == d.termsCommitment, "COMMITMENT_MISMATCH");

        d.status = Status.Settled;

        require(IConfidentialERC20(d.baseToken).transferFrom(d.maker, d.taker, baseHandle), "BASE_TRANSFER_FAILED");
        require(IConfidentialERC20(d.quoteToken).transferFrom(d.taker, d.maker, quoteHandle), "QUOTE_TRANSFER_FAILED");

        emit DealSettled(dealId, msg.sender, baseHandle, quoteHandle);
    }

    function cancelDeal(uint256 dealId) external nonReentrant {
        Deal storage d = deals[dealId];
        require(d.status == Status.Open, "NOT_OPEN");
        require(msg.sender == d.maker, "ONLY_MAKER");
        d.status = Status.Cancelled;
        emit DealCancelled(dealId, msg.sender);
    }
}
