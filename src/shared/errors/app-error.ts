export type AppErrorCode =
  | 'INVALID_INPUT'
  | 'UNSUPPORTED_MEDIA'
  | 'NOT_FOUND'
  | 'AUTHENTICATION_ERROR'
  | 'AUTHORIZATION_ERROR'
  | 'RATE_LIMITED'
  | 'PROVIDER_TIMEOUT'
  | 'EXTERNAL_SERVICE_ERROR'
  | 'INVALID_MODEL_RESPONSE'
  | 'VERIFICATION_ERROR'
  | 'CONFIGURATION_ERROR'
  | 'INTERNAL_ERROR';

export interface ValidationErrorDetail {
  readonly path: string;
  readonly message: string;
}

export interface PublicErrorResponse {
  readonly error: {
    readonly code: AppErrorCode;
    readonly message: string;
    readonly recoveryGuidance: string;
    readonly retryable: boolean;
    readonly requestId: string;
    readonly details?: readonly ValidationErrorDetail[];
  };
}

interface AppErrorOptions {
  readonly code: AppErrorCode;
  readonly httpStatus: number;
  readonly userMessage: string;
  readonly recoveryGuidance: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
  readonly details?: readonly ValidationErrorDetail[];
  readonly internalDetail?: string;
  readonly cause?: unknown;
}

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly httpStatus: number;
  readonly userMessage: string;
  readonly recoveryGuidance: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds: number | undefined;
  readonly details: readonly ValidationErrorDetail[] | undefined;
  readonly internalDetail: string | undefined;

  constructor(options: AppErrorOptions) {
    super(options.internalDetail ?? options.userMessage, { cause: options.cause });
    this.name = 'AppError';
    this.code = options.code;
    this.httpStatus = options.httpStatus;
    this.userMessage = options.userMessage;
    this.recoveryGuidance = options.recoveryGuidance;
    this.retryable = options.retryable;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.details = options.details;
    this.internalDetail = options.internalDetail;
  }

  toPublicResponse(requestId: string): PublicErrorResponse {
    return {
      error: {
        code: this.code,
        message: this.userMessage,
        recoveryGuidance: this.recoveryGuidance,
        retryable: this.retryable,
        requestId,
        ...(this.details && this.details.length > 0 ? { details: [...this.details] } : {}),
      },
    };
  }
}

export function normalizeUnknownError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  return new AppError({
    code: 'INTERNAL_ERROR',
    httpStatus: 500,
    userMessage: 'An unexpected processing error occurred.',
    recoveryGuidance:
      'Please retry your request. If this is an emergency, contact 911 or local emergency services immediately.',
    retryable: true,
    internalDetail: error instanceof Error ? error.message : 'Unknown non-error exception',
    cause: error,
  });
}
