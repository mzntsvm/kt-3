const express = require('express');
const Joi = require('joi');
const prisma = require('../prisma');
const validate = require('../middleware/validate');
const { asyncHandler, httpError } = require('../middleware/errorHandler');

const router = express.Router();

const idParams = Joi.object({ id: Joi.number().integer().positive().required() });

const listQuery = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const createBody = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().trim().min(1).required(),
  role: Joi.string().valid('USER', 'ADMIN'),
});

const updateBody = Joi.object({
  email: Joi.string().email(),
  name: Joi.string().trim().min(1),
  role: Joi.string().valid('USER', 'ADMIN'),
}).min(1);

// GET /api/users — список с пагинацией
router.get(
  '/',
  validate(listQuery, 'query'),
  asyncHandler(async (req, res) => {
    const { page, limit } = req.query;

    const [total, data] = await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
    ]);

    res.json({ data, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  })
);

// GET /api/users/:id — пользователь с постами (новые сверху)
router.get(
  '/:id',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { posts: { orderBy: { createdAt: 'desc' } } },
    });
    if (!user) throw httpError(404, 'User not found');
    res.json(user);
  })
);

// POST /api/users
router.post(
  '/',
  validate(createBody),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.create({ data: req.body });
    res.status(201).json(user);
  })
);

// PATCH /api/users/:id
router.patch(
  '/:id',
  validate(idParams, 'params'),
  validate(updateBody),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(user);
  })
);

// DELETE /api/users/:id — вместе с постами пользователя (FK не даёт удалить иначе)
router.delete(
  '/:id',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.$transaction([
      prisma.post.deleteMany({ where: { authorId: id } }),
      prisma.user.delete({ where: { id } }),
    ]);
    res.status(204).end();
  })
);

module.exports = router;
