const express = require('express');
const config = require('./config');
const usersRouter = require('./routes/users');
const postsRouter = require('./routes/posts');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

app.use(express.json());

app.use('/api/users', usersRouter);
app.use('/api/posts', postsRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});

module.exports = app;
