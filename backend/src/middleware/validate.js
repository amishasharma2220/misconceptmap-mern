import ApiError from "../utils/ApiError.js";

// validate({ body: zodSchema, params: zodSchema, query: zodSchema })
// Replaces req.body / req.params / req.query with the parsed (cleaned) values.
export default function validate(schemas) {
  return (req, res, next) => {
    for (const key of ["params", "query", "body"]) {
      if (!schemas[key]) continue;
      const result = schemas[key].safeParse(req[key]);
      if (!result.success) {
        const details = result.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        }));
        return next(new ApiError(400, details[0].message, details));
      }
      req[key] = result.data;
    }
    next();
  };
}
