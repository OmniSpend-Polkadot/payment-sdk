/**
 * OmniSpend SDK - React Hooks
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { io, Socket } from "socket.io-client";
import type { ethers } from "ethers";
import {
  OmniSpend,
  getExplorerUrl,
  getChainName,
} from "../core";
import type {
  OriginChain,
  DestinationChain,
  Quote,
  Intent,
  IntentStatus,
  IntentEvent,
} from "../types";

// Status to step mapping
const STATUS_TO_STEP: Record<IntentStatus, number> = {
  pending: 0,
  solver_accepted: 1,
  origin_escrow_started: 2,
  origin_escrow_complete: 3,
  destination_executing: 4,
  destination_success: 5,
  destination_failed: -1,
  completed: 5,
};

/**
 * Hook to request a quote from the auctioneer
 */
export function useOmniSpendQuote(auctioneerUrl: string = "http://localhost:3001") {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const omnispend = new OmniSpend(auctioneerUrl);

  const requestQuote = useCallback(
    async (
      user: string,
      legs: OriginChain[],
      destination: DestinationChain,
      target: string,
      callData: string
    ): Promise<Quote | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const quote = await omnispend.requestQuote(
          user,
          legs,
          destination,
          target,
          callData
        );
        return quote;
      } catch (err: any) {
        setError(err.message || "Failed to get quote");
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [auctioneerUrl]
  );

  return { requestQuote, isLoading, error };
}

/**
 * Hook to track intent status in real-time
 */
export function useIntentTracker(
  userAddress: string,
  auctioneerUrl: string = "http://localhost:3001"
) {
  const [isConnected, setIsConnected] = useState(false);
  const [currentIntent, setCurrentIntent] = useState<Intent | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!userAddress) return;

    const socket = io(`${auctioneerUrl}/client`, {
      query: { address: userAddress },
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    socket.on("connect", () => {
      setIsConnected(true);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("intent_update", (data: IntentEvent) => {
      setCurrentIntent((prev) => {
        if (!prev || data.requestId !== prev.requestId) return prev;
        return {
          ...prev,
          status: data.status,
          currentStep: data.step,
          steps: [
            ...prev.steps,
            {
              status: data.status,
              message: data.message,
              txHash: data.txHash,
              timestamp: Date.now(),
            },
          ],
          updatedAt: Date.now(),
        };
      });
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [userAddress, auctioneerUrl]);

  const subscribeToIntent = useCallback(
    async (requestId: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("subscribe_intent", requestId);
      }

      // Fetch current intent status immediately
      const omnispend = new OmniSpend(auctioneerUrl);
      const intent = await omnispend.getIntent(requestId);
      if (intent) {
        setCurrentIntent(intent);
      }

      // Poll every 3 seconds as fallback in case WebSocket doesn't deliver updates
      const pollInterval = setInterval(async () => {
        try {
          const updatedIntent = await omnispend.getIntent(requestId);
          if (updatedIntent && updatedIntent.status !== currentIntent?.status) {
            console.log(`[useIntentTracker] Polled new status: ${updatedIntent.status}`);
            setCurrentIntent(updatedIntent);
          }
          // Also stop polling if completed/failed
          if (updatedIntent?.status === "completed" || updatedIntent?.status === "destination_success" || updatedIntent?.status === "destination_failed") {
            clearInterval(pollInterval);
          }
        } catch (err) {
          console.error("[useIntentTracker] Polling error:", err);
        }
      }, 3000);

      // Return cleanup function
      return () => clearInterval(pollInterval);
    },
    [auctioneerUrl, currentIntent?.status]
  );

  const getExplorerLink = useCallback((txHash: string, chainId?: number) => {
    if (!chainId) return `https://etherscan.io/tx/${txHash}`;
    return getExplorerUrl(chainId, txHash);
  }, []);

  return {
    isConnected,
    currentIntent,
    currentStep: currentIntent ? STATUS_TO_STEP[currentIntent.status] : 0,
    subscribeToIntent,
    getExplorerLink,
    getChainName,
  };
}

/**
 * Hook to submit signature after user signs
 */
export function useOmniSpendSubmit(auctioneerUrl: string = "http://localhost:3001") {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const omnispend = new OmniSpend(auctioneerUrl);

  const submitSignature = useCallback(
    async (
      requestId: string,
      winnerAddress: string,
      signedPayload: any,
      additionalData?: {
        user?: string;
        legs?: OriginChain[];
        destination?: DestinationChain;
        nftName?: string;
      }
    ): Promise<boolean> => {
      setIsSubmitting(true);
      setError(null);

      try {
        const result = await omnispend.submitSignature(
          requestId,
          winnerAddress,
          signedPayload,
          additionalData
        );
        return result.success;
      } catch (err: any) {
        setError(err.message || "Failed to submit signature");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [auctioneerUrl]
  );

  return { submitSignature, isSubmitting, error };
}

/**
 * Complete OmniSpend payment hook
 * Combines quote request + signature submission + intent tracking
 */
export function useOmniSpendPayment(auctioneerUrl: string = "http://localhost:3001") {
  const { requestQuote, isLoading: isQuoting, error: quoteError } = useOmniSpendQuote(auctioneerUrl);
  const { submitSignature, isSubmitting, error: submitError } = useOmniSpendSubmit(auctioneerUrl);

  const [quote, setQuote] = useState<Quote | null>(null);
  const [paymentState, setPaymentState] = useState<
    "idle" | "quoting" | "ready" | "signing" | "submitted" | "complete" | "error"
  >("idle");

  const initiatePayment = useCallback(
    async (
      user: string,
      legs: OriginChain[],
      destination: DestinationChain,
      target: string,
      callData: string
    ) => {
      setPaymentState("quoting");

      const receivedQuote = await requestQuote(user, legs, destination, target, callData);

      if (receivedQuote?.winner) {
        setQuote(receivedQuote);
        setPaymentState("ready");
      } else {
        setPaymentState("error");
      }
    },
    [requestQuote]
  );

  const executePayment = useCallback(
    async (
      signedPayload: any,
      additionalData?: {
        user?: string;
        legs?: OriginChain[];
        destination?: DestinationChain;
        nftName?: string;
      }
    ) => {
      if (!quote?.winner) return;

      setPaymentState("signing");
      const success = await submitSignature(
        quote.requestId,
        quote.winner.solverAddress,
        signedPayload,
        additionalData
      );

      if (success) {
        setPaymentState("submitted");
      } else {
        setPaymentState("error");
      }
    },
    [quote, submitSignature]
  );

  return {
    quote,
    paymentState,
    isLoading: isQuoting || isSubmitting,
    error: quoteError || submitError,
    initiatePayment,
    executePayment,
  };
}
