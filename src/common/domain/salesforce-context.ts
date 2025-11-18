/**
 * Salesforce context value object
 */
export class SalesforceContext {
  readonly id: string;
  readonly cartId: string;
  readonly expiresAt: Date;
  readonly createdAt: Date;

  constructor(id: string, cartId: string, expiresAt: Date, createdAt?: Date) {
    this.id = id;
    this.cartId = cartId;
    this.expiresAt = expiresAt;
    this.createdAt = createdAt || new Date();
  }

  isExpired(): boolean {
    return this.expiresAt < new Date();
  }

  getRemainingTTL(): number {
    const remaining = this.expiresAt.getTime() - new Date().getTime();
    return Math.max(0, remaining);
  }

  toJSON() {
    return {
      id: this.id,
      cartId: this.cartId,
      expiresAt: this.expiresAt.toISOString(),
      createdAt: this.createdAt.toISOString(),
    };
  }
}
