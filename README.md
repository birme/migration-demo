# migration-demo

A sample Task Manager REST API built with Node.js, TypeScript, and Express. Uses PostgreSQL for persistent storage and Valkey for caching. Intended for demonstrating OSC import/migrate functionality.

## Quick start with Docker Compose

```bash
docker-compose up --build
```

The API will be available at `http://localhost:3000`.

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | Health check; returns db and cache status |
| GET | /tasks | List all tasks (cached 30s) |
| GET | /tasks/:id | Get a single task by ID (cached 60s) |
| POST | /tasks | Create a task (`title` required, `description` optional) |
| PUT | /tasks/:id | Update a task's `title`, `description`, or `completed` |
| DELETE | /tasks/:id | Delete a task |

### Example

```bash
# Create a task
curl -X POST http://localhost:3000/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Buy groceries","description":"Milk, eggs, bread"}'

# List tasks
curl http://localhost:3000/tasks

# Mark complete
curl -X PUT http://localhost:3000/tasks/1 \
  -H 'Content-Type: application/json' \
  -d '{"completed":true}'

# Delete
curl -X DELETE http://localhost:3000/tasks/1
```

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| DATABASE_URL | (required) | PostgreSQL connection string |
| VALKEY_URL | redis://localhost:6379 | Valkey/Redis connection URL |
| PORT | 3000 | HTTP port the server listens on |

## Local development without Docker

Prerequisites: Node.js 20+, a running PostgreSQL instance, a running Valkey or Redis instance.

```bash
npm install
cp .env.example .env
# Edit .env with your local connection strings
npm run dev
```
