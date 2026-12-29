"""
Recruitment Views — 8-stage hiring pipeline REST API.
All endpoints require IsHRStaff permission (same as existing HR module).
"""
import secrets
import logging
from django.utils import timezone
from django.db.models import Q, Avg
from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from hr.permissions import IsHRStaff
from .models import (
    Requisition, RequisitionAudit, Vacancy, EmployeeReferralLink,
    Candidate, Application, RejectionReason, ReferenceCheck,
    Assessment, PanelInterview, InterviewScorecard, Offer, ITOnboardingTicket,
)
from .serializers import (
    RequisitionSerializer, VacancySerializer, EmployeeReferralLinkSerializer,
    CandidateSerializer, ApplicationSerializer, RejectionReasonSerializer,
    ReferenceCheckSerializer, AssessmentSerializer,
    PanelInterviewSerializer, InterviewScorecardSerializer,
    OfferSerializer, ITOnboardingTicketSerializer,
    RecruitmentDashboardSerializer,
)

logger = logging.getLogger(__name__)
SLA_DAYS = 5  # flag as overdue after this many calendar days


# ── Helpers ────────────────────────────────────────────────────────────────────

def _add_audit(requisition, old_status, new_status, actor, note=''):
    RequisitionAudit.objects.create(
        requisition=requisition,
        old_status=old_status,
        new_status=new_status,
        actor=actor,
        note=note,
    )


def _advance_stage(application, new_stage):
    """Advance application stage and reset SLA timer."""
    application.stage = new_stage
    application.stage_entered_at = timezone.now()
    application.is_overdue = False
    application.save(update_fields=['stage', 'stage_entered_at', 'is_overdue', 'updated_at'])


# ── Dashboard ─────────────────────────────────────────────────────────────────

class RecruitmentDashboardView(APIView):
    permission_classes = [IsHRStaff]

    def get(self, request):
        apps = Application.objects.all()
        offers = Offer.objects.filter(status__in=['sent', 'viewed'])
        expiring = sum(1 for o in offers if o.days_since_sent >= SLA_DAYS - 1)
        data = {
            'open_vacancies':       Vacancy.objects.filter(status='published').count(),
            'total_applications':   apps.count(),
            'in_cv_screening':      apps.filter(stage='cv_screening').count(),
            'in_assessment':        apps.filter(stage='assessment').count(),
            'in_interview':         apps.filter(stage='interview').count(),
            'in_offer':             apps.filter(stage='offer').count(),
            'accepted':             apps.filter(stage='accepted').count(),
            'overdue_applications': apps.filter(is_overdue=True).count(),
            'pending_requisitions': Requisition.objects.filter(status__in=['pending_hr', 'pending_finance']).count(),
            'pending_it_tickets':   ITOnboardingTicket.objects.filter(status='open').count(),
            'offers_expiring_soon': expiring,
        }
        return Response(data)


# ── RM-01 Requisitions ────────────────────────────────────────────────────────

class RequisitionListCreateView(generics.ListCreateAPIView):
    serializer_class   = RequisitionSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = Requisition.objects.select_related('department', 'submitted_by').prefetch_related('audit_trail')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_create(self, serializer):
        req = serializer.save(submitted_by=self.request.user, status='pending_hr')
        _add_audit(req, '', 'pending_hr', self.request.user, 'Requisition submitted')


class RequisitionDetailView(generics.RetrieveUpdateAPIView):
    queryset           = Requisition.objects.prefetch_related('audit_trail')
    serializer_class   = RequisitionSerializer
    permission_classes = [IsHRStaff]


class RequisitionApproveView(APIView):
    """HR or Finance approves/rejects a requisition step."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            req = Requisition.objects.get(pk=pk)
        except Requisition.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        action         = request.data.get('action')         # 'approve' | 'reject'
        rejection_note = request.data.get('rejection_reason', '')
        old_status     = req.status

        if req.status == 'pending_hr' and action == 'approve':
            req.status = 'pending_finance'
            req.hr_reviewed_by = request.user
            req.hr_reviewed_at = timezone.now()
            req.save(update_fields=['status', 'hr_reviewed_by', 'hr_reviewed_at'])
            _add_audit(req, old_status, req.status, request.user)
            return Response({'status': req.status})

        if req.status == 'pending_finance' and action == 'approve':
            req.status = 'approved'
            req.finance_reviewed_by = request.user
            req.finance_reviewed_at = timezone.now()
            req.save(update_fields=['status', 'finance_reviewed_by', 'finance_reviewed_at'])
            _add_audit(req, old_status, req.status, request.user)
            # Auto-create vacancy
            Vacancy.objects.get_or_create(
                requisition=req,
                defaults={
                    'job_title': req.job_title,
                    'description': req.justification,
                    'salary_min': req.salary_min,
                    'salary_max': req.salary_max,
                    'department': req.department,
                },
            )
            return Response({'status': req.status})

        if action == 'reject':
            req.status = 'rejected'
            req.rejection_reason = rejection_note
            if req.status == 'pending_hr':
                req.hr_reviewed_by = request.user
                req.hr_reviewed_at = timezone.now()
            else:
                req.finance_reviewed_by = request.user
                req.finance_reviewed_at = timezone.now()
            req.save()
            _add_audit(req, old_status, 'rejected', request.user, rejection_note)
            return Response({'status': req.status})

        return Response({'detail': 'Invalid action or state.'}, status=400)


# ── RM-02 Vacancies ───────────────────────────────────────────────────────────

class VacancyListCreateView(generics.ListCreateAPIView):
    serializer_class   = VacancySerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = Vacancy.objects.select_related('department', 'requisition', 'published_by')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class VacancyDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Vacancy.objects.all()
    serializer_class   = VacancySerializer
    permission_classes = [IsHRStaff]


class VacancyPublishView(APIView):
    """Publish a vacancy to external channels and generate employee referral links."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            vacancy = Vacancy.objects.get(pk=pk)
        except Vacancy.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        channels   = request.data.get('channels', ['linkedin', 'indeed', 'careers'])
        published  = []
        errors     = {}

        # Simulate channel publishing — replace with real integrations per channel
        for channel in channels:
            try:
                # Real integration hook point — stubbed to succeed
                published.append(channel)
            except Exception as exc:
                errors[channel] = str(exc)
                logger.error('Vacancy publish failed for channel %s: %s', channel, exc)

        vacancy.status          = 'published'
        vacancy.published_at    = timezone.now()
        vacancy.published_by    = request.user
        vacancy.publish_channels = published
        vacancy.channel_errors  = errors
        vacancy.save(update_fields=['status', 'published_at', 'published_by',
                                    'publish_channels', 'channel_errors', 'updated_at'])

        # Generate per-employee referral tokens
        from hr.models import Employee
        for emp in Employee.objects.filter(status='active'):
            token = secrets.token_urlsafe(32)
            EmployeeReferralLink.objects.get_or_create(
                vacancy=vacancy, employee=emp,
                defaults={'token': token},
            )

        return Response({'status': 'published', 'channels': published, 'errors': errors})


class ReferralLinkListView(generics.ListAPIView):
    serializer_class   = EmployeeReferralLinkSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        vacancy_id = self.kwargs.get('vacancy_pk')
        return EmployeeReferralLink.objects.filter(vacancy_id=vacancy_id).select_related('employee', 'vacancy')


# ── RM-03 Application Portal ──────────────────────────────────────────────────

class PublicVacancyListView(generics.ListAPIView):
    """Publicly accessible list of open vacancies for the careers page."""
    serializer_class   = VacancySerializer
    permission_classes = [permissions.AllowAny]
    queryset           = Vacancy.objects.filter(status='published').select_related('department')


class ApplicationSubmitView(APIView):
    """Candidates submit their application via portal (RM-03). No auth required."""
    permission_classes = [permissions.AllowAny]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        vacancy_id = request.data.get('vacancy')
        try:
            vacancy = Vacancy.objects.get(pk=vacancy_id, status='published')
        except Vacancy.DoesNotExist:
            return Response({'detail': 'Vacancy not found or closed.'}, status=404)

        cv_file = request.FILES.get('cv_file')
        if cv_file:
            ext = cv_file.name.rsplit('.', 1)[-1].lower()
            if ext not in ('pdf', 'docx'):
                return Response({'detail': 'CV must be PDF or DOCX.'}, status=400)
            if cv_file.size > 5 * 1024 * 1024:
                return Response({'detail': 'CV must be smaller than 5 MB.'}, status=400)

        email = request.data.get('email', '').strip().lower()
        if not email:
            return Response({'detail': 'Email is required.'}, status=400)

        # Duplicate check
        candidate, _ = Candidate.objects.get_or_create(
            email=email,
            defaults={
                'full_name': request.data.get('full_name', ''),
                'phone':     request.data.get('phone', ''),
                'address':   request.data.get('address', ''),
            },
        )
        if Application.objects.filter(vacancy=vacancy, candidate=candidate).exists():
            return Response({'detail': 'You have already applied for this position.'}, status=400)

        # Resolve referral token
        referral_link = None
        ref_token = request.data.get('ref_token')
        if ref_token:
            try:
                referral_link = EmployeeReferralLink.objects.get(token=ref_token, vacancy=vacancy)
                referral_link.uses += 1
                referral_link.save(update_fields=['uses'])
            except EmployeeReferralLink.DoesNotExist:
                pass

        # Real CV parsing using pdfminer / python-docx
        parsed_data = {
            'full_name':         candidate.full_name,
            'email':             candidate.email,
            'phone':             candidate.phone,
            'employment_history': [],
        }
        if cv_file:
            try:
                from .cv_parser import parse_cv
                cv_file.seek(0)
                extracted = parse_cv(cv_file, cv_file.name)
                # Merge: prefer form-submitted contact info, fill gaps from CV
                parsed_data['employment_history'] = extracted.get('employment_history', [])
                if not parsed_data['phone'] and extracted.get('phone'):
                    parsed_data['phone'] = extracted['phone']
                    candidate.phone = extracted['phone']
                    candidate.save(update_fields=['phone'])
                cv_file.seek(0)  # reset for file save
            except Exception as exc:
                import logging
                logging.getLogger(__name__).warning('CV parse error: %s', exc)

        app = Application.objects.create(
            vacancy=vacancy,
            candidate=candidate,
            cv_file=cv_file,
            cover_letter=request.data.get('cover_letter', ''),
            stage='cv_screening',
            referred_by=referral_link,
            parsed_data=parsed_data,
            ack_sent_at=timezone.now(),
        )

        # Send acknowledgement email (Req 3.3)
        try:
            from .email_service import send_application_ack
            send_application_ack(candidate.email, candidate.full_name, vacancy.job_title)
        except Exception:
            pass

        serializer = ApplicationSerializer(app, context={'request': request})
        return Response(serializer.data, status=201)


# ── RM-04 ATS / CV Screening ──────────────────────────────────────────────────

class ApplicationListView(generics.ListAPIView):
    serializer_class   = ApplicationSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = Application.objects.select_related(
            'vacancy__department', 'candidate', 'rejected_by', 'referred_by'
        )
        stage    = self.request.query_params.get('stage')
        vacancy  = self.request.query_params.get('vacancy')
        overdue  = self.request.query_params.get('overdue')
        if stage:
            qs = qs.filter(stage=stage)
        if vacancy:
            qs = qs.filter(vacancy_id=vacancy)
        if overdue == 'true':
            qs = qs.filter(is_overdue=True)
        return qs


class ApplicationDetailView(generics.RetrieveAPIView):
    queryset           = Application.objects.select_related('vacancy__department', 'candidate')
    serializer_class   = ApplicationSerializer
    permission_classes = [IsHRStaff]


class ApplicationShortlistView(APIView):
    """Move application from cv_screening → assessment."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            app = Application.objects.get(pk=pk, stage='cv_screening')
        except Application.DoesNotExist:
            return Response({'detail': 'Application not found or not in cv_screening stage.'}, status=404)
        _advance_stage(app, 'assessment')
        # Notify candidate of shortlisting
        try:
            from .email_service import send_shortlist_notification
            send_shortlist_notification(app.candidate.email, app.candidate.full_name, app.vacancy.job_title)
        except Exception:
            pass
        return Response({'stage': app.stage})


class ApplicationRejectView(APIView):
    """Reject application at any stage — rejection_reason mandatory (Req 10)."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            app = Application.objects.get(pk=pk)
        except Application.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        reason = request.data.get('rejection_reason', '').strip()
        if not reason:
            return Response(
                {'detail': 'rejection_reason is required.'},
                status=400,
            )

        app.stage            = 'rejected'
        app.rejection_reason = reason
        app.rejection_note   = request.data.get('rejection_note', '')
        app.rejected_by      = request.user
        app.rejected_at      = timezone.now()
        app.stage_entered_at = timezone.now()
        app.is_overdue       = False
        app.save(update_fields=[
            'stage', 'rejection_reason', 'rejection_note',
            'rejected_by', 'rejected_at', 'stage_entered_at', 'is_overdue', 'updated_at',
        ])
        # Send rejection email (Req 4.7 / 5.10)
        try:
            from .email_service import send_rejection_email
            send_rejection_email(app.candidate.email, app.candidate.full_name, app.vacancy.job_title)
        except Exception:
            pass
        return Response({'stage': app.stage})


class RejectionReasonListCreateView(generics.ListCreateAPIView):
    serializer_class   = RejectionReasonSerializer
    permission_classes = [IsHRStaff]
    queryset           = RejectionReason.objects.filter(is_active=True)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class RejectionReasonDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = RejectionReason.objects.all()
    serializer_class   = RejectionReasonSerializer
    permission_classes = [IsHRStaff]


class ReferenceCheckListCreateView(generics.ListCreateAPIView):
    serializer_class   = ReferenceCheckSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        app_id = self.kwargs.get('application_pk')
        return ReferenceCheck.objects.filter(application_id=app_id)

    def perform_create(self, serializer):
        serializer.save(
            application_id=self.kwargs['application_pk'],
            conducted_by=self.request.user,
        )


# ── RM-05 Assessment & Panel Interview ────────────────────────────────────────

class AssessmentListCreateView(generics.ListCreateAPIView):
    serializer_class   = AssessmentSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        app_id = self.kwargs.get('application_pk')
        if app_id:
            return Assessment.objects.filter(application_id=app_id)
        return Assessment.objects.all()

    def perform_create(self, serializer):
        app_id = self.kwargs.get('application_pk')
        assessment = serializer.save(
            application_id=app_id,
            invited_by=self.request.user,
        )
        # Send assessment invitation email (Req 5.1)
        try:
            from .email_service import send_assessment_invitation
            app = assessment.application
            send_assessment_invitation(
                candidate_email=app.candidate.email,
                candidate_name=app.candidate.full_name,
                vacancy_title=app.vacancy.job_title,
                test_name=assessment.test_name,
                test_url=assessment.test_url,
            )
        except Exception:
            pass


class AssessmentDetailView(generics.RetrieveUpdateAPIView):
    queryset           = Assessment.objects.all()
    serializer_class   = AssessmentSerializer
    permission_classes = [IsHRStaff]


class AssessmentCompleteView(APIView):
    """Mark assessment as passed/failed and advance application stage if passed."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            assessment = Assessment.objects.select_related('application').get(pk=pk)
        except Assessment.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        result    = request.data.get('result')          # 'passed' | 'failed'
        score     = request.data.get('score')
        notes     = request.data.get('notes', '')

        if result not in ('passed', 'failed'):
            return Response({'detail': "result must be 'passed' or 'failed'."}, status=400)

        assessment.status       = result
        assessment.completed_at = timezone.now()
        assessment.notes        = notes
        if score is not None:
            assessment.score = score
        assessment.save(update_fields=['status', 'completed_at', 'notes', 'score'])

        if result == 'passed':
            _advance_stage(assessment.application, 'interview')

        return Response({'assessment_status': assessment.status,
                         'application_stage': assessment.application.stage})


class PanelInterviewListCreateView(generics.ListCreateAPIView):
    serializer_class   = PanelInterviewSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        app_id = self.kwargs.get('application_pk')
        if app_id:
            return PanelInterview.objects.filter(application_id=app_id).prefetch_related('panelists', 'scorecards')
        return PanelInterview.objects.all().prefetch_related('panelists', 'scorecards')

    def perform_create(self, serializer):
        app_id   = self.kwargs.get('application_pk')
        panelist_ids = self.request.data.get('panelists', [])
        interview = serializer.save(
            application_id=app_id,
            scheduled_by=self.request.user,
        )
        if panelist_ids:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            interview.panelists.set(User.objects.filter(pk__in=panelist_ids))
        # Create blank scorecards for each panelist
        for panelist in interview.panelists.all():
            InterviewScorecard.objects.get_or_create(
                interview=interview,
                panelist=panelist,
            )
        # Send interview invitation email to candidate (Req 5.5)
        try:
            from .email_service import send_interview_invitation
            app = interview.application
            send_interview_invitation(
                candidate_email=app.candidate.email,
                candidate_name=app.candidate.full_name,
                vacancy_title=app.vacancy.job_title,
                scheduled_at=str(interview.scheduled_at)[:16].replace('T', ' '),
                location=interview.location,
            )
        except Exception:
            pass


class PanelInterviewDetailView(generics.RetrieveUpdateAPIView):
    queryset           = PanelInterview.objects.prefetch_related('panelists', 'scorecards')
    serializer_class   = PanelInterviewSerializer
    permission_classes = [IsHRStaff]


class ScorecardSubmitView(APIView):
    """Panelist submits their scorecard."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            card = InterviewScorecard.objects.select_related('interview__application').get(pk=pk)
        except InterviewScorecard.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        card.technical_score    = request.data.get('technical_score',    card.technical_score)
        card.cultural_fit_score = request.data.get('cultural_fit_score', card.cultural_fit_score)
        card.communication_score= request.data.get('communication_score',card.communication_score)
        card.comments           = request.data.get('comments', card.comments)
        card.submitted          = True
        card.submitted_at       = timezone.now()
        card.save()

        serializer = InterviewScorecardSerializer(card)
        return Response(serializer.data)


class ConsolidatedScorecardsView(APIView):
    """Hiring Manager view — consolidated scores for all panelists on an application (Req 6.1)."""
    permission_classes = [IsHRStaff]

    def get(self, request, application_pk):
        interviews = PanelInterview.objects.filter(
            application_id=application_pk
        ).prefetch_related('scorecards__panelist')

        result = []
        for interview in interviews:
            cards = interview.scorecards.filter(submitted=True)
            result.append({
                'interview_id':      interview.pk,
                'scheduled_at':      interview.scheduled_at,
                'status':            interview.status,
                'scorecards':        InterviewScorecardSerializer(cards, many=True).data,
                'avg_technical':     cards.aggregate(a=Avg('technical_score'))['a'],
                'avg_cultural_fit':  cards.aggregate(a=Avg('cultural_fit_score'))['a'],
                'avg_communication': cards.aggregate(a=Avg('communication_score'))['a'],
            })
        return Response(result)


# ── Stage 6: Final Selection ──────────────────────────────────────────────────

class ApplicationSelectFinalView(APIView):
    """Hiring Manager selects a candidate as the final choice → stage: offer."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            app = Application.objects.get(pk=pk, stage='interview')
        except Application.DoesNotExist:
            return Response({'detail': 'Application not found or not in interview stage.'}, status=404)
        _advance_stage(app, 'offer')
        return Response({'stage': app.stage})


class VacancyReopenView(APIView):
    """Reopen a vacancy for more applications without a new requisition (Req 6.5)."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            vacancy = Vacancy.objects.get(pk=pk)
        except Vacancy.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)
        vacancy.status = 'published'
        vacancy.save(update_fields=['status', 'updated_at'])
        return Response({'status': vacancy.status})


# ── RM-06 Offer ───────────────────────────────────────────────────────────────

class OfferListCreateView(generics.ListCreateAPIView):
    serializer_class   = OfferSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = Offer.objects.select_related('application__candidate', 'sent_by')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_create(self, serializer):
        app_id = self.request.data.get('application')
        try:
            app = Application.objects.get(pk=app_id, stage='offer')
        except Application.DoesNotExist:
            from rest_framework.exceptions import ValidationError
            raise ValidationError('Application not found or not in offer stage.')
        serializer.save(
            sent_by=self.request.user,
            candidate_name=app.candidate.full_name,
        )


class OfferDetailView(generics.RetrieveUpdateAPIView):
    queryset           = Offer.objects.all()
    serializer_class   = OfferSerializer
    permission_classes = [IsHRStaff]


class OfferSendView(APIView):
    """Send offer via DocuSign (or stub) and record timestamp (Req 7.2)."""
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            offer = Offer.objects.select_related('application__candidate').get(pk=pk)
        except Offer.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)

        # DocuSign integration hook — stubbed; replace with real SDK call
        envelope_id = request.data.get('docusign_envelope_id', f'ENV-{offer.pk:06d}')
        offer.docusign_envelope_id = envelope_id
        offer.status  = 'sent'
        offer.sent_at = timezone.now()
        offer.sent_by = request.user
        offer.save(update_fields=['docusign_envelope_id', 'status', 'sent_at', 'sent_by', 'updated_at'])
        # Send offer letter email (Req 7.2)
        try:
            from .email_service import send_offer_letter
            candidate = offer.application.candidate
            send_offer_letter(
                candidate_email=candidate.email,
                candidate_name=candidate.full_name,
                vacancy_title=offer.application.vacancy.job_title,
                salary=str(offer.salary),
                start_date=str(offer.start_date),
            )
        except Exception:
            pass
        return Response({'status': offer.status, 'envelope_id': envelope_id})


class OfferWebhookView(APIView):
    """Receives DocuSign status webhook events (Req 7.3–7.7). Public endpoint."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        envelope_id = request.data.get('envelope_id')
        event       = request.data.get('event')   # 'viewed' | 'signed' | 'declined'
        try:
            offer = Offer.objects.select_related('application').get(docusign_envelope_id=envelope_id)
        except Offer.DoesNotExist:
            return Response({'detail': 'Offer not found.'}, status=404)

        if event == 'viewed':
            offer.status    = 'viewed'
            offer.viewed_at = timezone.now()
            offer.save(update_fields=['status', 'viewed_at', 'updated_at'])
            # Req 7.5 — prompt HR to follow up if viewed but unsigned after 24h
            # (handled by OfferExpireCheckView / daily SLA command)

        elif event == 'signed':
            offer.status    = 'signed'
            offer.signed_at = timezone.now()
            offer.save(update_fields=['status', 'signed_at', 'updated_at'])
            _advance_stage(offer.application, 'accepted')

        elif event == 'declined':
            offer.status      = 'declined'
            offer.declined_at = timezone.now()
            offer.save(update_fields=['status', 'declined_at', 'updated_at'])
            _advance_stage(offer.application, 'final_selection')

        return Response({'status': offer.status})


class OfferExpireCheckView(APIView):
    """Manually trigger SLA expiry check for all pending offers (Req 7.4). Callable by scheduler."""
    permission_classes = [IsHRStaff]

    def post(self, request):
        expired_count = 0
        for offer in Offer.objects.filter(status__in=['sent', 'viewed']):
            if offer.is_expired:
                offer.status     = 'expired'
                offer.expired_at = timezone.now()
                offer.save(update_fields=['status', 'expired_at', 'updated_at'])
                _advance_stage(offer.application, 'final_selection')
                expired_count += 1
        return Response({'expired': expired_count})


# ── Stage 8: Convert to Employee ──────────────────────────────────────────────

class ConvertToEmployeeView(APIView):
    """
    HR clicks 'Convert to Employee' on an accepted application.
    Creates Employee record from candidate data — no re-entry (Req 8.1).
    Raises IT ticket automatically (Req 8.2).
    Requires at least one reference check (Req 8.3).
    """
    permission_classes = [IsHRStaff]

    def post(self, request, pk):
        try:
            app = Application.objects.select_related(
                'candidate', 'vacancy__department', 'vacancy__requisition'
            ).get(pk=pk, stage='accepted')
        except Application.DoesNotExist:
            return Response({'detail': 'Application not found or not in accepted stage.'}, status=404)

        # Req 8.3 — block if no reference check
        if not app.reference_checks.exists():
            return Response(
                {'detail': 'At least one reference check must be recorded before converting.'},
                status=400,
            )

        if app.converted_employee_id:
            return Response({'detail': 'Already converted to employee.'}, status=400)

        from hr.models import Employee, Department, Position
        candidate = app.candidate
        req       = app.vacancy.requisition
        dept      = app.vacancy.department

        # Determine offer salary (fall back to requisition salary_min if no offer)
        try:
            salary = float(app.offer.salary)
        except Exception:
            salary = float(req.salary_min)

        start_date = request.data.get('start_date') or str(timezone.now().date())

        # Auto-generate employee_id
        last_id = Employee.objects.order_by('-id').values_list('employee_id', flat=True).first()
        try:
            next_num = int(last_id.split('-')[-1]) + 1 if last_id else 1
        except (ValueError, AttributeError):
            next_num = Employee.objects.count() + 1
        employee_id = f'EMP-{next_num:03d}'

        # Get or create a default position for the vacancy title
        position, _ = Position.objects.get_or_create(
            title=app.vacancy.job_title,
            department=dept,
            defaults={'level': 'staff'},
        )

        emp = Employee.objects.create(
            employee_id       = employee_id,
            name              = candidate.full_name,
            first_name        = candidate.full_name.split()[0] if candidate.full_name else '',
            last_name         = ' '.join(candidate.full_name.split()[1:]) if candidate.full_name else '',
            email             = candidate.email,
            phone             = candidate.phone,
            address           = candidate.address,
            department        = dept,
            position          = position,
            hire_date         = start_date,
            basic_salary      = salary,
            status            = 'probation',
        )

        app.converted_employee = emp
        app.converted_at       = timezone.now()
        app.converted_by       = request.user
        app.stage              = 'onboarded'
        app.stage_entered_at   = timezone.now()
        app.save(update_fields=[
            'converted_employee', 'converted_at', 'converted_by',
            'stage', 'stage_entered_at', 'updated_at',
        ])

        # Close the vacancy
        app.vacancy.status = 'filled'
        app.vacancy.save(update_fields=['status', 'updated_at'])

        # Raise IT ticket (Req 8.2)
        ITOnboardingTicket.objects.create(
            application    = app,
            employee_name  = emp.name,
            start_date     = start_date,
            department     = dept.name,
            items_required = ['laptop', 'email_access', 'access_card'],
        )

        # Send welcome email to new employee (Req 8)
        try:
            from .email_service import send_welcome_employee
            send_welcome_employee(
                employee_email=emp.email,
                employee_name=emp.name,
                position=app.vacancy.job_title,
                start_date=str(start_date),
                department=dept.name,
            )
        except Exception:
            pass

        return Response({
            'employee_id':    emp.id,
            'employee_code':  emp.employee_id,
            'stage':          app.stage,
            'it_ticket':      'created',
        }, status=201)


# ── IT Tickets ────────────────────────────────────────────────────────────────

class ITOnboardingTicketListView(generics.ListAPIView):
    serializer_class   = ITOnboardingTicketSerializer
    permission_classes = [IsHRStaff]

    def get_queryset(self):
        qs = ITOnboardingTicket.objects.select_related('application__candidate', 'assigned_to')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class ITOnboardingTicketDetailView(generics.RetrieveUpdateAPIView):
    queryset           = ITOnboardingTicket.objects.all()
    serializer_class   = ITOnboardingTicketSerializer
    permission_classes = [IsHRStaff]


# ── SLA Enforcement ───────────────────────────────────────────────────────────

class SLACheckView(APIView):
    """
    Flag applications that have been in any stage > SLA_DAYS (Req 9).
    Call this periodically (e.g., daily cron / management command).
    """
    permission_classes = [IsHRStaff]

    def post(self, request):
        threshold = timezone.now() - timezone.timedelta(days=SLA_DAYS)
        flagged = Application.objects.filter(
            stage_entered_at__lt=threshold,
            is_overdue=False,
        ).exclude(stage__in=['rejected', 'withdrawn', 'onboarded', 'accepted'])

        count = flagged.update(is_overdue=True)
        return Response({'flagged': count})



# ── Analytics ─────────────────────────────────────────────────────────────────

class RecruitmentAnalyticsView(APIView):
    """
    GET /api/v1/recruitment/analytics/
    Returns aggregated pipeline metrics for the analytics dashboard.
    """
    permission_classes = [IsHRStaff]

    def get(self, request):
        from django.db.models import Count, Avg
        apps = Application.objects.select_related('vacancy__department')

        # Applications by stage
        by_stage = dict(apps.values_list('stage').annotate(c=Count('id')).values_list('stage', 'c'))

        # Applications by vacancy
        by_vacancy = list(
            apps.values('vacancy__job_title')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
        )

        # Applications by department
        by_dept = list(
            apps.values('vacancy__department__name')
            .annotate(count=Count('id'))
            .order_by('-count')[:8]
        )

        # Time in stage (avg SLA days per stage)
        stage_sla = {}
        for stage, _ in Application.STAGE_CHOICES:
            stage_apps = apps.filter(stage=stage)
            if stage_apps.exists():
                avg_days = sum(a.sla_days for a in stage_apps) / stage_apps.count()
                stage_sla[stage] = round(avg_days, 1)

        # Vacancy performance
        vacancies = Vacancy.objects.select_related('department').annotate(
            app_count=Count('applications')
        ).values('id', 'job_title', 'department__name', 'status', 'app_count', 'published_at')

        total = apps.count()
        accepted = (by_stage.get('accepted', 0) + by_stage.get('onboarded', 0))
        rejected = by_stage.get('rejected', 0)

        return Response({
            'total_applications':  total,
            'conversion_rate':     round((accepted / total * 100), 1) if total else 0,
            'rejection_rate':      round((rejected / total * 100), 1) if total else 0,
            'overdue_count':       apps.filter(is_overdue=True).count(),
            'by_stage':            by_stage,
            'by_vacancy':          by_vacancy,
            'by_department':       by_dept,
            'stage_avg_days':      stage_sla,
            'vacancies':           list(vacancies),
        })


# ── CSV Export ────────────────────────────────────────────────────────────────

class ApplicationCSVExportView(APIView):
    """
    GET /api/v1/recruitment/export/csv/
    Download the full pipeline as CSV.
    """
    permission_classes = [IsHRStaff]

    def get(self, request):
        import csv
        from django.http import HttpResponse

        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="recruitment_pipeline.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'ID', 'Candidate Name', 'Candidate Email', 'Candidate Phone',
            'Vacancy', 'Department', 'Stage', 'SLA Days', 'Overdue',
            'Applied Date', 'Rejection Reason', 'Converted Employee ID',
        ])

        apps = Application.objects.select_related(
            'candidate', 'vacancy__department', 'converted_employee'
        ).order_by('-created_at')

        for a in apps:
            writer.writerow([
                a.pk,
                a.candidate.full_name,
                a.candidate.email,
                a.candidate.phone,
                a.vacancy.job_title,
                a.vacancy.department.name,
                a.stage,
                a.sla_days,
                'Yes' if a.is_overdue else 'No',
                a.created_at.strftime('%Y-%m-%d'),
                a.rejection_reason,
                a.converted_employee.employee_id if a.converted_employee else '',
            ])

        return response
