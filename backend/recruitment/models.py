"""
Recruitment Module Models — 8-stage hiring pipeline.
RM-01 Requisition → RM-02 Sourcing → RM-03 Portal → RM-04 ATS Core
→ RM-05 Screening → RM-06 Offer → Integration (Convert to Employee)
"""
from django.db import models
from django.contrib.auth import get_user_model
from django.utils import timezone

User = get_user_model()


# ── RM-01 Requisition ─────────────────────────────────────────────────────────

class Requisition(models.Model):
    STATUS_CHOICES = [
        ('pending_hr',         'Pending HR Review'),
        ('pending_finance',    'Pending Finance Approval'),
        ('approved',           'Approved'),
        ('rejected',           'Rejected'),
        ('budget_insufficient','Budget Insufficient'),
    ]

    department         = models.ForeignKey('hr.Department', on_delete=models.PROTECT, related_name='requisitions')
    job_title          = models.CharField(max_length=200)
    justification      = models.TextField()
    salary_min         = models.DecimalField(max_digits=10, decimal_places=2)
    salary_max         = models.DecimalField(max_digits=10, decimal_places=2)
    headcount_requested= models.PositiveSmallIntegerField(default=1)
    status             = models.CharField(max_length=25, choices=STATUS_CHOICES, default='pending_hr')
    submitted_by       = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='submitted_requisitions')
    hr_reviewed_by     = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='hr_reviewed_requisitions')
    hr_reviewed_at     = models.DateTimeField(null=True, blank=True)
    finance_reviewed_by= models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='finance_reviewed_requisitions')
    finance_reviewed_at= models.DateTimeField(null=True, blank=True)
    rejection_reason   = models.TextField(blank=True)
    created_at         = models.DateTimeField(auto_now_add=True)
    updated_at         = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'REQ-{self.pk:04d} — {self.job_title} ({self.status})'


class RequisitionAudit(models.Model):
    """Full audit trail for every Requisition status change."""
    requisition = models.ForeignKey(Requisition, on_delete=models.CASCADE, related_name='audit_trail')
    old_status  = models.CharField(max_length=25, blank=True)
    new_status  = models.CharField(max_length=25)
    actor       = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    note        = models.TextField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'{self.requisition} → {self.new_status}'


# ── RM-02 Vacancy / Sourcing ──────────────────────────────────────────────────

class Vacancy(models.Model):
    STATUS_CHOICES = [
        ('draft',       'Draft'),
        ('published',   'Published'),
        ('closed',      'Closed'),
        ('filled',      'Filled'),
        ('cancelled',   'Cancelled'),
    ]
    CHANNEL_CHOICES = [
        ('linkedin',  'LinkedIn'),
        ('indeed',    'Indeed'),
        ('careers',   'Careers Page'),
    ]

    requisition      = models.OneToOneField(Requisition, on_delete=models.CASCADE, related_name='vacancy')
    job_title        = models.CharField(max_length=200)
    description      = models.TextField()
    requirements     = models.TextField(blank=True)
    salary_min       = models.DecimalField(max_digits=10, decimal_places=2)
    salary_max       = models.DecimalField(max_digits=10, decimal_places=2)
    department       = models.ForeignKey('hr.Department', on_delete=models.PROTECT, related_name='vacancies')
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    published_at     = models.DateTimeField(null=True, blank=True)
    closed_at        = models.DateTimeField(null=True, blank=True)
    published_by     = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='published_vacancies')
    publish_channels = models.JSONField(default=list, blank=True, help_text='List of channels where ad was published')
    channel_errors   = models.JSONField(default=dict, blank=True, help_text='Any per-channel publish errors')
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Vacancies'

    def __str__(self):
        return f'VAC-{self.pk:04d} — {self.job_title} ({self.status})'

    @property
    def days_open(self):
        if self.published_at:
            return (timezone.now() - self.published_at).days
        return 0


class EmployeeReferralLink(models.Model):
    """Unique referral URL generated per employee per vacancy."""
    vacancy  = models.ForeignKey(Vacancy, on_delete=models.CASCADE, related_name='referral_links')
    employee = models.ForeignKey('hr.Employee', on_delete=models.CASCADE, related_name='referral_links')
    token    = models.CharField(max_length=64, unique=True)
    uses     = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['vacancy', 'employee']]

    def __str__(self):
        return f'{self.employee.name} → {self.vacancy.job_title}'


# ── RM-03 Candidate Portal ────────────────────────────────────────────────────

class Candidate(models.Model):
    """A person who has submitted at least one application."""
    full_name    = models.CharField(max_length=200)
    email        = models.EmailField(unique=True)
    phone        = models.CharField(max_length=30, blank=True)
    address      = models.TextField(blank=True)
    date_of_birth= models.DateField(null=True, blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['full_name']

    def __str__(self):
        return f'{self.full_name} <{self.email}>'


class Application(models.Model):
    """A Candidate's submission against a specific Vacancy (8-stage pipeline)."""
    STAGE_CHOICES = [
        ('cv_screening',    'CV Screening'),
        ('assessment',      'Assessment'),
        ('interview',       'Interview'),
        ('final_selection', 'Final Selection'),
        ('offer',           'Offer'),
        ('accepted',        'Accepted'),
        ('onboarded',       'Onboarded'),
        ('rejected',        'Rejected'),
        ('withdrawn',       'Withdrawn'),
    ]

    vacancy         = models.ForeignKey(Vacancy, on_delete=models.CASCADE, related_name='applications')
    candidate       = models.ForeignKey(Candidate, on_delete=models.CASCADE, related_name='applications')
    cv_file         = models.FileField(upload_to='recruitment/cvs/', null=True, blank=True)
    cover_letter    = models.TextField(blank=True)
    stage           = models.CharField(max_length=20, choices=STAGE_CHOICES, default='cv_screening')
    referred_by     = models.ForeignKey(EmployeeReferralLink, on_delete=models.SET_NULL, null=True, blank=True, related_name='referred_applications')
    # SLA timer — reset every time stage changes
    stage_entered_at= models.DateTimeField(default=timezone.now)
    is_overdue      = models.BooleanField(default=False)
    # Parsed CV data
    parsed_data     = models.JSONField(default=dict, blank=True,
        help_text='CV-parsed fields: name, phone, email, employment_history[]')
    # Acknowledgement
    ack_sent_at     = models.DateTimeField(null=True, blank=True)
    # Rejection
    rejection_reason= models.CharField(max_length=100, blank=True)
    rejection_note  = models.TextField(blank=True)
    rejected_by     = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='rejected_applications')
    rejected_at     = models.DateTimeField(null=True, blank=True)
    # Convert to employee
    converted_employee = models.OneToOneField(
        'hr.Employee', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='source_application'
    )
    converted_at    = models.DateTimeField(null=True, blank=True)
    converted_by    = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='converted_applications')

    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']
        unique_together = [['vacancy', 'candidate']]

    def __str__(self):
        return f'{self.candidate.full_name} → {self.vacancy.job_title} ({self.stage})'

    @property
    def sla_days(self):
        return (timezone.now() - self.stage_entered_at).days


# ── RM-04 ATS Core ────────────────────────────────────────────────────────────

class RejectionReason(models.Model):
    """Admin-configurable rejection reasons (Req 10.4)."""
    label      = models.CharField(max_length=100, unique=True)
    is_active  = models.BooleanField(default=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['sort_order', 'label']

    def __str__(self):
        return self.label


class ReferenceCheck(models.Model):
    """HR-logged reference call outcome (Stage 6 — Req 6.3)."""
    application    = models.ForeignKey(Application, on_delete=models.CASCADE, related_name='reference_checks')
    contact_name   = models.CharField(max_length=200)
    employer_name  = models.CharField(max_length=200)
    dates_verified = models.BooleanField(default=False)
    role_verified  = models.BooleanField(default=False)
    notes          = models.TextField(blank=True)
    conducted_by   = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='reference_checks')
    conducted_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-conducted_at']

    def __str__(self):
        return f'Ref: {self.application.candidate.full_name} @ {self.employer_name}'


# ── RM-05 Screening ───────────────────────────────────────────────────────────

class Assessment(models.Model):
    """Technical test invitation sent to a shortlisted candidate."""
    STATUS_CHOICES = [
        ('invited',   'Invited'),
        ('started',   'Started'),
        ('passed',    'Passed'),
        ('failed',    'Failed'),
        ('expired',   'Expired'),
    ]

    application   = models.ForeignKey(Application, on_delete=models.CASCADE, related_name='assessments')
    test_url      = models.URLField(blank=True, help_text='External assessment link (e.g. HackerRank)')
    test_name     = models.CharField(max_length=200, blank=True)
    status        = models.CharField(max_length=10, choices=STATUS_CHOICES, default='invited')
    invited_by    = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='sent_assessments')
    invited_at    = models.DateTimeField(auto_now_add=True)
    completed_at  = models.DateTimeField(null=True, blank=True)
    score         = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    pass_threshold= models.DecimalField(max_digits=5, decimal_places=2, default=60)
    notes         = models.TextField(blank=True)

    class Meta:
        ordering = ['-invited_at']

    def __str__(self):
        return f'Assessment: {self.application.candidate.full_name} ({self.status})'


class PanelInterview(models.Model):
    """Scheduled panel interview linked to an application."""
    STATUS_CHOICES = [
        ('scheduled',  'Scheduled'),
        ('completed',  'Completed'),
        ('cancelled',  'Cancelled'),
        ('rescheduled','Rescheduled'),
    ]

    application   = models.ForeignKey(Application, on_delete=models.CASCADE, related_name='interviews')
    scheduled_at  = models.DateTimeField()
    location      = models.CharField(max_length=200, blank=True, default='HR Meeting Room')
    status        = models.CharField(max_length=15, choices=STATUS_CHOICES, default='scheduled')
    scheduled_by  = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='scheduled_interviews')
    panelists     = models.ManyToManyField(User, related_name='panel_interviews', blank=True)
    notes         = models.TextField(blank=True)
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['scheduled_at']

    def __str__(self):
        return f'Interview: {self.application.candidate.full_name} @ {self.scheduled_at.strftime("%Y-%m-%d %H:%M")}'


class InterviewScorecard(models.Model):
    """Per-panelist scorecard for a panel interview (Req 5.6 / 5.7)."""
    SCORE_CHOICES = [(i, str(i)) for i in range(1, 6)]

    interview         = models.ForeignKey(PanelInterview, on_delete=models.CASCADE, related_name='scorecards')
    panelist          = models.ForeignKey(User, on_delete=models.CASCADE, related_name='scorecards')
    technical_score   = models.PositiveSmallIntegerField(choices=SCORE_CHOICES, null=True, blank=True)
    cultural_fit_score= models.PositiveSmallIntegerField(choices=SCORE_CHOICES, null=True, blank=True)
    communication_score= models.PositiveSmallIntegerField(choices=SCORE_CHOICES, null=True, blank=True)
    comments          = models.TextField(blank=True)
    submitted         = models.BooleanField(default=False)
    submitted_at      = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = [['interview', 'panelist']]
        ordering = ['panelist__id']

    def __str__(self):
        return f'Scorecard: {self.panelist.name} for {self.interview}'

    @property
    def average_score(self):
        scores = [s for s in [self.technical_score, self.cultural_fit_score, self.communication_score] if s]
        return round(sum(scores) / len(scores), 2) if scores else None


# ── RM-06 Offer ───────────────────────────────────────────────────────────────

class Offer(models.Model):
    """Employment offer letter for an accepted candidate (Stage 7)."""
    STATUS_CHOICES = [
        ('draft',    'Draft'),
        ('sent',     'Sent'),
        ('viewed',   'Viewed'),
        ('signed',   'Signed'),
        ('declined', 'Declined'),
        ('expired',  'Expired'),
    ]

    application      = models.OneToOneField(Application, on_delete=models.CASCADE, related_name='offer')
    candidate_name   = models.CharField(max_length=200)
    salary           = models.DecimalField(max_digits=10, decimal_places=2)
    start_date       = models.DateField()
    status           = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft')
    # DocuSign
    docusign_envelope_id = models.CharField(max_length=200, blank=True)
    sent_at          = models.DateTimeField(null=True, blank=True)
    viewed_at        = models.DateTimeField(null=True, blank=True)
    signed_at        = models.DateTimeField(null=True, blank=True)
    declined_at      = models.DateTimeField(null=True, blank=True)
    expired_at       = models.DateTimeField(null=True, blank=True)
    # Letter content (auto-filled from template)
    letter_body      = models.TextField(blank=True)
    sent_by          = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='sent_offers')
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    SLA_DAYS = 5  # expiry threshold

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Offer: {self.candidate_name} ({self.status})'

    @property
    def days_since_sent(self):
        if self.sent_at:
            return (timezone.now() - self.sent_at).days
        return 0

    @property
    def is_expired(self):
        return self.sent_at and self.days_since_sent >= self.SLA_DAYS and self.status in ('sent', 'viewed')


# ── IT Ticket ─────────────────────────────────────────────────────────────────

class ITOnboardingTicket(models.Model):
    """Auto-raised IT ticket when an offer is accepted and candidate is converted (Stage 8)."""
    STATUS_CHOICES = [
        ('open',        'Open'),
        ('in_progress', 'In Progress'),
        ('done',        'Done'),
    ]

    application    = models.OneToOneField(Application, on_delete=models.CASCADE, related_name='it_ticket')
    employee_name  = models.CharField(max_length=200)
    start_date     = models.DateField()
    department     = models.CharField(max_length=100)
    items_required = models.JSONField(default=list, help_text='["laptop", "email_access"]')
    status         = models.CharField(max_length=15, choices=STATUS_CHOICES, default='open')
    assigned_to    = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='it_tickets', help_text='Assigned IT Officer')
    notes          = models.TextField(blank=True)
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'IT Ticket: {self.employee_name} (start {self.start_date})'
