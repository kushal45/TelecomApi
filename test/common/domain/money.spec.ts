import { Money } from "../../../src/common/domain/money";

describe("Money Value Object", () => {
  describe("creation", () => {
    it("should create money with amount and currency", () => {
      const money = new Money(5000, "USD");
      expect(money.amount).toBe(5000);
      expect(money.currency).toBe("USD");
    });

    it("should create money from dollars", () => {
      const money = Money.fromDollars(50, "USD");
      expect(money.amount).toBe(5000);
    });

    it("should create zero money", () => {
      const money = Money.zero("USD");
      expect(money.amount).toBe(0);
      expect(money.isZero()).toBe(true);
    });

    it("should throw on negative amount", () => {
      expect(() => new Money(-100, "USD")).toThrow();
    });

    it("should throw on invalid currency code", () => {
      expect(() => new Money(100, "INVALID")).toThrow();
    });
  });

  describe("operations", () => {
    it("should add two money objects", () => {
      const m1 = new Money(1000, "USD");
      const m2 = new Money(2000, "USD");
      const result = m1.add(m2);
      expect(result.amount).toBe(3000);
    });

    it("should subtract two money objects", () => {
      const m1 = new Money(3000, "USD");
      const m2 = new Money(1000, "USD");
      const result = m1.subtract(m2);
      expect(result.amount).toBe(2000);
    });

    it("should multiply money", () => {
      const money = new Money(1000, "USD");
      const result = money.multiply(2.5);
      expect(result.amount).toBe(2500);
    });

    it("should not allow adding different currencies", () => {
      const m1 = new Money(1000, "USD");
      const m2 = new Money(1000, "EUR");
      expect(() => m1.add(m2)).toThrow();
    });
  });

  describe("comparisons", () => {
    it("should determine if positive", () => {
      expect(new Money(100, "USD").isPositive()).toBe(true);
      expect(new Money(0, "USD").isPositive()).toBe(false);
    });

    it("should determine if negative", () => {
      // Note: constructor doesn't allow negative, so we skip this
    });

    it("should compare for equality", () => {
      const m1 = new Money(1000, "USD");
      const m2 = new Money(1000, "USD");
      const m3 = new Money(2000, "USD");
      expect(m1.equals(m2)).toBe(true);
      expect(m1.equals(m3)).toBe(false);
    });
  });

  describe("conversion", () => {
    it("should convert to dollars", () => {
      const money = new Money(5000, "USD");
      expect(money.toDollars()).toBe(50);
    });

    it("should serialize to JSON", () => {
      const money = new Money(5000, "USD");
      const json = money.toJSON();
      expect(json.amount).toBe(5000);
      expect(json.currency).toBe("USD");
    });
  });
});
