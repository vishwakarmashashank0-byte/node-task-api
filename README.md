# Node Task API

An advanced-level **learning project** — I am currently learning backend development, so this is honest practice code, not a production service. Data is in memory and resets on restart.

## Features

- JWT auth concept: `POST /api/auth/login` issues an HS256 token; write operations require `Authorization: Bearer <token>`
- Validation: title 3–100 chars, `done` boolean, `priority` in `low|medium|high` (422 with details)
- Pagination & search: `GET /api/tasks?q=learn&page=1&limit=5&done=false`
- Consistent error handling: `{ "error": { "code", "message", "details" } }`
- Frontend UI in [`frontend/index.html`](frontend/index.html): login, search, pagination, add/delete, error display
- Tests in [`tests/server.test.js`](tests/server.test.js)

## Architecture

```
frontend/index.html  --fetch + Bearer JWT-->  server.js (Node http, no dependencies)
                                                |- signJwt / verifyJwt (crypto HMAC)
                                                |- validateTask()
                                                |- in-memory tasks[] (swap for a DB later)
```

## Run

```bash
node server.js
# http://localhost:3000/health
```

Demo login: `demo@example.com` / `demo1234`. Set `JWT_SECRET` and `PORT` via environment in real deployments.

## API

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | No | Health check |
| POST | `/api/auth/login` | No | Returns JWT |
| GET | `/api/tasks?q=&page=&limit=&done=` | No | Search + pagination |
| GET | `/api/tasks/{id}` | No | One task |
| POST | `/api/tasks` | Yes | Create, validated |
| PUT | `/api/tasks/{id}` | Yes | Update, validated |
| DELETE | `/api/tasks/{id}` | Yes | Delete |

## Tests

```bash
node --test tests/server.test.js
```

## Learning next

- Hash passwords (bcrypt) and store users in a database
- Refresh tokens, rate limiting, structured logging
- Deploy with HTTPS and a real `JWT_SECRET`

Part of my [backend-learning-projects](https://github.com/vishwakarmashashank0-byte/backend-learning-projects) series.
