# kt03 — REST API блог-платформы (Express + Prisma)

## Запуск (SQLite)
```bash
npm install
cp .env.example .env        # DATABASE_URL="file:./dev.db"
npx prisma migrate dev --name init
npm run dev
```

## PostgreSQL
В `prisma/schema.prisma` замените `provider = "sqlite"` на `"postgresql"`,
в `.env` укажите `DATABASE_URL="postgresql://user:pass@localhost:5432/blog"`,
удалите папку `prisma/migrations` и выполните `npx prisma migrate dev --name init`.
Поиск `search` со `mode: 'insensitive'` включается автоматически для PostgreSQL.

## Примеры
```bash
curl -X POST localhost:3000/api/users -H 'Content-Type: application/json' \
  -d '{"email":"a@a.com","name":"Anna"}'
curl -X POST localhost:3000/api/posts -H 'Content-Type: application/json' \
  -d '{"title":"Hello","authorId":1,"published":true,"tags":["js","prisma"]}'
curl 'localhost:3000/api/posts?search=hel&published=true&page=1&limit=5'
```
