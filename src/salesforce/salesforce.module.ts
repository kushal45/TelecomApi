import { Module, Provider } from "@nestjs/common";
import { SalesforceCartClient } from "./clients/salesforce-cart.client";
import { ISalesforceCartClient } from "./interfaces/salesforce-cart.interface";

const salesforceProvider: Provider = {
  provide: "ISalesforceCartClient",
  useClass: SalesforceCartClient,
};

@Module({
  providers: [SalesforceCartClient, salesforceProvider],
  exports: [SalesforceCartClient, "ISalesforceCartClient"],
})
export class SalesforceModule {}
