import { revalidatePath } from "next/cache";
import { addFeedback, getFeedback, type Feedback } from "@/lib/feedback";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// Process-local idempotency store (lost when the server restarts).
const idempotencyStore = new Map<
  string,
  { request: string; result: Promise<Feedback> }
>();

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

// Returns null for anything that is not a non-negative whole number.
function parseWholeNumber(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

// Never expose extra stored fields.
function toJson({ id, name, message }: Feedback): Feedback {
  return { id, name, message };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const limitParam = params.get("limit");
  const offsetParam = params.get("offset");
  const afterParam = params.get("after");

  const limit =
    limitParam === null ? DEFAULT_LIMIT : parseWholeNumber(limitParam);
  if (limit === null || limit > MAX_LIMIT) {
    return errorResponse(400, "INVALID_QUERY", "limit must be a whole number from 0 to 50.");
  }

  if (afterParam !== null && offsetParam !== null) {
    return errorResponse(400, "INVALID_QUERY", "Use either after or offset, not both.");
  }

  try {
    if (afterParam !== null) {
      const after = parseWholeNumber(afterParam);
      if (after === null || after === 0) {
        return errorResponse(400, "INVALID_QUERY", "after must be a positive integer ID.");
      }

      const items = (await getFeedback())
        .filter((item) => item.id > after)
        .sort((a, b) => a.id - b.id);
      const data = items.slice(0, limit).map(toJson);
      const hasMore = items.length > data.length;
      const nextCursor = hasMore ? (data.at(-1)?.id ?? null) : null;

      return Response.json({ data, page: { limit, hasMore, nextCursor } });
    }

    const offset = offsetParam === null ? 0 : parseWholeNumber(offsetParam);
    if (offset === null) {
      return errorResponse(400, "INVALID_QUERY", "offset must be a non-negative whole number.");
    }

    const items = (await getFeedback()).sort((a, b) => b.id - a.id);
    const data = items.slice(offset, offset + limit).map(toJson);
    const hasMore = offset + data.length < items.length;

    return Response.json({ data, page: { limit, offset, hasMore } });
  } catch {
    return errorResponse(500, "INTERNAL_ERROR", "Could not read feedback.");
  }
}

export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key || !/^[\x21-\x7E]{1,100}$/.test(key)) {
    return errorResponse(400, "INVALID_IDEMPOTENCY_KEY", "Idempotency-Key header must have 1-100 visible ASCII characters.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "INVALID_JSON", "Request body is not valid JSON.");
  }

  const fields = (
    typeof body === "object" && body !== null ? body : {}
  ) as Record<string, unknown>;
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  const message = typeof fields.message === "string" ? fields.message.trim() : "";

  if (!name) return errorResponse(422, "VALIDATION_ERROR", "Name is required.");
  if (name.length > 80) return errorResponse(422, "VALIDATION_ERROR", "Name must be at most 80 characters.");
  if (!message) return errorResponse(422, "VALIDATION_ERROR", "Message is required.");
  if (message.length > 1000) return errorResponse(422, "VALIDATION_ERROR", "Message must be at most 1000 characters.");

  const normalized = JSON.stringify({ name, message });
  const existing = idempotencyStore.get(key);

  if (existing && existing.request !== normalized) {
    return errorResponse(409, "IDEMPOTENCY_CONFLICT", "This key was already used with a different request.");
  }

  // The promise is stored before any await, so a simultaneous retry reuses it.
  const entry = existing ?? { request: normalized, result: addFeedback(name, message) };
  if (!existing) idempotencyStore.set(key, entry);

  try {
    const item = toJson(await entry.result);
    if (existing) {
      return Response.json(item, {
        status: 201,
        headers: { "Idempotency-Replayed": "true" },
      });
    }
    revalidatePath("/feedback");
    return Response.json(item, { status: 201 });
  } catch {
    idempotencyStore.delete(key);
    return errorResponse(500, "INTERNAL_ERROR", "Could not save feedback.");
  }
}
