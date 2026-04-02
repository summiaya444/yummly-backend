import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

// @Catch() with no args catches EVERYTHING — HTTP errors AND unexpected crashes
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // If it's a known HTTP error (e.g. 401 Unauthorized), use its status code
    // Otherwise it's an unexpected crash — return 500 Internal Server Error
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    // Every error from your API will look like this:
    // {
    //   "success": false,
    //   "statusCode": 401,
    //   "message": "Unauthorized",
    //   "path": "/api/v1/auth/login",
    //   "timestamp": "2024-01-01T00:00:00.000Z"
    // }
    const errorMessage =
      typeof message === 'object' &&
      message !== null &&
      'message' in message &&
      typeof (message as Record<string, unknown>).message === 'string'
        ? (message as Record<string, unknown>).message
        : message;

    response.status(status).json({
      success: false,
      statusCode: status,
      message: errorMessage,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
