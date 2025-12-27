import { config, WBTC_ADDRESSES, TIMELOCK_ADDRESSES, CHAIN_NAMES, supportedChains } from '../config'
import { TIMELOCK_ABI } from '../contract'
import { readContract } from '@wagmi/core'
import { formatUnits } from 'viem'

let searchAddress = ''
let searchChain = 1
let searchLockId = ''
let result: {
  status: 'locked' | 'unlocked' | 'withdrawn' | 'not_found'
  amount?: string
  unlockDate?: string
  remaining?: string
} | null = null
let isSearching = false

export function renderVerifyPage() {
  const app = document.querySelector<HTMLDivElement>('#app')!

  app.innerHTML = `
    <div class="page">
      <div class="page-header">
        <a href="/" class="back-link">← back</a>
        <h1 class="page-title">Verify a lock</h1>
      </div>

      <div class="page-content">
        <p>Check the status of any lock by entering the wallet address and lock ID.</p>

        <div style="margin: 32px 0;">
          <select class="verify-input" id="verify-chain" style="margin-bottom: 12px;">
            ${supportedChains.map(chain => `
              <option value="${chain.id}" ${chain.id === searchChain ? 'selected' : ''}>
                ${CHAIN_NAMES[chain.id]}
              </option>
            `).join('')}
          </select>

          <input
            type="text"
            class="verify-input"
            id="verify-address"
            placeholder="Wallet address (0x...)"
            value="${searchAddress}"
          />

          <input
            type="text"
            class="verify-input"
            id="verify-lockid"
            placeholder="Lock ID (0, 1, 2...)"
            value="${searchLockId}"
          />

          <button class="verify-btn" id="verify-btn" ${isSearching ? 'disabled' : ''}>
            ${isSearching ? 'Checking...' : 'Check'}
          </button>
        </div>

        ${result ? renderResult() : ''}
      </div>
    </div>
  `

  attachListeners()
}

function renderResult(): string {
  if (!result) return ''

  if (result.status === 'not_found') {
    return `
      <div class="verify-result">
        <div class="verify-row">
          <span class="verify-label">Status</span>
          <span class="verify-value">Not found</span>
        </div>
      </div>
    `
  }

  const statusClass = result.status === 'locked' ? 'accent' :
                      result.status === 'unlocked' ? 'success' : ''

  const statusText = result.status === 'locked' ? 'Locked 🔒' :
                     result.status === 'unlocked' ? 'Unlocked ✓' :
                     'Withdrawn'

  return `
    <div class="verify-result">
      <div class="verify-row">
        <span class="verify-label">Status</span>
        <span class="verify-value ${statusClass}">${statusText}</span>
      </div>
      <div class="verify-row">
        <span class="verify-label">Amount</span>
        <span class="verify-value accent">${result.amount} ₿</span>
      </div>
      <div class="verify-row">
        <span class="verify-label">Unlocks</span>
        <span class="verify-value">${result.unlockDate}</span>
      </div>
      ${result.remaining ? `
        <div class="verify-row">
          <span class="verify-label">Remaining</span>
          <span class="verify-value">${result.remaining}</span>
        </div>
      ` : ''}
    </div>
  `
}

function attachListeners() {
  document.getElementById('verify-chain')?.addEventListener('change', (e) => {
    searchChain = parseInt((e.target as HTMLSelectElement).value)
  })

  document.getElementById('verify-address')?.addEventListener('input', (e) => {
    searchAddress = (e.target as HTMLInputElement).value
  })

  document.getElementById('verify-lockid')?.addEventListener('input', (e) => {
    searchLockId = (e.target as HTMLInputElement).value
  })

  document.getElementById('verify-btn')?.addEventListener('click', handleVerify)
}

async function handleVerify() {
  if (!searchAddress || searchLockId === '' || isSearching) return

  const timelockAddress = TIMELOCK_ADDRESSES[searchChain]
  const wbtcAddress = WBTC_ADDRESSES[searchChain]

  if (!timelockAddress || timelockAddress === '0x0000000000000000000000000000000000000000') {
    result = { status: 'not_found' }
    renderVerifyPage()
    return
  }

  isSearching = true
  renderVerifyPage()

  try {
    const lockData = await readContract(config, {
      address: timelockAddress,
      abi: TIMELOCK_ABI,
      functionName: 'getLock',
      args: [wbtcAddress, searchAddress as `0x${string}`, BigInt(searchLockId)]
    })

    const [amount, unlockTime, withdrawn] = lockData as [bigint, bigint, boolean]

    if (amount === 0n) {
      result = { status: 'not_found' }
    } else {
      const now = Math.floor(Date.now() / 1000)
      const unlockTimestamp = Number(unlockTime)
      const isLocked = now < unlockTimestamp && !withdrawn

      result = {
        status: withdrawn ? 'withdrawn' : (isLocked ? 'locked' : 'unlocked'),
        amount: formatUnits(amount, 8),
        unlockDate: formatDate(unlockTimestamp),
        remaining: isLocked ? formatRemaining(unlockTimestamp - now) : undefined
      }
    }
  } catch (err) {
    console.error('Verify error:', err)
    result = { status: 'not_found' }
  } finally {
    isSearching = false
    renderVerifyPage()
  }
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp * 1000)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

function formatRemaining(seconds: number): string {
  const years = Math.floor(seconds / (365 * 24 * 60 * 60))
  const months = Math.floor((seconds % (365 * 24 * 60 * 60)) / (30 * 24 * 60 * 60))
  const days = Math.floor((seconds % (30 * 24 * 60 * 60)) / (24 * 60 * 60))

  const parts = []
  if (years > 0) parts.push(`${years} year${years > 1 ? 's' : ''}`)
  if (months > 0) parts.push(`${months} month${months > 1 ? 's' : ''}`)
  if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`)

  return parts.join(', ') || 'less than a day'
}
