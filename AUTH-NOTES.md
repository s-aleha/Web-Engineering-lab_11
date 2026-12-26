# Lab 10 Authentication Notes

## Task 5: Session or JWT
| Question | Session | JWT |
|---|---|---|
| Where are the user details kept? | In the database. The cookie holds only a random ticket. | Inside the token itself. |
| Is the database checked on every request? | Yes. | Not needed. The server checks the signature and expiry. |
| Can the server log a user out at once? | Yes, by deleting the session row. | Not by itself. The token works until it expires unless the server keeps a block list. |
| What can someone read from the ticket? | Nothing useful, it is random. | The whole payload. It is signed, not encrypted. |

`scripts/jwt.mts`: the original token was accepted, the token changed to admin was rejected (bad signature) and the old token was rejected (expired).

## Task 6: Google sign-in and passkeys
a. No. The password is typed only on Google's page.
b. The ID token is Google's signed statement of who the user is, for this app.
c. `state` protects against a forged login response (cross-site request forgery), by checking that the reply belongs to the request this browser started.
d. A passkey is tied to the real website's domain and its private key never leaves the device, so a fake website cannot use it.
