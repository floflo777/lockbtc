// Feed data types and generators

interface LockEntry {
  type: 'lock'
  address: string
  amount: string
  duration: string
}

interface PizzaEntry {
  type: 'pizza'
  date: string
  item: string
  btcSpent: string
  usdLost: string
}

type FeedEntry = LockEntry | PizzaEntry

// Real pizza regrets data
const pizzaRegrets: PizzaEntry[] = [
  {
    type: 'pizza',
    date: 'may 2010',
    item: '2 pizzas',
    btcSpent: '10,000',
    usdLost: '$1,047,230,000'
  },
  {
    type: 'pizza',
    date: 'feb 2011',
    item: 'silk road order',
    btcSpent: '1.2',
    usdLost: '$125,668'
  },
  {
    type: 'pizza',
    date: 'dec 2013',
    item: 'tesla model s',
    btcSpent: '91.4',
    usdLost: '$9,567,364'
  },
  {
    type: 'pizza',
    date: 'nov 2017',
    item: 'bjork album',
    btcSpent: '0.001',
    usdLost: '$105'
  },
  {
    type: 'pizza',
    date: 'jan 2012',
    item: 'alpaca socks',
    btcSpent: '3.5',
    usdLost: '$366,530'
  },
  {
    type: 'pizza',
    date: 'mar 2013',
    item: 'reddit gold',
    btcSpent: '0.05',
    usdLost: '$5,236'
  },
  {
    type: 'pizza',
    date: 'jun 2011',
    item: 'vps hosting',
    btcSpent: '15',
    usdLost: '$1,570,845'
  },
  {
    type: 'pizza',
    date: 'aug 2014',
    item: 'dell laptop',
    btcSpent: '2.8',
    usdLost: '$293,224'
  }
]

// Generate fake lock entries
function generateFakeLock(): LockEntry {
  const addresses = [
    '0x7a3f...2d1e',
    '0x9c2b...8f4a',
    '0x1d8e...3c7b',
    '0xanon',
    '0x4f2a...9e3c',
    '0x8b1d...7f2a',
    '0x3e9c...1b4d',
    '0x6a7b...8c2e',
    '0x2d4e...5f1a',
    '0xsatoshi'
  ]

  const amounts = [
    '0.001', '0.01', '0.05', '0.08', '0.1', '0.21', '0.42',
    '0.69', '1.0', '1.5', '2.1', '3.14', '5.0', '6.15', '10.0', '21.0'
  ]

  const durations = ['1 year', '2 years', '5 years', '10 years', '20 years', '50 years', '100 years']

  return {
    type: 'lock',
    address: addresses[Math.floor(Math.random() * addresses.length)],
    amount: amounts[Math.floor(Math.random() * amounts.length)],
    duration: durations[Math.floor(Math.random() * durations.length)]
  }
}

// Format feed entry to HTML
function formatEntry(entry: FeedEntry): string {
  if (entry.type === 'lock') {
    return `${entry.address} locked <span class="btc-amount">${entry.amount} ₿</span> for ${entry.duration}`
  } else {
    return `${entry.date} · ${entry.item} · <span class="btc-amount">${entry.btcSpent} ₿</span> · ${entry.usdLost} lost`
  }
}

// Feed state
let currentMode: 'locks' | 'pizza' = 'locks'
let feedItems: FeedEntry[] = []
let feedContainer: HTMLElement | null = null
let feedInterval: number | null = null
let modeInterval: number | null = null

// Initialize feed
export function initFeed(container: HTMLElement) {
  feedContainer = container

  // Start with locks
  currentMode = 'locks'
  feedItems = [generateFakeLock(), generateFakeLock(), generateFakeLock()]
  renderFeed()

  // Add new item every 3 seconds
  feedInterval = window.setInterval(() => {
    addNewItem()
  }, 3000)

  // Switch mode every 10 seconds
  modeInterval = window.setInterval(() => {
    switchMode()
  }, 10000)
}

function renderFeed() {
  if (!feedContainer) return

  feedContainer.innerHTML = feedItems
    .map((item, i) => `<div class="feed-item" data-index="${i}">${formatEntry(item)}</div>`)
    .join('')
}

function addNewItem() {
  if (!feedContainer) return

  // Fade out oldest item
  const oldestItem = feedContainer.querySelector('.feed-item:first-child')
  if (oldestItem) {
    oldestItem.classList.add('fade-out')
  }

  // Remove oldest after fade
  setTimeout(() => {
    feedItems.shift()

    // Add new item
    if (currentMode === 'locks') {
      feedItems.push(generateFakeLock())
    } else {
      feedItems.push(pizzaRegrets[Math.floor(Math.random() * pizzaRegrets.length)])
    }

    renderFeed()
  }, 500)
}

function switchMode() {
  currentMode = currentMode === 'locks' ? 'pizza' : 'locks'

  // Generate new items for the new mode
  if (currentMode === 'locks') {
    feedItems = [generateFakeLock(), generateFakeLock(), generateFakeLock()]
  } else {
    const shuffled = [...pizzaRegrets].sort(() => Math.random() - 0.5)
    feedItems = shuffled.slice(0, 3)
  }

  renderFeed()
}

// Cleanup
export function destroyFeed() {
  if (feedInterval) {
    clearInterval(feedInterval)
    feedInterval = null
  }
  if (modeInterval) {
    clearInterval(modeInterval)
    modeInterval = null
  }
  feedContainer = null
}
