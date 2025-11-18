import { CartService } from "../../src/cart/services/cart.service";
import { CartRepository } from "../../src/cart/repositories/cart.repository";
import { SalesforceCartClient } from "../../src/salesforce/clients/salesforce-cart.client";
import { ProductCatalogService } from "../../src/cart/services/product-catalog.service";
import { PromotionService } from "../../src/cart/services/promotion.service";
import {
  CartNotFoundError,
  ContextExpiredError,
} from "../../src/common/exceptions";

describe("CartService (Integration Tests)", () => {
  let cartService: CartService;
  let cartRepository: CartRepository;
  let salesforceClient: SalesforceCartClient;
  let productCatalog: ProductCatalogService;
  let promotionService: PromotionService;

  beforeEach(() => {
    cartRepository = new CartRepository();
    salesforceClient = new SalesforceCartClient();
    salesforceClient.setFailureRate(0); // Disable random failures for tests
    productCatalog = new ProductCatalogService();
    promotionService = new PromotionService();

    cartService = new CartService(
      cartRepository,
      salesforceClient,
      productCatalog,
      promotionService,
    );
  });

  describe("createCart", () => {
    it("should create cart with context", async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");

      expect(cart.id).toBeDefined();
      expect(cart.userId).toBe("user_1");
      expect(cart.contextId).toBeDefined();
      expect(cart.isEmpty()).toBe(true);
    });

    it("should throw on missing userId", async () => {
      await expect(
        cartService.createCart("", "US", "acc_123"),
      ).rejects.toThrow();
    });

    it("should throw on Salesforce failure", async () => {
      salesforceClient.setFailureRate(1); // Force failure
      await expect(
        cartService.createCart("user_1", "US", "acc_123"),
      ).rejects.toThrow();
    });
  });

  describe("getCart", () => {
    it("should get cart by id", async () => {
      const created = await cartService.createCart("user_1", "US", "acc_123");
      const retrieved = await cartService.getCart(created.id);

      expect(retrieved.id).toBe(created.id);
    });

    it("should throw on non-existent cart", async () => {
      await expect(cartService.getCart("invalid_id")).rejects.toThrow(
        CartNotFoundError,
      );
    });

    it("should throw on expired context", async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");

      // Manually expire the context
      const context = salesforceClient.getContext(cart.contextId);
      if (context) {
        const expiredContext = new (Object.getPrototypeOf(context).constructor)(
          context.id,
          context.cartId,
          new Date(Date.now() - 1000), // 1 second in the past
        );
        (salesforceClient as any).contexts.set(context.id, expiredContext);
      }

      await expect(cartService.getCart(cart.id)).rejects.toThrow(
        ContextExpiredError,
      );
    });
  });

  describe("addItemToCart", () => {
    let cartId: string;

    beforeEach(async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");
      cartId = cart.id;
    });

    it("should add item to cart", async () => {
      const result = await cartService.addItemToCart(
        cartId,
        "prod_fiber_100",
        1,
      );

      expect(result.item).toBeDefined();
      expect(result.item.quantity).toBe(1);
      expect(result.cart.getItems().length).toBe(1);
    });

    it("should increase quantity if product already in cart", async () => {
      await cartService.addItemToCart(cartId, "prod_fiber_100", 1);
      const result = await cartService.addItemToCart(
        cartId,
        "prod_fiber_100",
        2,
      );

      expect(result.cart.getItems().length).toBe(1);
      expect(result.item.quantity).toBe(2);
    });

    it("should calculate correct totals after adding item", async () => {
      await cartService.addItemToCart(cartId, "prod_fiber_100", 1);
      const cart = await cartService.getCart(cartId);

      // prod_fiber_100 is $49.99
      expect(cart.getSubtotal().toDollars()).toBeCloseTo(49.99, 1);
      expect(cart.getTotal().toDollars()).toBeGreaterThan(49.99); // includes tax
    });

    it("should throw on invalid product", async () => {
      await expect(
        cartService.addItemToCart(cartId, "invalid_prod", 1),
      ).rejects.toThrow();
    });
  });

  describe("removeItemFromCart", () => {
    let cartId: string;

    beforeEach(async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");
      cartId = cart.id;
      await cartService.addItemToCart(cartId, "prod_fiber_100", 2);
    });

    it("should remove item from cart", async () => {
      const cartBefore = await cartService.getCart(cartId);
      const itemId = cartBefore.getItems()[0].id;

      const cartAfter = await cartService.removeItemFromCart(cartId, itemId);

      expect(cartAfter.isEmpty()).toBe(true);
    });

    it("should decrease quantity if specified", async () => {
      const cartBefore = await cartService.getCart(cartId);
      const itemId = cartBefore.getItems()[0].id;

      const cartAfter = await cartService.removeItemFromCart(cartId, itemId, 1);

      const item = cartAfter.getItems()[0];
      expect(item.quantity).toBe(1);
    });
  });

  describe("getCartItems", () => {
    let cartId: string;

    beforeEach(async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");
      cartId = cart.id;
      await cartService.addItemToCart(cartId, "prod_fiber_100", 1);
      await cartService.addItemToCart(cartId, "prod_fiber_300", 1);
    });

    it("should get paginated items", async () => {
      const result = await cartService.getCartItems(cartId, 1, 10);

      expect(result.items.length).toBe(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.total).toBe(2);
    });
  });

  describe("applyPromotion", () => {
    let cartId: string;

    beforeEach(async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");
      cartId = cart.id;
      await cartService.addItemToCart(cartId, "prod_fiber_100", 1);
    });

    it("should apply valid promotion", async () => {
      const result = await cartService.applyPromotion(cartId, "SUMMER25");

      expect(result.promotion.promotionCode).toBe("SUMMER25");
      expect(result.promotion.discountAmount.amount).toBeGreaterThan(0);
      expect(result.cart.appliedPromotionCode).toBe("SUMMER25");
    });

    it("should reduce total by promotion amount", async () => {
      const cartBefore = await cartService.getCart(cartId);
      const totalBefore = cartBefore.getTotal().amount;

      await cartService.applyPromotion(cartId, "SUMMER25");

      const cartAfter = await cartService.getCart(cartId);
      const totalAfter = cartAfter.getTotal().amount;

      expect(totalAfter).toBeLessThan(totalBefore);
    });

    it("should throw on invalid promotion code", async () => {
      await expect(
        cartService.applyPromotion(cartId, "INVALID"),
      ).rejects.toThrow();
    });

    it("should throw on empty cart", async () => {
      const emptyCart = await cartService.createCart("user_2", "US", "acc_456");
      await expect(
        cartService.applyPromotion(emptyCart.id, "SUMMER25"),
      ).rejects.toThrow();
    });
  });

  describe("checkoutCart", () => {
    let cartId: string;

    beforeEach(async () => {
      const cart = await cartService.createCart("user_1", "US", "acc_123");
      cartId = cart.id;
      await cartService.addItemToCart(cartId, "prod_fiber_100", 1);
    });

    it("should checkout cart", async () => {
      const result = await cartService.checkoutCart(
        cartId,
        { street: "123 Main" },
        { street: "456 Oak" },
        "CREDIT_CARD",
      );

      expect(result.orderId).toBeDefined();
      expect(result.status).toBe("CHECKED_OUT");
      expect(result.items).toBe(1);
    });

    it("should throw on empty cart", async () => {
      const emptyCart = await cartService.createCart("user_2", "US", "acc_456");
      await expect(
        cartService.checkoutCart(
          emptyCart.id,
          { street: "123 Main" },
          { street: "456 Oak" },
          "CREDIT_CARD",
        ),
      ).rejects.toThrow();
    });
  });
});
