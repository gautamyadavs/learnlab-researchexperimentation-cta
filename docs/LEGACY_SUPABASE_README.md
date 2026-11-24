> Historical Supabase/PostgreSQL reference. Do not execute this guide for the HCII MySQL migration. Use [the current MySQL runbook](HCII_MYSQL_DEPLOYMENT.md). No cloud deletion is authorized by this implementation.

# LearnLab Studies

LearnLab Research Experimentation hosts voluntary, uncompensated CMU digital learning studies under **STUDY2026_00000371, protocol and consent v1.1 (October 18, 2026)**. Researchers select exact submitted question-bank items and approved study-information values; participant-facing consent is fixed.

The current site is hosted on Vercel with account and study records in Supabase Cloud, as disclosed in the submitted consent. The public entry point is [learnlab.org/researchexperimentation](https://learnlab.org/researchexperimentation). The service names retain “staging” from their original setup.

See [IRB implementation and release notes](docs/IRB_COMPLIANCE.md). The HCII/self-hosting and older staging runbooks describe historical setup paths; they do not supersede the current consent or authorize a hosting change.

## Local development

Install dependencies, provide the three Supabase values in `.env.local`, and start the development server:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Verification

```bash
npm run lint
npm test
npm run build
```

Staging adds environment and client-bundle checks:

```bash
npm run verify:staging-env -- .env.local
npm run verify:staging-bundle
```

The production environment and compiled bundle have additional checks:

```bash
npm run verify:production-env -- /etc/learnlab/studies.env
npm run verify:production-bundle -- .next /etc/learnlab/studies.env
```
