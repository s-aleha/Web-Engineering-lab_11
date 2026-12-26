# Lab 11: Authorisation and XSS

**Name:** Saleha Afzal  
**Roll No:** 2330-0149  
**Program:** BSAI, 7th Semester

## Setup (inside `web`, dev server stopped)
```
npm install
npx drizzle-kit migrate
npx tsx scripts/seed.mts
npx tsx scripts/seed-users.mts
npm run dev
```
Test accounts (password `password123`): sara@example.com, omar@example.com, dar@example.com (instructor).

To reset, delete `web/data/pgdata` and repeat. See `SECURITY-NOTES.md`.
