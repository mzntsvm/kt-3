const { Prisma } = require('@prisma/client');

/** Обёртка для async-обработчиков (Express 4 сам не ловит rejected promises). */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/** Создаёт ошибку с HTTP-статусом. */
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  // Некорректный JSON в теле запроса
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return res.status(409).json({
          error: `Unique constraint failed on: ${[].concat(err.meta?.target || []).join(', ')}`,
        });
      case 'P2025':
        return res.status(404).json({ error: 'Record not found' });
      case 'P2003':
        return res.status(400).json({ error: 'Related record does not exist' });
      default:
        break;
    }
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};

module.exports = { errorHandler, notFound, asyncHandler, httpError };
