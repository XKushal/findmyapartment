## December 2026 database security update

The MongoDB examples require Node.js **20.19+** (Node 24 recommended). They use
Mongoose 9.13.4+, its supported MongoDB 7.9 driver, and passport-local-mongoose 9.2.2
where login is present. The Mongoose callback APIs and removed delete APIs were
migrated to promises; Express 4 async failures are forwarded to its error handler.
Database writes finish before redirects. Tested with MongoDB 8.2.3.

Set `DATABASEURL` for the database and `PORT`/`IP` for the listener. Login examples
should set a strong, stable `SESSION_SECRET`; otherwise a random per-process secret
is generated and sessions expire on restart. Starting the server no longer runs
the destructive demo seed function. Seeding must be invoked explicitly against a
disposable demo database.

From any updated `legacy/v5` through `legacy/v12` directory:

```sh
npm ci
TEST_DATABASE_URL=mongodb://127.0.0.1:27017 npm run test:security
```

The tests create and drop only a uniquely named `security_test_*` database. They
exercise real database CRUD, login/session behavior, ownership checks, v11 review
updates, and explicit seeding. These historical tutorial apps are not a complete
production security design; dependency checks do not replace an application audit.
