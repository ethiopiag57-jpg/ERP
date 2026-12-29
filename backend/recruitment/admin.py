from django.contrib import admin
from .models import (
    Requisition, RequisitionAudit, Vacancy, EmployeeReferralLink,
    Candidate, Application, RejectionReason, ReferenceCheck,
    Assessment, PanelInterview, InterviewScorecard, Offer, ITOnboardingTicket,
)

@admin.register(Requisition)
class RequisitionAdmin(admin.ModelAdmin):
    list_display = ['job_title', 'department', 'status', 'submitted_by', 'created_at']
    list_filter  = ['status', 'department']
    search_fields= ['job_title']

@admin.register(Vacancy)
class VacancyAdmin(admin.ModelAdmin):
    list_display = ['job_title', 'department', 'status', 'days_open', 'published_at']
    list_filter  = ['status', 'department']
    search_fields= ['job_title']

@admin.register(Candidate)
class CandidateAdmin(admin.ModelAdmin):
    list_display  = ['full_name', 'email', 'phone', 'created_at']
    search_fields = ['full_name', 'email']

@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display  = ['candidate', 'vacancy', 'stage', 'is_overdue', 'sla_days', 'created_at']
    list_filter   = ['stage', 'is_overdue']
    search_fields = ['candidate__full_name', 'vacancy__job_title']

@admin.register(RejectionReason)
class RejectionReasonAdmin(admin.ModelAdmin):
    list_display = ['label', 'is_active', 'sort_order']

@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
    list_display = ['candidate_name', 'status', 'salary', 'start_date', 'sent_at']
    list_filter  = ['status']

@admin.register(ITOnboardingTicket)
class ITOnboardingTicketAdmin(admin.ModelAdmin):
    list_display = ['employee_name', 'department', 'start_date', 'status', 'created_at']
    list_filter  = ['status']

admin.site.register(RequisitionAudit)
admin.site.register(EmployeeReferralLink)
admin.site.register(ReferenceCheck)
admin.site.register(Assessment)
admin.site.register(PanelInterview)
admin.site.register(InterviewScorecard)
