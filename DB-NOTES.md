# Lab 09 Database Notes

One slot has many bookings (`bookings.slot_id` -> `slots.id`).
The times below are from the AI-assisted test run. Replace them with your own output.

## Task 3: Rejected writes
| Write | Constraint | Why it matters |
|---|---|---|
| Booking for slot 999 | `bookings_slot_id_slots_id_fk` | Nobody can book an office hour that does not exist. |
| Ali books Friday again | `one_booking_per_student` | One student cannot take two seats in the same slot. |
| Slot with capacity 0 | `capacity_positive` | A slot with no seats cannot be booked, so it is a data mistake. |

Only "Ali books Friday" was saved.

## Task 4: Transaction
- Monday has 2 seats: Sara and Omar were saved, Zain was refused with "Monday is full."
- Group booking: Hina and Zara were inserted, then Bilal used slot 999. The foreign key failed, so the whole transaction rolled back. Wednesday has 0 bookings.
- `.for("update")` locks the slot row, so a second student waits and then sees the updated count.

## Task 5: EXPLAIN ANALYZE (20,000 rows)
Before the index:
```
Seq Scan on feedback  (cost=0.00..437.00 rows=1 width=43)
  Filter: (name = 'Student 12345'::text)
  Rows Removed by Filter: 19999
Execution Time: 25.008 ms
```
After the index:
```
Index Scan using feedback_name_idx on feedback  (cost=0.29..8.30 rows=1 width=43)
  Index Cond: (name = 'Student 12345'::text)
Execution Time: 16.326 ms
```
The index lets PostgreSQL jump to the row instead of reading all rows. Times change from run to run.

## Task 6: N+1
Version A used 6 queries (1 for slots and 1 for each of 5 slots). Version B used 1 query.

## Note
The feedback form and API from Labs 7 and 8 still use `data/feedback.json`. This lab only creates the `feedback` table and uses it for the index test.
