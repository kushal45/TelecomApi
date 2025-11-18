/**
 * Cart aggregate root - represents shopping cart
 */
import { Money } from "./money";
import { CartItem } from "./cart-item";
import { v4 as uuidv4 } from "uuid";

export enum CartStatus {
  ACTIVE = "ACTIVE",
  EXPIRED = "EXPIRED",
  CHECKED_OUT = "CHECKED_OUT",
}

export class Cart {
  readonly id: string;
  readonly userId: string;
  readonly contextId: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  status: CartStatus = CartStatus.ACTIVE;
  private items: Map<string, CartItem> = new Map();
  appliedPromotionCode?: string;
  appliedPromotionDiscount: Money;
  private readonly currency: string;

  constructor(
    userId: string,
    contextId: string,
    expiresAt: Date,
    currency = "USD",
    id?: string,
    createdAt?: Date,
  ) {
    this.id = id || uuidv4();
    this.userId = userId;
    this.contextId = contextId;
    this.createdAt = createdAt || new Date();
    this.expiresAt = expiresAt;
    this.currency = currency;
    this.appliedPromotionDiscount = Money.zero(currency);
  }

  isExpired(): boolean {
    return this.expiresAt < new Date();
  }

  markAsExpired(): void {
    this.status = CartStatus.EXPIRED;
  }

  markAsCheckedOut(): void {
    this.status = CartStatus.CHECKED_OUT;
  }

  addItem(item: CartItem): void {
    // Check if item already exists
    const existing = this.items.get(item.productId);
    if (existing) {
      existing.updateQuantity(existing.quantity + item.quantity);
    } else {
      if (this.items.size >= 50) {
        throw new Error("Cart exceeds maximum items limit (50)");
      }
      this.items.set(item.productId, item);
    }
  }

  removeItem(itemId: string): CartItem | null {
    const item = this.items.get(itemId);
    if (item) {
      this.items.delete(itemId);
    }
    return item || null;
  }

  removeItemById(itemId: string): void {
    // Linear search for item by id
    for (const [key, item] of this.items.entries()) {
      if (item.id === itemId) {
        this.items.delete(key);
        return;
      }
    }
  }

  getItem(itemId: string): CartItem | undefined {
    // Linear search for item by id
    for (const item of this.items.values()) {
      if (item.id === itemId) {
        return item;
      }
    }
    return undefined;
  }

  getItems(): CartItem[] {
    return Array.from(this.items.values());
  }

  getItemsByProductId(productId: string): CartItem | undefined {
    return this.items.get(productId);
  }

  isEmpty(): boolean {
    return this.items.size === 0;
  }

  getSubtotal(): Money {
    return Array.from(this.items.values()).reduce(
      (acc, item) => acc.add(item.getLineTotal()),
      Money.zero(this.currency),
    );
  }

  calculateTax(taxRate: number = 0.0825): Money {
    // Default CA tax rate
    return this.getSubtotal().multiply(taxRate);
  }

  getTotal(): Money {
    const subtotal = this.getSubtotal();
    const tax = this.calculateTax();
    const total = subtotal.add(tax);
    return total.subtract(this.appliedPromotionDiscount);
  }

  applyPromotionDiscount(code: string, discountAmount: Money): void {
    if (discountAmount.amount > this.getSubtotal().amount) {
      throw new Error("Promotion discount exceeds cart subtotal");
    }
    this.appliedPromotionCode = code;
    this.appliedPromotionDiscount = discountAmount;
  }

  clearPromotion(): void {
    this.appliedPromotionCode = undefined;
    this.appliedPromotionDiscount = Money.zero(this.currency);
  }

  clone(): Cart {
    const cloned = new Cart(
      this.userId,
      this.contextId,
      this.expiresAt,
      this.currency,
      this.id,
      this.createdAt,
    );
    cloned.status = this.status;
    cloned.appliedPromotionCode = this.appliedPromotionCode;
    cloned.appliedPromotionDiscount = this.appliedPromotionDiscount;

    for (const item of this.items.values()) {
      cloned.items.set(item.productId, item.clone());
    }

    return cloned;
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      contextId: this.contextId,
      items: this.getItems().map((item) => item.toJSON()),
      subtotal: this.getSubtotal().toJSON(),
      tax: this.calculateTax().toJSON(),
      total: this.getTotal().toJSON(),
      status: this.status,
      appliedPromotionCode: this.appliedPromotionCode,
      createdAt: this.createdAt.toISOString(),
      expiresAt: this.expiresAt.toISOString(),
    };
  }
}
