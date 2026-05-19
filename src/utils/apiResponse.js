export function success(res, data, message = "Success", statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

export function paginated(res, data, pagination, message = "Success") {
  return res.json({
    success: true,
    message,
    data,
    pagination
  });
}

export function fail(res, message = "Error", statusCode = 400) {
  return res.status(statusCode).json({
    success: false,
    message
  });
}
