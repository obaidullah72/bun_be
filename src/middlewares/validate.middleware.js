export function validate(schema) {
  return function (req, res, next) {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map(function (issue) {
        return `${issue.path.join(".")}: ${issue.message}`;
      });
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors
      });
    }

    req.body = result.data;
    next();
  };
}
