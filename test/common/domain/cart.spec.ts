import { Cart, CartStatus } from "../../../src/common/domain/cart";
import { CartItem } from "../../../src/common/domain/cart-item";
import { Money } from "../../../src/common/domain/money";

describe("Cart Aggregate Root", () => {
  describe("creation", () => {
    it("should create cart with properties", () => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      const cart = new Cart("user_1", "ctx_1", expiresAt);

      expect(cart.userId).toBe("user_1");
      expect(cart.contextId).toBe("ctx_1");
      expect(cart.status).toBe(CartStatus.ACTIVE);
      expect(cart.isEmpty()).toBe(true);
    });

    it("should start with zero totals", () => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      const cart = new Cart("user_1", "ctx_1", expiresAt);

      expect(cart.getSubtotal().isZero()).toBe(true);
      expect(cart.calculateTax().isZero()).toBe(true);
      expect(cart.getTotal().isZero()).toBe(true);
    });
  });

  describe("expiry", () => {
    it("should detect if expired", () => {
      const pastDate = new Date(Date.now() - 1000);
      const cart = new Cart("user_1", "ctx_1", pastDate);
      expect(cart.isExpired()).toBe(true);
    });

    it("should detect if not expired", () => {
      const futureDate = new Date(Date.now() + 30 * 60 * 1000);
      const cart = new Cart("user_1", "ctx_1", futureDate);
      expect(cart.isExpired()).toBe(false);
    });

    it("should mark as expired", () => {
      const futureDate = new Date(Date.now() + 30 * 60 * 1000);
      const cart = new Cart("user_1", "ctx_1", futureDate);
      cart.markAsExpired();
      expect(cart.status).toBe(CartStatus.EXPIRED);
    });
  });

  describe("item management", () => {
    let cart: Cart;

    beforeEach(() => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      cart = new Cart("user_1", "ctx_1", expiresAt);
    });

    it("should add item to cart", () => {
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(50),
      );
      cart.addItem(item);

      expect(cart.getItems().length).toBe(1);
      expect(cart.isEmpty()).toBe(false);
    });

    it("should increase quantity if item already exists", () => {
      const item1 = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(50),
      );
      const item2 = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        2,
        Money.fromDollars(50),
      );

      cart.addItem(item1);
      cart.addItem(item2);

      const items = cart.getItems();
      expect(items.length).toBe(1);
      expect(items[0].quantity).toBe(3);
    });

    it("should throw on exceeding max items", () => {
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(50),
      );

      // Add 50 different items
      for (let i = 0; i < 50; i++) {
        const newItem = new CartItem(
          `prod_${i}`,
          `Product ${i}`,
          `SKU-${i}`,
          1,
          Money.fromDollars(50),
        );
        cart.addItem(newItem);
      }

      // Should throw on 51st
      const extraItem = new CartItem(
        "prod_extra",
        "Extra",
        "SKU-EXTRA",
        1,
        Money.fromDollars(50),
      );
      expect(() => cart.addItem(extraItem)).toThrow();
    });

    it("should remove item by ID", () => {
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(50),
      );
      cart.addItem(item);

      const itemId = cart.getItems()[0].id;
      cart.removeItemById(itemId);

      expect(cart.isEmpty()).toBe(true);
    });

    it("should get item by ID", () => {
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(50),
      );
      cart.addItem(item);

      const itemId = cart.getItems()[0].id;
      const found = cart.getItem(itemId);

      expect(found).toBeDefined();
      expect(found?.productId).toBe("prod_1");
    });
  });

  describe("totals calculation", () => {
    let cart: Cart;

    beforeEach(() => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      cart = new Cart("user_1", "ctx_1", expiresAt);
    });

    it("should calculate subtotal", () => {
      const item1 = new CartItem(
        "prod_1",
        "Product 1",
        "SKU-001",
        2,
        Money.fromDollars(50),
      );
      const item2 = new CartItem(
        "prod_2",
        "Product 2",
        "SKU-002",
        3,
        Money.fromDollars(30),
      );

      cart.addItem(item1);
      cart.addItem(item2);

      const subtotal = cart.getSubtotal();
      expect(subtotal.amount).toBe(190 * 100); // $190 in cents
    });

    it("should calculate tax", () => {
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(100),
      );
      cart.addItem(item);

      const tax = cart.calculateTax();
      // Default tax rate is 8.25%
      expect(tax.amount).toBe(Math.round(100 * 100 * 0.0825));
    });

    it("should calculate total with tax", () => {
      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(100),
      );
      cart.addItem(item);

      const total = cart.getTotal();
      const expectedTotal = Math.round(100 * 100 + 100 * 100 * 0.0825);
      expect(total.amount).toBe(expectedTotal);
    });
  });

  describe("promotions", () => {
    let cart: Cart;

    beforeEach(() => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      cart = new Cart("user_1", "ctx_1", expiresAt);

      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(100),
      );
      cart.addItem(item);
    });

    it("should apply promotion discount", () => {
      const discount = Money.fromDollars(10);
      cart.applyPromotionDiscount("PROMO10", discount);

      expect(cart.appliedPromotionCode).toBe("PROMO10");
      expect(cart.appliedPromotionDiscount.equals(discount)).toBe(true);
    });

    it("should throw if discount exceeds subtotal", () => {
      const excessiveDiscount = Money.fromDollars(200);
      expect(() =>
        cart.applyPromotionDiscount("EXCESSIVE", excessiveDiscount),
      ).toThrow();
    });

    it("should reduce total by promotion discount", () => {
      const discount = Money.fromDollars(10);
      cart.applyPromotionDiscount("PROMO10", discount);

      const total = cart.getTotal();
      // $100 + tax - $10
      const expectedAmount = 10000 + Math.round(10000 * 0.0825) - 1000;
      expect(total.amount).toBe(expectedAmount);
    });

    it("should clear promotion", () => {
      const discount = Money.fromDollars(10);
      cart.applyPromotionDiscount("PROMO10", discount);
      cart.clearPromotion();

      expect(cart.appliedPromotionCode).toBeUndefined();
      expect(cart.appliedPromotionDiscount.isZero()).toBe(true);
    });
  });

  describe("checkout", () => {
    let cart: Cart;

    beforeEach(() => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      cart = new Cart("user_1", "ctx_1", expiresAt);

      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(100),
      );
      cart.addItem(item);
    });

    it("should mark as checked out", () => {
      cart.markAsCheckedOut();
      expect(cart.status).toBe(CartStatus.CHECKED_OUT);
    });
  });

  describe("cloning", () => {
    it("should clone cart with all items", () => {
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      const cart = new Cart("user_1", "ctx_1", expiresAt);

      const item = new CartItem(
        "prod_1",
        "Product",
        "SKU-001",
        1,
        Money.fromDollars(100),
      );
      cart.addItem(item);

      const cloned = cart.clone();

      expect(cloned.id).toBe(cart.id);
      expect(cloned.getItems().length).toBe(cart.getItems().length);
      expect(cloned).not.toBe(cart);
    });
  });
});
