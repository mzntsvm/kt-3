/**
 * Валидация части запроса (body | query | params) схемой Joi.
 * Очищенные и приведённые к типам значения записываются обратно в req.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    return res.status(400).json({
      error: 'Validation error',
      details: error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      })),
    });
  }

  req[source] = value;
  next();
};

module.exports = validate;
