# Implementation Tasks

## Task 1: Backend — Recruitment Django App
- [x] Create `recruitment` Django app with models (Requisition, Vacancy, Candidate, Application, Assessment, PanelInterview, InterviewScorecard, Offer, ITOnboardingTicket, RejectionReason, ReferenceCheck)
- [x] Write serializers for all models
- [x] Write all views (RecruitmentDashboard, Requisition CRUD + approve, Vacancy CRUD + publish, Application portal + shortlist/reject, Assessment send/complete, PanelInterview + scorecards, Offer create/send/webhook, ConvertToEmployee, ITTickets, SLACheck)
- [x] Register URL patterns under `/api/v1/recruitment/`
- [x] Add `recruitment` to `INSTALLED_APPS` in settings.py
- [x] Add URL include in `hotel_backend/urls.py`
- [x] Create and apply database migration (`0001_initial`)
- [x] Register all models in `admin.py`

## Task 2: Seed Data & Management Commands
- [x] `seed_recruitment` — seeds 10 default rejection reasons
- [x] `seed_recruitment_demo` — seeds demo requisitions, vacancies, candidates, applications
- [x] `run_sla_check` — flags overdue applications and expires stale offers (cron-ready)

## Task 3: CV Parsing
- [x] Create `cv_parser.py` with PDF (pdfminer.six) and DOCX (python-docx) extraction
- [x] Wire parser into `ApplicationSubmitView` — extracts name, email, phone, employment history
- [x] Add `pdfminer.six` and `python-docx` to `requirements.txt`

## Task 4: Role Permissions
- [x] Add 7 `hr.recruitment.*` permission keys to `AVAILABLE_PERMISSIONS` in `role_views.py`
- [x] Seed recruitment permissions into `hr_manager` (all 7) and `hr_officer` (view/screen/assess)
- [x] Add `hr.recruitment.*` → `hr-recruitment` mappings to `DB_PERM_TO_PAGES` in `PrivateRoute.tsx`
- [x] Add `hr-recruitment` to `ROLE_PERMISSIONS` static matrix

## Task 5: Frontend — TypeScript Types & API Layer
- [x] Create `src/types/recruitment.ts` — full TypeScript types for all models
- [x] Add 30+ recruitment API functions to `src/api/index.ts`

## Task 6: Frontend — HR Recruitment Page (8 tabs)
- [x] Dashboard tab — pipeline stats, overdue alert, bar chart
- [x] Requisitions tab — submit form, approve/reject workflow, audit display
- [x] Vacancies tab — publish to channels, edit description, re-open
- [x] ATS Inbox tab — stage filter, shortlist, reject (mandatory reason), reference checks, convert-to-employee
- [x] Assessments tab — send test invite, mark pass/fail, schedule interview, submit scorecards
- [x] Offers tab — create offer, send via DocuSign, expiry check, status tracking
- [x] IT Tickets tab — view/mark done
- [x] Settings tab — manage rejection reasons (add/view), run SLA check

## Task 7: Frontend — Public Careers Portal
- [x] Create `src/pages/CareersPage.tsx` — job board with vacancy cards and application form
- [x] CV upload with file type + size validation (PDF/DOCX, max 5 MB)
- [x] Duplicate application prevention with descriptive error
- [x] Success screen with confirmation message
- [x] Add `/careers` route to `src/App.tsx`
- [x] Add "Careers" link to public `Header.tsx` nav
- [x] Add `/careers` to `solidPaths` for white header background

## Task 8: Sidebar Live Update Fix
- [x] Add 30-second polling interval in `AdminDashboard.tsx`
- [x] Add `localStorage` broadcast (`abh_role_perms_ts`) in `refreshRolePermissions`
- [x] Add cross-tab `storage` event listener in `BookingContext.tsx`
- [x] Write `abh_role_perms_ts` on save in `AdminRolePermissions.tsx`

## Task 9: Route & Navigation Wiring
- [x] Add `hr-recruitment` route in `AdminDashboard.tsx`
- [x] Add "Recruitment" nav item with `FaUserPlus` icon to `ALL_NAV`
- [x] Add `hr-recruitment` to `ADMIN_CONFIG_PAGES`
- [x] Import `HRRecruitment` component in `AdminDashboard.tsx`
- [x] Add `FaUserPlus` to icon imports

## Task 10: Data Safety
- [x] Add `toArray<T>()` helper in `HRRecruitment.tsx` to guard against paginated API responses
- [x] Apply `toArray` to all list state setters (requisitions, vacancies, applications, reasons, offers, tickets, departments, app options)
- [x] Apply array guard in `CareersPage.tsx`
