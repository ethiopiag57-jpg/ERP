// ── Recruitment Module Types (mirrors backend models) ─────────────────────────

export type RequisitionStatus =
  | 'pending_hr' | 'pending_finance' | 'approved' | 'rejected' | 'budget_insufficient';

export type ApplicationStage =
  | 'cv_screening' | 'assessment' | 'interview' | 'final_selection'
  | 'offer' | 'accepted' | 'onboarded' | 'rejected' | 'withdrawn';

export type VacancyStatus = 'draft' | 'published' | 'closed' | 'filled' | 'cancelled';
export type OfferStatus   = 'draft' | 'sent' | 'viewed' | 'signed' | 'declined' | 'expired';
export type AssessmentStatus = 'invited' | 'started' | 'passed' | 'failed' | 'expired';
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
export type ITTicketStatus  = 'open' | 'in_progress' | 'done';

export interface RequisitionAudit {
  id:         number;
  old_status: string;
  new_status: string;
  actor_name: string;
  note:       string;
  created_at: string;
}

export interface Requisition {
  id:                       number;
  department:               number;
  department_name:          string;
  job_title:                string;
  justification:            string;
  salary_min:               number;
  salary_max:               number;
  headcount_requested:      number;
  status:                   RequisitionStatus;
  submitted_by:             number;
  submitted_by_name:        string;
  hr_reviewed_by:           number | null;
  hr_reviewed_by_name:      string;
  hr_reviewed_at:           string | null;
  finance_reviewed_by:      number | null;
  finance_reviewed_by_name: string;
  finance_reviewed_at:      string | null;
  rejection_reason:         string;
  audit_trail:              RequisitionAudit[];
  created_at:               string;
  updated_at:               string;
}

export interface Vacancy {
  id:               number;
  requisition:      number;
  job_title:        string;
  description:      string;
  requirements:     string;
  salary_min:       number;
  salary_max:       number;
  department:       number;
  department_name:  string;
  status:           VacancyStatus;
  published_at:     string | null;
  closed_at:        string | null;
  published_by:     number | null;
  published_by_name:string;
  publish_channels: string[];
  channel_errors:   Record<string, string>;
  days_open:        number;
  application_count:number;
  created_at:       string;
  updated_at:       string;
}

export interface Candidate {
  id:            number;
  full_name:     string;
  email:         string;
  phone:         string;
  address:       string;
  date_of_birth: string | null;
  created_at:    string;
}

export interface Application {
  id:                   number;
  vacancy:              number;
  vacancy_title:        string;
  vacancy_dept:         string;
  days_open:            number;
  candidate:            number;
  candidate_name:       string;
  candidate_email:      string;
  candidate_phone:      string;
  cv_file:              string | null;
  cv_url:               string | null;
  cover_letter:         string;
  stage:                ApplicationStage;
  stage_entered_at:     string;
  is_overdue:           boolean;
  sla_days:             number;
  parsed_data:          Record<string, unknown>;
  ack_sent_at:          string | null;
  rejection_reason:     string;
  rejection_note:       string;
  rejected_by:          number | null;
  rejected_by_name:     string;
  rejected_at:          string | null;
  converted_employee:   number | null;
  converted_at:         string | null;
  converted_by:         number | null;
  converted_by_name:    string;
  reference_checks_count: number;
  created_at:           string;
  updated_at:           string;
}

export interface RejectionReason {
  id:         number;
  label:      string;
  is_active:  boolean;
  sort_order: number;
  created_at: string;
}

export interface ReferenceCheck {
  id:               number;
  application:      number;
  contact_name:     string;
  employer_name:    string;
  dates_verified:   boolean;
  role_verified:    boolean;
  notes:            string;
  conducted_by:     number;
  conducted_by_name:string;
  conducted_at:     string;
}

export interface Assessment {
  id:              number;
  application:     number;
  candidate_name:  string;
  test_url:        string;
  test_name:       string;
  status:          AssessmentStatus;
  invited_by:      number;
  invited_by_name: string;
  invited_at:      string;
  completed_at:    string | null;
  score:           number | null;
  pass_threshold:  number;
  notes:           string;
}

export interface InterviewScorecard {
  id:                  number;
  interview:           number;
  panelist:            number;
  panelist_name:       string;
  technical_score:     number | null;
  cultural_fit_score:  number | null;
  communication_score: number | null;
  comments:            string;
  submitted:           boolean;
  submitted_at:        string | null;
  average_score:       number | null;
}

export interface PanelInterview {
  id:               number;
  application:      number;
  candidate_name:   string;
  scheduled_at:     string;
  location:         string;
  status:           InterviewStatus;
  scheduled_by:     number;
  scheduled_by_name:string;
  panelists:        number[];
  panelist_names:   string[];
  notes:            string;
  scorecards:       InterviewScorecard[];
  created_at:       string;
}

export interface Offer {
  id:                  number;
  application:         number;
  candidate_name:      string;
  candidate_email:     string;
  salary:              number;
  start_date:          string;
  status:              OfferStatus;
  docusign_envelope_id:string;
  sent_at:             string | null;
  viewed_at:           string | null;
  signed_at:           string | null;
  declined_at:         string | null;
  expired_at:          string | null;
  letter_body:         string;
  sent_by:             number | null;
  sent_by_name:        string;
  days_since_sent:     number;
  is_expired:          boolean;
  created_at:          string;
  updated_at:          string;
}

export interface ITOnboardingTicket {
  id:               number;
  application:      number;
  candidate_name:   string;
  employee_name:    string;
  start_date:       string;
  department:       string;
  items_required:   string[];
  status:           ITTicketStatus;
  assigned_to:      number | null;
  assigned_to_name: string;
  notes:            string;
  created_at:       string;
  updated_at:       string;
}

export interface RecruitmentDashboard {
  open_vacancies:        number;
  total_applications:    number;
  in_cv_screening:       number;
  in_assessment:         number;
  in_interview:          number;
  in_offer:              number;
  accepted:              number;
  overdue_applications:  number;
  pending_requisitions:  number;
  pending_it_tickets:    number;
  offers_expiring_soon:  number;
}
