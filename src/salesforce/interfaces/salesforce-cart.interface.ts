import { SalesforceContext } from "../../common/domain/salesforce-context";

export interface ISalesforceCartClient {
  /**
   * Create a new Salesforce cart context for a user
   * Simulates Salesforce API behavior including potential errors
   */
  createContext(userId: string): Promise<SalesforceContext>;

  /**
   * Validate if a Salesforce context is still valid
   * Returns false if expired or doesn't exist
   */
  validateContext(contextId: string): Promise<boolean>;

  /**
   * Get remaining TTL for a context in milliseconds
   */
  getContextTTL(contextId: string): Promise<number>;

  /**
   * Check if context exists
   */
  contextExists(contextId: string): boolean;
}
