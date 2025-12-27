import { config, WBTC_ADDRESSES, TIMELOCK_ADDRESSES, CHAIN_NAMES } from './config'
import { TIMELOCK_ABI, ERC20_ABI, FEE_BPS } from './contract'
import { initKonamiCode } from './easter-eggs'
import {
  connect,
  disconnect,
  getAccount,
  getChainId,
  writeContract,
  readContract,
  waitForTransactionReceipt,
  watchAccount
} from '@wagmi/core'
import { injected } from '@wagmi/connectors'
import { parseUnits } from 'viem'

// Fun facts
const FUN_FACTS = [
  { text: 'in 2010, someone traded 10,000 ₿ for 2 pizzas', amount: '$1.04B today' },
  { text: 'in 2013, someone bought a Tesla for 91.4 ₿', amount: '$9.5M today' },
  { text: 'in 2011, someone sold 8,000 ₿ to pay rent', amount: '$837M today' },
  { text: 'in 2015, someone paid off student loans with 50 ₿', amount: '$5.2M today' },
  { text: 'in 2017, someone "took profits" on 10 ₿', amount: '$1.04M today' },
]

// Duration options with logical gaps
const DURATIONS = [
  { months: 6, label: '6m', fullLabel: '6 months' },
  { months: 12, label: '1y', fullLabel: '1 year' },
  { months: 24, label: '2y', fullLabel: '2 years' },
  { months: 60, label: '5y', fullLabel: '5 years' },
  { months: 120, label: '10y', fullLabel: '10 years' },
  { months: 300, label: '25y', fullLabel: '25 years' },
  { months: 600, label: '50y', fullLabel: '50 years' },
  { months: 1200, label: '100y', fullLabel: '100 years' },
]

// State
let selectedDuration = 3 // Index (default 5 years)
let amount = ''
let isConnected = false
let userAddress: `0x${string}` | undefined
let currentChainId: number = 1
let isLocking = false
let modalStep: 'closed' | 'wallet' | 'confirm' = 'closed'
let showSuccess = false
let successData: { months: number; amount: string; date: string; address: string; lockId: number } | null = null
let currentFactIndex = 0
let totalLocked = 127.4
let lockCount = 342
let factInterval: number | null = null

// Generate gradient colors from address
function addressToGradient(address: string): [string, string] {
  const hash = address.toLowerCase().slice(2, 14)
  const h1 = parseInt(hash.slice(0, 4), 16) % 360
  const h2 = (h1 + 40 + parseInt(hash.slice(4, 8), 16) % 60) % 360
  return [
    `hsl(${h1}, 85%, 60%)`,
    `hsl(${h2}, 75%, 50%)`
  ]
}

// Get share tagline based on duration
function getShareTagline(months: number): string {
  if (months <= 24) return 'warming up'
  if (months <= 120) return 'no paper hands'
  if (months <= 600) return 'generational wealth'
  return 'see you never 🫡'
}

// Format BTC amount (avoid scientific notation)
function formatBtcAmount(amt: string): string {
  const num = parseFloat(amt)
  if (isNaN(num)) return amt
  // Convert to fixed decimal, remove trailing zeros but keep at least 2 decimals
  if (num < 0.01) {
    return num.toFixed(8).replace(/\.?0+$/, '')
  }
  return num.toString()
}

// Get tweet text
function getTweetText(amount: string, months: number): string {
  const duration = DURATIONS.find(d => d.months === months)!
  const formattedAmount = formatBtcAmount(amount)
  if (months >= 1200) {
    return `just locked ${formattedAmount} ₿ for ${duration.fullLabel}.\n\nsee you never. 🫡`
  }
  return `just locked ${formattedAmount} ₿ for ${duration.fullLabel}.\n\nno paper hands. no regrets.`
}

// Get formatted unlock date
function getUnlockDate(months: number): string {
  const date = new Date()
  date.setMonth(date.getMonth() + months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${monthNames[date.getMonth()]} ${date.getFullYear()}`
}

// Get fun message based on duration
function getDurationMessage(months: number): string {
  if (months <= 6) return 'just testing the waters'
  if (months <= 12) return 'warming up'
  if (months <= 24) return 'getting serious'
  if (months <= 60) return 'diamond hands'
  if (months <= 120) return 'true hodler'
  if (months <= 300) return 'generational wealth'
  if (months <= 600) return 'legacy mode'
  return 'see you never 👋'
}

// Get amount hint
function getAmountHint(amt: string): string {
  const num = parseFloat(amt)
  if (!amt || isNaN(num) || num <= 0) return ''
  if (num >= 10) return 'whale mode 🐋'
  if (num >= 1) return 'nice stack'
  if (num === 0.00000001) return 'every sat counts'
  return ''
}

// Format address
function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

// Main render
function render() {
  const app = document.querySelector<HTMLDivElement>('#app')!
  const account = getAccount(config)
  isConnected = account.isConnected
  userAddress = account.address
  currentChainId = getChainId(config)

  const duration = DURATIONS[selectedDuration]
  const unlockDate = getUnlockDate(duration.months)
  const fact = FUN_FACTS[currentFactIndex]
  const canLock = amount && parseFloat(amount) > 0

  app.innerHTML = `
    
    <header class="header">
      <div class="logo">
        <span class="btc-symbol">₿</span>lockbtc
      </div>
      ${isConnected ? `
        <div class="wallet-info">
          ${formatAddress(userAddress!)}
          <button id="disconnect-btn">disconnect</button>
        </div>
      ` : `
        <button class="connect-btn" id="connect-btn">connect</button>
      `}
    </header>

    
    <main class="main">
      
      <div class="lock-card">
        <div class="duration-display">
          <div class="duration-years">${duration.fullLabel}</div>
          <div class="duration-date">${unlockDate}</div>
          <div class="duration-message">${getDurationMessage(duration.months)}</div>
        </div>

        
        <div class="duration-pills">
          ${DURATIONS.map((d, i) => `
            <button class="pill ${i === selectedDuration ? 'selected' : ''}" data-index="${i}">
              ${d.label}
            </button>
          `).join('')}
        </div>

        
        <div class="amount-container">
          <div class="amount-wrapper">
            <input
              type="number"
              class="amount-input"
              id="amount-input"
              placeholder="0.00"
              value="${amount}"
              step="0.00000001"
              min="0"
            />
            <span class="amount-suffix">₿</span>
          </div>
          <div class="amount-hint">${getAmountHint(amount)}</div>
        </div>

        
        <button class="lock-btn" id="lock-btn" ${!canLock ? 'disabled' : ''}>
          Lock until ${unlockDate}
        </button>
      </div>

      
      <div class="fun-fact">
        <div class="fun-fact-text">
          💡 ${fact.text} — <span class="fun-fact-amount">${fact.amount}</span>
        </div>
      </div>
    </main>

    
    <footer class="footer">
      <div class="live-stats">
        <span class="live-dot"></span>
        <span class="btc-amount">${totalLocked.toFixed(1)} ₿</span> locked by ${lockCount} hodlers
      </div>
      <div class="footer-links">
        <a href="https://github.com/lockbtc/lockbtc" target="_blank" rel="noopener">code</a>
        <a href="/how">how</a>
        <a href="/verify">verify</a>
      </div>
    </footer>

    ${renderModal()}
    ${showSuccess ? renderSuccess() : ''}
  `

  attachEventListeners()
}

function renderModal(): string {
  if (modalStep === 'closed') return ''

  const duration = DURATIONS[selectedDuration]
  const unlockDate = getUnlockDate(duration.months)

  if (modalStep === 'wallet') {
    return `
      <div class="modal-overlay" id="modal-overlay">
        <div class="modal">
          <div class="modal-title">Connect wallet</div>
          <div class="modal-subtitle">
            Connect to lock <span style="color: var(--accent); font-weight: 600">${formatBtcAmount(amount)} ₿</span> until ${unlockDate}
          </div>

          <div class="modal-wallets">
            <button class="wallet-option" data-wallet="injected">MetaMask / Browser</button>
            <button class="wallet-option" data-wallet="walletconnect">WalletConnect</button>
          </div>

          <button class="modal-close" id="modal-close">cancel</button>
        </div>
      </div>
    `
  }

  if (modalStep === 'confirm') {
    return `
      <div class="modal-overlay" id="modal-overlay">
        <div class="modal">
          <div class="modal-title">Confirm lock</div>

          <div class="confirm-details">
            <div class="confirm-row">
              <span class="confirm-label">Amount</span>
              <span class="confirm-value accent">${formatBtcAmount(amount)} ₿</span>
            </div>
            <div class="confirm-row">
              <span class="confirm-label">Duration</span>
              <span class="confirm-value">${duration.fullLabel}</span>
            </div>
            <div class="confirm-row">
              <span class="confirm-label">Unlocks</span>
              <span class="confirm-value">${unlockDate}</span>
            </div>
            <div class="confirm-row">
              <span class="confirm-label">Network</span>
              <span class="confirm-value">${CHAIN_NAMES[currentChainId] || 'Ethereum'}</span>
            </div>
          </div>

          <div class="modal-subtitle" style="margin-bottom: 20px; font-size: 13px;">
            This is irreversible. No one can unlock early — not you, not us, not anyone.
          </div>

          <button class="modal-btn" id="confirm-btn" ${isLocking ? 'disabled' : ''}>
            ${isLocking ? '<span class="loading">Locking</span>' : 'Confirm & Lock'}
          </button>

          <div id="error-container"></div>

          <button class="modal-close" id="modal-close" ${isLocking ? 'disabled' : ''}>cancel</button>
        </div>
      </div>
    `
  }

  return ''
}

function renderSuccess(): string {
  if (!successData) return ''

  const [color1, color2] = addressToGradient(successData.address)
  const duration = DURATIONS.find(d => d.months === successData!.months)!
  const now = new Date()
  const unlockDate = new Date(now.getFullYear(), now.getMonth() + successData.months, now.getDate())
  const progressPercent = 0 // Just locked, so 0%
  const tagline = getShareTagline(successData.months)
  const shortAddress = `${successData.address.slice(0, 6)}...${successData.address.slice(-4)}`

  return `
    <div class="confetti" id="confetti"></div>
    <div class="success-overlay">
      
      <div class="share-card" id="share-card">
        
        <div class="share-card-header">
          <span class="share-card-logo">₿lockbtc</span>
          <span class="share-card-badge">locked 🔒</span>
        </div>

        <div class="share-card-inner">
          
          <div class="share-avatar" style="background: linear-gradient(135deg, ${color1}, ${color2})">
            <span class="share-avatar-btc">₿</span>
          </div>

          
          <div class="share-amount">${formatBtcAmount(successData.amount)} ₿</div>

          
          <div class="share-duration">locked for <strong>${duration.fullLabel}</strong></div>

          
          <div class="share-timeline">
            <div class="share-timeline-line"></div>
            <div class="share-timeline-dot start"></div>
            <div class="share-timeline-dot end"></div>
            <div class="share-timeline-labels">
              <span>${new Date().getFullYear()}</span>
              <span>${unlockDate.getFullYear()}</span>
            </div>
          </div>

          
          <div class="share-tagline">${tagline}</div>
        </div>

        
        <div class="share-card-footer">
          <span>lockbtc.org</span>
          <span class="share-card-cta">lock yours →</span>
        </div>
      </div>

      
      <button class="share-btn-x" id="share-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
        Share on 𝕏
      </button>

      <div class="success-actions">
        <button class="success-link" id="copy-link-btn">copy link</button>
        <a href="https://etherscan.io/address/${successData.address}" target="_blank" class="success-link">etherscan ↗</a>
      </div>

      <button class="success-close" id="success-close">← done</button>
    </div>
  `
}

function getSuccessMessage(months: number, amt: string): string {
  const num = parseFloat(amt)
  if (months >= 1200) return 'See you never. Respect. 🫡'
  if (months <= 12) return 'Paper hands prevention: activated.'
  if (num >= 10) return 'Whale mode engaged. Godspeed. 🐋'
  if (num === 0.00000001) return 'Every sat counts.'
  return 'Future you says thanks.'
}

function attachEventListeners() {
  // Duration pills
  document.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      const index = parseInt((e.target as HTMLElement).dataset.index!)
      if (index !== selectedDuration) {
        selectedDuration = index
        updateDurationDisplay()
        updatePills()
        updateLockButton()
      }
    })
  })

  // Amount input
  document.getElementById('amount-input')?.addEventListener('input', (e) => {
    amount = (e.target as HTMLInputElement).value
    updateAmountHint()
    updateLockButton()
  })

  // Lock button
  document.getElementById('lock-btn')?.addEventListener('click', () => {
    if (!amount || parseFloat(amount) <= 0) return
    if (isConnected) {
      modalStep = 'confirm'
    } else {
      modalStep = 'wallet'
    }
    render()
  })

  // Connect button (header)
  document.getElementById('connect-btn')?.addEventListener('click', () => {
    modalStep = 'wallet'
    render()
  })

  // Disconnect
  document.getElementById('disconnect-btn')?.addEventListener('click', async () => {
    await disconnect(config)
    render()
  })

  // Modal overlay
  document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'modal-overlay') {
      closeModal()
    }
  })

  // Modal close
  document.getElementById('modal-close')?.addEventListener('click', closeModal)

  // Wallet options
  document.querySelectorAll('.wallet-option').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const wallet = (e.target as HTMLElement).dataset.wallet
      await connectWallet(wallet!)
    })
  })

  // Confirm lock
  document.getElementById('confirm-btn')?.addEventListener('click', handleLock)

  // Share button
  document.getElementById('share-btn')?.addEventListener('click', () => {
    if (!successData) return
    const text = getTweetText(successData.amount, successData.months)
    const url = `https://lockbtc.org/lock/${successData.address}/${successData.lockId}`
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank')
  })

  // Copy link button
  document.getElementById('copy-link-btn')?.addEventListener('click', async () => {
    if (!successData) return
    const url = `https://lockbtc.org/lock/${successData.address}/${successData.lockId}`
    await navigator.clipboard.writeText(url)
    const btn = document.getElementById('copy-link-btn')
    if (btn) {
      btn.textContent = 'copied!'
      setTimeout(() => { btn.textContent = 'copy link' }, 2000)
    }
  })

  // Close success screen
  document.getElementById('success-close')?.addEventListener('click', () => {
    showSuccess = false
    successData = null
    amount = ''
    render()
  })

  // Create confetti
  const confettiContainer = document.getElementById('confetti')
  if (confettiContainer) {
    createConfetti(confettiContainer)
  }
}

function updateDurationDisplay() {
  const duration = DURATIONS[selectedDuration]
  const unlockDate = getUnlockDate(duration.months)

  const yearsEl = document.querySelector('.duration-years')
  const dateEl = document.querySelector('.duration-date')
  const messageEl = document.querySelector('.duration-message')

  if (yearsEl) yearsEl.textContent = duration.fullLabel
  if (dateEl) dateEl.textContent = unlockDate
  if (messageEl) messageEl.textContent = getDurationMessage(duration.months)
}

function updatePills() {
  document.querySelectorAll('.pill').forEach((pill, i) => {
    if (i === selectedDuration) {
      pill.classList.add('selected')
    } else {
      pill.classList.remove('selected')
    }
  })
}

function updateAmountHint() {
  const hintEl = document.querySelector('.amount-hint')
  if (hintEl) hintEl.textContent = getAmountHint(amount)
}

function updateLockButton() {
  const btn = document.getElementById('lock-btn') as HTMLButtonElement
  const duration = DURATIONS[selectedDuration]
  const unlockDate = getUnlockDate(duration.months)
  if (btn) {
    btn.disabled = !amount || parseFloat(amount) <= 0
    btn.textContent = `Lock until ${unlockDate}`
  }
}

function closeModal() {
  if (!isLocking) {
    modalStep = 'closed'
    render()
  }
}

async function connectWallet(walletType: string) {
  try {
    if (walletType === 'injected') {
      await connect(config, { connector: injected() })
    } else if (walletType === 'walletconnect') {
      const connector = config.connectors.find(c => c.id === 'walletConnect')
      if (connector) {
        await connect(config, { connector })
      }
    }
    modalStep = 'confirm'
    render()
  } catch (err) {
    console.error('Connection error:', err)
  }
}

function showError(message: string) {
  const container = document.getElementById('error-container')
  if (container) {
    container.innerHTML = `<div class="error-message">${message}</div>`
  }
}

async function handleLock() {
  if (!isConnected || !amount || isLocking) return

  const duration = DURATIONS[selectedDuration]
  const wbtcAddress = WBTC_ADDRESSES[currentChainId]
  const timelockAddress = TIMELOCK_ADDRESSES[currentChainId]

  if (!wbtcAddress || wbtcAddress === '0x0000000000000000000000000000000000000000') {
    showError('WBTC not available on this chain')
    return
  }

  if (!timelockAddress || timelockAddress === '0x0000000000000000000000000000000000000000') {
    showError('Contract not deployed yet')
    return
  }

  isLocking = true
  render()

  try {
    const amountWei = parseUnits(amount, 8)
    const unlockTime = BigInt(Math.floor(Date.now() / 1000) + duration.months * 30 * 24 * 60 * 60)

    // Check allowance
    const allowance = await readContract(config, {
      address: wbtcAddress,
      abi: ERC20_ABI,
      functionName: 'allowance',
      args: [userAddress!, timelockAddress]
    })

    // Approve if needed
    if (allowance < amountWei) {
      const approveTx = await writeContract(config, {
        address: wbtcAddress,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [timelockAddress, amountWei]
      })
      await waitForTransactionReceipt(config, { hash: approveTx })
    }

    // Lock with 1bp fee
    const lockTx = await writeContract(config, {
      address: timelockAddress,
      abi: TIMELOCK_ABI,
      functionName: 'lock',
      args: [wbtcAddress, amountWei, unlockTime, FEE_BPS]
    })

    await waitForTransactionReceipt(config, { hash: lockTx })

    // Success!
    modalStep = 'closed'
    successData = {
      months: duration.months,
      amount,
      date: getUnlockDate(duration.months),
      address: userAddress!,
      lockId: lockCount // Simplified - in production would get from tx receipt
    }
    showSuccess = true

    // Update stats
    totalLocked += parseFloat(amount)
    lockCount++

    render()
    // Don't auto-close - let user dismiss manually

  } catch (err: unknown) {
    console.error('Lock error:', err)
    const message = err instanceof Error ? err.message : 'Transaction failed'
    showError(message.includes('user rejected') ? 'Transaction cancelled' : message)
  } finally {
    isLocking = false
    render()
  }
}

function createConfetti(container: HTMLElement) {
  const colors = ['#FF9500', '#FFD700', '#FFA500', '#FF8C00', '#22C55E']

  for (let i = 0; i < 50; i++) {
    const piece = document.createElement('div')
    piece.className = 'confetti-piece'
    piece.style.left = `${Math.random() * 100}%`
    piece.style.background = colors[Math.floor(Math.random() * colors.length)]
    piece.style.animationDelay = `${Math.random() * 0.5}s`
    piece.style.animationDuration = `${2 + Math.random() * 2}s`
    container.appendChild(piece)
  }
}

function rotateFacts() {
  if (factInterval) clearInterval(factInterval)
  factInterval = window.setInterval(() => {
    currentFactIndex = (currentFactIndex + 1) % FUN_FACTS.length
    const factText = document.querySelector('.fun-fact-text')
    if (factText) {
      const fact = FUN_FACTS[currentFactIndex]
      factText.innerHTML = `💡 ${fact.text} — <span class="fun-fact-amount">${fact.amount}</span>`
    }
  }, 6000)
}

// Demo function for testing success screen
function showDemoSuccess() {
  const demoAddresses = [
    '0x7a3f1aB09D3f3dE5dF8B374eNc3928e2d1e',
    '0x9c2b5E8a7F1c4D3b2A9e6F8c4B2a8f4a',
    '0x1d8e9F2c5A7b3E4d6C8f1A9b5E3c7b'
  ]
  successData = {
    months: DURATIONS[selectedDuration].months,
    amount: amount || '0.42',
    date: getUnlockDate(DURATIONS[selectedDuration].months),
    address: demoAddresses[Math.floor(Math.random() * demoAddresses.length)],
    lockId: Math.floor(Math.random() * 100)
  }
  showSuccess = true
  render()
}

// Expose demo function globally for testing
;(window as unknown as { demoSuccess: typeof showDemoSuccess }).demoSuccess = showDemoSuccess

export function initApp() {
  // Watch for account changes
  watchAccount(config, {
    onChange() {
      render()
    }
  })

  // Initialize Konami code
  initKonamiCode()

  // Start fact rotation
  rotateFacts()

  // Dev shortcut: Shift+D to show demo success screen
  document.addEventListener('keydown', (e) => {
    if (e.shiftKey && e.key === 'D') {
      showDemoSuccess()
    }
  })

  render()
}
