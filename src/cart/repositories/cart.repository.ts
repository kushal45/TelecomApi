import { Injectable } from "@nestjs/common";
import { Cart } from "../../common/domain/cart";

/**
 * In-memory cart repository
 * Stores carts indexed by cartId
 */
@Injectable()
export class CartRepository {
  private carts: Map<string, Cart> = new Map();

  async save(cart: Cart): Promise<Cart> {
    this.carts.set(cart.id, cart);
    return cart;
  }

  async findById(cartId: string): Promise<Cart | null> {
    return this.carts.get(cartId) || null;
  }

  async findByUserId(userId: string): Promise<Cart[]> {
    return Array.from(this.carts.values()).filter(
      (cart) => cart.userId === userId,
    );
  }

  async delete(cartId: string): Promise<void> {
    this.carts.delete(cartId);
  }

  /**
   * For testing: get all carts
   */
  getAllCarts(): Cart[] {
    return Array.from(this.carts.values());
  }

  /**
   * For testing: reset all carts
   */
  reset(): void {
    this.carts.clear();
  }
}
