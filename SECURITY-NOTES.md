# Lab 11 Security Notes

a. Authentication checks who you are. Authorisation decides what that logged-in user may see or do.

b. A server action can be called by a request sent without using the page, so checking only the page does not protect the action.

c. React escapes `{item.message}`, so it is shown as text. `dangerouslySetInnerHTML` reads it as HTML, so attacker code can run.

d. The browser would block the assignment of a plain string to `innerHTML` and throw a TypeError, so the preview would not update.

## Results
| Check | Before the fix | After the fix |
|---|---|---|
| Sara opens Omar's booking | Booking shown | 404 |
| Stored XSS message | Alert runs on reload | Shown as plain text |
| Typing `<b>hi</b>` in preview | 9 TrustedHTML messages (one per key) | 0 |

Sara gets 404 on `/instructor`; Ms Dar sees all bookings.
