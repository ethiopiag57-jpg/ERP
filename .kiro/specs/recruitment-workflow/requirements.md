# Requirements Document

## Introduction

The Recruitment Workflow feature adds an end-to-end Applicant Tracking System (ATS) to the Bloom Addis Hotel HR module. It covers all 8 stages of the hiring lifecycle: vacancy requisition and budget approval, job advertisement publishing, candidate application portal, CV screening and shortlisting, assessments and panel interviews, final selection and reference checks, offer letter e-signature, and onboarding handover. The feature integrates with the existing Employee and Department models and exposes REST endpoints consumed by the React frontend.

---

## Glossary

- **Recruitment_System**: The Django backend recruitment module and React frontend pages that together implement the 8-stage workflow.
- **Requisition**: A formal digital request to hire a new employee, submitted by a Department Head and approved by HR and Finance.
- **ATS_Inbox**: The applicant tracking inbox in which HR Officers review and action incoming applications.
- **Candidate**: A person who has applied for an open vacancy through the careers portal.
- **Application**: A Candidate's submission against a specific Vacancy, including CV and contact details.
- **Vacancy**: An approved open position derived from an accepted Requisition.
- **Shortlist**: The set of Applications that have passed HR screening and are eligible for assessment.
- **Scorecard**: A structured digital evaluation form completed by a Panelist after an interview.
- **Panelist**: A user (HR Officer or Hiring Manager) assigned to conduct and score a panel interview.
- **Offer**: A formal employment offer letter sent to a selected Candidate.
- **HR_Officer**: A system user role with permission to manage requisitions, job ads, applications, assessments, and offers.
- **Department_Head**: A system user role with permission to submit requisitions for their own department.
- **Finance_Officer**: A system user role with permission to approve or reject the budget portion of a requisition.
- **Hiring_Manager**: A system user role with permission to review scorecards and select the final candidate.
- **IT_Officer**: A system user role that receives the onboarding IT ticket when an offer is accepted.
- **SLA_Timer**: The elapsed-time counter attached to each Application stage; triggers alerts when thresholds are exceeded.
- **Rejection_Reason**: A mandatory, dropdown-selected explanation recorded whenever an Application is moved to a rejected state.
- **Stage**: One of the eight numbered phases in the recruitment pipeline.
- **DocuSign_Integration**: The third-party e-signature service used to send and track offer letter signatures.
- **Employee_Database**: The existing `hr.Employee` model into which accepted candidate data is transferred at Stage 8.

---

## Requirements

### Requirement 1: Vacancy Requisition and Budget Approval (Stage 1 — RM-01)

**User Story:** As a Department Head, I want to submit a digital vacancy requisition so that HR and Finance can review and approve the hiring need before a job is posted.

#### Acceptance Criteria

1. THE Recruitment_System SHALL provide a Requisition form that captures Job Title, Department, Salary Band (minimum and maximum), Justification text, and the submitting Department_Head's identity.
2. WHEN a Department_Head submits a Requisition, THE Recruitment_System SHALL create a Requisition record with status `pending_hr` and notify the HR_Officer via the existing notification channel within 60 seconds.
3. WHEN an HR_Officer reviews a Requisition with status `pending_hr`, THE Recruitment_System SHALL check whether the Department's approved headcount budget has remaining capacity and display the result to the HR_Officer before routing continues.
4. IF a Department's headcount budget has no remaining capacity, THEN THE Recruitment_System SHALL set the Requisition status to `budget_insufficient` and notify the Department_Head with the reason within 60 seconds.
5. WHEN an HR_Officer approves a Requisition, THE Recruitment_System SHALL change the status to `pending_finance` and notify the Finance_Officer within 60 seconds.
6. WHEN a Finance_Officer approves a Requisition, THE Recruitment_System SHALL change the status to `approved` and create a Vacancy record linked to the Requisition, then notify the HR_Officer within 60 seconds.
7. IF a Finance_Officer rejects a Requisition, THEN THE Recruitment_System SHALL set the status to `rejected`, record the Finance_Officer's rejection reason, and notify the Department_Head and HR_Officer within 60 seconds.
8. THE Recruitment_System SHALL preserve a full audit trail of every status change on a Requisition, including the acting user and timestamp.

---

### Requirement 2: Job Advertisement Creation and Publishing (Stage 2 — RM-02)

**User Story:** As an HR Officer, I want to create a job advertisement from a template and publish it to multiple channels so that the vacancy reaches the widest suitable candidate pool quickly.

#### Acceptance Criteria

1. WHEN an HR_Officer opens a Vacancy with status `approved`, THE Recruitment_System SHALL provide a Job Ad editor pre-filled with the Vacancy's Job Title and Salary Band.
2. THE Recruitment_System SHALL provide at least one configurable Job Ad template that HR_Officers can edit before publishing.
3. WHEN an HR_Officer publishes a Job Ad, THE Recruitment_System SHALL queue publication to LinkedIn, Indeed, and the hotel's careers page within 10 seconds and record the publish timestamp and target channels on the Vacancy.
4. IF a third-party job board returns an error during publication, THEN THE Recruitment_System SHALL log the error, mark that channel as `publish_failed` on the Vacancy, and notify the HR_Officer without blocking publication to the remaining channels.
5. WHEN a Job Ad is published, THE Recruitment_System SHALL generate a unique referral URL for each active Employee so that Employee referrals can be tracked.
6. THE Recruitment_System SHALL record which Employee referred a Candidate when a Candidate applies via a referral URL.

---

### Requirement 3: Candidate Application Portal and CV Parsing (Stage 3 — RM-03)

**User Story:** As a Candidate, I want to apply for a vacancy through an online portal and receive an immediate acknowledgement so that I know my application was received.

#### Acceptance Criteria

1. THE Recruitment_System SHALL provide a publicly accessible application portal where a Candidate can submit their name, email address, phone number, and CV file (PDF or DOCX, maximum 5 MB) against an open Vacancy.
2. WHEN a Candidate submits an Application, THE Recruitment_System SHALL parse the CV and extract at minimum: full name, phone number, email address, and employment history entries (employer name, job title, start date, end date).
3. WHEN a Candidate submits an Application, THE Recruitment_System SHALL send the Candidate an automated email acknowledgement within 60 seconds stating that their application will be reviewed within 48 hours.
4. IF a CV file exceeds 5 MB or is not in PDF or DOCX format, THEN THE Recruitment_System SHALL reject the upload and display a descriptive error message to the Candidate before the Application is created.
5. THE Recruitment_System SHALL prevent duplicate Applications from the same email address against the same Vacancy and display a descriptive error message to the Candidate.
6. WHEN an Application is created, THE Recruitment_System SHALL set the Application's initial Stage to `cv_screening` and start the SLA_Timer for that Stage.

---

### Requirement 4: CV Screening and Shortlisting (Stage 4 — RM-04)

**User Story:** As an HR Officer, I want to review incoming CVs in the ATS inbox and quickly shortlist or reject each application so that only qualified candidates advance to assessment.

#### Acceptance Criteria

1. THE Recruitment_System SHALL display all Applications with Stage `cv_screening` in the ATS_Inbox, sorted by Application date ascending (oldest first) with role open-time prominently shown.
2. THE Recruitment_System SHALL visually highlight Applications for Vacancies that have been open for more than 30 days in the ATS_Inbox.
3. WHEN an HR_Officer clicks "Shortlist" on an Application, THE Recruitment_System SHALL advance the Application Stage to `assessment` and start the SLA_Timer for the `assessment` Stage.
4. WHEN an HR_Officer rejects an Application at Stage `cv_screening`, THE Recruitment_System SHALL require the HR_Officer to select a Rejection_Reason from a predefined dropdown before saving the rejection.
5. THE Recruitment_System SHALL provide at least the following Rejection_Reason options: "Underqualified", "Overqualified", "Incomplete application", "Position filled", "Duplicate application".
6. IF an Application in Stage `cv_screening` has an SLA_Timer exceeding 5 days without a status change, THEN THE Recruitment_System SHALL flag the Application with a visual `overdue` indicator and send an alert to the HR_Officer's notification channel.
7. WHEN an Application is rejected at Stage `cv_screening`, THE Recruitment_System SHALL send the Candidate an automated rejection email within 60 seconds.

---

### Requirement 5: Assessments and Panel Interviews (Stage 5 — RM-05)

**User Story:** As an HR Officer or Hiring Manager, I want to send technical assessments and schedule panel interviews with scorecards so that candidates are evaluated consistently before a hiring decision is made.

#### Acceptance Criteria

1. WHEN an Application advances to Stage `assessment`, THE Recruitment_System SHALL allow the HR_Officer to send an assessment invitation email containing a unique assessment link (e.g., HackerRank URL) to the Candidate.
2. THE Recruitment_System SHALL record the timestamp when the assessment invitation was sent and when the Candidate marks the assessment as completed.
3. WHEN a Candidate's assessment is marked as passed, THE Recruitment_System SHALL advance the Application Stage to `interview` and allow the HR_Officer to schedule a panel interview.
4. THE Recruitment_System SHALL provide a calendar view showing each Panelist's availability so that the HR_Officer can select an interview time slot without double-booking any Panelist.
5. WHEN an interview is scheduled, THE Recruitment_System SHALL notify all assigned Panelists with the interview date, time, Candidate name, and Vacancy title.
6. WHEN an interview is scheduled, THE Recruitment_System SHALL create a Scorecard for each Panelist with fields for: technical competency score (1–5), cultural fit score (1–5), communication score (1–5), and free-text comments.
7. WHEN a Panelist submits a completed Scorecard, THE Recruitment_System SHALL record the Panelist's identity, submission timestamp, and all scores against the Application.
8. IF an Application in Stage `assessment` has an SLA_Timer exceeding 5 days without a status change, THEN THE Recruitment_System SHALL flag the Application with a visual `overdue` indicator and send an alert to the HR_Manager within 60 seconds.
9. WHEN an HR_Officer rejects an Application at Stage `assessment` or `interview`, THE Recruitment_System SHALL require the HR_Officer to select a Rejection_Reason before saving the rejection.
10. WHEN an Application is rejected at Stage `assessment` or `interview`, THE Recruitment_System SHALL send the Candidate an automated rejection email within 60 seconds.

---

### Requirement 6: Final Selection and Reference Check (Stage 6 — RM-04 / RM-05)

**User Story:** As a Hiring Manager, I want to review consolidated scorecards from all panelists and verify the top candidate's references so that the final hiring decision is informed and defensible.

#### Acceptance Criteria

1. WHEN all Panelists have submitted Scorecards for a Candidate, THE Recruitment_System SHALL present the Hiring_Manager with a consolidated scorecard view showing each Panelist's individual scores and an automatically computed average score per category.
2. WHEN a Hiring_Manager selects a Candidate as the final choice, THE Recruitment_System SHALL advance the Application Stage to `offer` and notify the HR_Officer within 60 seconds.
3. THE Recruitment_System SHALL provide a reference check record form that HR_Officers can use to log the outcome of each reference call, capturing: reference contact name, employer name, employment dates verified (yes/no), role title verified (yes/no), and free-text notes.
4. THE Recruitment_System SHALL allow HR_Officers to attach a minimum of one completed reference check record to an Application before the offer is generated.
5. WHEN a Hiring_Manager rejects all Candidates after review, THE Recruitment_System SHALL allow the Hiring_Manager to re-open the Vacancy for additional applications without creating a new Requisition.

---

### Requirement 7: Offer Letter and E-Signature (Stage 7 — RM-06)

**User Story:** As an HR Officer, I want to generate an auto-filled offer letter and send it via e-signature so that the candidate can sign digitally and I can track the signature status daily.

#### Acceptance Criteria

1. WHEN an Application is at Stage `offer`, THE Recruitment_System SHALL auto-populate an offer letter template with the Candidate's full name, the agreed salary from the Requisition, and the proposed start date, requiring no manual re-entry of this data.
2. WHEN an HR_Officer sends an offer, THE Recruitment_System SHALL transmit the populated offer letter to the Candidate via DocuSign_Integration and record the transmission timestamp and DocuSign envelope ID on the Offer record.
3. THE Recruitment_System SHALL display the current DocuSign signature status (sent, viewed, signed, declined, expired) for each active Offer in the HR_Officer's daily dashboard view.
4. IF an Offer has not been signed within 5 days of being sent, THEN THE Recruitment_System SHALL automatically set the Offer status to `expired`, notify the HR_Officer, and return the Application Stage to `final_selection` so that an alternative Candidate can be selected.
5. WHEN a Candidate views the offer document (DocuSign "viewed" event), THE Recruitment_System SHALL record the viewed timestamp and surface a follow-up prompt to the HR_Officer to contact the Candidate if the offer remains unsigned after 24 hours.
6. WHEN a Candidate signs the offer (DocuSign "signed" event), THE Recruitment_System SHALL update the Application Stage to `accepted` and notify the HR_Officer within 60 seconds.
7. IF a Candidate declines the offer via DocuSign, THEN THE Recruitment_System SHALL set the Offer status to `declined`, notify the HR_Officer, and return the Application Stage to `final_selection`.

---

### Requirement 8: Onboarding Handover and Data Transfer (Stage 8 — RM-06 + Integration)

**User Story:** As an HR Officer, I want to convert an accepted candidate directly into an employee record and automatically trigger an IT setup ticket so that no data is retyped and the new hire's equipment is ready on Day 1.

#### Acceptance Criteria

1. WHEN an HR_Officer clicks "Convert to Employee" on an Application with Stage `accepted`, THE Recruitment_System SHALL create a new record in the Employee_Database populated with the Candidate's full name, date of birth, address, phone number, email address, and agreed salary — without requiring the HR_Officer to re-enter any of these fields.
2. WHEN the Employee record is created from an accepted Application, THE Recruitment_System SHALL automatically raise an IT onboarding ticket assigned to the IT_Officer role, containing the new Employee's full name, start date, and department, within 60 seconds of the conversion.
3. THE Recruitment_System SHALL prevent the "Convert to Employee" action if no reference check record has been attached to the Application.
4. WHEN the Employee record is created, THE Recruitment_System SHALL set the Application Stage to `onboarded` and the Vacancy status to `filled`, preventing further applications against that Vacancy.
5. THE Recruitment_System SHALL ensure that candidate data written to the Employee_Database matches exactly the data stored in the Application record, with no fields silently truncated or defaulted.

---

### Requirement 9: SLA Enforcement and Escalation (Cross-Stage)

**User Story:** As an HR Manager, I want the system to automatically flag and escalate any candidate stuck in a stage for more than 5 days so that no hiring pipeline gets blocked without visibility.

#### Acceptance Criteria

1. THE Recruitment_System SHALL attach a SLA_Timer to every Application when it enters any Stage.
2. IF an Application's SLA_Timer for any Stage exceeds 5 calendar days without a stage transition, THEN THE Recruitment_System SHALL flag the Application with an `overdue` visual indicator visible to all HR_Officers in the ATS_Inbox.
3. IF an Application's SLA_Timer for any Stage exceeds 5 calendar days without a stage transition, THEN THE Recruitment_System SHALL send an automated alert to the HR_Manager within 60 seconds of the threshold being crossed.
4. THE Recruitment_System SHALL reset the SLA_Timer to zero whenever an Application moves to a new Stage.
5. THE Recruitment_System SHALL display the elapsed SLA time in days for each Application in the ATS_Inbox.

---

### Requirement 10: Rejection Reason Enforcement (Cross-Stage)

**User Story:** As an HR Officer, I want the system to enforce a mandatory rejection reason on every rejection action so that the company maintains a defensible record of all hiring decisions.

#### Acceptance Criteria

1. WHEN an HR_Officer or Hiring_Manager attempts to reject an Application at any Stage, THE Recruitment_System SHALL require selection of a Rejection_Reason from a predefined list before the rejection can be saved.
2. IF an HR_Officer or Hiring_Manager attempts to save a rejection without selecting a Rejection_Reason, THEN THE Recruitment_System SHALL display an inline validation error and prevent the rejection from being recorded.
3. THE Recruitment_System SHALL store the selected Rejection_Reason, the acting user's identity, and the timestamp on every rejection event.
4. THE Recruitment_System SHALL allow HR Administrators to add new Rejection_Reason options via the Admin configuration panel without requiring a code deployment.

---

### Requirement 11: Data Integrity and No-Retype Guarantee (Cross-Stage)

**User Story:** As an HR Officer, I want candidate data to flow forward automatically through every stage so that I never retype a name, address, or salary and no typos are introduced.

#### Acceptance Criteria

1. THE Recruitment_System SHALL carry the Candidate's parsed CV fields (name, phone, email, address, employment history) forward to all subsequent stages without prompting the HR_Officer to re-enter them.
2. WHEN the salary agreed at Stage 1 (Requisition) is used in Stage 7 (Offer), THE Recruitment_System SHALL read the salary from the approved Requisition record and pre-fill it into the offer letter template without allowing silent modification outside a formal amendment workflow.
3. WHEN the Offer data is transferred to the Employee_Database at Stage 8, THE Recruitment_System SHALL compare the Offer fields against the Employee record fields after creation and log any discrepancy as an error in the system audit log.
4. THE Recruitment_System SHALL provide a read-only data lineage view for each Application showing which source field populated each destination field at each stage transition.
