import { Module } from "@nestjs/common";
import { CartController } from "./cart.controller";
import { CartService } from "./services/cart.service";
import { CartRepository } from "./repositories/cart.repository";
import { ProductCatalogService } from "./services/product-catalog.service";
import { PromotionService } from "./services/promotion.service";
import { SalesforceModule } from "../salesforce/salesforce.module";

@Module({
  imports: [SalesforceModule],
  controllers: [CartController],
  providers: [
    CartService,
    CartRepository,
    ProductCatalogService,
    PromotionService,
  ],
  exports: [
    CartService,
    CartRepository,
    ProductCatalogService,
    PromotionService,
  ],
})
export class CartModule {}
