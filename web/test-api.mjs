// Run while the server is running: node test-api.mjs
const url = "http://localhost:3000/api/feedback";
const key = `lab08-demo-${Date.now()}`;

async function show(title, query = "", options) {
  const res = await fetch(url + query, options);
  const body = await res.json();
  const replayed = res.headers.get("idempotency-replayed");
  console.log(`\n=== ${title}`);
  console.log(`Status: ${res.status}${replayed ? `  Idempotency-Replayed: ${replayed}` : ""}`);
  console.log(JSON.stringify(body));
  return body;
}

const post = (title, body, idempotencyKey) =>
  show(title, "", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
    },
    body,
  });

const json = (name, message) => JSON.stringify({ name, message });

await post("Create", json("Ava", "Helpful session"), key);
await post("Replay (same key, same body)", json("Ava", "Helpful session"), key);
await post("Conflict (same key, new message)", json("Ava", "Changed"), key);
await post("Malformed JSON", "{bad", `${key}-a`);
await post("Empty name", json(" ", "Hello"), `${key}-b`);
await post("Long message", json("Ava", "x".repeat(1001)), `${key}-c`);
await post("No key", json("Ava", "Hello"));
await post("Second item", json("Ben", "Nice lab"), `${key}-d`);

await show("Default GET", "?limit=10&offset=0");
await show("Offset page 1", "?limit=1&offset=0");
const first = await show("Cursor page 1", "?limit=1&after=1");
await post("Insert between pages", json("Cara", "Added between pages"), `${key}-e`);
await show("Offset page 2", "?limit=1&offset=1");
await show("Cursor page 2", `?limit=1&after=${first.page.nextCursor}`);
await show("Invalid limit", "?limit=abc");
await show("Limit too large", "?limit=51");
await show("after and offset together", "?after=1&offset=0");
