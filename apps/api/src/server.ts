import { buildApp } from './app';
import { config } from './config';

async function start() {
  const app = await buildApp();

  try {
    await app.listen({ port: config.PORT, host: config.HOST });
    console.log(`API server listening on http://${config.HOST}:${config.PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  // Graceful shutdown
  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.once(signal, async () => {
      app.log.info({ signal }, 'Shutting down...');
      await app.close();
      process.exit(0);
    });
  });
}

start();
