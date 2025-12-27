// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title BitcoinTimeLock
 * @notice Minimal timelock vault for WBTC. No admin, no upgrades.
 * @dev Locks ERC20 tokens until a specified timestamp. Immutable and trustless.
 *      Fee is optional and passed by the caller - set to 0 for free usage.
 */

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
}

contract BitcoinTimeLock {
    struct Lock {
        uint256 amount;
        uint256 unlockTime;
        bool withdrawn;
    }

    // Fee recipient (immutable, set at deployment)
    address public immutable feeRecipient;

    // token => user => lockId => Lock
    mapping(address => mapping(address => mapping(uint256 => Lock))) public locks;

    // token => user => lock count
    mapping(address => mapping(address => uint256)) public lockCount;

    event Locked(
        address indexed token,
        address indexed user,
        uint256 indexed lockId,
        uint256 amount,
        uint256 unlockTime,
        uint256 fee
    );

    event Withdrawn(
        address indexed token,
        address indexed user,
        uint256 indexed lockId,
        uint256 amount
    );

    constructor(address _feeRecipient) {
        feeRecipient = _feeRecipient;
    }

    /**
     * @notice Lock tokens until a specific timestamp
     * @param token The ERC20 token address (e.g., WBTC)
     * @param amount Amount of tokens to lock (before fee)
     * @param unlockTime Unix timestamp when tokens can be withdrawn
     * @param feeBps Fee in basis points (100 = 1%, 1 = 0.01%). Pass 0 for no fee.
     * @return lockId The ID of this lock
     */
    function lock(
        address token,
        uint256 amount,
        uint256 unlockTime,
        uint256 feeBps
    ) external returns (uint256 lockId) {
        require(amount > 0, "Amount must be > 0");
        require(unlockTime > block.timestamp, "Unlock time must be in future");
        require(feeBps <= 1000, "Fee too high"); // Max 10%

        // Calculate fee and net amount
        uint256 fee = (amount * feeBps) / 10000;
        uint256 netAmount = amount - fee;

        // Transfer total amount from user
        require(
            IERC20(token).transferFrom(msg.sender, address(this), amount),
            "Transfer failed"
        );

        // Send fee to recipient if any
        if (fee > 0) {
            require(
                IERC20(token).transfer(feeRecipient, fee),
                "Fee transfer failed"
            );
        }

        // Create lock with net amount
        lockId = lockCount[token][msg.sender];
        locks[token][msg.sender][lockId] = Lock({
            amount: netAmount,
            unlockTime: unlockTime,
            withdrawn: false
        });
        lockCount[token][msg.sender]++;

        emit Locked(token, msg.sender, lockId, netAmount, unlockTime, fee);
    }

    /**
     * @notice Withdraw tokens after unlock time
     * @param token The ERC20 token address
     * @param lockId The lock ID to withdraw
     */
    function withdraw(address token, uint256 lockId) external {
        Lock storage userLock = locks[token][msg.sender][lockId];

        require(userLock.amount > 0, "Lock does not exist");
        require(!userLock.withdrawn, "Already withdrawn");
        require(block.timestamp >= userLock.unlockTime, "Still locked");

        userLock.withdrawn = true;

        require(
            IERC20(token).transfer(msg.sender, userLock.amount),
            "Transfer failed"
        );

        emit Withdrawn(token, msg.sender, lockId, userLock.amount);
    }

    /**
     * @notice Get lock details
     */
    function getLock(
        address token,
        address user,
        uint256 lockId
    ) external view returns (uint256 amount, uint256 unlockTime, bool withdrawn) {
        Lock memory userLock = locks[token][user][lockId];
        return (userLock.amount, userLock.unlockTime, userLock.withdrawn);
    }

    /**
     * @notice Get total number of locks for a user
     */
    function getUserLockCount(address token, address user) external view returns (uint256) {
        return lockCount[token][user];
    }
}
