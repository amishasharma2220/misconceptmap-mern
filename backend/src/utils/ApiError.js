// An error with an HTTP status code. Thrown from controllers and
// turned into a JSON response by middleware/errorHandler.js.
export default class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}
