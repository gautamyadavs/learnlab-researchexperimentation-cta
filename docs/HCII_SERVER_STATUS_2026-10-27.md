# Verified HCII host and fresh-start deployment

On October 27, 2026, read-only inspection confirmed the following using the user's authenticated SSH session and logged-in phpMyAdmin. A later pre-cutover check found 11 accounts, 5 enrollments and 8 consents in the active `learnlab-studies-staging` source. The user confirmed these are **all test records** and authorized starting production fresh. Preserve that test history separately; do not import synthetic participants into the new production database.

| Item | Observed status |
| --- | --- |
| SSH | `gyadav@hcii-simon-02.andrew.cmu.edu`; temporary user-authenticated connection sharing |
| Operating system | Red Hat Enterprise Linux 8.10, x86_64 |
| Database | MariaDB 10.11.18, local socket `/var/lib/mysql/mysql.sock` |
| Database default encoding | Latin-1; the new research database must explicitly use utf8mb4 |
| Existing LearnLab site | Apache HTTPS virtual host with document root `/var/www/html/learnlab`; WordPress directory owned by `apache` |
| Runtime | No system Node.js/npm; checksum-verified official Node.js 22.23.4 prepared under `/home/gyadav/learnlab-research-stage/runtime` |
| Resources | About 47 GiB free disk and 3.6 GiB available memory at inspection; shared with existing sites; this is not a capacity guarantee |
| Mail | Local listener on 127.0.0.1:25 and `/usr/sbin/sendmail`; delivery and approved sender remain unverified |
| Outbound HTTPS | Direct requests to Google login/token endpoints, npm registry and nodejs.org were refused; the local proxy returned 503 for the Node download |
| Live routing | The research path now forwards directly to the CMU app. WordPress and certificate pages retain their routes and return HTTP 200; firewall rules were not changed |

## Private staging preparation

`deploy/scripts/bootstrap-hcii-stage.sh` creates only a new `learnlab_research_stage` database and a user restricted to that synthetic-data schema, with a 0600 private environment file. It refuses to overwrite an existing database, account or configuration. The staging user can migrate its isolated schema and is **not** the proposed production runtime identity. Production requires the separate restricted runtime/migration/backup identities already documented in the main runbook.

The script can run with sudo or from the user's existing root shell:

```sh
bash /home/gyadav/learnlab-research-stage/bootstrap-hcii-stage.sh
```

No existing database is converted or renamed. Root credentials are not copied into the application. Files remain outside the web document root. Staging binds only to loopback, and no mail worker starts automatically. Do not paste `stage.env` into chat, logs or a repository.

The user completed the bootstrap. The private application is running under `gyadav` on `127.0.0.1:3101`, with a four-connection database pool. The preview is available at `http://127.0.0.1:43101/researchexperimentation/student/login` only while the user's authenticated SSH connection and local forward remain open. This is a temporary test process, not an automatically restarted production service. The Google button is hidden because credentials are absent. Email/password forms are visible, but verification/recovery messages remain queued and are not delivered.

The user also completed `deploy/scripts/prepare-hcii-stage-restore.sh`, provisioning an empty `learnlab_research_stage_restore` and replacing wildcard-style database grants with escaped exact-name grants for the two staging schemas. Neither identity nor schema is intended for production. No existing database or public service was changed.

## Verified HCII staging tests

All tests use synthetic `example.test` accounts. No existing LearnLab/WordPress records were queried or migrated.

| Check | Actual HCII result |
| --- | --- |
| Versioned schema | All three migrations applied on MariaDB 10.11.18 with explicit utf8mb4; application sessions initialize UTC and strict validation |
| Integration | 11 Node tests passed, including registration/verification/recovery, cookie sessions, named researcher permissions, consent snapshots, concurrent retries, eligibility, surveys, withdrawal/access continuity, OLI linkage restrictions, CSRF and Google redirect/state/scope checks |
| 10,000 learners | 26,500 operations, ten concurrent workers, four database connections, zero errors in 134.676 seconds; exactly 10,000 assignments/consents and 5,000 learners per condition |
| Export read | Complete 10,000-learner record collection loaded in 29.018 seconds; CSV encoding/network delivery excluded |
| Built Linux app | 200 HTTP requests with ten concurrent clients and 10,001 stored enrollments passed; login, mixed course reads, denied exports/cross-origin withdrawal, logout and revoked-session checks; 5.856 seconds, zero errors |
| Encrypted backup/restore | 32 tables matched counts and 10,002 exact consent checksums matched; restored immutable-history guard rejected deletion; 30.721 seconds on HCII |
| Browser | Private student login page rendered in Chrome at the SSH preview URL |

Reports and the tested release/migration checksums are in `docs/testing/hcii-*`. These are bounded shared-server measurements, not an availability guarantee. The HCII load run deliberately omitted the 100,000-ledger fill race to leave staging usable; the earlier local race accepted one of twenty requests for the last place. Authentication hashing is exercised by the HTTP test; the transaction workload uses preverified synthetic accounts. The HTTP clients share one network identity, exercising this small NAT case. Public Apache/TLS, real Google authentication and mail delivery are not tested by this private route.

## Google sign-in

The simplest prepared change adds Google sign-in for learners and preserves the already implemented email/password fallback. Google users do not create or recover a LearnLab password. Existing server approval and study-membership checks still govern researcher access; Google login by itself grants no research permissions.

The provider requests only `openid`, `email` and `profile`, permits public Google accounts without a CMU-domain restriction, does not request offline refresh access or Drive/Gmail scopes, and encrypts stored OAuth tokens. Account linking is not silently enabled. Users should keep using the same sign-in method for an email address unless an explicit authenticated linking flow is later implemented. Selecting a Google account does not constitute study consent.

Runtime setup requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, configured securely on the server. Register this exact production callback in a Google OAuth web client:

`https://learnlab.org/researchexperimentation/api/auth/callback/google`

The OAuth application's audience must permit external participants. Basic Google sign-in does not require deploying the application/database to paid Google compute. Review any organization-specific OAuth restrictions and consent/branding requirements in the chosen Google project. No Google client or new Google permissions have been created through the browser in this handoff.

The server needs a working, approved outbound HTTPS route to Google's discovery, authorization/token, user-info and signing-key endpoints before end-to-end Google login can pass. Do not disable certificate verification or weaken firewall rules as a workaround. Verify the institutional network/proxy arrangement with the server operator. The Google button stays hidden when provider credentials are absent.

## MariaDB compatibility work

The code recognizes the observed 10.11.18 release, decodes MariaDB JSON/LONGTEXT columns without altering consent text, uses `LOCK IN SHARE MODE` for shared locks and supports the local UNIX socket. Backup scripts select the matching MariaDB/MySQL client, explicitly use utf8mb4 and avoid unsupported MySQL-only dump flags on MariaDB. Actual MariaDB integration, transaction and Linux HTTP tests passed as recorded above; earlier MySQL measurements remain separately labeled.

## Current production rollout

Production is active on the existing LearnLab research path; see [the production record](HCII_PRODUCTION_2026-10-27.md). The owner verified their email and password setup, signed in, and received the initial administrator approval through the protected operator bootstrap. The public researcher access message now describes verified CMU researchers with approved study access. The app, email and backup services are managed independently of the SSH preview.

## Remaining operational steps

Google outbound access/client setup is optional and remains disabled. CMU email delivery, restricted production identities, the managed app, local encrypted backups and the Apache path switch are verified. Configure CMU off-host backup storage, recovery custody/retention and alert ownership. Production uses `learnlab_research`, with no synthetic enrollment imported. Review and version the accurate study consent before enabling research collection; historical snapshots remain unchanged. No IRB submission or cloud-service deletion was performed.
