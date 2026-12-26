// Shows the plan WITHOUT the index. The index is dropped inside a transaction
// and ROLLBACK restores it, so the database does not change.
import { client } from "../db/client";

await client.exec("BEGIN; DROP INDEX IF EXISTS feedback_name_idx;");
const plan = await client.query<{ "QUERY PLAN": string }>(
  "EXPLAIN ANALYZE SELECT * FROM feedback WHERE name = 'Student 12345'",
);
for (const row of plan.rows) console.log(row["QUERY PLAN"]);
await client.exec("ROLLBACK;");

// Close the database so the script exits cleanly.
await client.close();
