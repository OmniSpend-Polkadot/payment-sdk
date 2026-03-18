/**
 * OmniSpend SDK - Core Functions
 */

import type {
  Quote,
  RFQRequest,
  OriginChain,
  DestinationChain,
  SignedPayload,
  BatchSignedPayload,
  Intent,
} from "../types";

const DEFAULT_AUCTIONEER_URL = "http://localhost:3001";

/**
 * OmniSpend Client - Main SDK class
 */
export class OmniSpend {
  private auctioneerUrl: string;

  constructor(auctioneerUrl: string = DEFAULT_AUCTIONEER_URL) {
    this.auctioneerUrl = auctioneerUrl;
  }

  /**
   * Request a quote from solvers
   */
  async requestQuote(
    user: string,
    legs: OriginChain[],
    destination: DestinationChain,
    target: string,
    callData: string
  ): Promise<Quote> {
    const requestId = `rfq-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const rfq: RFQRequest = {
      requestId,
      user,
      legs: legs.map((leg) => ({
        chain: leg.name,
        chainId: leg.chainId,
        amount: leg.amount,
      })),
      destination: {
        chain: destination.name,
        chainId: destination.chainId,
      },
      totalOutputAmount: destination.outputAmount,
      target,
      callData,
    };

    const response = await fetch(`${this.auctioneerUrl}/api/request-quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rfq),
    });

    if (!response.ok) {
      throw new Error(`Quote request failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Submit signed permit2 signatures to the auctioneer
   */
  async submitSignature(
    requestId: string,
    winnerAddress: string,
    signedPayload: SignedPayload | BatchSignedPayload,
    additionalData?: {
      user?: string;
      legs?: OriginChain[];
      destination?: DestinationChain;
      nftName?: string;
    }
  ): Promise<{ success: boolean; message: string; intentId?: string }> {
    // Safe stringify handling BigInt
    const safeStringify = JSON.stringify(
      { requestId, winnerAddress, signedPayload, ...additionalData },
      (_key, value) => (typeof value === "bigint" ? value.toString() : value)
    );

    const response = await fetch(
      `${this.auctioneerUrl}/api/submit-signature`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: safeStringify,
      }
    );

    if (!response.ok) {
      throw new Error(`Signature submission failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get intent status by request ID
   */
  async getIntent(requestId: string): Promise<Intent | null> {
    const response = await fetch(
      `${this.auctioneerUrl}/api/intent/${requestId}`
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Failed to get intent: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get all intents for a user address
   */
  async getUserIntents(userAddress: string): Promise<Intent[]> {
    const response = await fetch(
      `${this.auctioneerUrl}/api/intents/${userAddress}`
    );

    if (!response.ok) {
      throw new Error(`Failed to get intents: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Health check for auctioneer
   */
  async healthCheck(): Promise<{
    status: string;
    connectedSolvers: number;
    connectedClients: number;
  }> {
    const response = await fetch(`${this.auctioneerUrl}/health`);
    return response.json();
  }
}

// ====================
// Utility Functions
// ====================

/**
 * Get chain explorer URL based on chain ID
 */
export function getExplorerUrl(
  chainId: number,
  txHash: string
): string {
  const explorers: Record<number, string> = {
    // Ethereum
    1: `https://etherscan.io/tx/${txHash}`,
    5: `https://goerli.etherscan.io/tx/${txHash}`,
    // Optimism
    10: `https://optimistic.etherscan.io/tx/${txHash}`,
    11155420: `https://sepolia-optimism.etherscan.io/tx/${txHash}`,
    // Base
    8453: `https://basescan.org/tx/${txHash}`,
    84532: `https://sepolia.basescan.org/tx/${txHash}`,
    // Arbitrum
    42161: `https://arbiscan.io/tx/${txHash}`,
    421614: `https://sepolia.arbiscan.io/tx/${txHash}`,
    // Polygon
    137: `https://polygonscan.com/tx/${txHash}`,
    80002: `https://amoy.polygonscan.com/tx/${txHash}`,
    // Polkadot
    420420417: `https://polkadot.testnet.routescan.io/tx/${txHash}`,
  };

  return (
    explorers[chainId] || `https://etherscan.io/tx/${txHash}`
  );
}

/**
 * Get chain name from chain ID
 */
export function getChainName(chainId: number): string {
  const names: Record<number, string> = {
    1: "Ethereum Mainnet",
    5: "Goerli",
    10: "Optimism",
    11155420: "OP Sepolia",
    8453: "Base",
    84532: "Base Sepolia",
    42161: "Arbitrum One",
    421614: "Arbitrum Sepolia",
    137: "Polygon",
    80002: "Polygon Amoy",
    420420417: "Polkadot Paseo",
  };

  return names[chainId] || `Chain ${chainId}`;
}

/**
 * Get default origin settler addresses
 */
export function getOriginSettler(chainId: number): string | null {
  const settlers: Record<number, string> = {
    // OP Sepolia
    11155420: "0xd2839302132984bE900Fbd769F043721A7d8Bb7C",
    // Base Sepolia
    84532: "0xDc38039f0FB91BF79b4AF1cD83220D1f65b50AaC",
  };

  return settlers[chainId] || null;
}

/**
 * Get default USDC address for a chain
 */
export function getUSDCAddress(chainId: number): string | null {
  const addresses: Record<number, string> = {
    // Ethereum
    1: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    5: "0x07865c6E2B846a5b3F64a8e13dF84E3d6A7B6F4",
    // Optimism
    10: "0x0b2C639c533813f4Aa9D7837AfAf533E41bCDa66",
    11155420: "0x5fd84259d66Cd46123540766Be93DFE6D43130D7",
    // Base
    8453: "0x833589fCD6eDb6E08f4c7c32D4d71dCb6301dc3c",
    84532: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    // Arbitrum
    42161: "0xaf88d065e77c8cC2239327C5EBb19e0A63c7eb1",
    421614: "0x56C4568bF2a7b6Fbd65DB3E3a9B7D7Eb8E2c5DE",
    // Polygon
    137: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",
    80002: "0x52D800ca262522580aB97914c9CAcE922e388B2",
    // Polkadot
    420420417: "0x9Dd96D4BC333A4A3Bbe1238C03f28Bf4a9c8aCAb",
  };

  return addresses[chainId] || null;
}

export default OmniSpend;
