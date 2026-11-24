> Historical Supabase/PostgreSQL reference. Do not execute this guide for the HCII MySQL migration. Use [the current MySQL runbook](HCII_MYSQL_DEPLOYMENT.md). No cloud deletion is authorized by this implementation.

# LearnLab Studies staging deployment

This environment is public and unindexed. It is for synthetic workflow testing only. Do not enter participant information, production course URLs, IRB documents, or confidential exports.

## 1. Create the staging services

1. Create a user or LearnLab-owned Vercel project named `learnlab-studies-staging`.
2. Create a fresh Supabase Cloud project named `learnlab-studies-staging` in a US region.
3. Run `supabase/migrations/20260825000000_initial_schema.sql` against the empty staging database.
4. Create a Resend account, add `auth-staging.learnlab.org`, and publish the SPF, DKIM, and DMARC records supplied by Resend.
5. Connect Resend to the Supabase staging project and use `LearnLab Studies (Staging) <no-reply@auth-staging.learnlab.org>` as the sender.

The Supabase default SMTP service is not suitable because it only delivers to project team addresses and is heavily rate-limited.

## 2. Configure authentication

In Supabase Authentication settings:

- Enable email/password signup and require email confirmation.
- Set Site URL to `https://learnlab.org/researchexperimentation`.
- Add `https://learnlab.org/researchexperimentation/**` to Redirect URLs.
- Add the project-scoped Vercel preview wildcard shown for the linked project, rather than a wildcard covering unrelated Vercel projects.
- Keep the custom SMTP rate limit low until delivery to Gmail, CMU, and Outlook has been verified.

## 3. Configure Vercel

Use Vercel CLI from the repository root:

```bash
npx vercel@latest link
npx vercel@latest env add NEXT_PUBLIC_APP_ENV preview
npx vercel@latest env add NEXT_PUBLIC_APP_ENV production
npx vercel@latest env add NEXT_PUBLIC_APP_URL preview
npx vercel@latest env add NEXT_PUBLIC_APP_URL production
npx vercel@latest env add NEXT_PUBLIC_BASE_PATH preview
npx vercel@latest env add NEXT_PUBLIC_BASE_PATH production
npx vercel@latest env add NEXT_PUBLIC_SUPABASE_URL preview
npx vercel@latest env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel@latest env add NEXT_PUBLIC_SUPABASE_ANON_KEY preview
npx vercel@latest env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel@latest env add SUPABASE_SERVICE_ROLE_KEY preview
npx vercel@latest env add SUPABASE_SERVICE_ROLE_KEY production
```

Set `NEXT_PUBLIC_APP_ENV` to `staging`, `NEXT_PUBLIC_APP_URL` to `https://learnlab.org/researchexperimentation`, and `NEXT_PUBLIC_BASE_PATH` to `/researchexperimentation`. Store the service-role key only in Vercel's server environment. Do not prefix it with `NEXT_PUBLIC_` or paste it into source, logs, issue trackers, or chat.

Deploy and inspect a candidate before assigning the stable alias:

```bash
npm run lint
npm test
npm run build
npm run verify:staging-bundle
npx vercel@latest deploy --logs
npx vercel@latest logs --deployment <preview-url> --level error
npx vercel@latest deploy --prod
```

The production deployment in this Vercel project is still a staging environment. Apache proxies only the `/researchexperimentation/` path to it, so users remain on `learnlab.org`.

## 4. Configure the LearnLab reverse proxy

Copy `deploy/scripts/install-researchexperimentation-proxy.py` to the LearnLab
server and run it with `sudo python3`. The installer finds the existing
`learnlab.org` HTTPS virtual host, creates a timestamped backup, installs the
path-scoped proxy, validates Apache, and rolls back if the reload fails.

The reusable Apache fragment is also available at
`deploy/apache/researchexperimentation-vhost.inc` for manual review. Confirm that
`/researchexperimentation/api/health` returns 200 before removing the temporary
PHP wrapper directory.

If the HCII VM cannot make outbound HTTPS connections, install the files in
`deploy/researchexperimentation` as a temporary no-redirect wrapper. It keeps the
visible URL on `learnlab.org` and forwards nested auth paths into the framed
staging app. This is suitable for synthetic-data workflow testing, but the Apache
reverse proxy remains the target configuration once HCII enables outbound HTTPS.

## 5. Seed synthetic fixtures

Set a unique `STAGING_FIXTURE_PASSWORD` locally, then run:

```bash
npm run seed:staging
```

The command refuses to run unless `NEXT_PUBLIC_APP_ENV=staging`. It creates an approved synthetic researcher, matched and unmatched synthetic students, a catalog workflow study, and a one-seat capacity study. It never makes the fixture researcher an application administrator.

## 6. Bootstrap the first administrator

Register the designated administrator through the researcher signup page and confirm the email. In the Supabase SQL editor, replace the email below and run this once while `app_admins` is empty:

```sql
do $$
declare
  v_admin_id uuid;
begin
  if exists (select 1 from public.app_admins) then
    raise exception 'An application administrator already exists';
  end if;

  select id into v_admin_id
  from public.researchers
  where lower(email) = lower('REPLACE_WITH_ADMIN_EMAIL');

  if v_admin_id is null then
    raise exception 'Confirmed researcher account not found';
  end if;

  insert into public.app_admins (user_id, created_by)
  values (v_admin_id, v_admin_id);

  update public.researchers
  set approval_status = 'approved', approved_at = now(), approved_by = v_admin_id
  where id = v_admin_id;

  insert into public.researcher_approval_events (researcher_id, changed_by, status, note)
  values (v_admin_id, v_admin_id, 'approved', 'Initial staging administrator bootstrap');
end;
$$;
```

All subsequent researcher approval and suspension changes must use `/admin/researchers`.

## 7. Acceptance and disposal

Use `tests/SECURITY_TEST_MATRIX.md` for role and cross-study checks. Also confirm email confirmation and recovery with reachable Gmail, CMU, and Outlook addresses, verify `/api/health`, and inspect desktop and mobile layouts.

Delete the Vercel and Supabase staging projects after the HCII deployment has operated successfully for seven days. Remove the Resend staging domain and its DNS records at the same time.
