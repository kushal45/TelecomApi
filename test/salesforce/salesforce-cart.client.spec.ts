import { SalesforceCartClient } from "../../src/salesforce/clients/salesforce-cart.client";

describe("SalesforceCartClient (Test Double)", () => {
  let client: SalesforceCartClient;

  beforeEach(() => {
    client = new SalesforceCartClient();
    client.setFailureRate(0); // Disable random failures for tests
  });

  describe("context creation", () => {
    it("should create context for user", async () => {
      const context = await client.createContext("user_1");

      expect(context.id).toBeDefined();
      expect(context.cartId).toBeDefined();
      expect(context.expiresAt).toBeInstanceOf(Date);
      expect(context.createdAt).toBeInstanceOf(Date);
    });

    it("should set context expiry to 30 minutes", async () => {
      const before = Date.now();
      const context = await client.createContext("user_1");
      const after = Date.now();

      const expectedTTL = 30 * 60 * 1000;
      const actualTTL = context.expiresAt.getTime() - after;

      // Allow 100ms variance
      expect(actualTTL).toBeGreaterThan(expectedTTL - 100);
      expect(actualTTL).toBeLessThan(expectedTTL + 100);
    });

    it("should throw on failure", async () => {
      client.setFailureRate(1); // 100% failure rate
      await expect(client.createContext("user_1")).rejects.toThrow();
    });
  });

  describe("context validation", () => {
    it("should validate existing context", async () => {
      const context = await client.createContext("user_1");
      const isValid = await client.validateContext(context.id);

      expect(isValid).toBe(true);
    });

    it("should return false for non-existent context", async () => {
      const isValid = await client.validateContext("invalid_ctx");
      expect(isValid).toBe(false);
    });

    it("should return false for expired context", async () => {
      const context = await client.createContext("user_1");

      // Manually expire the context
      const storedContext = client.getContext(context.id);
      if (storedContext) {
        const expiredContext = new (Object.getPrototypeOf(
          storedContext,
        ).constructor)(
          storedContext.id,
          storedContext.cartId,
          new Date(Date.now() - 1000), // 1 second in the past
        );
        (client as any).contexts.set(context.id, expiredContext);
      }

      const isValid = await client.validateContext(context.id);
      expect(isValid).toBe(false);
    });
  });

  describe("context TTL", () => {
    it("should get context TTL", async () => {
      const context = await client.createContext("user_1");
      const ttl = await client.getContextTTL(context.id);

      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(30 * 60 * 1000);
    });

    it("should return 0 for non-existent context", async () => {
      const ttl = await client.getContextTTL("invalid_ctx");
      expect(ttl).toBe(0);
    });
  });

  describe("context existence check", () => {
    it("should return true for existing context", async () => {
      const context = await client.createContext("user_1");
      const exists = client.contextExists(context.id);

      expect(exists).toBe(true);
    });

    it("should return false for non-existent context", async () => {
      const exists = client.contextExists("invalid_ctx");
      expect(exists).toBe(false);
    });
  });

  describe("cleanup", () => {
    it("should clean up expired contexts", async () => {
      const context = await client.createContext("user_1");

      // Manually expire it
      const storedContext = client.getContext(context.id);
      if (storedContext) {
        const expiredContext = new (Object.getPrototypeOf(
          storedContext,
        ).constructor)(
          storedContext.id,
          storedContext.cartId,
          new Date(Date.now() - 1000),
        );
        (client as any).contexts.set(context.id, expiredContext);
      }

      client.cleanupExpiredContexts();

      const exists = client.contextExists(context.id);
      expect(exists).toBe(false);
    });
  });

  describe("reset", () => {
    it("should reset all contexts", async () => {
      await client.createContext("user_1");
      await client.createContext("user_2");

      expect((client as any).contexts.size).toBeGreaterThan(0);

      client.reset();

      expect((client as any).contexts.size).toBe(0);
    });
  });
});
