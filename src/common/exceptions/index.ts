/**
 * Base custom exception for the application
 */
export abstract class ApplicationException extends Error {
  abstract statusCode: number;
  abstract errorCode: string;

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, ApplicationException.prototype);
  }
}

export class CartNotFoundError extends ApplicationException {
  statusCode = 404;
  errorCode = "CART_NOT_FOUND";

  constructor(cartId: string) {
    super(`Cart with id ${cartId} not found`);
    Object.setPrototypeOf(this, CartNotFoundError.prototype);
  }
}

export class ContextExpiredError extends ApplicationException {
  statusCode = 410;
  errorCode = "CONTEXT_EXPIRED";

  constructor() {
    super("Salesforce cart context has expired");
    Object.setPrototypeOf(this, ContextExpiredError.prototype);
  }
}

export class InvalidStateError extends ApplicationException {
  statusCode = 409;
  errorCode = "INVALID_STATE";

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, InvalidStateError.prototype);
  }
}

export class ValidationError extends ApplicationException {
  statusCode = 400;
  errorCode = "VALIDATION_ERROR";

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class SalesforceError extends ApplicationException {
  statusCode = 502;
  errorCode = "SALESFORCE_ERROR";

  constructor(message: string) {
    super(`Salesforce integration failed: ${message}`);
    Object.setPrototypeOf(this, SalesforceError.prototype);
  }
}

export class ItemNotFoundError extends ApplicationException {
  statusCode = 404;
  errorCode = "ITEM_NOT_FOUND";

  constructor(itemId: string) {
    super(`Cart item with id ${itemId} not found`);
    Object.setPrototypeOf(this, ItemNotFoundError.prototype);
  }
}

export class PromotionError extends ApplicationException {
  statusCode = 409;
  errorCode = "PROMOTION_ERROR";

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, PromotionError.prototype);
  }
}
