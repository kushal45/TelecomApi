import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpCode,
} from "@nestjs/common";
import { CartService } from "./services/cart.service";
import {
  CreateCartDto,
  AddItemDto,
  ApplyPromotionDto,
  CheckoutDto,
} from "./dto/cart.dto";

@Controller("api/v1/carts")
export class CartController {
  constructor(private cartService: CartService) {}

  /**
   * POST /api/v1/carts
   * Create a new cart
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createCart(@Body() createCartDto: CreateCartDto) {
    return this.cartService.createCart(
      createCartDto.userId,
      createCartDto.marketCode,
      createCartDto.accountId,
    );
  }

  /**
   * GET /api/v1/carts/:cartId
   * Get cart details
   */
  @Get(":cartId")
  async getCart(@Param("cartId") cartId: string) {
    return this.cartService.getCart(cartId);
  }

  /**
   * POST /api/v1/carts/:cartId/items
   * Add item to cart
   */
  @Post(":cartId/items")
  @HttpCode(HttpStatus.OK)
  async addItem(
    @Param("cartId") cartId: string,
    @Body() addItemDto: AddItemDto,
  ) {
    const result = await this.cartService.addItemToCart(
      cartId,
      addItemDto.productId,
      addItemDto.quantity,
      addItemDto.metadata,
    );

    return {
      item: result.item,
      cart: {
        cartId: result.cart.id,
        subtotal: result.cart.getSubtotal(),
        tax: result.cart.calculateTax(),
        total: result.cart.getTotal(),
      },
    };
  }

  /**
   * DELETE /api/v1/carts/:cartId/items/:itemId
   * Remove item from cart
   */
  @Delete(":cartId/items/:itemId")
  @HttpCode(HttpStatus.OK)
  async removeItem(
    @Param("cartId") cartId: string,
    @Param("itemId") itemId: string,
    @Query("quantity") quantity?: string,
  ) {
    const quantityNum = quantity ? parseInt(quantity, 10) : undefined;
    const updatedCart = await this.cartService.removeItemFromCart(
      cartId,
      itemId,
      quantityNum,
    );

    return {
      success: true,
      message: "Item removed from cart",
      cartId: updatedCart.id,
      subtotal: updatedCart.getSubtotal(),
      tax: updatedCart.calculateTax(),
      total: updatedCart.getTotal(),
    };
  }

  /**
   * GET /api/v1/carts/:cartId/items
   * List cart items
   */
  @Get(":cartId/items")
  async listItems(
    @Param("cartId") cartId: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 20;

    return this.cartService.getCartItems(cartId, pageNum, limitNum);
  }

  /**
   * POST /api/v1/carts/:cartId/promotions
   * Apply promotion code to cart
   */
  @Post(":cartId/promotions")
  @HttpCode(HttpStatus.OK)
  async applyPromotion(
    @Param("cartId") cartId: string,
    @Body() applyPromotionDto: ApplyPromotionDto,
  ) {
    const result = await this.cartService.applyPromotion(
      cartId,
      applyPromotionDto.code,
    );

    return {
      ...result.promotion,
      cartId: result.cart.id,
      subtotal: result.cart.getSubtotal(),
      discountedSubtotal: result.cart
        .getSubtotal()
        .subtract(result.promotion.discountAmount),
      tax: result.cart.calculateTax(),
      total: result.cart.getTotal(),
    };
  }

  /**
   * POST /api/v1/carts/:cartId/checkout
   * Checkout cart
   */
  @Post(":cartId/checkout")
  @HttpCode(HttpStatus.OK)
  async checkout(
    @Param("cartId") cartId: string,
    @Body() checkoutDto: CheckoutDto,
  ) {
    return this.cartService.checkoutCart(
      cartId,
      checkoutDto.shippingAddress,
      checkoutDto.billingAddress,
      checkoutDto.paymentMethod,
    );
  }
}
