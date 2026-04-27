import { Router, Request, Response } from 'express';
import * as db from '../db';
import * as cache from '../cache';

const router = Router();

interface Task {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
  created_at: Date;
  updated_at: Date;
}

// GET / — list all tasks
router.get('/', async (_req: Request, res: Response) => {
  try {
    const cached = await cache.get('tasks:list');
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const tasks = await db.query<Task>('SELECT * FROM tasks ORDER BY created_at DESC');
    await cache.set('tasks:list', JSON.stringify(tasks), 30);
    return res.json(tasks);
  } catch (err) {
    console.error('GET /tasks error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /:id — get single task
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const numId = parseInt(id, 10);

  if (isNaN(numId)) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  try {
    const cacheKey = `tasks:${numId}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const rows = await db.query<Task>('SELECT * FROM tasks WHERE id = $1', [numId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await cache.set(cacheKey, JSON.stringify(rows[0]), 60);
    return res.json(rows[0]);
  } catch (err) {
    console.error(`GET /tasks/${id} error:`, err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST / — create task
router.post('/', async (req: Request, res: Response) => {
  const { title, description } = req.body as { title?: string; description?: string };

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'title is required' });
  }

  try {
    const rows = await db.query<Task>(
      'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING *',
      [title.trim(), description ?? null]
    );

    await cache.del('tasks:list');
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('POST /tasks error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /:id — update task
router.put('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const numId = parseInt(id, 10);

  if (isNaN(numId)) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const { title, description, completed } = req.body as {
    title?: string;
    description?: string;
    completed?: boolean;
  };

  try {
    const existing = await db.query<Task>('SELECT * FROM tasks WHERE id = $1', [numId]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const current = existing[0];
    const newTitle = title !== undefined ? title.trim() : current.title;
    const newDescription = description !== undefined ? description : current.description;
    const newCompleted = completed !== undefined ? completed : current.completed;

    const rows = await db.query<Task>(
      `UPDATE tasks
       SET title = $1, description = $2, completed = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [newTitle, newDescription, newCompleted, numId]
    );

    await cache.del('tasks:list');
    await cache.del(`tasks:${numId}`);
    return res.json(rows[0]);
  } catch (err) {
    console.error(`PUT /tasks/${id} error:`, err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /:id — delete task
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const numId = parseInt(id, 10);

  if (isNaN(numId)) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  try {
    const rows = await db.query<Task>('DELETE FROM tasks WHERE id = $1 RETURNING *', [numId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await cache.del('tasks:list');
    await cache.del(`tasks:${numId}`);
    return res.json({ message: 'Task deleted', task: rows[0] });
  } catch (err) {
    console.error(`DELETE /tasks/${id} error:`, err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
