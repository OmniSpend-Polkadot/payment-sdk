/**
 * OmniSpend SDK
 *
 * Cross-chain intent payments from multiple chains
 */

// Core
export { OmniSpend, getExplorerUrl, getChainName, getOriginSettler, getUSDCAddress } from "./core";

// Types
export * from "./types";

// Calldata Utilities
export * from "./utils/calldata";

// React Hooks
export * from "./hooks";

// Default instance
import { OmniSpend } from "./core";
export const omnispend = new OmniSpend();

export default {
  OmniSpend,
  omnispend,
};
