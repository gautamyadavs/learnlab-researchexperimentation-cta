# LearnLab research platform

Production now runs at [LearnLab Research Experimentation](https://learnlab.org/researchexperimentation) on the existing HCII server: application, Better Auth login/API and MariaDB storage. CMU mail delivers verification/recovery; Google sign-in is disabled. The verified owner is the initial administrator. Research collection remains disabled until the current consent wording is replaced under a reviewed new version. No paid AWS, Azure or GCP service is used. The user confirmed the old Supabase records are tests; their complete history is retained in a verified encrypted CMU archive and the old cloud project is not deleted. See [the production deployment record](docs/HCII_PRODUCTION_2026-10-27.md) and [host/staging evidence](docs/HCII_SERVER_STATUS_2026-10-27.md).

The current authority is the approved protocol v1.2 and consent/account/pre-consent materials v1.3 synchronized on November 4, 2026. Start with the [approved requirements and release matrix](docs/APPROVED_IRB_AUDIT_2026-11-04.md), [complete source snapshots](docs/irb/approved/2026-11-04/manifest.json), [data inventory and retention procedure](docs/APPROVED_DATA_INVENTORY_2026-11-04.md), and [MySQL deployment guide](docs/HCII_MYSQL_DEPLOYMENT.md). Earlier proposed wording and October reports are historical references.

## Development

Use Node.js 22 or newer. Install locked dependencies with `npm ci`. Use a separate MySQL database and restricted local environment values based on `.env.staging.example`; no Supabase settings are used by the application. Supply the environment to the process through your environment manager (for local commands, Node's `--env-file` is also supported). Never use production participant data for development.

```sh
npm run db:migrate
npm run dev
```

Authentication mail is queued encrypted in MySQL. In staging, configure an isolated SMTP sink; `npm run mail:deliver` processes the queue. Running this worker against a real relay sends email. This implementation/testing handoff did not run a real mail delivery or send participant/reviewer email.

## Verification

```sh
npm test
npm run lint
npx tsc --noEmit
npm run build
npm run verify:production-bundle
```

The MySQL suites require explicitly selected, disposable **local** test databases. They do not load `.env.local`. The setup command erases only the fixed local test database named in `MYSQL_URL`.

```sh
MYSQL_URL=mysql://root@127.0.0.1:33307/learnlab_test npx tsx scripts/mysql-test-setup.ts
MYSQL_TEST_URL=mysql://root@127.0.0.1:33307/learnlab_test npm run test:mysql
MYSQL_URL=mysql://root@127.0.0.1:33307/learnlab_test npm run test:mysql-load
MYSQL_URL=mysql://root@127.0.0.1:33307/learnlab_test npm run test:mysql-backup
MYSQL_URL=mysql://root@127.0.0.1:33307/learnlab_test_restore npx tsx scripts/mysql-test-setup.ts
MYSQL_TRANSFER_TEST_URL=mysql://root@127.0.0.1:33307/learnlab_test_restore npm run test:mysql-transfer
```

The backup test requires `mysql`/`mysqldump` or compatible MariaDB clients on PATH; it replaces only the fixed local `learnlab_test_restore` database. Production supports MySQL 8.0.16+ and the observed HCII MariaDB 10.11.18+ in its 10.11 family. The recorded local MySQL test used an older installed release; its limitation is documented in the results. Actual HCII staging results are recorded separately.

Historical PostgreSQL migrations and IRB materials remain for reconciliation and preservation of earlier consent history. They are not MySQL setup instructions. The prior README is retained in [the historical reference](docs/LEGACY_SUPABASE_README.md).
