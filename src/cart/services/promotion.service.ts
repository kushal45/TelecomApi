import { Injectable } from "@nestjs/common";
import { Money } from "../../common/domain/money";

/**
 * Promotion service
 * Manages promotion codes and discounts
 */
export interface Promotion {
  code: string;
  description: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number; // percentage (e.g., 25) or amount in cents
  tier: "STANDARD" | "GOLD" | "PLATINUM";
  minCartValue?: Money;
  maxUses?: number;
  currentUses: number;
}

@Injectable()
export class PromotionService {
  private promotions: Map<string, Promotion> = new Map([
    [
      "SUMMER25",
      {
        code: "SUMMER25",
        description: "25% off fiber plans",
        discountType: "PERCENTAGE",
        discountValue: 25,
        tier: "STANDARD",
        maxUses: 1000,
        currentUses: 0,
      },
    ],
    [
      "NEWUSER100",
      {
        code: "NEWUSER100",
        description: "$100 off any plan",
        discountType: "FIXED",
        discountValue: 10000, // $100 in cents
        tier: "STANDARD",
        maxUses: 5000,
        currentUses: 0,
      },
    ],
    [
      "GOLD50",
      {
        code: "GOLD50",
        description: "50% off for gold members",
        discountType: "PERCENTAGE",
        discountValue: 50,
        tier: "GOLD",
        maxUses: 500,
        currentUses: 0,
      },
    ],
  ]);

  async validatePromotion(code: string): Promise<Promotion | null> {
    const promo = this.promotions.get(code);
    if (!promo) {
      return null;
    }

    if (promo.maxUses && promo.currentUses >= promo.maxUses) {
      return null; // Promotion exhausted
    }

    return promo;
  }

  calculateDiscount(promotion: Promotion, cartSubtotal: Money): Money {
    if (promotion.discountType === "PERCENTAGE") {
      const percentage = promotion.discountValue / 100;
      return cartSubtotal.multiply(percentage);
    } else {
      // FIXED amount
      const fixedAmount = new Money(
        promotion.discountValue,
        cartSubtotal.currency,
      );
      // Don't let discount exceed subtotal
      return fixedAmount.amount > cartSubtotal.amount
        ? cartSubtotal
        : fixedAmount;
    }
  }

  recordPromotionUse(code: string): void {
    const promo = this.promotions.get(code);
    if (promo) {
      promo.currentUses++;
    }
  }

  getPromotion(code: string): Promotion | undefined {
    return this.promotions.get(code);
  }

  /**
   * For testing: add promotion
   */
  addPromotion(promotion: Promotion): void {
    this.promotions.set(promotion.code, promotion);
  }

  /**
   * For testing: reset promotions
   */
  reset(): void {
    for (const promo of this.promotions.values()) {
      promo.currentUses = 0;
    }
  }
}
