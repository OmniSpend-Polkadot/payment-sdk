/**
 * OmniSpend SDK - Type Definitions
 */

import type { ethers } from "ethers";

export type ChainId = number;

// ====================
// Chain Configuration
// ====================

export interface ChainConfig {
  name: string;
  chainId: ChainId;
  rpcUrl?: string;
  explorerUrl?: string;
}

export interface OriginChain extends ChainConfig {
  token: string; // Payment token address on this chain
  amount: string; // Amount to pay on this chain
}

export interface DestinationChain extends ChainConfig {
  target: string; // Contract address to call on destination
  callData: string; // Calldata for the target call
  outputAmount: string; // Expected output amount
}

// ====================
// RFQ & Quotes
// ====================

export interface RFQLeg {
  chain: string;
  chainId: ChainId;
  amount: string;
}

export interface RFQRequest {
  requestId: string;
  user: string;
  legs: RFQLeg[];
  destination: {
    chain: string;
    chainId: ChainId;
  };
  totalOutputAmount: string;
  target: string;
  callData: string;
}

export interface SolverBid {
  solverAddress: string;
  solverName: string;
  fee: string;
  requestId: string;
}

export interface Quote {
  requestId: string;
  winner: SolverBid | null;
  allBids: SolverBid[];
  auctionDurationMs: number;
}

// ====================
// Intent Status
// ====================

export type IntentStatus =
  | "pending"
  | "solver_accepted"
  | "origin_escrow_started"
  | "origin_escrow_complete"
  | "destination_executing"
  | "destination_success"
  | "destination_failed"
  | "completed";

export interface IntentStep {
  status: IntentStatus;
  message: string;
  txHash?: string;
  timestamp: number;
}

export interface Intent {
  requestId: string;
  status: IntentStatus;
  currentStep: number;
  steps: IntentStep[];
  legs: RFQLeg[];
  totalOutputAmount: string;
  winnerName: string;
  nftName?: string;
  createdAt: number;
  updatedAt: number;
}

// ====================
// Signed Payload
// ====================

export interface SignedPayload {
  signature: string;
  order: {
    originSettler: string;
    user: string;
    nonce: bigint;
    originChainId: bigint;
    openDeadline: number;
    fillDeadline: number;
    orderDataType: string;
    orderData: string;
    exclusiveSolver: string;
  };
  message: any;
}

export interface BatchSignedPayload {
  isBatch: true;
  payloads: SignedPayload[];
}

// ====================
// SDK Configuration
// ====================

export interface OmniSpendConfig {
  auctioneerUrl: string;
  defaultOriginChains?: ChainConfig[];
  defaultDestinationChain?: ChainConfig;
}

export interface PaymentRequest {
  user: string;
  legs: OriginChain[];
  destination: DestinationChain;
  exclusiveSolver?: string; // Optional: restrict to specific solver
}

// ====================
// Calldata Generators
// ====================

export interface CalldataGenerator<T extends any[]> {
  abi: string[];
  functionName: string;
  args: T;
}

// ====================
// Events
// ====================

export interface IntentEvent {
  requestId: string;
  status: IntentStatus;
  message: string;
  txHash?: string;
  step: number;
}
