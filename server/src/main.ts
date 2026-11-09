import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

async function startServer() {
  const app = await NestFactory.create(AppModule); // express.json() ist bereits active
  configureApp(app);
  await app.listen(process.env.PORT ?? 5000);
}
startServer();
