"""Recruitment serializers — mirrors frontend TypeScript recruitment types."""
from rest_framework import serializers
from django.utils import timezone
from .models import (
    Requisition, RequisitionAudit, Vacancy, EmployeeReferralLink,
    Candidate, Application, RejectionReason, ReferenceCheck,
    Assessment, PanelInterview, InterviewScorecard, Offer, ITOnboardingTicket,
)


class RequisitionAuditSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source='actor.name', read_only=True, default='')

    class Meta:
        model = RequisitionAudit
        fields = ['id', 'old_status', 'new_status', 'actor_name', 'note', 'created_at']


class RequisitionSerializer(serializers.ModelSerializer):
    department_name        = serializers.CharField(source='department.name', read_only=True)
    submitted_by_name      = serializers.CharField(source='submitted_by.name', read_only=True, default='')
    hr_reviewed_by_name    = serializers.CharField(source='hr_reviewed_by.name', read_only=True, default='')
    finance_reviewed_by_name = serializers.CharField(source='finance_reviewed_by.name', read_only=True, default='')
    audit_trail            = RequisitionAuditSerializer(many=True, read_only=True)

    class Meta:
        model = Requisition
        fields = [
            'id', 'department', 'department_name', 'job_title', 'justification',
            'salary_min', 'salary_max', 'headcount_requested', 'status',
            'submitted_by', 'submitted_by_name',
            'hr_reviewed_by', 'hr_reviewed_by_name', 'hr_reviewed_at',
            'finance_reviewed_by', 'finance_reviewed_by_name', 'finance_reviewed_at',
            'rejection_reason', 'audit_trail', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'submitted_by', 'hr_reviewed_by', 'hr_reviewed_at',
                            'finance_reviewed_by', 'finance_reviewed_at', 'created_at', 'updated_at']


class VacancySerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    days_open       = serializers.ReadOnlyField()
    published_by_name = serializers.CharField(source='published_by.name', read_only=True, default='')
    application_count = serializers.SerializerMethodField()

    class Meta:
        model = Vacancy
        fields = [
            'id', 'requisition', 'job_title', 'description', 'requirements',
            'salary_min', 'salary_max', 'department', 'department_name',
            'status', 'published_at', 'closed_at', 'published_by', 'published_by_name',
            'publish_channels', 'channel_errors', 'days_open', 'application_count',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'published_by', 'published_at', 'days_open',
                            'application_count', 'channel_errors', 'created_at', 'updated_at']

    def get_application_count(self, obj):
        return obj.applications.exclude(stage='rejected').count()


class EmployeeReferralLinkSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)
    vacancy_title = serializers.CharField(source='vacancy.job_title', read_only=True)

    class Meta:
        model = EmployeeReferralLink
        fields = ['id', 'vacancy', 'vacancy_title', 'employee', 'employee_name', 'token', 'uses', 'created_at']
        read_only_fields = ['id', 'token', 'uses', 'created_at']


class CandidateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Candidate
        fields = ['id', 'full_name', 'email', 'phone', 'address', 'date_of_birth', 'created_at']
        read_only_fields = ['id', 'created_at']


class ApplicationSerializer(serializers.ModelSerializer):
    candidate_name   = serializers.CharField(source='candidate.full_name', read_only=True)
    candidate_email  = serializers.CharField(source='candidate.email', read_only=True)
    candidate_phone  = serializers.CharField(source='candidate.phone', read_only=True)
    vacancy_title    = serializers.CharField(source='vacancy.job_title', read_only=True)
    vacancy_dept     = serializers.CharField(source='vacancy.department.name', read_only=True)
    days_open        = serializers.CharField(source='vacancy.days_open', read_only=True)
    sla_days         = serializers.ReadOnlyField()
    rejected_by_name = serializers.CharField(source='rejected_by.name', read_only=True, default='')
    converted_by_name = serializers.CharField(source='converted_by.name', read_only=True, default='')
    cv_url           = serializers.SerializerMethodField()
    reference_checks_count = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = [
            'id', 'vacancy', 'vacancy_title', 'vacancy_dept', 'days_open',
            'candidate', 'candidate_name', 'candidate_email', 'candidate_phone',
            'cv_file', 'cv_url', 'cover_letter', 'stage',
            'stage_entered_at', 'is_overdue', 'sla_days',
            'parsed_data', 'ack_sent_at',
            'rejection_reason', 'rejection_note', 'rejected_by', 'rejected_by_name', 'rejected_at',
            'converted_employee', 'converted_at', 'converted_by', 'converted_by_name',
            'reference_checks_count', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'stage_entered_at', 'is_overdue', 'sla_days', 'parsed_data',
            'ack_sent_at', 'rejected_by', 'rejected_at', 'converted_employee',
            'converted_at', 'converted_by', 'created_at', 'updated_at',
        ]

    def get_cv_url(self, obj):
        request = self.context.get('request')
        if obj.cv_file and request:
            return request.build_absolute_uri(obj.cv_file.url)
        return None

    def get_reference_checks_count(self, obj):
        return obj.reference_checks.count()


class RejectionReasonSerializer(serializers.ModelSerializer):
    class Meta:
        model = RejectionReason
        fields = ['id', 'label', 'is_active', 'sort_order', 'created_at']
        read_only_fields = ['id', 'created_at']


class ReferenceCheckSerializer(serializers.ModelSerializer):
    conducted_by_name = serializers.CharField(source='conducted_by.name', read_only=True, default='')

    class Meta:
        model = ReferenceCheck
        fields = [
            'id', 'application', 'contact_name', 'employer_name',
            'dates_verified', 'role_verified', 'notes',
            'conducted_by', 'conducted_by_name', 'conducted_at',
        ]
        read_only_fields = ['id', 'conducted_by', 'conducted_at']


class AssessmentSerializer(serializers.ModelSerializer):
    invited_by_name = serializers.CharField(source='invited_by.name', read_only=True, default='')
    candidate_name  = serializers.CharField(source='application.candidate.full_name', read_only=True)

    class Meta:
        model = Assessment
        fields = [
            'id', 'application', 'candidate_name', 'test_url', 'test_name',
            'status', 'invited_by', 'invited_by_name', 'invited_at',
            'completed_at', 'score', 'pass_threshold', 'notes',
        ]
        read_only_fields = ['id', 'invited_by', 'invited_at']


class InterviewScorecardSerializer(serializers.ModelSerializer):
    panelist_name = serializers.CharField(source='panelist.name', read_only=True)
    average_score = serializers.ReadOnlyField()

    class Meta:
        model = InterviewScorecard
        fields = [
            'id', 'interview', 'panelist', 'panelist_name',
            'technical_score', 'cultural_fit_score', 'communication_score',
            'comments', 'submitted', 'submitted_at', 'average_score',
        ]
        read_only_fields = ['id', 'submitted_at', 'average_score']


class PanelInterviewSerializer(serializers.ModelSerializer):
    scheduled_by_name = serializers.CharField(source='scheduled_by.name', read_only=True, default='')
    panelist_names    = serializers.SerializerMethodField()
    scorecards        = InterviewScorecardSerializer(many=True, read_only=True)
    candidate_name    = serializers.CharField(source='application.candidate.full_name', read_only=True)

    class Meta:
        model = PanelInterview
        fields = [
            'id', 'application', 'candidate_name',
            'scheduled_at', 'location', 'status',
            'scheduled_by', 'scheduled_by_name', 'panelists', 'panelist_names',
            'notes', 'scorecards', 'created_at',
        ]
        read_only_fields = ['id', 'scheduled_by', 'panelist_names', 'created_at']

    def get_panelist_names(self, obj):
        return [u.name for u in obj.panelists.all()]


class OfferSerializer(serializers.ModelSerializer):
    sent_by_name  = serializers.CharField(source='sent_by.name', read_only=True, default='')
    days_since_sent = serializers.ReadOnlyField()
    is_expired      = serializers.ReadOnlyField()
    candidate_email = serializers.CharField(source='application.candidate.email', read_only=True)

    class Meta:
        model = Offer
        fields = [
            'id', 'application', 'candidate_name', 'candidate_email',
            'salary', 'start_date', 'status',
            'docusign_envelope_id', 'sent_at', 'viewed_at', 'signed_at',
            'declined_at', 'expired_at', 'letter_body',
            'sent_by', 'sent_by_name', 'days_since_sent', 'is_expired',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'sent_by', 'sent_at', 'viewed_at', 'signed_at',
            'declined_at', 'expired_at', 'days_since_sent', 'is_expired',
            'created_at', 'updated_at',
        ]


class ITOnboardingTicketSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.CharField(source='assigned_to.name', read_only=True, default='')
    candidate_name   = serializers.CharField(source='application.candidate.full_name', read_only=True)

    class Meta:
        model = ITOnboardingTicket
        fields = [
            'id', 'application', 'candidate_name', 'employee_name',
            'start_date', 'department', 'items_required',
            'status', 'assigned_to', 'assigned_to_name', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


# ── Dashboard / Summary ───────────────────────────────────────────────────────

class RecruitmentDashboardSerializer(serializers.Serializer):
    open_vacancies       = serializers.IntegerField()
    total_applications   = serializers.IntegerField()
    in_cv_screening      = serializers.IntegerField()
    in_assessment        = serializers.IntegerField()
    in_interview         = serializers.IntegerField()
    in_offer             = serializers.IntegerField()
    accepted             = serializers.IntegerField()
    overdue_applications = serializers.IntegerField()
    pending_requisitions = serializers.IntegerField()
    pending_it_tickets   = serializers.IntegerField()
    offers_expiring_soon = serializers.IntegerField()
