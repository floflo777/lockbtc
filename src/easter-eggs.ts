// Konami code: ↑↑↓↓←→←→BA
const KONAMI_CODE = [
  'ArrowUp', 'ArrowUp',
  'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight',
  'ArrowLeft', 'ArrowRight',
  'KeyB', 'KeyA'
]

let konamiIndex = 0

// ASCII art of Bitcoin whitepaper opening
const WHITEPAPER_ASCII = `
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║    ██████╗ ██╗████████╗ ██████╗ ██████╗ ██╗███╗   ██╗         ║
║    ██╔══██╗██║╚══██╔══╝██╔════╝██╔═══██╗██║████╗  ██║         ║
║    ██████╔╝██║   ██║   ██║     ██║   ██║██║██╔██╗ ██║         ║
║    ██╔══██╗██║   ██║   ██║     ██║   ██║██║██║╚██╗██║         ║
║    ██████╔╝██║   ██║   ╚██████╗╚██████╔╝██║██║ ╚████║         ║
║    ╚═════╝ ╚═╝   ╚═╝    ╚═════╝ ╚═════╝ ╚═╝╚═╝  ╚═══╝         ║
║                                                                ║
║    A Peer-to-Peer Electronic Cash System                      ║
║                                                                ║
║    Satoshi Nakamoto                                            ║
║    satoshin@gmx.com                                            ║
║    www.bitcoin.org                                             ║
║                                                                ║
║    ─────────────────────────────────────────────────────────   ║
║                                                                ║
║    Abstract. A purely peer-to-peer version of electronic       ║
║    cash would allow online payments to be sent directly        ║
║    from one party to another without going through a           ║
║    financial institution. Digital signatures provide part      ║
║    of the solution, but the main benefits are lost if a        ║
║    trusted third party is still required to prevent            ║
║    double-spending. We propose a solution to the double-       ║
║    spending problem using a peer-to-peer network.              ║
║                                                                ║
║    October 31, 2008                                            ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
`

export function initKonamiCode() {
  document.addEventListener('keydown', handleKonamiKey)
}

function handleKonamiKey(e: KeyboardEvent) {
  if (e.code === KONAMI_CODE[konamiIndex]) {
    konamiIndex++

    if (konamiIndex === KONAMI_CODE.length) {
      showWhitepaper()
      konamiIndex = 0
    }
  } else {
    konamiIndex = 0
    // Check if this key starts the sequence
    if (e.code === KONAMI_CODE[0]) {
      konamiIndex = 1
    }
  }
}

function showWhitepaper() {
  const overlay = document.createElement('div')
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: #0d0d0d;
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #f7931a;
    white-space: pre;
    line-height: 1.2;
    overflow: hidden;
  `
  overlay.textContent = WHITEPAPER_ASCII
  document.body.appendChild(overlay)

  // Remove after 5 seconds
  setTimeout(() => {
    overlay.remove()
  }, 5000)
}
