# lockbtc

Time-lock your Bitcoin. No admin, no upgrades, no fees (or optional 0.01%).

## Contract

Deployed at `0xAB896A5aAA591F05B92F3F28BAD54de7dAA82987` on:
- Ethereum
- Arbitrum
- Optimism
- Base
- Polygon
- BSC

## How it works

1. Approve WBTC spending
2. Call `lock(token, amount, unlockTime, feeBps)`
3. Wait until `unlockTime`
4. Call `withdraw(token, lockId)`

The `feeBps` parameter is optional (0-1000). The website uses 1 bp (0.01%) but you can interact directly with 0.

## Development

```bash
npm install
npm run dev
```

## Deploy contracts

```bash
npx hardhat compile
PRIVATE_KEY=xxx node scripts/deploy.mjs all
```

## License

MIT
