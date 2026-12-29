"""HR API URL patterns — all under /api/v1/hr/"""
from django.urls import path
from .views import (
    AllDocumentsView,
    DocumentPatchView,
    DocumentBulkDeleteView,
    DocumentCopyView,
    DocumentMoveView,
    DocumentShareView,
    DocumentFolderListCreateView,
    DocumentFolderDetailView,
    HRDashboardView,
    HRConfigurationView,
    DepartmentListCreateView, DepartmentDetailView,
    PositionListCreateView, PositionDetailView,
    EmployeeListCreateView, EmployeeDetailView, EmployeeToggleStatusView,
    EmployeeDocumentListCreateView, EmployeeDocumentDetailView,
    DeviceListCreateView, DeviceDetailView, DeviceSyncView,
    AttendanceListCreateView, AttendanceDetailView,
    ShiftListCreateView, ShiftDetailView,
    ShiftAssignmentListCreateView, ShiftAssignmentDetailView, ShiftSwapView,
    AutoRecordExemptView,
    LeaveTypeListCreateView, LeaveTypeDetailView,
    LeaveRequestListCreateView, LeaveRequestDetailView, LeaveReviewView,
    LeaveBalanceListView, LeaveBalanceDetailView, LeaveBalanceInitView, LeaveAccrualRecalcView,
    LeaveBalanceSyncView, LeaveMonthlyAccrualView,
    AttendanceSummaryView,
    # Payroll
    AllowanceListCreateView, AllowanceDetailView,
    EmployeeAllowanceListCreateView, EmployeeAllowanceDetailView,
    PayrollCalculatorView,
    PayrollRunListCreateView, PayrollRunDetailView,
    PayrollRunProcessView, PayrollRunApproveView,
    PayslipDetailView,
    PayrollConfigView,
    AttendanceSummaryForPayrollView,
    PayrollBankExportView,
    PayrollExcelExportView,
    PayrollFinalizeView,
    # Staff Self-Service
    StaffDashboardView, StaffLeaveRequestView, StaffAttendanceView,
    StaffShiftView, StaffPayslipView, StaffLeaveRecommendationView,
    StaffProfileUpdateView,
    # New Advanced HR Features
    TrainingProgramListCreateView, TrainingProgramDetailView,
    EmployeeTrainingListCreateView, EmployeeTrainingDetailView,
    PerformanceReviewListCreateView, PerformanceReviewDetailView, PerformanceReviewSubmitView,
    OnboardingTaskListCreateView, OnboardingTaskDetailView,
    EmployeeOnboardingListCreateView, EmployeeOnboardingDetailView,
    OnboardingTaskCompletionListView, OnboardingTaskCompletionUpdateView,
    OnboardingProgressView,
    HRAnalyticsView,
    # Custom Attributes
    CustomAttributeDefinitionListCreateView,
    CustomAttributeDefinitionDetailView,
    CustomAttributesBulkSaveView,
    EmployeeCustomAttributesView,
    # Public Holidays
    PublicHolidayListCreateView, PublicHolidayDetailView, PublicHolidayBulkView,
    # Export / Import
    EmployeeExportView, EmployeeImportView,
    # Loans & Guarantors
    EmployeeLoanListCreateView, EmployeeLoanDetailView,
    LoanApproveView, LoanRejectView, LoanSettleView,
    LoanRepaymentListCreateView, LoanRepaymentDetailView,
    LoanGuarantorListCreateView, LoanGuarantorDetailView,
    LoanSummaryView,
)

urlpatterns = [
    # Dashboard
    path('dashboard/',                                  HRDashboardView.as_view(),                name='hr-dashboard'),
    
    # HR Configuration
    path('configuration/',                              HRConfigurationView.as_view(),             name='hr-configuration'),

    # Staff Self-Service (must come before other routes to avoid conflicts)
    path('staff/dashboard/',                            StaffDashboardView.as_view(),              name='staff-dashboard'),
    path('staff/leaves/',                               StaffLeaveRequestView.as_view(),           name='staff-leaves'),
    path('staff/attendance/',                           StaffAttendanceView.as_view(),             name='staff-attendance'),
    path('staff/shifts/',                               StaffShiftView.as_view(),                  name='staff-shifts'),
    path('staff/payslips/',                             StaffPayslipView.as_view(),                name='staff-payslips'),
    path('staff/leave-recommendations/',                StaffLeaveRecommendationView.as_view(),    name='staff-leave-recommendations'),
    path('staff/profile/',                              StaffProfileUpdateView.as_view(),          name='staff-profile'),

    # Departments
    path('departments/',                                DepartmentListCreateView.as_view(),        name='hr-department-list'),
    path('departments/<int:pk>/',                       DepartmentDetailView.as_view(),            name='hr-department-detail'),

    # Positions
    path('positions/',                                  PositionListCreateView.as_view(),          name='hr-position-list'),
    path('positions/<int:pk>/',                         PositionDetailView.as_view(),              name='hr-position-detail'),

    # Employees
    path('employees/export/',                           EmployeeExportView.as_view(),              name='hr-employee-export'),
    path('employees/import/',                           EmployeeImportView.as_view(),              name='hr-employee-import'),
    path('employees/',                                  EmployeeListCreateView.as_view(),          name='hr-employee-list'),
    path('employees/<int:pk>/',                         EmployeeDetailView.as_view(),              name='hr-employee-detail'),
    path('employees/<int:pk>/toggle-status/',           EmployeeToggleStatusView.as_view(),        name='hr-employee-toggle'),

    # Employee documents
    path('employees/<int:employee_pk>/documents/',      EmployeeDocumentListCreateView.as_view(),  name='hr-employee-docs'),
    path('documents/<int:pk>/',                         EmployeeDocumentDetailView.as_view(),      name='hr-document-detail'),

    # Employee allowances
    path('employees/<int:employee_pk>/allowances/',     EmployeeAllowanceListCreateView.as_view(), name='hr-employee-allowances'),
    path('allowances/<int:pk>/',                        EmployeeAllowanceDetailView.as_view(),     name='hr-allowance-detail'),

    # Allowance types
    path('allowance-types/',                            AllowanceListCreateView.as_view(),         name='hr-allowance-type-list'),
    path('allowance-types/<int:pk>/',                   AllowanceDetailView.as_view(),             name='hr-allowance-type-detail'),

    # Fingerprint devices
    path('devices/',                                    DeviceListCreateView.as_view(),            name='hr-device-list'),
    path('devices/<int:pk>/',                           DeviceDetailView.as_view(),                name='hr-device-detail'),
    path('devices/<int:pk>/sync/',                      DeviceSyncView.as_view(),                  name='hr-device-sync'),

    # Attendance
    path('attendance/',                                 AttendanceListCreateView.as_view(),        name='hr-attendance-list'),
    path('attendance/<int:pk>/',                        AttendanceDetailView.as_view(),            name='hr-attendance-detail'),
    # Auto-record exempt shifts (Boss Shift / No Sign-In) — must come before <int:pk>/
    path('attendance/auto-record-exempt/',              AutoRecordExemptView.as_view(),            name='hr-attendance-auto-record-exempt'),

    # Shifts
    path('shifts/',                                     ShiftListCreateView.as_view(),             name='hr-shift-list'),
    path('shifts/<int:pk>/',                            ShiftDetailView.as_view(),                 name='hr-shift-detail'),

    # Shift assignments — literal 'swap/' before <int:pk>/
    path('assignments/',                                ShiftAssignmentListCreateView.as_view(),   name='hr-assignment-list'),
    path('assignments/swap/',                           ShiftSwapView.as_view(),                   name='hr-assignment-swap'),
    path('assignments/<int:pk>/',                       ShiftAssignmentDetailView.as_view(),       name='hr-assignment-detail'),

    # Leave types
    path('leave-types/',                                LeaveTypeListCreateView.as_view(),         name='hr-leave-type-list'),
    path('leave-types/<int:pk>/',                       LeaveTypeDetailView.as_view(),             name='hr-leave-type-detail'),

    # Leave requests
    path('leaves/',                                     LeaveRequestListCreateView.as_view(),      name='hr-leave-list'),
    path('leaves/<int:pk>/',                            LeaveRequestDetailView.as_view(),          name='hr-leave-detail'),
    path('leaves/<int:pk>/review/',                     LeaveReviewView.as_view(),                 name='hr-leave-review'),

    # Leave balances
    path('leave-balances/',                             LeaveBalanceListView.as_view(),            name='hr-leave-balance-list'),
    path('leave-balances/init/',                        LeaveBalanceInitView.as_view(),            name='hr-leave-balance-init'),
    path('leave-balances/recalculate-accrual/',         LeaveAccrualRecalcView.as_view(),          name='hr-leave-accrual-recalc'),
    path('leave-balances/sync/',                        LeaveBalanceSyncView.as_view(),            name='hr-leave-balance-sync'),
    path('leave-balances/accrue-monthly/',              LeaveMonthlyAccrualView.as_view(),         name='hr-leave-accrue-monthly'),
    path('leave-balances/<int:pk>/',                    LeaveBalanceDetailView.as_view(),          name='hr-leave-balance-detail'),

    # Payroll — literal sub-paths MUST come before <int:pk> to prevent shadowing
    path('payroll/',                                    PayrollRunListCreateView.as_view(),        name='hr-payroll-list'),
    path('payroll/calculate/',                          PayrollCalculatorView.as_view(),           name='hr-payroll-calculate'),
    path('payroll/attendance-summary/',                 AttendanceSummaryForPayrollView.as_view(), name='hr-payroll-att-summary'),
    path('payroll/payslip/<int:pk>/',                   PayslipDetailView.as_view(),               name='hr-payslip-detail'),
    path('payroll/<int:pk>/',                           PayrollRunDetailView.as_view(),            name='hr-payroll-detail'),
    path('payroll/<str:pk>/process/',                   PayrollRunProcessView.as_view(),           name='hr-payroll-process'),
    path('payroll/<int:pk>/approve/',                   PayrollRunApproveView.as_view(),           name='hr-payroll-approve'),
    path('payroll/<int:pk>/bank-export/',               PayrollBankExportView.as_view(),           name='hr-payroll-bank-export'),
    path('payroll/<int:pk>/excel-export/',              PayrollExcelExportView.as_view(),          name='hr-payroll-excel-export'),
    path('payroll/<int:pk>/finalize/',                  PayrollFinalizeView.as_view(),             name='hr-payroll-finalize'),
    path('payroll-config/',                             PayrollConfigView.as_view(),               name='hr-payroll-config'),

    # Reports
    path('reports/attendance/',                         AttendanceSummaryView.as_view(),           name='hr-report-attendance'),
    
    # Training & Development
    path('training/programs/',                          TrainingProgramListCreateView.as_view(),   name='training-program-list'),
    path('training/programs/<int:pk>/',                 TrainingProgramDetailView.as_view(),       name='training-program-detail'),
    path('training/employee-training/',                 EmployeeTrainingListCreateView.as_view(),  name='employee-training-list'),
    path('training/employee-training/<int:pk>/',        EmployeeTrainingDetailView.as_view(),      name='employee-training-detail'),
    
    # Performance Management
    path('performance/reviews/',                        PerformanceReviewListCreateView.as_view(), name='performance-review-list'),
    path('performance/reviews/<int:pk>/',               PerformanceReviewDetailView.as_view(),     name='performance-review-detail'),
    path('performance/reviews/<int:pk>/submit/',        PerformanceReviewSubmitView.as_view(),     name='performance-review-submit'),
    
    # Onboarding
    path('onboarding/tasks/',                           OnboardingTaskListCreateView.as_view(),    name='onboarding-task-list'),
    path('onboarding/tasks/<int:pk>/',                  OnboardingTaskDetailView.as_view(),        name='onboarding-task-detail'),
    path('onboarding/employee-onboarding/',             EmployeeOnboardingListCreateView.as_view(),name='employee-onboarding-list'),
    path('onboarding/employee-onboarding/<int:pk>/',    EmployeeOnboardingDetailView.as_view(),    name='employee-onboarding-detail'),
    path('onboarding/task-completions/',                OnboardingTaskCompletionListView.as_view(), name='onboarding-completion-list'),
    path('onboarding/task-completions/<int:pk>/',       OnboardingTaskCompletionUpdateView.as_view(), name='onboarding-completion-detail'),
    path('onboarding/progress/<int:employee_id>/',      OnboardingProgressView.as_view(),          name='onboarding-progress'),
    
    # Analytics
    path('analytics/',                                  HRAnalyticsView.as_view(),                 name='hr-analytics'),

    # Custom Attribute Definitions
    path('custom-attributes/',                          CustomAttributeDefinitionListCreateView.as_view(),  name='custom-attr-list'),
    path('custom-attributes/bulk/',                     CustomAttributesBulkSaveView.as_view(),             name='custom-attr-bulk'),
    path('custom-attributes/<int:pk>/',                 CustomAttributeDefinitionDetailView.as_view(),      name='custom-attr-detail'),
    path('employees/<int:pk>/custom-attributes/',       EmployeeCustomAttributesView.as_view(),             name='employee-custom-attrs'),

    # Public Holidays
    path('holidays/',                                   PublicHolidayListCreateView.as_view(),              name='hr-holiday-list'),
    path('holidays/bulk/',                              PublicHolidayBulkView.as_view(),                    name='hr-holiday-bulk'),
    path('holidays/<int:pk>/',                          PublicHolidayDetailView.as_view(),                  name='hr-holiday-detail'),

    # Loans & Guarantors
    path('loans/summary/',                              LoanSummaryView.as_view(),                          name='hr-loan-summary'),
    path('loans/',                                      EmployeeLoanListCreateView.as_view(),               name='hr-loan-list'),
    path('loans/<int:pk>/',                             EmployeeLoanDetailView.as_view(),                   name='hr-loan-detail'),
    path('loans/<int:pk>/approve/',                     LoanApproveView.as_view(),                          name='hr-loan-approve'),
    path('loans/<int:pk>/reject/',                      LoanRejectView.as_view(),                           name='hr-loan-reject'),
    path('loans/<int:pk>/settle/',                      LoanSettleView.as_view(),                           name='hr-loan-settle'),
    path('loans/<int:loan_pk>/repayments/',             LoanRepaymentListCreateView.as_view(),              name='hr-loan-repayment-list'),
    path('repayments/<int:pk>/',                        LoanRepaymentDetailView.as_view(),                  name='hr-repayment-detail'),
    path('loans/<int:loan_pk>/guarantors/',             LoanGuarantorListCreateView.as_view(),              name='hr-loan-guarantor-list'),
    path('guarantors/<int:pk>/',                        LoanGuarantorDetailView.as_view(),                  name='hr-guarantor-detail'),
    # Document Manager (cross-employee view + patch + bulk delete + folders)
    path('documents/all/',                  AllDocumentsView.as_view(),             name='hr-documents-all'),
    path('documents/bulk-delete/',          DocumentBulkDeleteView.as_view(),       name='hr-documents-bulk-delete'),
    path('documents/<int:pk>/',             DocumentPatchView.as_view(),            name='hr-document-patch'),
    path('documents/<int:pk>/copy/',        DocumentCopyView.as_view(),             name='hr-document-copy'),
    path('documents/<int:pk>/move/',        DocumentMoveView.as_view(),             name='hr-document-move'),
    path('documents/<int:pk>/share/',       DocumentShareView.as_view(),            name='hr-document-share'),
    path('document-folders/',               DocumentFolderListCreateView.as_view(), name='hr-folder-list'),
    path('document-folders/<int:pk>/',      DocumentFolderDetailView.as_view(),     name='hr-folder-detail'),
]