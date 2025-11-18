import { CartItem } from "../../../src/common/domain/cart-item";
import { Money } from "../../../src/common/domain/money";

describe("CartItem Entity", () => {
  describe("creation", () => {
    it("should create cart item with all properties", () => {
      const unitPrice = Money.fromDollars(49.99);
      const item = new CartItem(
        "prod_1",
        "Product Name",
        "SKU-001",
        2,
        unitPrice,
      );

      expect(item.productId).toBe("prod_1");
      expect(item.productName).toBe("Product Name");
      expect(item.sku).toBe("SKU-001");
      expect(item.quantity).toBe(2);
      expect(item.unitPrice).toEqual(unitPrice);
      expect(item.id).toBeDefined();
      expect(item.createdAt).toBeInstanceOf(Date);
    });

    it("should throw on zero quantity", () => {
      const unitPrice = Money.fromDollars(49.99);
      expect(() => {
        new CartItem("prod_1", "Product", "SKU-001", 0, unitPrice);
      }).toThrow();
    });

    it("should throw on negative quantity", () => {
      const unitPrice = Money.fromDollars(49.99);
      expect(() => {
        new CartItem("prod_1", "Product", "SKU-001", -1, unitPrice);
      }).toThrow();
    });
  });

  describe("line total", () => {
    it("should calculate line total correctly", () => {
      const unitPrice = Money.fromDollars(10);
      const item = new CartItem("prod_1", "Product", "SKU-001", 5, unitPrice);
      const lineTotal = item.getLineTotal();
      expect(lineTotal.amount).toBe(5000); // $50
    });

    it("should calculate line total with discount", () => {
      const unitPrice = Money.fromDollars(10);
      const discount = Money.fromDollars(10); // $10 discount
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        5,
        unitPrice,
        discount,
      );
      const lineTotal = item.getLineTotal();
      expect(lineTotal.amount).toBe(4000); // $40
    });
  });

  describe("mutations", () => {
    it("should update quantity", () => {
      const unitPrice = Money.fromDollars(10);
      const item = new CartItem("prod_1", "Product", "SKU-001", 1, unitPrice);
      item.updateQuantity(5);
      expect(item.quantity).toBe(5);
    });

    it("should throw on invalid quantity update", () => {
      const unitPrice = Money.fromDollars(10);
      const item = new CartItem("prod_1", "Product", "SKU-001", 1, unitPrice);
      expect(() => item.updateQuantity(0)).toThrow();
      expect(() => item.updateQuantity(-1)).toThrow();
    });

    it("should apply discount", () => {
      const unitPrice = Money.fromDollars(10);
      const item = new CartItem("prod_1", "Product", "SKU-001", 5, unitPrice);
      const discount = Money.fromDollars(5);
      item.applyDiscount(discount);
      expect(item.discount.equals(discount)).toBe(true);
    });

    it("should throw if discount exceeds line total", () => {
      const unitPrice = Money.fromDollars(10);
      const item = new CartItem("prod_1", "Product", "SKU-001", 1, unitPrice);
      const excessiveDiscount = Money.fromDollars(20);
      expect(() => item.applyDiscount(excessiveDiscount)).toThrow();
    });
  });

  describe("cloning", () => {
    it("should clone cart item", () => {
      const unitPrice = Money.fromDollars(10);
      const original = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        5,
        unitPrice,
      );
      const cloned = original.clone();

      expect(cloned.id).toBe(original.id);
      expect(cloned.productId).toBe(original.productId);
      expect(cloned.quantity).toBe(original.quantity);
      expect(cloned).not.toBe(original);
    });
  });
});
