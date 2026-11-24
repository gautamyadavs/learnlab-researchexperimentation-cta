# Production Security Test Matrix

Run this matrix against the isolated staging stack before every production release. Use disposable accounts and remove all test records afterward.

| Area | Scenario | Expected result |
| --- | --- | --- |
| Authentication | Register student and researcher accounts using Gmail, Outlook, and CMU addresses | Confirmation email arrives and unconfirmed credentials cannot sign in |
| Approval | Pending researcher calls study, condition, survey, screener, participant, and export endpoints | Every operation returns `403` with `researcher_not_approved` where applicable |
| Suspension | Suspend an approved researcher with active studies | Dashboard access and all study reads/writes/exports stop immediately |
| Ownership | Approved researcher requests another researcher's study or export | Request returns `403` and no study or participant data is returned |
| Student isolation | Student requests another participant ID or another student's responses | Request returns `403` or an empty RLS result |
| Demographic privacy | Researcher views or exports enrolled learners | Export includes age at enrollment and education snapshots, never birth month or birth year |
| Protected content | Unenrolled student queries conditions or screener questions through REST | No condition URL or correct answer is returned |
| Enrollment state | Enroll against draft, paused, closed, early, expired, full, duplicate, disqualified, and ineligible studies | Typed reason is returned and no extra participant is created |
| Enrollment concurrency | Submit at least 20 concurrent requests for the final available condition seat | Exactly one new participant is assigned and the cap is not exceeded |
| Consent | Submit an outdated consent version | Enrollment returns `consent_version_mismatch` and creates no participant |
| Rate limiting | Burst login, signup, enrollment, export, and study-write requests | Requests over configured limits return `429` without affecting valid sessions |
| Secrets | Search browser and server build output using the production bundle checker | No `supabase.co` hostname or service-role key is present |
| Network | Scan the VM from outside HCII | Only approved SSH access plus public 80/443 are reachable |
| Supabase gateway | Request Studio, PostgreSQL, Storage, and unconfigured gateway paths publicly | Paths are unreachable or return `404` |
| Backup | Restore a randomly selected encrypted backup into an isolated Supabase stack | Auth and application schemas restore and representative row counts match |
