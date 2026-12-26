# Lab 08 API Notes

## 1. Resource
Item: `{ "id": 123, "name": "Ava", "message": "Helpful session" }`  
Collection URL: `/api/feedback`

The Lab 07 form calls the Server Action `saveFeedback` (`app/feedback/actions.ts`), which calls `addFeedback` in `lib/feedback.ts`. That saves to `data/feedback.json`, and the page reads it with `getFeedback`. The API uses the same file, so old feedback stays readable. The form is unchanged.

| Request | Success | Purpose |
|---|---|---|
| `GET ?limit=2&offset=0` | 200 | Offset pagination, newest first |
| `GET ?limit=2&after=123` | 200 | Cursor pagination, ID ascending |
| `POST` + `Idempotency-Key` | 201 | Create one item |

Errors: `{ "error": { "code": "...", "message": "..." } }`
- 400: malformed JSON, invalid query, missing or invalid key
- 422: field validation failed
- 409: same key with a different request
- 500: storage failure (no stack trace is returned)

POST is used because it asks the collection to create a new member, and the server chooses the ID. GET must not change data because it is a safe method: browsers, caches and crawlers may repeat it at any time.

Defaults: `limit=10`, `offset=0`, maximum limit 50. For the first cursor page use `after=1`, because every ID is larger than 1. With `limit=0`, `data` is empty and `nextCursor` is null.

## 2. Offset and cursor pagination
Offset skips a number of rows. It is simple and can jump to any page, but inserts move the rows. Cursor asks for items after a known ID, so earlier rows are not repeated or skipped.

Observed with `limit=1`: the collection had Ava (older) and Ben (newer), then Cara was added between the two page requests.

| | Page 1 | Page 2 |
|---|---|---|
| Offset (newest first) | Ben | **Ben again** |
| Cursor (ID ascending) | Ava | Ben |

## 3. Observed results (`node test-api.mjs` on `npm start`)

| Case | Status | Header / body |
|---|---|---|
| Create | 201 | item Ava |
| Same key, same body | 201 | `Idempotency-Replayed: true`, same ID |
| Same key, new message | 409 | `IDEMPOTENCY_CONFLICT` |
| Malformed JSON | 400 | `INVALID_JSON` |
| Empty name | 422 | `Name is required.` |
| Message of 1001 characters | 422 | `VALIDATION_ERROR` |
| No key | 400 | `INVALID_IDEMPOTENCY_KEY` |
| `?limit=10&offset=0` | 200 | `hasMore: false` |
| `?limit=1&offset=0` | 200 | `hasMore: true` |
| `?limit=1&after=1` | 200 | `nextCursor` = returned ID |
| `?limit=abc`, `?limit=51` | 400 | `INVALID_QUERY` |
| `?after=1&offset=0` | 400 | `INVALID_QUERY` |

The `/feedback` page still listed the saved messages.

## 4. Limitation
The idempotency keys are in a process-local `Map`. A restart forgets them, so a retry after restart creates a duplicate. The map also grows without limit, and other instances cannot see it. The write queue only protects one process.

For multiple instances, store keys in a shared database with a unique constraint on the key, save the key and the item in one transaction, and expire old keys.

## 5. Checks run
| Command | Outcome |
|---|---|
| `npm run build` | passed, `/api/feedback` is dynamic |
| `npm run lint` | no errors |
| `node test-api.mjs` | results as in section 3 |
