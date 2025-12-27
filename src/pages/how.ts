export function renderHowPage() {
  const app = document.querySelector<HTMLDivElement>('#app')!

  app.innerHTML = `
    <div class="page">
      <div class="page-header">
        <a href="/" class="back-link">← back</a>
        <h1 class="page-title">How it works</h1>
      </div>

      <div class="page-content">
        <ol>
          <li>Choose how long you want to lock your Bitcoin</li>
          <li>Enter the amount you want to lock</li>
          <li>Connect your wallet and approve the transaction</li>
          <li>Your BTC (WBTC) is locked in a smart contract until the date</li>
          <li>When the time comes, you can withdraw. Not before.</li>
        </ol>

        <p>
          <strong>This is not custody.</strong> We never touch your coins. The smart contract
          uses a simple timelock mechanism — it checks <code>block.timestamp >= unlockTime</code>
          before allowing withdrawals. That's it.
        </p>

        <p>
          There are no admin functions. No upgrades. No fees. No governance. No token.
          Just a timelock.
        </p>

        <p>
          The contract is deployed on multiple EVM chains (Ethereum, Arbitrum, Optimism, Polygon)
          and works with WBTC (Wrapped Bitcoin).
        </p>

        <p>
          <a href="https://github.com/lockbtc/lockbtc" target="_blank" rel="noopener">
            View the source code on GitHub →
          </a>
        </p>

        <hr style="border: none; border-top: 1px solid var(--border); margin: 40px 0;" />

        <p style="font-size: 13px; opacity: 0.6; font-style: italic;">
          "The root problem with conventional currency is all the trust that's required
          to make it work."
          <br />— Satoshi Nakamoto
        </p>
      </div>
    </div>
  `
}
