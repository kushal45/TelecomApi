import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { ApplicationException } from "../exceptions";
import { v4 as uuidv4 } from "uuid";

interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  message: string;
  error: string;
  correlationId: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);
  private correlationId: string = "";

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse();
    this.correlationId = uuidv4();

    let statusCode: number;
    let message: string;
    let errorCode: string;

    if (exception instanceof ApplicationException) {
      statusCode = exception.statusCode;
      message = exception.message;
      errorCode = exception.errorCode;
      this.logger.warn(
        `[${this.correlationId}] Application Exception: ${errorCode} - ${message}`,
      );
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      message =
        typeof exceptionResponse === "object" &&
        "message" in (exceptionResponse as any)
          ? (exceptionResponse as any).message
          : exception.message;
      errorCode = exception.name;
      this.logger.warn(
        `[${this.correlationId}] HTTP Exception: ${statusCode} - ${message}`,
      );
    } else if (exception instanceof Error) {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = exception.message || "Internal server error";
      errorCode = "INTERNAL_ERROR";
      this.logger.error(
        `[${this.correlationId}] Unhandled Error: ${message}`,
        exception.stack,
      );
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = "Internal server error";
      errorCode = "UNKNOWN_ERROR";
      this.logger.error(`[${this.correlationId}] Unknown error:`, exception);
    }

    const errorResponse: ErrorResponse = {
      statusCode,
      timestamp: new Date().toISOString(),
      path: request.url || "/",
      message,
      error: errorCode,
      correlationId: this.correlationId,
    };

    response.status(statusCode).json(errorResponse);
  }
}
