# Meridian: live demo and functional audit · 3 December 2026 (UTC)

The preview and its API were initially down while PostgreSQL was healthy. After restarting them, the external hostname was also rejected by the preview server until its exact host was allowed. Login and authenticated directory access were then verified over the public HTTPS URL. The sandbox can sleep again; this is not an always-on production deployment.

**Installed demo.** Saffron Coast Logistics is a separate fictional UAE tenant with 800 active employees, 800 compensation records, 800 shift assignments, manager relationships and annual leave balances. Dubai 146; Abu Dhabi 124; Sharjah 105; Al Ain 91; Ajman 80; Ras Al Khaimah 74; Fujairah 67; Umm Al Quwain 58; Jebel Ali 55. The parent organization has no directly assigned employees. Staff are HR records, not 800 login accounts. No bulk invitations were sent. No employee bank accounts, national IDs or WPS IDs were supplied.

**Try it:** Sign in as the demo owner. In Directory, move through all eight pages, then search for E0800. In Organization, inspect the nine branches. In Payroll, open November 2026: 800 results calculated, zero excluded, with 800 missing-bank warnings and 800 missing-WPS-ID warnings. The run remains calculated, not approved, paid or published. Helpdesk contains an IT ticket and a welcome announcement. The UAE live-payment gate remains closed.

**Why features can look broken.** The old preview was unavailable; the directory had an actual 100-record UI ceiling; several backend functions have no corresponding user action; and asynchronous mail needs a running worker plus a configured provider. Missing manager reassignment, bulk employee import and termination-settlement preview in the UI are actionable gaps. A 401 on an unauthenticated request, a successful HTML-shell response, or a timed-out test proves neither failure nor success of the protected feature.

**Scope:** 50 independent reviews completed, with up to 20 agents running concurrently. Findings below distinguish live checks, isolated integration tests and static review. Existing tests were not counted as freshly executed unless explicitly identified. This is not a certification or a full browser acceptance pass. Review priorities: worker/delivery configuration; manager reassignment, settlement and tenant switching; then broader browser tests using separate employee, HR, manager and payroll-approver accounts.

**Post-fix checks:** Web production build and API typecheck passed. The focused people/leave suite passed 30/30, including the new stale-session identity-reveal test. Directory pagination was exercised in Chromium; external HTTPS login and API read-back were also checked. The entire platform suite was not rerun after the final fixes.

## Feature evidence and outstanding work

### 01. Owner login

**Verified on public preview.** A real owner signed in via the public HTTPS preview and the authenticated directory reported 800 employees.

Implementation/test references: `apps/api/src/modules/iam/routes.ts:46-54`, `apps/api/src/modules/iam/auth.ts:31-70`, `apps/api/test/api-auth.test.ts:10-87`.

### 02. Tenant switch

**FAIL — static QA; runtime unverified.** The UI receives memberships but does not render or act on them, and the inspected web client has no tenant-switch request path; therefore a user cannot switch tenants through the checkout UI based on source inspection.

Evidence: apps/web/src/session.tsx:7-10 fetches `tenant` and `memberships` from `/api/v1/auth/me`, but apps/web/src/session.tsx:40 only provides the current tenant context. apps/web/src/layout/FullLayout.tsx:47-51 passes only `me.tenant?.name` to the layout/header; apps/web/src/layout/Header.tsx:104-145 profile menu has security, payslips, leave, and sign-out only—no membership selector or switch action. apps/web/e2e/meridian.spec.ts:25-62 covers registration, core pages, and logout only; no tenant-switch assertion. No runtime preview request was run.

Next check: Add an authenticated tenant-switch route plus client action that updates the session/current tenant and invalidates tenant-scoped data, then add an E2E test with one user in two tenants asserting the selected tenant and data context change.

### 03. People directory pagination

**Fixed and browser-verified.** The pre-fix page requested 100 employees without a pager. Chromium subsequently visited pages 1–8, counted 800 distinct employee numbers, and found E0800 by search. The API now breaks ordering ties by ID.

Implementation/test references: `apps/web/src/pages/People.tsx:22`, `apps/api/src/modules/people/routes.ts:40-50`.

### 04. Employee search

**Verified for employee-number search.** Chromium found E0800 after navigating to the final page. Not every search permutation was tested.

Implementation/test references: `apps/web/src/pages/People.tsx:19-29`, `apps/api/src/modules/people/routes.ts:40-50`.

### 05. Employee creation form (/people, Add person modal; POST /api/v1/people/employees)

**PASS (static/source QA; runtime form submission unverified).** No defect observed in the inspected source contract; actual authenticated modal interaction and server response were not run because no shared browser was used and no local preview was available during the timebox.

Evidence: apps/web/src/pages/People.tsx:51-101 renders the form from the people route, marks first/last name and start date required, constrains employment type/UAE-national flag, conditionally omits optional empty fields, and submits the expected payload to POST /people/employees; apps/api/src/modules/people/routes.ts:70-91 validates the same fields, generates employee_no, inserts the employee and hired event, and returns 201/id. Existing web tests pass: 2 files, 5 tests; no focused Employee-form test exists in apps/web/src/__tests__ or e2e/meridian.spec.ts.

Next check: Add a focused E2E test covering /people -> Add person, required-field blocking, optional-field submission, and redirect to /people/:id.

### 06. Employee profile editing

**Patched; browser save/reload not retested.** Clearing work email or job title now sends null rather than silently omitting the field. Other profile-edit fields remain limited.

Implementation/test references: `apps/web/src/pages/Employee.tsx:85-94`, `apps/api/src/modules/people/routes.ts:93-123`, `apps/web/e2e/meridian.spec.ts`.

### 07. Org chart (/org)

**Live API returned nine branches; no cycle defect established.** Observed nine child branches and an empty parent root. Migration 002 implements people.org_no_cycle; a route-only review incorrectly inferred there was no database cycle guard.

Implementation/test references: `apps/web/src/pages/Org.tsx:11`, `apps/web/e2e/meridian.spec.ts:3-8`, `apps/api/src/modules/people/routes.ts:167-178`.

### 08. Manager assignment

**FAIL.** The edit UI omits a Manager control and manager-option data/load path despite API support, leaving post-creation reassignment unavailable through normal UI.

Evidence: Static QA: apps/web/src/pages/Employee.tsx:85-94 renders EditModal with only jobTitle and workEmail, so the existing /people/:id edit flow cannot submit managerId; apps/web/src/pages/People.tsx:56-72 exposes Manager only during Add person. Backend PATCH /api/v1/people/employees/:id at apps/api/src/modules/people/routes.ts:93-119 accepts and validates managerId. Runtime: read-only GET http://127.0.0.1:4173/ returned 200, while unauthenticated GET /api/v1/people/employees returned 401; no authenticated manager-assignment runtime exercised.

Next check: Add an active-employee manager selector to Employee EditModal, exclude the subject, submit nullable managerId with the current version, reload after save, and add a focused UI/API test for assign, clear, self-manager rejection, and cycle rejection.

### 09. Team membership / Access management

**PASS — static QA only; runtime preview unverified.** No defect observed in source review; the result is limited because no local preview request or dedicated role/status membership test was available within the time box.

Evidence: apps/api/src/modules/iam/routes.ts:129-132 defines GET /api/v1/iam/members returning member identity, status, employee_id, and active roles; :144-171 POST /api/v1/iam/members creates an invited membership and role assignments with audit logging; :191-217 PUT /api/v1/iam/members/:userId/roles blocks self-role changes and protects the last owner; :220-231 POST /api/v1/iam/members/:userId/status blocks self-suspension and revokes sessions on suspension. apps/web/src/pages/Access.tsx:11,28-64 consumes these endpoints for listing, inviting, role edits, resend/revoke, suspend, and reactivate. Existing apps/api/test/comms.test.ts:21-34 runtime-tests invitation acceptance/single-use token only; no focused runtime coverage for list/role/status actions was found.

Next check: Run the existing API test suite or a normal authenticated preview smoke test covering GET list, invite, role replace, suspend/reactivate, resend, and revoke; add focused regression tests for role/status authorization and tenant isolation.

### 10. Employee document upload

**PASS.** No functional defect observed in the tested upload flow; evidence is local runtime plus source/tests, not shared-browser verification.

Evidence: Observed runtime: `pnpm --filter @meridian/api exec vitest run test/api-people-leave.test.ts --reporter=dot` passed 1 file/29 tests. Static route `apps/api/src/modules/people/routes.ts:310-343` POST `/api/v1/people/employees/:id/documents` validates kind/name/mime/base64, checks magic bytes, scans, encrypts, and returns available/quarantined/pending_scan appropriately. Tests at `apps/api/test/api-people-leave.test.ts:90-122,148-151` cover bad type, valid PDF round-trip, EICAR quarantine, and path-like names; download requires step-up at `routes.ts:346-352`.

Next check: No immediate fix; retain the focused test in CI and separately verify UI wiring if frontend upload behavior is in scope.

### 11. Document download and quarantine

**PASS (observed runtime; broader deployment unverified).** No defect observed in the local sandbox; quarantine and download guards are implemented and covered by passing runtime tests. Static behavior also shows pending/scan-failed documents return 409 and quarantined documents return 410.

Evidence: Read-only integration run `pnpm --filter @meridian/api exec vitest run test/api-people-leave.test.ts --reporter=dot`: 1 file/29 tests passed, including `apps/api/test/api-people-leave.test.ts:90-110` (PDF upload/download round-trip and tamper returns 422 integrity_error) and `:112-123` (EICAR quarantined and download returns 410). Routes: `apps/api/src/modules/people/routes.ts:345-364` requires step-up, permits only available documents, decrypts/verifies hash, and sets no-store; `:301-342` scan-gates uploads and records quarantine without object storage.

Next check: No code change. Keep the focused regression tests; verify ClamAV/object-store behavior separately in deployment-like environments.

### 12. Contract termination preview

**PARTIAL / UI gap (static; runtime unverified).** The backend preview endpoint exists, but the checkout UI does not wire it into termination/pay flow, so users cannot access the preview from the existing interface; automated coverage is not evidenced.

Evidence: Static source: apps/api/src/modules/pay/routes.ts:183-211 defines GET /api/v1/pay/employees/:id/termination-settlement-preview, validates terminated status/compensation, calculates and audits a preview. Static source: apps/web/src/pages/Employee.tsx:39-41,68,100-108 exposes only Terminate employment and no call to that route; source search found no web/test reference. No shared-browser or mutating runtime test performed; existing API test command was still running at timeout.

Next check: Add a read-only preview action/view after termination (or in payroll checkout) calling the exact GET route, then add an API/UI test covering successful preview plus not_terminated and no_compensation errors.

### 13. Compensation history

**Patched; historical revisions not replayed in this demo.** The component now renders retained superseded records and marks them explicitly rather than filtering them out. Browser verification of a corrected pay record is outstanding.

Implementation/test references: `apps/web/src/App.tsx:44`, `apps/web/src/pages/Employee.tsx:112-113`, `apps/api/src/modules/people/routes.ts:203-210`, `apps/api/test/api-pay.test.ts:105-110`.

### 14. Field reveal step-up

**Patched with a dedicated regression test.** Sensitive fields now stay masked by default for self and others. Revealing full identifiers requires a fresh step-up and an audit entry. No disclosure of actual personal information was observed.

Implementation/test references: `apps/api/src/modules/people/routes.ts:223-241`, `apps/web/src/pages/Employee.tsx:148-163`, `apps/web/src/api.ts:34-35`, `apps/api/test/api-people-leave.test.ts:67-80`.

### 15. Device punch ingest UI

**Device integration, not demonstrated as a broken UI.** Ingestion uses a device-facing API; browser administrators manage devices. Operator-facing receipt history would improve diagnosability.

Implementation/test references: `apps/web/src/App.tsx:41-48`, `apps/web/src/pages/Time.tsx:166-187`, `apps/api/src/modules/time/routes.ts:56-120`.

### 16. Manual attendance punch-in

**PASS static / runtime unverified.** The implementation path is present and guarded, but the repository has no dedicated functional test coverage and normal QA cannot verify the mutating POST without an authenticated test fixture/session.

Evidence: apps/api/src/modules/time/routes.ts:136-151 defines POST /api/v1/time/punches/manual, session-authenticated with time.admin, requiring employeeId, offset datetime, in/out direction, and 5–300-character reason; rejects future timestamps at :140, inserts source='manual' and recomputes adjacent attendance days at :145-149, then audits punch.manual at :150. Existing test search found no assertions for this route. Local read-only preview is up on 127.0.0.1:8080, but only an unauthenticated GET was safe to issue; it returned 404 because this is a POST route, so successful punch-in was not runtime-verified.

Next check: Add/run an authenticated API test for POST /api/v1/time/punches/manual covering valid in punch, invalid/future eventTime, short reason, audit insertion, and attendance recomputation.

### 17. Shift assignment

**UNVERIFIED (static path appears wired).** No authorized session/fixture was available for a normal end-to-end create-and-verify check, so persistence and UI success cannot be confirmed from runtime evidence.

Evidence: Static: apps/web/src/pages/Time.tsx:101-137 exposes the admin Shifts tab and submits POST /time/shifts/assign with required employeeId, shiftId, from, optional to; apps/api/src/modules/time/routes.ts:201-212 defines POST /api/v1/time/shifts/assign with date/order, shift, and employee existence checks, inserts tm.shift_assignment, and audits shift.assigned. Existing tests contain attendance/engine unit coverage but no shift-assignment endpoint test. Runtime: only unauthenticated GET / on localhost:8080 was checked and returned 404 JSON; no authenticated assignment request was made.

Next check: With a seeded time.admin session, create/choose a shift and employee, submit the UI form, verify the POST returns 201 and GET /api/v1/time/attendance reflects the assignment; add an integration test for POST /api/v1/time/shifts/assign.

### 18. Attendance correction (manual punch)

**CONCERN.** The manual-correction handler ignores the selected employee status, and there is no focused API test for terminated-employee corrections.

Evidence: Static: POST /api/v1/time/punches/manual in apps/api/src/modules/time/routes.ts:136-151 selects employee status at :141 but only checks existence at :142, then inserts the punch at :145-146; unlike device ingest at :85-88, it never rejects status=terminated. Unit runtime: apps/api/test/unit.test.ts passed 18/18, covering attendance calculation but not this API path. Unauthenticated local request to /api/v1/time/attendance returned observed HTTP 404, so authenticated correction behavior was not runtime-verified.

Next check: Reject terminated employees in POST /api/v1/time/punches/manual (matching ingest semantics) and add an authenticated API test asserting rejection; then rerun the time test suite.

### 19. Holiday calendar

**PASS — static review plus targeted unit test; normal UI/API runtime unverified.** No defect observed in the reviewed implementation or covered holiday computation behavior; CRUD route/UI behavior remains statically verified only.

Evidence: Observed in apps/web/src/pages/Time.tsx:143-161: admin-only Holidays tab, year filter, loading/error/empty states, add form with required date/name, remove confirmation, and refresh after mutations. Observed in apps/api/src/modules/time/routes.ts:215-241: GET /api/v1/time/holidays validates year 2000–2100 and returns ordered holidays; POST validates ISO date/name and rejects duplicate dates; DELETE validates date and returns not-found for missing holiday. Existing runtime test command `pnpm --filter @meridian/api exec vitest run test/unit.test.ts --reporter=dot` completed: 1 file, 18 tests passed; holiday behavior assertions are in apps/api/test/unit.test.ts:41-52 and apps/api/test/unit.test.ts:73-79. No preview/browser request was run.

Next check: If release confidence requires runtime evidence, make one normal authenticated preview GET to /api/v1/time/holidays?year=<year> and verify the /time Holidays tab against its response; otherwise no code change indicated.

### 20. Overnight shift attribution

**PASS (unit-tested; integration/runtime route unverified).** No defect observed in the tested pure attribution logic; the implementation supports both start- and end-date bucketing. Database-backed recomputation and payroll checkout consumption were not exercised.

Evidence: Observed: `apps/api/test/unit.test.ts:54-70` passed 2 overnight cases (18 tests total): 22:00–06:00 remains 480 minutes and end-date attribution evaluates the same punches on the next local date. Static: `apps/api/src/modules/time/attendance.ts:4-10,45-53` reads `overnight_bucket` and selects start/end date plus adjacent punch dates; `apps/api/src/modules/time/routes.ts:17-24` exposes GET/PUT `/api/v1/time/settings` with `overnightBucket`; `apps/web/src/pages/Time.tsx:205-218` exposes the setting. No shared browser or writes used.

Next check: Keep as pass for functional unit coverage; run a normal authenticated preview/integration flow through POST `/api/v1/time/attendance/recompute` and payroll input snapshot if runtime confirmation is required.

### 21. Leave balances

**Fixture corrected and verified.** 800 employees have 30.000 annual days for 2026. The fixture now uses the canonical year-based entitlement key; older demo opening entries were offset through append-only ledger credits/debits rather than editing the ledger.

Implementation/test references: `apps/api/test/api-people-leave.test.ts:278-289`, `apps/api/src/modules/time/leave.ts:81-95`.

### 22. Leave request submission

**PASS — static path verified; authenticated runtime submission unverified.** No defect observed in the inspected submission wiring or existing assertions; runtime verification is limited by the read-only/no-mutation constraint and lack of an authenticated browser/session check.

Evidence: Runtime: existing local preview at http://127.0.0.1:4173/ returned HTTP 200. Static: apps/web/src/pages/Leave.tsx:24-25 exposes Request leave only when an employee is linked; :47-50 submits POST /leave/requests and displays the returned working-day count. API route apps/api/src/modules/time/leave.ts:116-164 is POST /api/v1/leave/requests with strict validation (date order, half-day, active employee, hire date, working days, balance) and returns 201 pending plus approvalRequestId. Existing test apps/api/test/api-people-leave.test.ts:223-248 covers default type lookup, invalid inputs, successful creation/routing to manager, and stranger exclusion. Direct unauthenticated request to the incorrect /api/v1/time/leave path returned 404; no authenticated submission was performed to avoid creating data, so end-to-end submit behavior is not runtime-confirmed.

Next check: If mutation-authorized QA is available, submit one disposable employee request through POST /api/v1/leave/requests and verify HTTP 201, pending status, approvalRequestId, and the UI success toast; otherwise retain as static/test-covered and runtime-unverified.

### 23. Leave approval workflow

**No disclosure finding established.** Restricted-class RLS applies to tm.leave_reason in migration 003, and the existing people/leave integration test covers a stranger requesting the reason. A route-only reading missed the enforced database policy. Live multi-user approval was not exercised here.

Implementation/test references: `apps/api/src/modules/time/leave.ts:155-165`, `apps/api/src/modules/people/lib.ts:9-38`, `apps/api/test/api-people-leave.test.ts:249-257`.

### 24. Leave calendar

**PASS (static; runtime unverified).** No defect observed in static wiring or existing test suite; authenticated runtime preview was not available/used, so end-to-end rendering and API data behavior are unverified.

Evidence: Route /leave is wired in apps/web/src/App.tsx:47 and Calendar tab renders CalendarView in apps/web/src/pages/Leave.tsx:15,20,36; CalendarView requests GET /leave/calendar with month bounds at Leave.tsx:94-103. API route /api/v1/leave/calendar validates from/to and returns approved overlapping leave at apps/api/src/modules/time/leave.ts:190-200. Existing web tests pass: 2 files, 5 tests; no calendar-specific test found.

Next check: Run an authenticated read-only request or local preview check for /leave, select Calendar, and verify the month query and approved leave rows render correctly.

### 25. Pay group setup

**Live API creation verified.** The demo owner created Monthly branch staff (sandbox), HTTP 201.

Implementation/test references: `apps/api/test/pay-fixtures.ts:25-26`, `apps/web/src/pages/Payroll.tsx:80-107`, `apps/api/src/modules/pay/routes.ts:48-63`.

### 26. Sandbox pay-run creation

**Live sandbox creation verified.** November 2026 run created, HTTP 201. It was not approved, published or paid.

Implementation/test references: `apps/api/src/modules/pay/routes.ts:131-145`, `apps/api/test/p8-concurrency.test.ts:91-105`, `apps/api/migrations/004_pay.sql:79`.

### 27. Pay calculation inputs (one-off items and run input locking)

**Live calculation verified.** Lock-inputs: 800 employees, 1,600 warnings. Calculate: 800 successful, zero excluded. The warnings are missing bank details and missing WPS ID for every employee; both were deliberately omitted.

Implementation/test references: `apps/web/src/pages/Payroll.tsx:135-146`, `apps/api/src/modules/pay/routes.ts:104-112`, `apps/api/src/modules/pay/inputs.ts:71-74`, `apps/api/test/api-pay-live.test.ts:101-117`.

### 28. Pay exception waiver

**PASS (static; runtime unverified).** No static functional defect found; runtime confidence is limited by the focused test timeout (with a pg deprecation warning) and no authenticated local session.

Evidence: Static: apps/api/src/modules/pay/routes.ts:267-276 defines POST /api/v1/pay/runs/:id/exceptions/:xid/waive, requires pay.approve + step-up, accepts trimmed reason length 5–300, blocks preparer self-waiver unless active single_admin, updates only open exception to waived with actor/reason, and audits it; apps/web/src/pages/PayRun.tsx:105-116,164 exposes Accept UI and sends that route. Existing test apps/api/test/api-pay-live.test.ts:155-177 expects preparer 403 and approver 200. Runtime: web preview GET http://127.0.0.1:4173/ returned 200; focused Vitest run did not complete within 20s, so waiver execution is unverified.

Next check: Re-run apps/api/test/api-pay-live.test.ts with the local test database/session available and confirm the approver waiver changes status and permits approval.

### 29. Pay approval permissions

**PASS — static plus existing-test evidence; runtime preview unverified.** Authorization is enforced server-side by permission/MFA/step-up middleware and the approval handler; maker-checker/self-approval rejection is covered by existing tests/database behavior, with the documented single-admin exception as an intentional flagged path (apps/api/src/modules/pay/routes.ts:72-78).

Evidence: apps/api/src/modules/pay/routes.ts:281 defines POST /api/v1/pay/runs/:id/approve with perm=pay.approve, stepUp=true, requireMfa=true, actors=['payroll']; apps/api/src/http/route.ts:78-90 enforces MFA enrollment, MFA, and fresh step-up. Existing apps/api/test/api-pay.test.ts:36-65 asserts preparer approval is 403, owner self-approval is rejected, stale step-up is 401, wrong result hash is 409, and a separate approver succeeds. apps/web/src/pages/PayRun.tsx:39,49 only shows approval for can('pay.approve').

Next check: No change recommended from this read-only audit; run the existing API Pay test suite or normal local preview with seeded users if runtime confirmation is required.

### 30. Payslip publishing

**PASS — static-only; runtime unverified.** No static defect observed in the publish transition or employee visibility filters; execution behavior remains unverified.

Evidence: apps/api/src/modules/pay/routes.ts:353-361 defines POST /api/v1/pay/runs/:id/publish, requires session + pay.admin, gates live runs at paid (non-live at finalised), sets published_at only when null, notifies each employee, and audits pay_run.published. apps/api/src/modules/pay/payslips.ts:11-29 exposes employee payslips/details only when published_at IS NOT NULL and audits detail views. No authenticated local preview request or targeted publish test was run in this timebox.

Next check: Run the existing sandbox payroll fixture through POST /api/v1/pay/runs/:id/publish, then verify the response count, employee GET /api/v1/me/payslips visibility, notification, and audit event without mutating shared data.

### 31. WPS sandbox SIF export/download

**PASS — sandbox structural/local QA only; bank acceptance unverified.** No sandbox defect observed. `apps/api/src/modules/pay/service.ts:160-192` builds `wps_sif` only for `ae-private-sector`, skips missing bank/WPS data in sandbox, and persists the generated file/hash. The implementation and `packages/engine/src/sif.ts:7,103` explicitly provide structural self-checking only; no bank/exchange-house validation is present or claimed.

Evidence: Observed runtime: `pnpm --filter @meridian/engine test -- --run test/sif-validation.test.ts` passed 3 files/40 tests, including `packages/engine/test/sif-validation.test.ts` (multi-employee, variable/unpaid leave, zero-net, tamper/non-ASCII checks). Static: `apps/api/test/api-pay.test.ts:74-94` asserts sandbox finalise returns `sifRows=3`/SHA-256 hash, download requires fresh step-up, returns CSV with SCR and 3 EDR rows, and audits the download; route is `apps/api/src/modules/pay/payslips.ts:58-69` (`GET /api/v1/pay/runs/:id/payment-file`).

Next check: Have the bank/exchange house validate representative SIF files (including variable earnings, unpaid leave, zero-net, and multiple employees), record acceptance, and keep live payment blocked until that external evidence exists.

### 32. Pay reversal

**PARTIAL — static implementation present; runtime unverified.** No observed local preview/API execution or passing end-to-end reversal test within the timebox; available evidence is source/static only, with test coverage not demonstrated.

Evidence: Static: apps/api/src/modules/pay/routes.ts:401-410 exposes POST /api/v1/pay/runs/:id/reverse, requires pay.admin + step-up, validates reason length, accepts only finalised/payment_released/paid/published, creates a reversal and audits/notifies. apps/api/src/modules/pay/service.ts:107-119 creates a linked reversal run, copies input snapshots, and moves the original to reversed; service.ts:82-98 negates result lines/totals. apps/api/migrations/022_phase4_guards.sql:23-41 blocks missing links, self-reversal, and reversal-of-reversal. No reversal-specific test match was found under apps/api/test. Attempted focused test command from repo root did not execute API tests; workspace runner reported no matching tests in web/engine and exited 1.

Next check: Run the API test suite from apps/api (or a seeded local preview) and add an end-to-end test asserting original status becomes reversed, reversal results are negative, duplicate reversal is rejected, and authorization/step-up are enforced.

### 33. Dashboard statistics at 800 employees

**Potential defect (static; scale scenario unverified).** The API intentionally truncates team groups to 12, while the UI labels the sum of those returned groups simply as `people` and treats it as a total; no separate overall active-headcount total is used for that card.

Evidence: apps/web/src/pages/Dashboard.tsx:83-87 renders Active people from o.headcount.active, but :138-153 computes the People by team center total as unitTotal = sum(o.by_unit). apps/api/src/modules/insight/routes.ts:16-17 returns by_unit with `limit 12`, so with more than 12 teams the dashboard's People by team total omits remaining teams even if Active people is 800. Runtime: GET http://127.0.0.1:4173/ returned 200; protected GET /api/v1/insight/overview and /api/v1/insight/headcount-trend returned 401 without a session, so 800-employee values were not runtime-verified.

Next check: Add an untruncated aggregate active-people total (or return a total alongside the top-12 breakdown), use that value in the chart center, and add a regression test with 800 employees spread across at least 13 teams.

### 34. Helpdesk tickets: employee isolation, agent queue, internal notes

**Live ticket creation verified; confidentiality not re-exercised live.** The owner created the Dubai dispatch scanner ticket via the same application API as the UI, HTTP 201.

Implementation/test references: `apps/api/src/modules/service/routes.ts:12-23`, `apps/api/test/api-people-leave.test.ts:301-324`.

### 35. Knowledge Base (Helpdesk > Knowledge base)

**PARTIAL — static pass; feature runtime unverified.** No KB-specific automated coverage in apps/web/e2e/meridian.spec.ts (its route smoke list is only /, /people, /payroll, /audit), and runtime verification requires an authenticated preview/session not available within this read-only audit.

Evidence: Static: apps/web/src/pages/Helpdesk.tsx:19-31 exposes the Knowledge base tab; :130-148 lists articles, opens GET /svc/kb/:id, and submits new articles. API routes apps/api/src/modules/service/routes.ts:125-160 provide session-authenticated GET list/detail, content.write-gated drafts, POST, and optimistic-concurrency PATCH. Shared FormModal apps/web/src/ui.tsx:289-306 closes on successful submit. Observed runtime: web Vitest completed 2 files/5 tests passed, but no test covers Helpdesk/KB; no authenticated preview request was run.

Next check: Run an authenticated normal-preview smoke test for /helpdesk: verify list load, published article detail, draft visibility for content.write users, and successful New article creation; add those cases to the existing Playwright suite.

### 36. Announcements

**Live post works; notification link gap remains.** The demo owner posted an announcement (HTTP 201). Source still sends notification recipients to the dashboard instead of the announcement.

Implementation/test references: `apps/web/src/pages/Helpdesk.tsx:19-30`, `apps/api/src/modules/service/routes.ts:104-111`.

### 37. Assistant data grounding for HR/payroll checkout

**PARTIAL — static controls pass; model-backed grounding unverified.** The implementation constrains accessible data and prompts the model to use only DATA, but does not mechanically verify that a model response is entailed by the tool result or expose record-level provenance; the focused tests do not cover the rephrase path.

Evidence: Static: apps/api/src/modules/assistant/routes.ts:46-151 allow-lists read-only HR tools and has no payroll/pay/bank/ID tool; :158-172 executes the selected query, stores its summary, and returns only {tool, record_count} as sources. apps/api/src/modules/assistant/gateway.ts:39-63 sends the summary to an external model and accepts its free-form output after DLP scrubbing, without claim/source validation. apps/web/src/pages/Assistant.tsx:43-48 displays only tool/count metadata. Existing test apps/api/test/assistant-eval/corpus.test.ts passed 2/2, covering hostile-tool selection and identifier/amount scrubbing; local preview GET :4173/ returned 200, while no authenticated assistant conversation was exercised.

Next check: Add a mocked-model functional test for POST /api/v1/assistant/conversations/:id/messages that rejects/flags unsupported claims and asserts source provenance, then run it with an authenticated payroll/HR fixture.

### 38. Audit history filtering

**PASS — static/source review; runtime unverified.** Filtering is implemented as intended for activity-prefix selection; free-text search is intentionally client-side over the loaded page, so it does not search the full audit history until older pages are loaded.

Evidence: apps/web/src/pages/Audit.tsx:38-43 sends the selected activity prefix as GET /audit/events?action=... and appends before_seq for paging; lines 45-49 explicitly limit free-text search to rows already loaded. apps/api/src/modules/audit/routes.ts:11-23 accepts limit, before_seq, and action, applying action LIKE '<prefix>%' and ordering newest first. Existing coverage in apps/api/test/api-pay.test.ts:89 asserts /api/v1/audit/events?action=payment_file.downloaded returns payment_file data; apps/api/test/api-platform.test.ts:118-120 asserts the audit list endpoint is 200.

Next check: Run the existing API tests or a normal authenticated preview request to verify response contents and pagination in runtime; no preview/browser runtime was exercised here.

### 39. Invitations and account recovery

**PASS (runtime test observed).** No functional defect observed in the focused runtime coverage; the only test stderr was expected HIBP lookup-unavailable fallback, with local password policy continuing.

Evidence: Runtime: `cd apps/api && npm test -- --run test/comms.test.ts` passed 7/7 in 9.59s. `apps/api/test/comms.test.ts:25-46` verifies invitation creation without password disclosure, `/api/v1/auth/accept-invitation` single-use replay returns 410, uniform `/api/v1/auth/forgot-password` responses for unknown/known emails, `/api/v1/auth/reset-password` single-use behavior, session revocation, and no auto-login. Static: `apps/web/src/App.tsx:37-39` defines `/forgot-password`, `/reset-password`, and `/accept-invitation`; `apps/web/src/pages/Auth.tsx:129-130` calls the matching API routes. Implementation also shows 72-hour invitation tokens, 30-minute reset tokens, atomic consume, and revoke handling in `apps/api/src/modules/iam/account-recovery.ts:10-36` and `apps/api/src/modules/comms/routes.ts:24-85`.

Next check: Keep the existing regression tests in CI; optionally add a browser-preview smoke check for the three web routes, which was not run here.

### 40. TOTP setup

**PASS — static/test-backed; runtime setup unverified.** No defect found in source or existing TOTP tests; live API endpoint/port was unavailable or not exposed at 127.0.0.1:5000.

Evidence: Observed runtime: GET http://127.0.0.1:4173/settings/security returned 200 text/html. Static: apps/web/src/pages/Security.tsx:21-24 renders On/Off and Set up; :89-99 POSTs /auth/mfa/begin, displays QR/manual secret, accepts exactly 6 digits, then POSTs /auth/mfa/confirm and shows one-time recovery codes (:48-53). API routes apps/api/src/modules/iam/routes.ts:92-108 define begin/confirm/disable; apps/api/src/modules/iam/auth.ts:114-135 encrypts the secret, verifies TOTP, enables it, and returns 8 recovery codes. Existing apps/api/test/api-auth.test.ts:46-69 covers replay rejection, required code, and one-use recovery codes. GETs to 127.0.0.1:5000 were S3 NoSuchBucket, so authenticated API behavior was not runtime-observed.

Next check: Run the existing authenticated TOTP enrolment flow against the correct local API base, then verify QR/manual-secret setup, valid/invalid code handling, recovery-code display, and payroll step-up.

### 41. Passkey setup

**PARTIAL — static implementation present; runtime setup unverified.** No Passkey defect is evidenced by source/tests, but the requested setup flow was not runtime-confirmed in this time box; the available test invocation did not isolate p3sso.test.ts and the suite was not clean.

Evidence: Static: apps/api/src/modules/iam/passkeys.ts registers POST /api/v1/auth/passkeys/register/options and /register/verify (user auth + step-up), GET/PATCH/DELETE /api/v1/auth/passkeys, plus step-up routes; apps/web/dist/assets/Security-CLwFz3kE.js renders Settings > Security > Passkeys with Add passkey, Rename, and Remove, and login invokes /auth/passkey/options + /auth/passkey/verify. Existing static/in-process coverage in apps/api/test/p3sso.test.ts:237-253 exercises registration, sign-in, one-time challenge, counter regression, and cross-tenant rejection. Runtime: attempted pnpm --filter @meridian/api test -- p3sso.test.ts, but the package script ran the broader suite and reported an unrelated db-security.test.ts worker-role failure; no Passkey test result was observed.

Next check: Run from /tmp/mer/apps/api: pnpm exec vitest run test/p3sso.test.ts, then perform a normal local preview setup through /settings/security with a real WebAuthn-capable browser/device.

### 42. OIDC configuration and sign-in

**PASS (static + existing test evidence; real-provider runtime unverified).** No OIDC configuration defect observed in source or documented existing tests; the remaining limitation is environmental/provider coverage, not a demonstrated failure.

Evidence: Static: apps/api/src/modules/iam/sso.ts:83-94 shows session/step-up protected tenant config, discovery validation, encrypted secret storage, and group mappings; :96-145 shows tenant-scoped start/callback routes, local-only redirect validation, 5-minute single-use state, nonce/S256 PKCE, guarded discovery/JWKS, issuer/audience/expiry/email verification, domain policy, and JIT/session handling. Existing test assertions at apps/api/test/p3sso.test.ts:271-307 cover successful fake-IdP discovery/JWKS/nonce/PKCE/JIT/group mapping plus replay, open redirect, claim, signature, PKCE, cross-tenant, domain, and suspension failures. Observed runtime: http://127.0.0.1:4173/ and /login returned 200 frontend HTML; http://127.0.0.1:8080/ returned normal 404 JSON, and no tenant-specific SSO flow was exercised. CHANGELOG.md:43 states the 4 OIDC tests use only an in-process fake IdP; docs/SECURITY.md:19 and :71 identify real Okta/Entra/Google testing as unverified.

Next check: Before production, run the callback/config flow against a real staging IdP and verify exact SSO_CALLBACK_URL registration, issuer, audience, domain/group mappings, and offboarding behavior.

### 43. SCIM configuration

**PASS (local synthetic QA; real IdP unverified).** No local SCIM configuration defect observed. Coverage is synthetic in-process Fastify/database testing; provider interoperability, retries/concurrency, and real Okta/Entra/Google provisioning remain unverified per `docs/runbooks/identity-provider-setup.md:51-63`.

Evidence: Observed runtime: `pnpm --filter @meridian/api exec vitest run test/p3sso.test.ts --reporter=dot` passed 1 file/7 tests in 18.58s. Static: `apps/api/src/modules/scim/routes.ts:109-225` defines ServiceProviderConfig, Schemas, ResourceTypes, Users lifecycle, and mapped Groups; `apps/api/src/app.ts:104-110,240-250` authenticates tenant-scoped bearer tokens with expiry/revocation checks; `apps/web/src/pages/Integrations.tsx:52-64` exposes token create/list/revoke and one-time display. Tested route sequence includes create, list/filter, PATCH deactivate, DELETE deactivate, session/API-key revocation, token revocation, and cross-tenant isolation (`apps/api/test/p3sso.test.ts:158-195`).

Next check: Before production enablement, run the documented staging checklist (`docs/runbooks/identity-provider-setup.md:55-63`) against the intended IdP, including token expiry/revocation, create/update/deactivate/delete-as-deactivate, group mapping, and retry behavior.

### 44. Webhook delivery logs

**PASS.** No defect observed in the focused read-only runtime test; delivery outcomes are recorded by the worker and exposed by the session-authenticated route.

Evidence: Observed runtime: `pnpm --filter @meridian/api exec vitest run test/api-platform.test.ts --reporter=dot` completed 19/19 tests passed, including `apps/api/test/api-platform.test.ts` delivery assertions: `GET /api/v1/platform/webhooks/:id/deliveries` returned 200 with `delivered` after a signed delivery and `pending` after blocked DNS resolution. Static: `apps/api/src/modules/platform/routes.ts:120-124` selects status, attempts, response_code, last_error, created_at, delivered_at, newest first, capped at 100; `apps/api/src/modules/platform/delivery.ts:60-66` updates each log row. Retention is defined in `apps/api/migrations/024_platform_hardening.sql:22-40`. No shared browser or writes used.

Next check: No action required; retain the focused platform regression test and periodically verify retention-worker execution in operational logs.

### 45. API key creation

**PASS (static/test evidence; runtime API unverified).** No creation defect found in the inspected implementation or existing focused tests; live API route was not independently exercised in this audit.

Evidence: Static: apps/api/src/modules/platform/routes.ts:28-52 defines POST /api/v1/platform/api-keys with session + apikey.manage + stepUp, strict scope/expiry validation, hashed storage, one-time key response, and audit event. Existing tests: apps/api/test/api-auth.test.ts:79-88 verifies step-up required then 201; :120-140 verifies generated key format, scoped read access, write denial, invalid scope denial, and revocation. apps/api/test/api-platform.test.ts:102-112 verifies 201 creation and SDK use over an ephemeral listener. Runtime: web preview GET http://127.0.0.1:4173/ returned 200, but no API response was observed on guessed localhost:3000/3001 health endpoints.

Next check: Run the focused API tests (api-auth.test.ts and api-platform.test.ts) or exercise POST /api/v1/platform/api-keys in an authenticated local session with step-up, then record the actual response.

### 46. Employee notification inbox

**PARTIAL — static QA finding; authenticated interaction unverified.** Notification access is implemented as a header dropdown and dashboard card rather than a standalone employee inbox; the dashboard card has no read-state mutation, so its links can leave notifications unread (runtime confirmation requires authenticated interaction).

Evidence: Observed local preview runtime: GET http://127.0.0.1:4173/ and /employee both returned 200 HTML shell. Static: apps/api/src/modules/flow/routes.ts:85-90 exposes GET /api/v1/flow/notifications (50-item list + unread count) and :94-99 exposes POST /api/v1/flow/notifications/read; apps/web/src/layout/Header.tsx:57-99 implements an 8-item bell dropdown with per-item/Mark-all read actions. No dedicated /notifications route exists in apps/web/src/App.tsx:41-60. Dashboard notifications at apps/web/src/pages/Dashboard.tsx:152-164 render links but do not mark clicked items read.

Next check: Confirm with an authenticated employee: open the bell, click an unread dashboard notification and reload /flow/notifications; either add a dedicated /notifications inbox or make dashboard item clicks POST /flow/notifications/read before navigation, then cover it with an E2E test.

### 47. Scheduled worker availability

**No worker started by this preview restart.** A separate worker is required for asynchronous deliveries. The shared demo has an existing external webhook; this audit did not launch a global worker that could deliver unrelated tenants’ pending events. No outbound email or webhook was claimed as sent.

Implementation/test references: `apps/api/dist/worker.js`, `apps/api/src/worker.ts:26-59`, `apps/api/test/api-platform.test.ts:46-80`.

### 48. Mobile navigation (authenticated app routes such as /, /people, /payroll, /audit)

**PASS by static review; runtime interaction unverified.** No defect is evident statically; the functional drawer path lacks an existing end-to-end assertion, so runtime behavior remains unverified.

Evidence: apps/web/src/layout/FullLayout.tsx:27,43,47-48 routes the header menu to mobileOpen below 1200px; apps/web/src/layout/Sidebar.tsx:76-92 renders a temporary MUI Drawer below lg and closes it on nav click/backdrop; apps/web/src/theme/createAppTheme.ts:51 confirms lg=1200. Existing apps/web/e2e/meridian.spec.ts:10-14 only checks mobile overflow, not drawer open/select/close behavior. No authenticated runtime navigation was observed from the available preview.

Next check: Run/add an authenticated mobile Playwright check: click Toggle navigation, assert Main nav and a destination link (for example /people), click it, and verify the drawer closes and the route loads without overflow.

### 49. Employee import support

**Not supported (static QA; runtime unverified).** Employee creation is implemented as a single JSON record flow (routes.ts:66-90); bulk file parsing/import and corresponding UI/tests are absent. This is a source/test observation, not a live route response.

Evidence: apps/api/src/modules/people/routes.ts:40-73 exposes only GET /api/v1/people/employees and single-record POST /api/v1/people/employees; the registered People routes contain no import/CSV endpoint. apps/web/src/pages/People.tsx:29-35 shows only an “Add person” action, and :63-74 submits one employee at a time. No employee-import-focused test match was found under apps/api/test, apps/web/src, apps/web/test, docs, or packages.

Next check: Add a permissioned, validated employee-import endpoint and People UI (including preview, row-level errors, duplicate/idempotency handling, audit coverage), then add focused API/UI tests and run them.

### 50. Worker email transport

**No live mailbox delivery verified.** The demo is not proof of a configured mail provider, mailbox delivery or DNS setup. Existing transport tests are not end-to-end inbox tests.

Implementation/test references: `apps/api/src/worker.ts:32-43`, `apps/api/src/modules/platform/delivery.ts:71-83`, `apps/api/src/modules/comms/providers.ts:18-54`, `apps/api/test/comms.test.ts:75-83`.
