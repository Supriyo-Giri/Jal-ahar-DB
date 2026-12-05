/**
 * Custom HTTP error with status code and optional details.
 */
export class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Wrap async Express route handlers to forward rejections to error middleware.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Handle unmatched routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler supporting Mongoose and custom ApiError instances.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
  }

  // Mongoose validation error
  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details,
    });
  }

  // Mongoose duplicate key error (e.g., duplicate record_id)
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      error: 'Duplicate record key',
      details: err.keyValue,
    });
  }

  // Mongoose cast error (e.g., invalid ObjectId or number type)
  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: `Invalid value for ${err.path}`,
    });
  }

  // Malformed JSON request body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON payload',
    });
  }

  const statusCode = err?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    error: err?.message || 'Internal server error',
  });
}

