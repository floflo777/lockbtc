import { createConfig, http } from '@wagmi/core'
import { mainnet, arbitrum, optimism, polygon, base, bsc } from '@wagmi/core/chains'
import { injected, walletConnect } from '@wagmi/connectors'

// WalletConnect project ID - in production, use your own
const projectId = 'your-project-id'

export const config = createConfig({
  chains: [mainnet, arbitrum, optimism, polygon, base, bsc],
  connectors: [
    injected(),
    walletConnect({ projectId }),
  ],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [polygon.id]: http(),
    [base.id]: http(),
    [bsc.id]: http(),
  },
})

// WBTC addresses on different chains
export const WBTC_ADDRESSES: Record<number, `0x${string}`> = {
  [mainnet.id]: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
  [arbitrum.id]: '0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f',
  [optimism.id]: '0x68f180fcCe6836688e9084f035309E29Bf0A2095',
  [polygon.id]: '0x1BFD67037B42Cf73acF2047067bd4F2C47D9BfD6',
  [base.id]: '0x0000000000000000000000000000000000000000', // No WBTC on Base yet
  [bsc.id]: '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c', // BTCB on BSC
}

// TimeLock contract addresses (same address on all chains)
const TIMELOCK_ADDRESS = '0xAB896A5aAA591F05B92F3F28BAD54de7dAA82987' as const

export const TIMELOCK_ADDRESSES: Record<number, `0x${string}`> = {
  [mainnet.id]: TIMELOCK_ADDRESS,
  [arbitrum.id]: TIMELOCK_ADDRESS,
  [optimism.id]: TIMELOCK_ADDRESS,
  [polygon.id]: TIMELOCK_ADDRESS,
  [base.id]: TIMELOCK_ADDRESS,
  [bsc.id]: TIMELOCK_ADDRESS,
}

export const CHAIN_NAMES: Record<number, string> = {
  [mainnet.id]: 'Ethereum',
  [arbitrum.id]: 'Arbitrum',
  [optimism.id]: 'Optimism',
  [polygon.id]: 'Polygon',
  [base.id]: 'Base',
  [bsc.id]: 'BSC',
}

export const supportedChains = [mainnet, arbitrum, optimism, polygon, base, bsc]
