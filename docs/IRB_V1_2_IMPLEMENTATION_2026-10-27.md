# LearnLab submitted v1.2 implementation follow-up

The submitted October 27 materials are implemented as consent revision 12. Research collection remains disabled. The active application, authentication, API and database stay on HCII; no historical Supabase or Vercel project was modified or claimed deleted or UCO-approved.

**Activation status: live on HCII.** The owner completed the checksum-pinned sudo activation. Fresh public HTTP and Chrome verification passed with IRB version 1.2, revision 12, research disabled, the exact reviewed PDF, retired v1.1 aliases and the registration notice before account fields. Active release: `/opt/learnlab/releases/20261027-irb12-5d5688beb80e/app`. Payload SHA-256: `5d5688beb80ea8d1a7450d503acdfae944f290bea8036e407a6a4c2c37f27d45`.

## Registration and submitted materials

The exact submitted account notice appears before every registration field and before the optional sign-in alternative. It includes active CMU privacy/international-transfer links and the privacy contact. The account-privacy page uses the same notice and accurately states same-server encrypted backups, CMU mail relay/recipient-provider delivery, operational IP/browser records, and separate study consent. Only name, email and password are requested. Labels, IDs and autocomplete values are associated. The request-rendered initial HTML includes the notice; the form uses POST so an unhydrated form cannot put credentials in a GET URL.

Canonical bank 3 is exactly **In what country are you currently living?** Its country selector and consent-first conditional use remain. A country question requires an administration/compliance purpose, and an exclusion rule is rejected. No new participant fields or country exclusions were introduced.

The two v1.2 Word files supplied in the handoff are the text authority. `docs/testing/irb-v1.2-source-sha256.json` records their source hashes. The complete common consent, including affirmations and decline notice, is stored verbatim as canonical text. Study information substitutes actual values into Part A; Part B and the registration notice are kept outside that participant study-information block. New study configuration, display text, revision validation and saved snapshots use the same version. Stale information, old revision 11 and obsolete consent text are rejected.

The eight-page PDF was converted directly from the submitted common consent, every rendered page was inspected, and extracted text matched the complete canonical text after whitespace normalization. Its privacy links were checked. It contains the HCII/GDPR section and omits the personal PI phone number. The learner download points only to the v1.2 file. Known v1.1 aliases return 410, and the IRB download path uses no-store caching. The old PDF is retained outside the public tree in `docs/irb/history`. Historical consent records and historical PostgreSQL migrations remain unchanged.

Migration 004 updates only unused, unlocked drafts and their applicable country-question wording. Launched or history-bearing configurations require explicit review/new configuration; their snapshots are not rewritten. Migration 005, applied during the first attempt, is retained unchanged. Migration 006 stores source-verification evidence in append-only linkage events using existing permissions.

## OLI and DataShop

Course destinations are restricted to HTTPS on `oli.cmu.edu` or its subdomains, without credentials or custom ports. The researcher setup screen explicitly asks for verification of the approved course/section, same-email matching, the displayed access period and continued material access after research withdrawal. LearnLab provides an external link; it does not provision an OLI account or sign the learner into OLI. Unrelated-provider/video embeds were removed from this course flow.

The owner narrowed this test to dummy OLI links. Integration checks confirmed no assigned link before consent and screening. Chrome confirmed the link remains visible after formal withdrawal, with no further survey requested. Actual OLI account creation, section registration and OLI's own retention/expiry configuration were not tested. Those course settings must be checked before enabling a real study.

OLI matching requires approved study membership **and** separate linkage permission. A source-record reference is required, and verification records the matching OLI identity/email in an append-only audit event. Learner claims and an email string alone do not establish verified linkage. The filter includes only links with matching source-verification evidence. No new production database grants are needed.

LearnLab completion remains a self-report. Researcher labels and CSV headers identify it accordingly; it is not an OLI score or independently verified OLI completion. Existing JSON boolean fields retain their compatibility names.

The OLI filter's output is still identifiable and explicitly sets `dataShopTransferAllowed: false`. Raw sessions, lookup fields, OLI IDs, free text and timestamps are preserved in that restricted intermediate, not mislabeled anonymous. [The separate mandatory preparation/review workflow](DATASHOP_RELEASE_REVIEW.md) addresses those fields, indirect linkage, stable pseudonyms and retained source mappings. No anonymized DataShop file was produced and no transfer was performed. A real source schema and independent release decision remain required.

## Verification

| Check | Result and evidence |
| --- | --- |
| Unit suite | 82 passed; `docs/testing/irb12-unit.log` |
| TypeScript, lint, production build | Passed; production bundle scan found no Supabase Cloud hostname or service-role credential |
| HCII/MariaDB integration | 12 passed after the append-only verification change; `docs/testing/irb12-hcii-mariadb-integration.tap` |
| Focused consent/learning paths | Decline, all-Yes consent, stale version/information/common text, ineligible screening, duplicate-question rejection, conditional follow-ups, one assignment under retries, self-report, withdrawal and retained material link passed |
| Snapshot integrity/counts | Complete saved common-consent and study-information strings matched the displayed canonical values; affirmative counts retained withdrawn and later-ineligible learners |
| Permissions | Learner, approved nonmember, study member without linkage permission, authorized linkage member, and suspended researcher cases checked |
| Expiry/export cutoffs | API/unit expiry checks and synthetic OLI enrollment/withdrawal/expiry boundaries, including microseconds and mismatched emails/accounts, passed |
| HCII load | 10,000 learners, 26,500 operations, four connections, ten workers, zero errors, 5,000 per condition; 107.334 seconds, full export read 77.307 seconds; `docs/testing/irb12-hcii-mariadb-load.json` |
| HCII encrypted restore | All 32 tables and 20,008 consent checksums matched; restored history triggers/guard verified; 89.467 seconds; `docs/testing/irb12-hcii-backup-restore.json` |
| Exact archive | All nine executable paths checked; utilities unpacked and exercised on local synthetic data; immutable trigger rejection distinguished from a foreign-key error; `docs/testing/irb12-package-verification.json` |
| Serving checks | Fresh HCII public release and final local build: revision 12, gate false, exact PDF bytes, obsolete GET/HEAD 410, notice before fields, label/autocomplete attributes and headers; `docs/testing/irb12-production-serving.json` and `irb12-local-serving.json` |
| Chrome | Registration notice and retained OLI link after withdrawal; `docs/testing/irb12/01-registration-notice.png` and `02-withdrawal-material-access.png`; fresh production notice `03-production-registration-notice.png` |

The load measurement is bounded staging evidence, not a 100,000-user capacity or availability guarantee. The 77-second full export read excludes encoding/network delivery and warrants attention before larger studies. The restored prior synthetic target was first preserved encrypted on HCII; only the isolated `learnlab_research_stage_restore` target was rebuilt. No production test-data reset was run.

## Deployment and operations

The owner executes the reviewed, SHA-256-pinned app-only release helper. It takes a fresh encrypted production backup, applies additive migrations, retains earlier releases, restarts only the HCII app and checks health with research disabled. It retains old hashed assets for open clients. On failure, it restores the preceding HCII app code against the same current database; it does not reverse records or route users to cloud copies.

The first attempt applied migrations 004/005 but stopped when a database-root grant was attempted. The old HCII app code was restored, records retained and research stayed disabled. The dependency on database-root access was removed in favor of append-only events under existing app permissions. A second attempt passed integration but stopped before production because of nested utility paths. The packager now uses explicit output roots and checks every required executable; the completed archive was unpacked and tested before retry.

Authorized SSH inspection observed the app on `127.0.0.1:3000`, MariaDB 10.11.18, Node 22.23.4, protected app/backup configuration and a daily encrypted backup timer with up to 15 minutes randomized delay. The shared MariaDB service listens on network interfaces; host-level/network ACLs were not changed or comprehensively re-audited. The activation checker verifies the local runtime identity, forbidden history/archive operations, source-audit INSERT permission without adding a row, credential hash encoding/default scrypt parameters, fresh backup authentication with an independent key, active backup timer and the reviewed PDF.

Backups still reside on the same HCII server. Off-server recovery, independent key-recovery custody and alert ownership remain separate operational follow-ups. The new app adds HSTS, CSP and same-origin frame protection; OLI continues to open externally. The CSP retains inline-script support for Next hydration and is a baseline, not a claim of complete XSS protection. No WordPress, certificate-page, firewall or MariaDB listener configuration was changed by this release.

Research must remain disabled until use of the reviewed materials is permitted and the actual approved OLI course/section setup is checked. This implementation does not submit an IRB amendment or assert approval.


## Completed production verification

The owner-executed activation report verified MariaDB 10.11.18 over a local connection with the localhost runtime identity, forbidden history/archive operations, zero-row audit INSERT permission, credential hash encoding and default scrypt parameters, a freshly authenticated encrypted backup with an independent key, and an active daily timer. The report is retained in `docs/testing/irb12-hcii-production-operational.json`, with its owner-executed provenance identified. The brief connection refusal during restart was followed by a successful readiness check.

The assistant independently fetched the public site after activation: health is 200 with v1.2/revision 12 and research false; signup/account-privacy have the linked notice and expected headers; the current PDF matches the reviewed bytes; old PDF GET and HEAD return 410; an empty research-consent request returns 503. Chrome confirmed the live notice/fields. Production collection was never enabled. Local synthetic browser credentials were removed and the synthetic session signed out.
