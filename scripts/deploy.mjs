import { Wallet, JsonRpcProvider, ContractFactory, formatEther } from "ethers";
import fs from "fs";

const CHAINS = {
  ethereum: { rpc: "https://eth.llamarpc.com", name: "Ethereum" },
  arbitrum: { rpc: "https://arb1.arbitrum.io/rpc", name: "Arbitrum" },
  optimism: { rpc: "https://mainnet.optimism.io", name: "Optimism" },
  base: { rpc: "https://mainnet.base.org", name: "Base" },
  polygon: { rpc: "https://polygon-rpc.com", name: "Polygon" },
  bsc: { rpc: "https://bsc-dataseed.binance.org", name: "BSC" },
};

const artifact = JSON.parse(
  fs.readFileSync("./artifacts/contracts/BitcoinTimeLock.sol/BitcoinTimeLock.json", "utf8")
);

async function deploy(chainKey) {
  const chain = CHAINS[chainKey];
  if (!chain) return null;

  const provider = new JsonRpcProvider(chain.rpc);
  const wallet = new Wallet(process.env.PRIVATE_KEY, provider);

  console.log(`Deploying to ${chain.name}...`);
  console.log(`  Address: ${wallet.address}`);
  console.log(`  Balance: ${formatEther(await provider.getBalance(wallet.address))}`);

  const factory = new ContractFactory(artifact.abi, artifact.bytecode, wallet);
  const contract = await factory.deploy(wallet.address);
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`  Deployed: ${address}\n`);

  return { chain: chain.name, address };
}

async function main() {
  const arg = process.argv[2];

  if (arg === "all") {
    for (const key of Object.keys(CHAINS)) {
      try {
        await deploy(key);
      } catch (e) {
        console.error(`  Failed: ${e.message}\n`);
      }
    }
  } else if (arg && CHAINS[arg]) {
    await deploy(arg);
  } else {
    console.log("Usage: PRIVATE_KEY=xxx node scripts/deploy.mjs <chain|all>");
    console.log("Chains:", Object.keys(CHAINS).join(", "));
  }
}

main().catch(console.error);
