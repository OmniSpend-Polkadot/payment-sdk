/**
 * OmniSpend SDK - Calldata Generators
 *
 * Utility functions to generate calldata for different use cases
 */

import { Interface, ethers } from "ethers";

/**
 * Generate calldata for NFT purchase
 */
export function createNftMintCalldata(
  targetContract: string,
  receiver: string
): string {
  const iface = new Interface([
    "function buyItem(address receiver) returns (uint256)",
  ]);
  return iface.encodeFunctionData("buyItem", [receiver]);
}

/**
 * Generate calldata for NFT mint (alternative function name)
 */
export function createNftMintCalldataV2(
  targetContract: string,
  receiver: string,
  quantity: number = 1
): string {
  const iface = new Interface([
    "function mint(address to, uint256 quantity) returns (uint256)",
  ]);
  return iface.encodeFunctionData("mint", [receiver, quantity]);
}

/**
 * Generate calldata for Uniswap V3 exact input single swap
 */
export interface SwapParams {
  amountIn: bigint;
  amountOutMinimum: bigint;
  sqrtPriceLimitX96: bigint;
  tokenIn: string;
  tokenOut: string;
  fee?: number; // Uniswap V3 fee tier (e.g., 3000 for 0.3%)
}

export function createSwapCalldata(
  routerAddress: string,
  params: SwapParams,
  recipient: string
): string {
  const iface = new Interface([
    "function exactInputSingle((uint256, uint256, uint256, address, uint256)) returns (uint256)",
  ]);

  return iface.encodeFunctionData("exactInputSingle", [
    [
      params.tokenIn,
      params.tokenOut,
      params.fee || 3000, // default fee tier
      recipient,
      params.amountIn,
      params.amountOutMinimum,
      params.sqrtPriceLimitX96 || 0,
    ],
  ]);
}

/**
 * Generate calldata for generic contract call
 */
export function createGenericCalldata(
  targetContract: string,
  abi: string[],
  functionName: string,
  args: any[]
): string {
  const iface = new Interface(abi);
  return iface.encodeFunctionData(functionName, args);
}

/**
 * Generate calldata for ERC-20 token transfer
 */
export function createTransferCalldata(
  recipient: string,
  amount: bigint
): string {
  const iface = new Interface(["function transfer(address to, uint256 amount)"]);
  return iface.encodeFunctionData("transfer", [recipient, amount]);
}

/**
 * Generate calldata for ERC-20 approve
 */
export function createApproveCalldata(
  spender: string,
  amount: bigint = ethers.MaxUint256
): string {
  const iface = new Interface(["function approve(address spender, uint256 amount)"]);
  return iface.encodeFunctionData("approve", [spender, amount]);
}

/**
 * Generate calldata for Aave V3 deposit
 */
export function createAaveDepositCalldata(
  aavePoolAddress: string,
  asset: string,
  amount: bigint,
  onBehalfOf: string,
  referralCode: number = 0
): string {
  const iface = new Interface([
    "function deposit(address asset, uint256 amount, address onBehalfOf, uint16 referralCode)",
  ]);
  return iface.encodeFunctionData("deposit", [asset, amount, onBehalfOf, referralCode]);
}

/**
 * Generate calldata for Aave V3 borrow
 */
export function createAaveBorrowCalldata(
  aavePoolAddress: string,
  asset: string,
  amount: bigint,
  interestRateMode: number, // 1 = stable, 2 = variable
  onBehalfOf: string,
  referralCode: number = 0
): string {
  const iface = new Interface([
    "function borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf)",
  ]);
  return iface.encodeFunctionData("borrow", [
    asset,
    amount,
    interestRateMode,
    referralCode,
    onBehalfOf,
  ]);
}

/**
 * Generate calldata for Compound V3 supply
 */
export function createCompoundSupplyCalldata(
  cometAddress: string,
  asset: string,
  amount: bigint
): string {
  const iface = new Interface([
    "function supply(address asset, uint256 amount)",
  ]);
  return iface.encodeFunctionData("supply", [asset, amount]);
}

/**
 * Generate calldata for Compound V3 withdraw
 */
export function createCompoundWithdrawCalldata(
  cometAddress: string,
  asset: string,
  amount: bigint
): string {
  const iface = new Interface([
    "function withdraw(address asset, uint256 amount)",
  ]);
  return iface.encodeFunctionData("withdraw", [asset, amount]);
}

/**
 * Generate calldata for L2 bridge deposit (e.g., Across, Stargate)
 */
export function createBridgeDepositCalldata(
  bridgeAddress: string,
  params: {
    token: string;
    amount: bigint;
    destinationChainId: number;
    recipient: string;
    slippage: number;
  }
): string {
  const iface = new Interface([
    "function deposit(address token, uint256 amount, uint256 destinationChainId, address recipient, uint256 slippage)",
  ]);
  return iface.encodeFunctionData("deposit", [
    params.token,
    params.amount,
    params.destinationChainId,
    params.recipient,
    params.slippage,
  ]);
}

/**
 * Parse calldata to decode function call (for debugging)
 */
export function decodeCalldata(
  calldata: string,
  abi: string[]
): { functionName: string; args: any[] } | null {
  try {
    const iface = new Interface(abi);
    const decoded = iface.decodeFunctionData(abi[0].split("(")[0], calldata);
    return {
      functionName: iface.getFunction(calldata)?.name || "unknown",
      args: Array.from(decoded),
    };
  } catch {
    return null;
  }
}
