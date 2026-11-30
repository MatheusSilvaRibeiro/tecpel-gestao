export type ErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'UNAUTHENTICATED'
  | 'USER_INACTIVE'
  | 'USER_NOT_FOUND'
  | 'USER_ALREADY_EXISTS'
  | 'SELF_LOCKOUT'
  | 'LAST_ADMIN'
  | 'INVALID_CURRENT_PASSWORD'
  | 'FORBIDDEN'
  | 'PRODUCT_NOT_FOUND'
  | 'PRODUCT_INACTIVE'
  | 'INSUFFICIENT_STOCK'
  | 'SALE_NOT_FOUND'
  | 'PURCHASE_NOT_FOUND'
  | 'INVALID_PURCHASE'
  | 'DUPLICATE_PRODUCT'
  | 'INVALID_IMAGE'
  | 'INVALID_AUDIT_FILTER'
  | 'INVALID_AUDIT_ID'
  | 'AUDIT_NOT_FOUND'
  | 'INVALID_REPORT_FILTER'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}
