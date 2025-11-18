import { Injectable } from "@nestjs/common";
import { Cart } from "../../common/domain/cart";
import { CartItem } from "../../common/domain/cart-item";
import {
  CartNotFoundError,
  ContextExpiredError,
  InvalidStateError,
  ItemNotFoundError,
  ValidationError,
  SalesforceError,
} from "../../common/exceptions";
import { CartRepository } from "../repositories/cart.repository";
import { SalesforceCartClient } from "../../salesforce/clients/salesforce-cart.client";
import { ProductCatalogService } from "./product-catalog.service";
import { PromotionService } from "./promotion.service";

/**
 * Primary application service for cart operations
 * Orchestrates domain logic and coordinates with infrastructure
 */
@Injectable()
export class CartService {
  constructor(
    private cartRepository: CartRepository,
    private salesforceClient: SalesforceCartClient,
    private productCatalog: ProductCatalogService,
    private promotionService: PromotionService,
  ) {}

  /**
   * Create a new cart with Salesforce context
   */
  async createCart(
    userId: string,
    marketCode: string,
    accountId: string,
  ): Promise<Cart> {
    if (!userId) {
      throw new ValidationError("userId is required");
    }
    if (!marketCode) {
      throw new ValidationError("marketCode is required");
    }
    if (!accountId) {
      throw new ValidationError("accountId is required");
    }

    try {
      const context = await this.salesforceClient.createContext(userId);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

      const cart = new Cart(userId, context.id, expiresAt);
      return this.cartRepository.save(cart);
    } catch (error) {
      if (error instanceof SalesforceError) {
        throw error;
      }
      throw new SalesforceError((error as Error).message);
    }
  }

  /**
   * Get cart by ID with expiry check
   */
  async getCart(cartId: string): Promise<Cart> {
    const cart = await this.cartRepository.findById(cartId);
    if (!cart) {
      throw new CartNotFoundError(cartId);
    }

    // Check if Salesforce context is expired
    const isValid = await this.salesforceClient.validateContext(cart.contextId);
    if (!isValid) {
      cart.markAsExpired();
      await this.cartRepository.save(cart);
      throw new ContextExpiredError();
    }

    return cart;
  }

  /**
   * Add item to cart
   */
  async addItemToCart(
    cartId: string,
    productId: string,
    quantity: number,
    metadata?: Record<string, unknown>,
  ): Promise<{ item: CartItem; cart: Cart }> {
    const cart = await this.getCart(cartId);

    if (quantity <= 0) {
      throw new ValidationError("Quantity must be positive");
    }

    // Get product from catalog
    const product = await this.productCatalog.getProduct(productId);
    if (!product) {
      throw new ValidationError(`Product ${productId} not found`);
    }

    // Create cart item
    const cartItem = new CartItem(
      product.id,
      product.name,
      product.sku,
      quantity,
      product.price,
    );

    // Add to cart
    cart.addItem(cartItem);
    await this.cartRepository.save(cart);

    return { item: cartItem, cart };
  }

  /**
   * Remove item from cart
   */
  async removeItemFromCart(
    cartId: string,
    itemId: string,
    quantityToRemove?: number,
  ): Promise<Cart> {
    const cart = await this.getCart(cartId);

    const item = cart.getItem(itemId);
    if (!item) {
      throw new ItemNotFoundError(itemId);
    }

    if (quantityToRemove && quantityToRemove > 0) {
      // Decrease quantity
      if (quantityToRemove >= item.quantity) {
        cart.removeItemById(itemId);
      } else {
        item.updateQuantity(item.quantity - quantityToRemove);
      }
    } else {
      // Remove entirely
      cart.removeItemById(itemId);
    }

    await this.cartRepository.save(cart);
    return cart;
  }

  /**
   * Get paginated cart items
   */
  async getCartItems(
    cartId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ items: CartItem[]; pagination: Record<string, number> }> {
    const cart = await this.getCart(cartId);

    const allItems = cart.getItems();
    const total = allItems.length;
    const skip = (page - 1) * limit;
    const items = allItems.slice(skip, skip + limit);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
      },
    };
  }

  /**
   * Apply promotion code to cart
   */
  async applyPromotion(
    cartId: string,
    promotionCode: string,
  ): Promise<{ promotion: any; cart: Cart }> {
    const cart = await this.getCart(cartId);

    if (cart.isEmpty()) {
      throw new InvalidStateError("Cannot apply promotion to empty cart");
    }

    // Validate promotion
    const promotion =
      await this.promotionService.validatePromotion(promotionCode);
    if (!promotion) {
      throw new ValidationError(
        `Invalid or exhausted promotion code: ${promotionCode}`,
      );
    }

    // Calculate discount
    const discount = this.promotionService.calculateDiscount(
      promotion,
      cart.getSubtotal(),
    );

    // Apply to cart
    cart.applyPromotionDiscount(promotionCode, discount);
    this.promotionService.recordPromotionUse(promotionCode);

    await this.cartRepository.save(cart);

    return {
      promotion: {
        promotionCode: promotion.code,
        description: promotion.description,
        discountAmount: discount.toJSON(),
        discountType: promotion.discountType,
        discountValue: promotion.discountValue,
      },
      cart,
    };
  }

  /**
   * Checkout cart
   */
  async checkoutCart(
    cartId: string,
    shippingAddress: Record<string, string>,
    billingAddress: Record<string, string>,
    paymentMethod: string,
  ): Promise<any> {
    const cart = await this.getCart(cartId);

    if (cart.isEmpty()) {
      throw new InvalidStateError("Cannot checkout empty cart");
    }

    if (!shippingAddress || !billingAddress || !paymentMethod) {
      throw new ValidationError(
        "shippingAddress, billingAddress, and paymentMethod are required",
      );
    }

    // Mark as checked out
    cart.markAsCheckedOut();
    await this.cartRepository.save(cart);

    return {
      cartId: cart.id,
      orderId: `order_${new Date().toISOString().split("T")[0]}_${Math.random().toString(36).substring(7)}`,
      status: cart.status,
      subtotal: cart.getSubtotal().toJSON(),
      tax: cart.calculateTax().toJSON(),
      total: cart.getTotal().toJSON(),
      items: cart.getItems().length,
      checkoutTimestamp: new Date().toISOString(),
      contextId: cart.contextId,
    };
  }

  /**
   * Get user's carts
   */
  async getUserCarts(userId: string): Promise<Cart[]> {
    return this.cartRepository.findByUserId(userId);
  }

  /**
   * Delete cart (cleanup)
   */
  async deleteCart(cartId: string): Promise<void> {
    await this.cartRepository.delete(cartId);
  }
}
