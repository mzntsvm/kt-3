const express = require('express');
const Joi = require('joi');
const prisma = require('../prisma');
const config = require('../config');
const validate = require('../middleware/validate');
const { asyncHandler, httpError } = require('../middleware/errorHandler');

const router = express.Router();

const idParams = Joi.object({ id: Joi.number().integer().positive().required() });

const listQuery = Joi.object({
  search: Joi.string().trim().allow(''),
  published: Joi.boolean(),
  authorId: Joi.number().integer().positive(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const tagsSchema = Joi.array().items(Joi.string().trim().min(1)).default([]);

const createBody = Joi.object({
  title: Joi.string().trim().min(1).required(),
  content: Joi.string().allow('', null),
  published: Joi.boolean(),
  authorId: Joi.number().integer().positive().required(),
  tags: tagsSchema,
});

const updateBody = Joi.object({
  title: Joi.string().trim().min(1),
  content: Joi.string().allow('', null),
  published: Joi.boolean(),
  authorId: Joi.number().integer().positive(),
  tags: Joi.array().items(Joi.string().trim().min(1)),
}).min(1);

const authorSelect = { select: { id: true, name: true, email: true } };

// Теги создаются через connectOrCreate по уникальному имени
const toConnectOrCreate = (names) =>
  [...new Set(names)].map((name) => ({ where: { name }, create: { name } }));

// GET /api/posts — фильтрация + пагинация
router.get(
  '/',
  validate(listQuery, 'query'),
  asyncHandler(async (req, res) => {
    const { search, published, authorId, page, limit } = req.query;

    const where = {};
    if (search) {
      where.title = config.isPostgres
        ? { contains: search, mode: 'insensitive' }
        : { contains: search }; // SQLite: LIKE уже нечувствителен к регистру (для ASCII)
    }
    if (published !== undefined) where.published = published;
    if (authorId !== undefined) where.authorId = authorId;

    const [total, data] = await Promise.all([
      prisma.post.count({ where }),
      prisma.post.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { author: authorSelect, tags: true },
      }),
    ]);

    res.json({ data, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  })
);

// GET /api/posts/:id — пост с автором и тегами
router.get(
  '/:id',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: { author: authorSelect, tags: true },
    });
    if (!post) throw httpError(404, 'Post not found');
    res.json(post);
  })
);

// POST /api/posts
router.post(
  '/',
  validate(createBody),
  asyncHandler(async (req, res) => {
    const { tags, ...data } = req.body;
    const post = await prisma.post.create({
      data: { ...data, tags: { connectOrCreate: toConnectOrCreate(tags) } },
      include: { author: authorSelect, tags: true },
    });
    res.status(201).json(post);
  })
);

// PATCH /api/posts/:id
router.patch(
  '/:id',
  validate(idParams, 'params'),
  validate(updateBody),
  asyncHandler(async (req, res) => {
    const { tags, ...data } = req.body;
    if (tags) {
      // Полная замена набора тегов
      data.tags = { set: [], connectOrCreate: toConnectOrCreate(tags) };
    }
    const post = await prisma.post.update({
      where: { id: req.params.id },
      data,
      include: { author: authorSelect, tags: true },
    });
    res.json(post);
  })
);

// DELETE /api/posts/:id
router.delete(
  '/:id',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    await prisma.post.delete({ where: { id: req.params.id } });
    res.status(204).end();
  })
);

module.exports = router;
