import 'dotenv/config';
import express from 'express';
import { initDB, ping as dbPing } from './db';
import { connectCache, ping as cachePing } from './cache';
import tasksRouter from './routes/tasks';

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json());

app.get('/health', async (_req, res) => {
  const [db, cache] = await Promise.all([dbPing(), cachePing()]);
  res.json({ status: 'ok', db, cache });
});

app.use('/tasks', tasksRouter);

async function start(): Promise<void> {
  try {
    await connectCache();
    console.log('Connected to Valkey cache');

    await initDB();
    console.log('Connected to PostgreSQL and initialized schema');

    app.listen(port, () => {
      console.log(`Task Manager API listening on port ${port}`);
    });
  } catch (err) {
    console.error('Startup failed:', err);
    process.exit(1);
  }
}

start();
