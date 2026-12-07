# KIKO-TUBE Presence Backend

Small heartbeat + TTL presence backend for the "connected users" counter.

## Run
```bash
npm start
```

## Endpoints
- `POST /heartbeat` body: `{ "id": "<anonymous-session-id>" }` -> `{ "active": <n>, "ttlMs": 90000 }`
- `GET /count` -> `{ "active": <n>, "ttlMs": 90000 }`
- `GET /health`

A session is counted as connected if a heartbeat was received within the last 90 seconds.
