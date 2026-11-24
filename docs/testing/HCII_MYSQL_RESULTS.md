# HCII MySQL implementation verification

Testing used synthetic data on the local computer and, on October 27, in isolated HCII MariaDB staging schemas. No production database was read or modified, no mail was delivered, and no HCII/Vercel/Supabase service was cut over or deleted. Existing uncommitted study/IRB work was preserved and adapted. Test reports contain counts, timings and checksums, not participant information.

## Actual HCII MariaDB and Linux application — October 27

MariaDB 10.11.18 on the existing RHEL 8.10 host passed all three migrations and [11 integration tests](hcii-mariadb-integration.tap). Those include the original account/study/permission scenarios plus Google callback, protected OAuth state, identity-only scopes and scope-escalation rejection. Actual Google callback/token exchange is still blocked by absent OAuth credentials and refused outbound connections.

The [HCII transaction report](hcii-mariadb-load-10000.json) records 10,000 learners, ten concurrent workers and a four-connection pool: 26,500 operations, zero errors, 134.676 seconds (196.8 operations/second), whole-flow p95 359 ms and p99 561 ms. Exactly 10,000 assignments and consent records were retained with 5,000 learners per condition. Full record collection for export took 29.018 seconds; encoding/download is excluded. This run did not fill the permanent ceiling so the shared staging preview remains usable. The ceiling algorithm/race remains covered by the local test below.

The [HCII HTTP report](hcii-mariadb-http-10000.json) records the running Linux standalone Next app through an SSH loopback forward, with 10,001 stored enrollments. Ten clients sharing one network identity completed 200 requests in 5.856 seconds with zero errors; measured login/read p95 was 1,308 ms. Learner exports, cross-origin withdrawal and revoked sessions were denied. Public Apache/TLS, real Google sign-in and actual email delivery remain outside these tests. The [release manifest](hcii-release-manifest.json) identifies the application archive and migration checksums.

The [HCII encrypted restore report](hcii-mariadb-backup-restore.json) verifies all 32 base-table counts and exact checksums for 10,002 synthetic consent records after encrypted dump/restore into the separately provisioned empty staging restore schema. The restored history guard rejected consent deletion. This completed in 30.721 seconds. The temporary test key/backup were discarded; this tests recovery mechanics, not an operational production backup schedule, off-host destination or key-recovery arrangement.

These bounded runs share the existing HCII server with other sites; they do not establish an availability or recovery SLA. See [server status and remaining production integration](../HCII_SERVER_STATUS_2026-10-27.md).

## Passed checks

| Check | Result |
| --- | --- |
| Existing source/study rules, backup/OLI filter and MariaDB compatibility unit tests | 63 passed |
| MySQL application integration | 9 scenarios, 10 passing Node tests including the parent suite |
| Historical migration/reconciliation | Passed; conflicting import rolled back all rows, source archive checksums matched, exact Unicode snapshots and six-digit fractional timestamps survived, populated target refused |
| Imported account recovery | Passed from a null new-provider password; recovery established a new password and login worked without importing a Supabase session |
| Runtime SQL grants | Auth/study reads permitted; raw archive access, consent text rewrite, permanent ledger deletion and DDL denied |
| Backup integrity | Encryption round-trip, 0600 file permissions, overwrite prevention and tamper rejection passed; authenticated decryption emits no unverified SQL |
| Encrypted full backup/restore | 32 base tables matched counts, 10,003 consent records matched checksums and immutable-history trigger survived; 17.004 seconds locally |
| Application validation | TypeScript, ESLint, production webpack build and browser/server bundle scan passed |
| Dependency audit | Zero reported vulnerabilities; patched Next.js 16.4.3, Better Auth 1.7.14; Supabase runtime SDKs absent |

The integration scenarios cover UTC/strict pooled sessions; public signup and email verification; scrypt password storage and signed HttpOnly sessions; named researcher approval/membership; consent-before-screening and exact snapshots; 20 concurrent consent retries; 32 concurrent enrollment retries; atomic survey finalization; permanent screen-out; withdrawal/access continuity and research exclusion; learner/researcher/export/linkage endpoint permissions; CSRF rejection; account-type forgery rejection; audited suspension taking effect on the next request; logout, recovery, session revocation and reset-token reuse rejection. The OLI filter tests preserve the exact microsecond withdrawal boundary, exclude unlinked/expired events, reject malformed timestamps and explicitly label output as still identifiable.

## 10,000-learner transaction workload

The [machine-readable report](mysql-load-10000.json) records 10,000 preverified synthetic learner accounts, 40 simultaneous workers and a ten-connection pool. The workload exercised consent, assignment, eligibility answer/audit storage, retries, completion, withdrawal and account reads through the application’s MySQL transaction functions. Authentication hashing was measured separately in the production HTTP workload.

- 26,500 operations in 186.937 seconds: 141.8 operations/second; zero errors.
- Whole learner-flow latency: median 651 ms, p95 1,862 ms, p99 2,893 ms. These are multi-operation flow times.
- Exactly 10,000 assignments and consent records for the load study, with 5,000 learners in each condition; no duplicate identity, enrollment or successful-screening audit.
- Reading the full 10,000-learner study export took 1,062 ms. This measures loading records, not network delivery or CSV/JSON encoding.
- The permanent consent ledger reached 100,000 during the ceiling race: 20 new requests competed for the last slot; one succeeded and 19 failed. Withdrawn/ineligible/incomplete and repeated consent decisions did not release or duplicate capacity. Synthetic historical ledger entries filled the remaining ceiling positions.

## Production HTTP workload with at least 10,000 stored learners

The [HTTP report](mysql-http-10000.json) records the real built Next.js production server at `/researchexperimentation`, connected to the restored synthetic database with 10,001 stored enrollments. Forty simultaneous clients performed 800 requests: real password login, 600 mixed catalog/own-course/course-detail reads, denied researcher exports, denied cross-origin withdrawals, logout and subsequent revoked-session checks. No SMTP worker ran.

The final recorded workload completed in 6.037 seconds with zero errors. Measured login/read request latency was median 325 ms, p95 922 ms and p99 930 ms. Permission/revocation checks were counted separately from these latency samples. This test caught and resolved the Next.js URL normalization/Better Auth routing issue for application base paths.

## Limits of these measurements

The installed local MySQL was 8.0.13. Unique keys, foreign keys, transactions, locks, history triggers and restores were exercised, but that version does **not** enforce modern CHECK constraints. Production migration/readiness requires MySQL 8.0.16+ or the supported MariaDB 10.11.18+ family; only the explicitly named local test databases permit the older test server. The actual HCII MariaDB integration/load/restore checks above now supplement these local results. Production identities, public TLS/proxy, backup destination and connection budget still need final verification. Local throughput/restore times do not establish HCII capacity or an availability/recovery SLA. The local 40-client HTTP workload uses separate synthetic client IPs; the ten-client HCII run additionally exercises one shared network identity.

The HCII host, MariaDB version/local socket and private app are now verified. Production service identities/backup destination, managed service/public proxy, Google client and outbound access, approved mail delivery and OLI source/export/anonymization format remain integration requirements. The app explicitly initializes database sessions to UTC and strict validation, and requires utf8mb4; no institution-specific server defaults are assumed. Automated Shared Drive exports remain optional. Production consent wording must match verified hosting under a separately reviewed version; historical consent snapshots were not rewritten.

## Reproduction

Follow the commands in the repository README and the MySQL deployment guide. Use a dedicated local server and reset only `learnlab_test` / `learnlab_test_restore`. Run integration, then the load test, then encrypted backup/restore, then HTTP testing against the restored load fixture. The historical import suite uses a fresh empty restore database and can run last. The optional `scripts/mysql-grants-verify.ts` creates and removes a temporary user on that isolated server. No script should be pointed at production for these tests.
