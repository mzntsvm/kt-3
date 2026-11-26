require('dotenv').config();

const databaseUrl = process.env.DATABASE_URL || '';

module.exports = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl,
  // mode: 'insensitive' поддерживается только PostgreSQL
  isPostgres: /^postgres(ql)?:/.test(databaseUrl),
};
