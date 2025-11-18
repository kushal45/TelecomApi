/**
 * Cart item entity - represents a product line in the cart
 */
import { Money } from "./money";
import { v4 as uuidv4 } from "uuid";

export class CartItem {
  readonly id: string;
  readonly createdAt: Date;
  updatedAt: Date;

  constructor(
    readonly productId: string,
    readonly productName: string,
    readonly sku: string,
    public quantity: number,
    readonly unitPrice: Money,
    public discount: Money = Money.zero(unitPrice.currency),
    id?: string,
    createdAt?: Date,
  ) {
    this.id = id || uuidv4();
    this.createdAt = createdAt || new Date();
    this.updatedAt = new Date();

    if (quantity <= 0) {
      throw new Error("Quantity must be positive");
    }
  }

  getLineTotal(): Money {
    const gross = this.unitPrice.multiply(this.quantity);
    return gross.subtract(this.discount);
  }

  updateQuantity(newQuantity: number): void {
    if (newQuantity <= 0) {
      throw new Error("Quantity must be positive");
    }
    this.quantity = newQuantity;
    this.updatedAt = new Date();
  }

  applyDiscount(discountAmount: Money): void {
    if (discountAmount.amount > this.getLineTotal().amount) {
      throw new Error("Discount cannot exceed line total");
    }
    this.discount = discountAmount;
    this.updatedAt = new Date();
  }

  clone(): CartItem {
    return new CartItem(
      this.productId,
      this.productName,
      this.sku,
      this.quantity,
      this.unitPrice,
      this.discount,
      this.id,
      this.createdAt,
    );
  }

  toJSON() {
    return {
      id: this.id,
      productId: this.productId,
      productName: this.productName,
      sku: this.sku,
      quantity: this.quantity,
      unitPrice: this.unitPrice.toJSON(),
      discount: this.discount.toJSON(),
      lineTotal: this.getLineTotal().toJSON(),
    };
  }
}
