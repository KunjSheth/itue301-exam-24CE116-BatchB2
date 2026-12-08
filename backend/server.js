require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');
require('./listeners/reminderListener');

const app = express();
app.use(requestLogger);
app.use(cors());
app.use(express.json());
app.use('/api/v1', routes);
app.use(notFound);
app.use(errorHandler);

async function start() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required');
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log('[MongoDB] connected');
  app.listen(process.env.PORT || 5000, () => {
    console.log(`[Server] http://localhost:${process.env.PORT || 5000}`);
  });
}

start().catch((error) => {
  console.error('[Server] startup failed:', error.message);
  process.exit(1);
});
