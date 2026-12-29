import React from 'react';
import { FaCheckCircle, FaArrowRight, FaLightbulb, FaBook } from 'react-icons/fa';

export default function HRSystemOverview() {
  const sections = [
    {
      title: 'Getting Started with HR Module',
      items: [
        'Navigate to HR Dashboard from main admin menu',
        'Set up departments and positions first',
        'Create employee records with complete information',
        'Configure attendance devices (fingerprint/RFID)',
        'Define shifts and work schedules',
        'Set up leave types and policies',
      ],
    },
    {
      title: 'Employee Management',
      items: [
        'Upload and manage employee documents (contracts, IDs, certificates)',
        'Track employee status (active, inactive, on leave)',
        'Assign employees to departments and positions',
        'Set basic salary for payroll calculations',
        'Link employees with Telegram for notifications',
        'Monitor employee attendance history',
      ],
    },
    {
      title: 'Attendance & Devices',
      items: [
        'Configure fingerprint devices with IP and port settings',
        'Enroll employees on fingerprint devices',
        'Monitor real-time device status and sync',
        'Track daily attendance with multiple statuses (present, late, absent)',
        'Calculate working hours and overtime automatically',
        'Review and edit attendance records manually if needed',
      ],
    },
    {
      title: 'Shift Management',
      items: [
        'Create shift templates (morning, evening, night)',
        'Assign shifts to employees by date',
        'Enable shift swaps between employees',
        'Track shift assignments and completions',
        'Generate shift schedules for planning',
        'Monitor shift compliance and adherence',
      ],
    },
    {
      title: 'Leave Management',
      items: [
        'Define leave types (annual, sick, maternity, etc.)',
        'Set days allowed per leave type',
        'Employees request leaves through staff dashboard',
        'Approve or reject leave requests',
        'Track approved leaves and balances',
        'Generate leave reports and history',
      ],
    },
    {
      title: 'Payroll Processing',
      items: [
        'Configure payroll settings (salary day, currency, tax rates)',
        'Set allowances (housing, transport, meals, etc.)',
        'Assign allowances to individual employees',
        'Configure pension and tax deductions',
        'Run payroll calculations with attendance data',
        'Generate and approve payslips',
        'Export payroll reports for accounting',
      ],
    },
    {
      title: 'Training & Development',
      items: [
        'Create training programs (duration, provider, cost)',
        'Assign trainings to employees',
        'Track training status (pending, completed, failed)',
        'Record training scores and certificates',
        'Monitor employee skill development',
        'Generate training completion reports',
      ],
    },
    {
      title: 'Performance Management',
      items: [
        'Create performance reviews for review periods',
        'Rate employees on 5 dimensions (performance, communication, teamwork, attendance, technical skills)',
        'Document strengths and areas for improvement',
        'Set goals for next review period',
        'Submit reviews for approval',
        'Track review history and trends',
      ],
    },
    {
      title: 'Employee Onboarding',
      items: [
        'Create onboarding checklist with tasks',
        'Assign buddy/mentor to new employees',
        'Track task completion progress',
        'Categorize tasks (documentation, training, equipment, system access)',
        'Monitor onboarding timeline',
        'Generate onboarding completion reports',
      ],
    },
    {
      title: 'Analytics & Reports',
      items: [
        'View real-time HR dashboard with KPIs',
        'Generate attendance reports by date/department',
        'Export payroll data for accounting systems',
        'Analyze training completion rates',
        'Review performance review statistics',
        'Track onboarding progress and delays',
      ],
    },
  ];

  const features = [
    { title: 'Multi-Device Support', desc: 'Fingerprint, RFID, and manual attendance' },
    { title: 'Automated Payroll', desc: 'Calculate salaries with tax and pension deductions' },
    { title: 'Real-Time Monitoring', desc: 'Live device status and attendance tracking' },
    { title: 'Document Management', desc: 'Secure storage for employee documents' },
    { title: 'Mobile Notifications', desc: 'Telegram alerts for approvals and updates' },
    { title: 'Comprehensive Reports', desc: 'Export data for analysis and compliance' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-5xl font-bold text-slate-900 mb-4">HR Module Overview</h1>
          <p className="text-xl text-slate-600">
            Complete guide to the Bloom Addis Hotel HR Management System
          </p>
        </div>

        {/* Key Features */}
        <div className="mb-12 grid grid-cols-2 md:grid-cols-3 gap-4">
          {features.map((feature, idx) => (
            <div key={idx} className="bg-white rounded-lg p-4 shadow hover:shadow-md transition">
              <h3 className="font-semibold text-slate-900 mb-1">{feature.title}</h3>
              <p className="text-sm text-slate-600">{feature.desc}</p>
            </div>
          ))}
        </div>

        {/* Sections */}
        <div className="space-y-8">
          {sections.map((section, idx) => (
            <div
              key={idx}
              className="bg-white rounded-lg p-8 shadow hover:shadow-lg transition"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center font-bold">
                  {idx + 1}
                </div>
                <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
              </div>

              <ul className="space-y-3">
                {section.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-3">
                    <FaCheckCircle className="text-accent mt-1 flex-shrink-0" />
                    <span className="text-slate-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Quick Tips */}
        <div className="mt-12 bg-blue-50 border-l-4 border-blue-600 rounded-lg p-8">
          <div className="flex items-start gap-4">
            <FaLightbulb className="text-3xl text-blue-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold text-blue-900 mb-4">Quick Tips</h3>
              <ul className="space-y-2 text-blue-900">
                <li>• Always configure devices before enrolling employees</li>
                <li>• Set up leave policies before employees request leaves</li>
                <li>• Run payroll after all attendance data is finalized</li>
                <li>• Use the analytics dashboard to monitor HR metrics</li>
                <li>• Enable Telegram notifications for real-time updates</li>
                <li>• Regularly export and backup HR data</li>
                <li>• Review attendance records before processing payroll</li>
                <li>• Schedule regular performance reviews</li>
              </ul>
            </div>
          </div>
        </div>

        {/* System Requirements */}
        <div className="mt-12 bg-emerald-50 border-l-4 border-emerald-600 rounded-lg p-8">
          <div className="flex items-start gap-4">
            <FaBook className="text-3xl text-emerald-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold text-emerald-900 mb-4">Ethiopian Context</h3>
              <ul className="space-y-2 text-emerald-900">
                <li>• Default Currency: ETB (Ethiopian Birr)</li>
                <li>• Timezone: Africa/Addis_Ababa</li>
                <li>• Phone Format: +251XXXXXXXXX</li>
                <li>• Annual Leave: 14 days per Ethiopian labor law</li>
                <li>• Sick Leave: 15 days per year</li>
                <li>• Maternity Leave: 120 days per Ethiopian law</li>
                <li>• Standard Working Hours: 8 hours per day, 6 days per week</li>
                <li>• Pension Contribution: 7% employee, 11% employer</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Data Flow */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Data Flow</h2>
          <div className="bg-white rounded-lg p-8 shadow">
            <div className="flex items-center justify-between flex-wrap gap-4 text-center">
              <div className="flex-1 min-w-32">
                <div className="bg-blue-100 text-blue-700 rounded-lg p-4 font-semibold mb-2">
                  Employee Setup
                </div>
                <p className="text-sm text-slate-600">Create profiles</p>
              </div>

              <FaArrowRight className="text-accent text-2xl" />

              <div className="flex-1 min-w-32">
                <div className="bg-purple-100 text-purple-700 rounded-lg p-4 font-semibold mb-2">
                  Device Enrollment
                </div>
                <p className="text-sm text-slate-600">Fingerprint/RFID</p>
              </div>

              <FaArrowRight className="text-accent text-2xl" />

              <div className="flex-1 min-w-32">
                <div className="bg-emerald-100 text-emerald-700 rounded-lg p-4 font-semibold mb-2">
                  Attendance Tracking
                </div>
                <p className="text-sm text-slate-600">Daily records</p>
              </div>

              <FaArrowRight className="text-accent text-2xl" />

              <div className="flex-1 min-w-32">
                <div className="bg-amber-100 text-amber-700 rounded-lg p-4 font-semibold mb-2">
                  Payroll Processing
                </div>
                <p className="text-sm text-slate-600">Generate payslips</p>
              </div>

              <FaArrowRight className="text-accent text-2xl" />

              <div className="flex-1 min-w-32">
                <div className="bg-pink-100 text-pink-700 rounded-lg p-4 font-semibold mb-2">
                  Reports & Export
                </div>
                <p className="text-sm text-slate-600">Analytics & compliance</p>
              </div>
            </div>
          </div>
        </div>

        {/* Support */}
        <div className="mt-12 bg-gradient-to-r from-accent/10 to-blue-100 rounded-lg p-8 text-center">
          <h3 className="text-xl font-bold text-slate-900 mb-2">Need Help?</h3>
          <p className="text-slate-700 mb-4">
            Each HR page includes detailed guides and inline help. Click on any page to explore its features.
          </p>
          <p className="text-sm text-slate-600">
            For system issues, contact your administrator or check the backend logs.
          </p>
        </div>
      </div>
    </div>
  );
}
