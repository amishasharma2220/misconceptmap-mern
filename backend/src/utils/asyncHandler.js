// Express 4 does not catch errors from async functions.
// This wrapper forwards any rejected promise to the error handler.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
