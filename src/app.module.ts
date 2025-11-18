import { Module } from "@nestjs/common";
import { CartModule } from "./cart/cart.module";
import { SalesforceModule } from "./salesforce/salesforce.module";

@Module({
  imports: [CartModule, SalesforceModule],
})
export class AppModule {}
