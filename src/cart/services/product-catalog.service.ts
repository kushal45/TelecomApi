import { Injectable } from "@nestjs/common";
import { Money } from "../../common/domain/money";

/**
 * Product catalog service
 * In production, this would call an external service
 */
interface Product {
  id: string;
  name: string;
  sku: string;
  price: Money;
  category: string;
}

@Injectable()
export class ProductCatalogService {
  private products: Map<string, Product> = new Map([
    [
      "prod_fiber_100",
      {
        id: "prod_fiber_100",
        name: "Fiber 100 Mbps",
        sku: "FIBER-100-M",
        price: Money.fromDollars(49.99),
        category: "BROADBAND",
      },
    ],
    [
      "prod_fiber_300",
      {
        id: "prod_fiber_300",
        name: "Fiber 300 Mbps",
        sku: "FIBER-300-M",
        price: Money.fromDollars(79.99),
        category: "BROADBAND",
      },
    ],
    [
      "prod_mobile_plan",
      {
        id: "prod_mobile_plan",
        name: "Mobile Premium Plan",
        sku: "MOBILE-PREM",
        price: Money.fromDollars(89.99),
        category: "MOBILE",
      },
    ],
    [
      "prod_tv_package",
      {
        id: "prod_tv_package",
        name: "TV Entertainment Plus",
        sku: "TV-ENT-PLUS",
        price: Money.fromDollars(59.99),
        category: "TV",
      },
    ],
  ]);

  async getProduct(productId: string): Promise<Product | null> {
    return this.products.get(productId) || null;
  }

  async getProductsByCategory(category: string): Promise<Product[]> {
    return Array.from(this.products.values()).filter(
      (p) => p.category === category,
    );
  }

  getAllProducts(): Product[] {
    return Array.from(this.products.values());
  }

  /**
   * For testing: add product
   */
  addProduct(product: Product): void {
    this.products.set(product.id, product);
  }

  /**
   * For testing: reset catalog
   */
  reset(): void {
    // Reset to default products
    this.products.clear();
    this.products.set("prod_fiber_100", {
      id: "prod_fiber_100",
      name: "Fiber 100 Mbps",
      sku: "FIBER-100-M",
      price: Money.fromDollars(49.99),
      category: "BROADBAND",
    });
    this.products.set("prod_fiber_300", {
      id: "prod_fiber_300",
      name: "Fiber 300 Mbps",
      sku: "FIBER-300-M",
      price: Money.fromDollars(79.99),
      category: "BROADBAND",
    });
    this.products.set("prod_mobile_plan", {
      id: "prod_mobile_plan",
      name: "Mobile Premium Plan",
      sku: "MOBILE-PREM",
      price: Money.fromDollars(89.99),
      category: "MOBILE",
    });
    this.products.set("prod_tv_package", {
      id: "prod_tv_package",
      name: "TV Entertainment Plus",
      sku: "TV-ENT-PLUS",
      price: Money.fromDollars(59.99),
      category: "TV",
    });
  }
}
