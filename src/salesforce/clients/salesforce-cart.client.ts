import { Injectable } from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import { SalesforceContext } from "../../common/domain/salesforce-context";
import { ISalesforceCartClient } from "../interfaces/salesforce-cart.interface";
import { SalesforceError } from "../../common/exceptions";

/**
 * Test double for Salesforce cart client
 * Simulates realistic Salesforce behavior including:
 * - Context creation with 30-minute TTL
 * - Random failures (10% chance) to simulate service issues
 * - Context expiry tracking
 * - No actual HTTP calls
 */
@Injectable()
export class SalesforceCartClient implements ISalesforceCartClient {
  private contexts: Map<string, SalesforceContext> = new Map();
  private readonly CONTEXT_TTL_MS = 30 * 60 * 1000; // 30 minutes
  private failureRate = 0.1; // 10% failure rate

  async createContext(userId: string): Promise<SalesforceContext> {
    // Simulate occasional failures
    if (Math.random() < this.failureRate) {
      throw new SalesforceError("Service temporarily unavailable (simulated)");
    }

    // Simulate network latency
    await this.sleep(10);

    const contextId = `sfdc_${userId}_ctx_${uuidv4()}`;
    const cartId = `cart_${uuidv4()}`;
    const expiresAt = new Date(Date.now() + this.CONTEXT_TTL_MS);

    const context = new SalesforceContext(contextId, cartId, expiresAt);
    this.contexts.set(contextId, context);

    return context;
  }

  async validateContext(contextId: string): Promise<boolean> {
    // Simulate network latency
    await this.sleep(5);

    const context = this.contexts.get(contextId);
    if (!context) {
      return false;
    }

    return !context.isExpired();
  }

  async getContextTTL(contextId: string): Promise<number> {
    const context = this.contexts.get(contextId);
    if (!context) {
      return 0;
    }

    return context.getRemainingTTL();
  }

  contextExists(contextId: string): boolean {
    const context = this.contexts.get(contextId);
    return !!context && !context.isExpired();
  }

  /**
   * Get stored context for testing purposes
   */
  getContext(contextId: string): SalesforceContext | undefined {
    return this.contexts.get(contextId);
  }

  /**
   * Clean up expired contexts
   */
  cleanupExpiredContexts(): void {
    for (const [id, context] of this.contexts.entries()) {
      if (context.isExpired()) {
        this.contexts.delete(id);
      }
    }
  }

  /**
   * Reset all contexts (for testing)
   */
  reset(): void {
    this.contexts.clear();
  }

  /**
   * Set failure rate for testing (0-1)
   */
  setFailureRate(rate: number): void {
    this.failureRate = Math.max(0, Math.min(1, rate));
  }

  /**
   * Helper method to simulate network latency
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
