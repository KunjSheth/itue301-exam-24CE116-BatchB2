module.exports = function errorHandler(error, req, res, next) {
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.values(error.errors).map((item) => item.message)
    });
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'Duplicate value already exists' });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier' });
  }
  console.error(error);
  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'Internal server error'
  });
};
