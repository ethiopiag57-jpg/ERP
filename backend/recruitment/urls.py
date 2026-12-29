"""Recruitment API URL patterns — all under /api/v1/recruitment/"""
from django.urls import path
from .views import (
    RecruitmentDashboardView,
    # Requisitions
    RequisitionListCreateView, RequisitionDetailView, RequisitionApproveView,
    # Vacancies
    VacancyListCreateView, VacancyDetailView, VacancyPublishView,
    VacancyReopenView, ReferralLinkListView,
    # Public portal
    PublicVacancyListView, ApplicationSubmitView,
    # ATS / Applications
    ApplicationListView, ApplicationDetailView,
    ApplicationShortlistView, ApplicationRejectView,
    # Rejection reasons (admin-configurable)
    RejectionReasonListCreateView, RejectionReasonDetailView,
    # Reference checks
    ReferenceCheckListCreateView,
    # Assessments
    AssessmentListCreateView, AssessmentDetailView, AssessmentCompleteView,
    # Panel Interviews & Scorecards
    PanelInterviewListCreateView, PanelInterviewDetailView,
    ScorecardSubmitView, ConsolidatedScorecardsView,
    # Final selection
    ApplicationSelectFinalView,
    # Offers
    OfferListCreateView, OfferDetailView, OfferSendView,
    OfferWebhookView, OfferExpireCheckView,
    # Convert & IT
    ConvertToEmployeeView,
    ITOnboardingTicketListView, ITOnboardingTicketDetailView,
    # SLA
    SLACheckView,
    # Analytics & Export
    RecruitmentAnalyticsView, ApplicationCSVExportView,
)

urlpatterns = [
    # Dashboard
    path('dashboard/',                                          RecruitmentDashboardView.as_view(),          name='rec-dashboard'),

    # Requisitions
    path('requisitions/',                                       RequisitionListCreateView.as_view(),         name='rec-requisition-list'),
    path('requisitions/<int:pk>/',                              RequisitionDetailView.as_view(),             name='rec-requisition-detail'),
    path('requisitions/<int:pk>/approve/',                      RequisitionApproveView.as_view(),            name='rec-requisition-approve'),

    # Vacancies
    path('vacancies/',                                          VacancyListCreateView.as_view(),             name='rec-vacancy-list'),
    path('vacancies/public/',                                   PublicVacancyListView.as_view(),             name='rec-vacancy-public'),
    path('vacancies/<int:pk>/',                                 VacancyDetailView.as_view(),                 name='rec-vacancy-detail'),
    path('vacancies/<int:pk>/publish/',                         VacancyPublishView.as_view(),                name='rec-vacancy-publish'),
    path('vacancies/<int:pk>/reopen/',                          VacancyReopenView.as_view(),                 name='rec-vacancy-reopen'),
    path('vacancies/<int:vacancy_pk>/referral-links/',          ReferralLinkListView.as_view(),              name='rec-referral-links'),

    # Application portal (public)
    path('apply/',                                              ApplicationSubmitView.as_view(),             name='rec-apply'),

    # ATS inbox
    path('applications/',                                       ApplicationListView.as_view(),               name='rec-application-list'),
    path('applications/<int:pk>/',                              ApplicationDetailView.as_view(),             name='rec-application-detail'),
    path('applications/<int:pk>/shortlist/',                    ApplicationShortlistView.as_view(),          name='rec-application-shortlist'),
    path('applications/<int:pk>/reject/',                       ApplicationRejectView.as_view(),             name='rec-application-reject'),
    path('applications/<int:pk>/select-final/',                 ApplicationSelectFinalView.as_view(),        name='rec-application-select-final'),
    path('applications/<int:pk>/convert/',                      ConvertToEmployeeView.as_view(),             name='rec-application-convert'),

    # Reference checks (nested under application)
    path('applications/<int:application_pk>/references/',       ReferenceCheckListCreateView.as_view(),      name='rec-reference-list'),

    # Assessments
    path('applications/<int:application_pk>/assessments/',      AssessmentListCreateView.as_view(),          name='rec-assessment-list'),
    path('assessments/<int:pk>/',                               AssessmentDetailView.as_view(),              name='rec-assessment-detail'),
    path('assessments/<int:pk>/complete/',                      AssessmentCompleteView.as_view(),            name='rec-assessment-complete'),

    # Panel interviews
    path('applications/<int:application_pk>/interviews/',       PanelInterviewListCreateView.as_view(),      name='rec-interview-list'),
    path('applications/<int:application_pk>/scorecards/',       ConsolidatedScorecardsView.as_view(),        name='rec-scorecards'),
    path('interviews/<int:pk>/',                                PanelInterviewDetailView.as_view(),          name='rec-interview-detail'),
    path('scorecards/<int:pk>/submit/',                         ScorecardSubmitView.as_view(),               name='rec-scorecard-submit'),

    # Offers
    path('offers/',                                             OfferListCreateView.as_view(),               name='rec-offer-list'),
    path('offers/<int:pk>/',                                    OfferDetailView.as_view(),                   name='rec-offer-detail'),
    path('offers/<int:pk>/send/',                               OfferSendView.as_view(),                     name='rec-offer-send'),
    path('offers/webhook/',                                     OfferWebhookView.as_view(),                  name='rec-offer-webhook'),
    path('offers/expire-check/',                                OfferExpireCheckView.as_view(),              name='rec-offer-expire'),

    # Rejection reasons
    path('rejection-reasons/',                                  RejectionReasonListCreateView.as_view(),     name='rec-rejection-reasons'),
    path('rejection-reasons/<int:pk>/',                         RejectionReasonDetailView.as_view(),         name='rec-rejection-reason-detail'),

    # IT tickets
    path('it-tickets/',                                         ITOnboardingTicketListView.as_view(),        name='rec-it-tickets'),
    path('it-tickets/<int:pk>/',                                ITOnboardingTicketDetailView.as_view(),      name='rec-it-ticket-detail'),

    # SLA enforcement
    path('sla-check/',                                          SLACheckView.as_view(),                      name='rec-sla-check'),

    # Analytics
    path('analytics/',                                          RecruitmentAnalyticsView.as_view(),          name='rec-analytics'),

    # CSV Export
    path('export/csv/',                                         ApplicationCSVExportView.as_view(),          name='rec-export-csv'),
]
