import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsOptional,
  IsObject,
} from "class-validator";

export class CreateCartDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsString()
  @IsNotEmpty()
  marketCode!: string;

  @IsString()
  @IsNotEmpty()
  accountId!: string;
}

export class AddItemDto {
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsNumber()
  @IsPositive()
  quantity!: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class RemoveItemDto {
  @IsOptional()
  @IsNumber()
  @IsPositive()
  quantity?: number;
}

export class ApplyPromotionDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsOptional()
  @IsString()
  tier?: string;
}

export class CheckoutDto {
  @IsObject()
  @IsNotEmpty()
  shippingAddress!: Record<string, string>;

  @IsObject()
  @IsNotEmpty()
  billingAddress!: Record<string, string>;

  @IsString()
  @IsNotEmpty()
  paymentMethod!: string;
}

export class PaginationDto {
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  limit?: number = 20;
}
