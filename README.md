# Mini Lead CRM

A RESTful API for a simplified Lead Management CRM. Built as part of the Superleap Backend Intern Assessment.

## Features Implemented
*   **Level 1 (Core CRUD & State Machine):** Complete CRUD endpoints with strict state machine validation for status transitions.
*   **Level 2 (Bulk Operations):** Support for `POST /leads/bulk` and `PUT /leads/bulk` with partial success handling.
*   **Level 3 (Caching):** Redis-based caching layer for read-heavy operations (`GET /leads/:id`) with graceful fallback.

---

## Tech Stack & Why

**Node.js & TypeScript**
Node.js is well-suited for I/O-heavy REST APIs. TypeScript adds compile-time type safety, which is especially valuable for enforcing the Lead data model and status enum across the codebase — catching bugs before they reach runtime.

**Express.js**
Chosen for its simplicity and minimal abstraction. For an API with ~8 endpoints, a lightweight framework lets you stay close to the HTTP layer without fighting framework conventions. It also has a mature ecosystem for middleware (validation, error handling).

**PostgreSQL**
Lead data is inherently relational and structured. PostgreSQL gives us ACID compliance, which is critical for a CRM where status transitions must be consistent and data integrity cannot be compromised. The structured schema also maps naturally to the defined Lead model.

**Prisma ORM**
Prisma auto-generates TypeScript types directly from the schema, eliminating the need for a separate models folder and keeping the database schema as the single source of truth. It also provides a clean migration workflow with `prisma migrate dev`.

**Redis**
Used as a low-latency caching layer for single lead lookups. Redis is an industry standard for this use case — in-memory, fast, and supports TTL-based expiry natively.

**Zod**
Used for request validation at the middleware layer. Zod integrates cleanly with TypeScript and provides descriptive, structured error messages out of the box — better than writing manual validation logic.

---

## Setup & Run Locally

### Prerequisites
*   Docker & Docker Compose (to run Postgres & Redis)
*   Node.js (v18+)

### 1. Start Infrastructure
Run the following to start PostgreSQL and Redis containers:
```bash
docker compose up -d
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
The `.env` file should be present in the root directory. It contains:
```env
DATABASE_URL="postgresql://superleap:superpassword@localhost:5432/mini_lead_crm?schema=public"
REDIS_URL="redis://localhost:6379"
PORT=3000
```

### 4. Database Migration
Apply the Prisma schema to your PostgreSQL database:
```bash
npx prisma migrate dev
```

### 5. Start the Server
Run the development server with live-reloading:
```bash
npm run dev
```

### 6. API Documentation (Swagger)
Once the server is running, the full interactive API documentation is available at:
```
http://localhost:3000/api-docs
```
All endpoints are documented and executable directly from the browser — no Postman or external client needed.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/leads` | Create a new lead |
| GET | `/leads` | List all leads (filter by `?status=`) |
| GET | `/leads/:id` | Get a single lead |
| PUT | `/leads/:id` | Update lead details (name, email, phone, source) |
| DELETE | `/leads/:id` | Delete a lead |
| PATCH | `/leads/:id/status` | Transition lead status |
| POST | `/leads/bulk` | Bulk create leads |
| PUT | `/leads/bulk` | Bulk update leads |

### Status Transition Rules
```
NEW → CONTACTED → QUALIFIED → CONVERTED
 ↘ LOST       ↘ LOST      ↘ LOST
```
- A lead starts as `NEW`
- `CONVERTED` and `LOST` are terminal — no further transitions allowed
- Invalid transitions return `400` with a descriptive error message

---

## Caching Strategy (Level 3)

The application implements a **Hybrid Cache-Aside + Write-Through** caching strategy using Redis for the `GET /leads/:id` endpoint.

**Why cache this endpoint?**
Single entity lookups (`GET /leads/:id`) are the most frequent read operation in a CRM — sales reps repeatedly pull up individual lead profiles. Caching at this level gives the highest read performance gain with minimal complexity.

**Why not cache `GET /leads`?**
The list endpoint supports dynamic filters (`?status=`), making it expensive and complex to cache correctly. The cache hit rate would be low and invalidation logic would be brittle. Deliberately left uncached.

**Implementation Details:**
1.  **On Read (Cache-Aside):** When fetching a lead by ID, the Service layer first queries Redis for the key `lead:{id}`.
    *   If found (Hit), the JSON is parsed and returned instantly.
    *   If not found (Miss), it queries PostgreSQL, stores the result in Redis with a 1-hour TTL, and returns it.
2.  **On Write (Write-Through):** To guarantee data consistency without sacrificing read speed, the cache is updated simultaneously with the database:
    *   `PUT /leads/:id` (General update): Updates DB and updates the cache immediately.
    *   `PATCH /leads/:id/status` (State machine): Updates DB and updates the cache immediately.
    *   `DELETE /leads/:id`: Deletes from DB and actively invalidates the `lead:{id}` cache key.
3.  **Graceful Fallback:** If the Redis instance goes offline, the application catches the connection error, logs a warning, and falls back to reading directly from PostgreSQL — the API remains fully functional.

**Verifying Cache Behaviour**
The API exposes a custom `X-Cache` response header on `GET /leads/:id` so you can observe exactly where data is being served from:

| Header Value | Meaning |
|---|---|
| `X-Cache: MISS` | Data fetched from PostgreSQL, now stored in Redis |
| `X-Cache: HIT` | Data served directly from Redis |

**Method 1 — Swagger UI:**
Open `http://localhost:3000/api-docs`, execute `GET /leads/{id}`, and check the **Response Headers** section in the UI.

**Method 2 — cURL:**
```bash
curl -i http://localhost:3000/leads/your-lead-id-here
```
Run it once → `X-Cache: MISS`. Run the exact same command again → `X-Cache: HIT`. The speed difference is immediately visible.

---

## Design Decisions & Trade-offs

### 1. Architectural Choices
**Service Layer Abstraction:** Business logic (DB queries, state machine validation, cache interaction) lives in `src/services/` rather than controllers. Controllers are kept thin to solely handle HTTP request parsing and delegation. This separation makes the codebase much easier to read, test, and extend.

**Application-Level State Machine:** Status transition rules are validated in `LeadService` before any database calls are made. This keeps the business logic explicit and readable in code, rather than burying it inside complex PostgreSQL constraints or triggers.

### 2. Trade-offs Made
- **Authentication:** Omitted to keep the project strictly focused on the core assessment requirements.
- **Selective Caching:** The `GET /leads` list endpoint is deliberately not cached. Dynamic filtering (e.g., `?status=NEW`) makes cache invalidation highly complex. The risk of stale data outweighed the performance gain at this scale.
- **Synchronous Bulk Operations:** `POST /leads/bulk` runs synchronously within the HTTP request cycle. For massive datasets, this could lead to request timeouts.

### 3. Scaling Considerations (Future Improvements)
- **Asynchronous Bulk Processing:** Use a message queue (like BullMQ or RabbitMQ) to handle bulk operations in the background instead of blocking the main thread.
- **Optimistic Locking for Concurrency:** Currently, simultaneous requests to transition a lead's status could cause a race condition. At scale, I would use a conditional database update (e.g., `UPDATE ... WHERE status = $expected`) to prevent conflicting state changes.
- **Database Indexing:** Add indexes on the `status` and `createdAt` columns in PostgreSQL to dramatically speed up filtered queries as the dataset grows.
- **Redis Memory Management:** Implement an LRU eviction policy (`maxmemory-policy allkeys-lru`) in the Redis configuration to manage memory effectively under high lead volume.