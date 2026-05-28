import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { connectRedis } from './utils/redis';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectRedis();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
