> Historical Supabase/PostgreSQL reference. Do not execute this guide for the HCII MySQL migration. Use [the current MySQL runbook](HCII_MYSQL_DEPLOYMENT.md). No cloud deletion is authorized by this implementation.

# HCII Deployment Runbook

This runbook deploys the application at `https://studies.learnlab.org` and the self-hosted Supabase API at `https://studies-api.learnlab.org`. WordPress remains on the existing LearnLab server.

## 1. HCII prerequisites

Request a dedicated Linux VM with:

- 4 CPU cores, 8 GB RAM, and 80 GB or more of SSD storage.
- Root or sudo access through the HCII VPN.
- Docker Engine, Docker Compose v2, Node.js 22, Nginx, Certbot, Git, `age`, and a supported firewall.
- A separate HCII backup mount available at `/mnt/hcii-backups`.
- An HCII/CMU SMTP relay or another institution-approved SMTP service.

Request DNS records for `studies.learnlab.org` and `studies-api.learnlab.org`. For staging, use `studies-staging.learnlab.org` and `studies-api-staging.learnlab.org` with an independent database stack.

Only ports 80 and 443 are public. Restrict SSH to the HCII VPN or approved administrator addresses. Do not expose PostgreSQL, Supabase Studio, or Docker-published ports publicly.

## 2. Install self-hosted Supabase

Use the current official Supabase Docker self-hosting installer and pin the resulting release in the infrastructure record. Install the production stack under `/opt/learnlab/supabase`.

Set the official Supabase environment values using [deploy/supabase.env.example](../deploy/supabase.env.example) as the LearnLab-specific overlay. Generate keys with the official setup scripts; never reuse development or Supabase Cloud keys.

In the generated Supabase Compose file, bind the API gateway to loopback only. The host mapping must be equivalent to `127.0.0.1:8000:8000`. PostgreSQL and Studio must have no public host-port mapping.

Start the stack and verify its internal health before continuing. Configure email confirmation and test the SMTP relay with external Gmail, Outlook, and CMU addresses.

## 3. Create the production database

Production starts empty. Apply the single baseline migration after Supabase is healthy:

```bash
cd /opt/learnlab/ab-platform
docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20260825000000_initial_schema.sql
```

Do not apply the older loose SQL files to a fresh production database. They remain only as development history.

Create the first administrator after that person has registered and confirmed a researcher account:

```sql
insert into public.app_admins (user_id)
select id from auth.users where lower(email) = lower('ADMIN_EMAIL_HERE')
on conflict (user_id) do nothing;

update public.researchers
set approval_status = 'approved', approved_at = now(), approved_by = id
where lower(email) = lower('ADMIN_EMAIL_HERE');
```

Run the SQL through an SSH-local database connection or restricted Supabase Studio. Never publish Studio on the internet.

## 4. Configure and start the application

Clone this repository to `/opt/learnlab/ab-platform`. Create `/etc/learnlab/studies.env` from `.env.production.example`, replace every placeholder, and restrict it to root:

```bash
install -d -m 700 /etc/learnlab
install -m 600 .env.production.example /etc/learnlab/studies.env
npm run verify:production-env -- /etc/learnlab/studies.env
```

Build and start the standalone Next.js container. Compose uses the same file for build-time public values and runtime secrets:

```bash
cd /opt/learnlab/ab-platform/deploy
docker compose --env-file /etc/learnlab/studies.env -f compose.app.yml build --pull
docker compose --env-file /etc/learnlab/studies.env -f compose.app.yml up -d
docker compose --env-file /etc/learnlab/studies.env -f compose.app.yml ps
```

The app binds to `127.0.0.1:3000`; it must not be reachable directly from the public network.

## 5. Configure Nginx and HTTPS

Copy `deploy/nginx/00-learnlab-shared.conf` into `/etc/nginx/conf.d/`. Copy the bootstrap virtual host into the Nginx site directory and enable it. After DNS resolves to the VM, request one certificate covering both names:

```bash
certbot certonly --webroot -w /var/www/certbot \
  -d studies.learnlab.org \
  -d studies-api.learnlab.org
```

Replace the bootstrap site with `deploy/nginx/learnlab-studies.conf`, validate Nginx configuration, and reload it. The final API virtual host exposes only Auth, REST, and Realtime paths; Studio and other gateway surfaces return `404`.

Verify:

```bash
curl --fail https://studies.learnlab.org/api/health
curl --fail https://studies-api.learnlab.org/auth/v1/health
```

## 6. Configure encrypted backups

Create a dedicated `age` recipient for HCII backup recovery. Store its private key outside the VM in the approved credential vault.

Install `deploy/backup.env.example` as `/etc/learnlab/backup.env`, replace the recipient and storage paths, and set mode `600`. Install the backup script at `/opt/learnlab/deploy/scripts/backup-postgres.sh` and the systemd service/timer from `deploy/systemd/`.

Enable the nightly timer:

```bash
systemctl daemon-reload
systemctl enable --now learnlab-backup.timer
systemctl start learnlab-backup.service
systemctl status learnlab-backup.service
```

Backups include application and Auth schemas, are encrypted before leaving the VM, and retain 30 daily copies. Perform a full restore into an isolated database every quarter and record the result, duration, operator, and backup identifier.

## 7. Pre-launch verification

Run these checks against staging before production DNS is announced:

```bash
npm ci
npm run lint
npm test
set -a
. /etc/learnlab/studies.env
set +a
npm run build
npm run verify:production-bundle -- .next /etc/learnlab/studies.env
```

Complete the following workflow checks:

- Gmail, Outlook, and CMU student registration, confirmation, login, and password reset.
- Researcher registration remains pending until an administrator approves it.
- Pending and suspended researchers cannot create, edit, read, or export study data.
- Students cannot read condition URLs before enrollment or retrieve screener answer keys.
- Concurrent enrollment never exceeds condition caps.
- Pause, resume, close, consent versioning, surveys, completion, and exports work end to end.
- Nginx returns `404` for the Supabase Studio root and rejects direct access to unpublished services.
- A backup can be decrypted and restored on an isolated host.

## 8. Production cutover and operations

Lower DNS TTL before cutover, repeat the staging checks against production, and add `https://studies.learnlab.org` to WordPress navigation. Monitor application health, container restarts, disk usage, TLS renewal, email delivery, and backup completion.

Install and enable the `learnlab-health.service` and `learnlab-health.timer` units from `deploy/systemd/`. Connect systemd failures to the existing HCII monitoring/alerting service so health, disk, and backup failures reach an operator rather than remaining only in the journal.

Patch the OS monthly. Test Supabase and application upgrades in staging before production. Maintain an incident contact and document every administrator approval or suspension through the built-in audit log.

After seven days of verified HCII operation, confirm that no production code or DNS points to `supabase.co`, then delete the old Supabase Cloud project from its dashboard. Project deletion is an external, irreversible operation and must be performed by the authorized project owner after the final data-retention check.
