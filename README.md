# OmniSpend SDK

Cross-chain intent payments from multiple origin chains to any destination chain.

## Features

- **Multi-chain aggregation**: Pay from multiple chains (e.g., OP + Base) to execute on polkadot
- **Gasless transactions**: Users sign once, solvers execute
- **Dutch Auction RFQ**: Competitive solver fees
- **Real-time tracking**: WebSocket + polling for intent status
- **TypeScript support**: Full type definitions included

## Installation

```bash
# Clone the repository
git clone https://github.com/OmniSpend-Polkadot/payment-sdk.git
cd omnispend-sdk

# Install dependencies
npm install

# Build the SDK
npm run build
```

Then in your project:

```typescript
import { OmniSpend, createNftMintCalldata } from "./path/to/payment-sdk/dist";
```

## Quick Start

```typescript
import { OmniSpend, createNftMintCalldata } from "@omnispend/payment-sdk";

// Initialize SDK
const omnispend = new OmniSpend("http://localhost:3001");

// 1. Request quote
const quote = await omnispend.requestQuote(
  "0xUser...",              // User address
  [                          // Origin chains (where user has funds)
    { name: "OP Sepolia", chainId: 11155420, token: "0xUSDC...", amount: "1000" },
    { name: "Base Sepolia", chainId: 84532, token: "0xUSDC...", amount: "500" },
  ],
  {                           // Destination
    name: "Polkadot Paseo",
    chainId: 420420417,
    target: "0xNFTContract...",
    callData: createNftMintCalldata("0xNFTContract...", "0xUser..."),
    outputAmount: "1500",
  }
);

// 2. User signs permit2 messages (one per origin chain)
// 3. Submit signatures to auctioneer
await omnispend.submitSignature(
  quote.requestId,
  quote.winner.solverAddress,
  signedPayloads
);
```

## React Integration

```tsx
import { useOmniSpendPayment, useIntentTracker, createNftMintCalldata } from "@omnispend/payment-sdk/react";

function PaymentButton() {
  const { quote, paymentState, initiatePayment, executePayment } = useOmniSpendPayment();

  const handlePay = async () => {
    // 1. Get quote
    await initiatePayment(
      userAddress,
      originChains,
      destination,
      targetContract,
      createNftMintCalldata(nftContract, userAddress)
    );

    // 2. User signs permit2
    const signatures = await signPermit2();

    // 3. Execute
    await executePayment({ isBatch: true, payloads: signatures });
  };

  return (
    <button onClick={handlePay} disabled={paymentState === "signing"}>
      {paymentState === "signing" ? "Signing..." : "Pay with OmniSpend"}
    </button>
  );
}

function IntentTracker({ requestId }) {
  const { currentIntent, subscribeToIntent, getExplorerLink } = useIntentTracker(userAddress);

  useEffect(() => {
    subscribeToIntent(requestId);
  }, [requestId]);

  return (
    <div>
      {currentIntent?.steps.map((step, i) => (
        <div key={i}>
          {step.message}
          {step.txHash && (
            <a href={getExplorerLink(step.txHash)}>View TX</a>
          )}
        </div>
      ))}
    </div>
  );
}
```

## Calldata Generators

The SDK includes utility functions to generate calldata for common use cases:

```typescript
import { createNftMintCalldata, createGenericCalldata } from "@omnispend/payment-sdk";

// NFT Mint
const nftCalldata = createNftMintCalldata("0xNFTContract", userAddress);

// Generic contract call
const customCalldata = createGenericCalldata(
  "0xTargetContract",
  ["function myFunction(address, uint256)"],
  "myFunction",
  [userAddress, 100]
);
```

## Supported Chains

| Chain | Chain ID | USDC |
|-------|----------|------|
| OP Sepolia | 11155420 | 0x5fd84259d66Cd46123540766Be93DFE6D43130D7 |
| Base Sepolia | 84532 | 0x036CbD53842c5426634e7929541eC2318f3dCF7e |
| Polkadot Paseo | 420420417 | 0x9Dd96D4BC333A4A3Bbe1238C03f28Bf4a9c8aCAb |

## API Reference

### OmniSpend Class

```typescript
// Request a quote from solvers
requestQuote(user, legs, destination, target, callData): Promise<Quote>

// Submit signed permit2 signatures
submitSignature(requestId, winnerAddress, signedPayload, additionalData): Promise<Result>

// Get intent status
getIntent(requestId): Promise<Intent | null>

// Get all user intents
getUserIntents(userAddress): Promise<Intent[]>
```

### Hooks

```typescript
// Request quote
useOmniSpendQuote(): { requestQuote, isLoading, error }

// Track intent status
useIntentTracker(userAddress): { isConnected, currentIntent, currentStep, subscribeToIntent, getExplorerLink }

// Submit signature
useOmniSpendSubmit(): { submitSignature, isSubmitting, error }

// Complete payment flow
useOmniSpendPayment(): { quote, paymentState, isLoading, error, initiatePayment, executePayment }
```

## License

MIT
