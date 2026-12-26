import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { slots } from "@/db/schema";

// One query returns the slots together with their bookings (no N+1).
export async function getSlots() {
  return db.query.slots.findMany({
    with: { bookings: true },
    orderBy: [asc(slots.id)],
  });
}
