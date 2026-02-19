# Eventually Consistent Form

A web app demonstrating eventual consistency patterns: optimistic UI updates, automatic retries with exponential backoff, and idempotent submissions.

## Tech Stack

- **Client:** React 19, TypeScript, Vite 7
- **Server:** NestJS 11, TypeScript

## Getting Started

### Prerequisites

- Node.js >= 18

### Install & Run

```bash
# Server (terminal 1)
cd server
npm install
npm run start:dev
# → http://localhost:3000

# Client (terminal 2)
cd client
npm install
npm run dev
# → http://localhost:5173
```

### Run Tests

```bash
cd server
npm test          # unit tests
npm run test:e2e  # e2e tests
```

---

## Architecture

### Mock API Behavior

The `POST /submissions` endpoint randomly simulates one of three outcomes:

| Outcome           | Probability | Behavior                              |
|--------------------|-------------|---------------------------------------|
| Immediate success  | 40%         | Returns `200` immediately             |
| Temporary failure  | 30%         | Returns `503 Service Unavailable`     |
| Delayed success    | 30%         | Returns `200` after 5–10 second delay |

### State Transitions

Each submission goes through a state machine on the client:

```
           submit
  ┌─────────────────────┐
  │                     ▼
IDLE ──────────────► PENDING ──────────────► SUCCESS
                       │
                       │ (503 response)
                       ▼
                    RETRYING ──────────────► SUCCESS
                       │
                       │ (max retries exceeded)
                       ▼
                     FAILED
                       │
                       ├──► (user clicks Retry) ──► PENDING
                       └──► (user clicks Dismiss) ──► removed
```

| State      | UI Behavior                                        |
|------------|----------------------------------------------------|
| `idle`     | Form is enabled and ready for input                |
| `pending`  | Form is disabled, yellow "Pending" badge shown     |
| `retrying` | Pulsing orange "Retrying (N/3)" badge, form locked |
| `success`  | Green "Success" badge, added to submissions list   |
| `failed`   | Red "Failed" badge with error, Retry/Dismiss shown |

### Retry Logic

When the API returns `503`:

1. The submission transitions to `retrying` state
2. Waits with **exponential backoff**: 1s, 2s, 4s (formula: `1000ms * 2^attempt`)
3. Retries up to **3 times** automatically
4. If all retries fail, transitions to `failed` with a manual Retry option
5. Delayed responses (5–10s) are handled normally — the request stays in `pending` until the server responds

### How Duplicates Are Prevented

Duplicates are prevented at three layers:

#### 1. Client-side: Form Lock

While a submission is in `pending` or `retrying` state, the submit button is disabled. This prevents the user from accidentally firing concurrent requests.

#### 2. Client-side: Idempotency Key

Each submission generates a unique `crypto.randomUUID()` key, sent as an `idempotency-key` HTTP header. This key stays the same across retries of the same submission, ensuring the server sees all retries as a single logical operation.

#### 3. Server-side: Idempotency Index

The server maintains an in-memory map of `idempotencyKey → submissionId`. On each request:
- If the key has already been processed, the server returns the **cached result** without creating a new record
- If the key is new, the server processes normally and indexes the result
- This guarantees at-most-once processing per idempotency key, even if the client sends the request multiple times

```
Client                          Server
  │                               │
  │── POST {key: "abc-123"} ─────►│ key "abc-123" not found
  │                               │ → roll random behavior
  │◄── 503 ──────────────────────│ → 503 (no record created)
  │                               │
  │── POST {key: "abc-123"} ─────►│ key "abc-123" still not found
  │                               │ → roll random behavior
  │◄── 200 {id: "sub-1"} ───────│ → success, index key → sub-1
  │                               │
  │── POST {key: "abc-123"} ─────►│ key "abc-123" found → sub-1
  │◄── 200 {id: "sub-1"} ───────│ → return cached (no duplicate)
```

## Project Structure

```
├── client/
│   └── src/
│       ├── components/          # UI components
│       │   ├── SubmissionForm   # Email + amount form
│       │   ├── SubmissionList   # Renders pending + completed items
│       │   └── StatusBadge      # Visual status indicator
│       ├── hooks/
│       │   └── useSubmissions   # Core logic: submit, retry, state machine
│       └── types/
│           └── submission       # Shared TypeScript interfaces
└── server/
    └── src/
        └── submissions/         # NestJS feature module
            ├── dto/             # Request validation
            ├── interfaces/      # Entity types
            ├── controller       # HTTP endpoints
            └── service          # Business logic + mock behavior
```
# Eventually-Consistent-Form
