import React from 'react';
import { Link } from 'react-router-dom';
import {
  FaChartBar, FaUsers, FaCalendarCheck, FaGraduationCap,
  FaUserCheck, FaFolder, FaTachometerAlt, FaClock, FaMoneyBillWave,
  FaFileAlt, FaArrowRight, FaCalendarAlt,
} from 'react-icons/fa';

interface NavCard {
  title: string;
  description: string;
  icon: React.ReactNode;
  path: string;
  color: string;
  bgColor: string;
  stats?: string;
}

export default function HRDashboardNav() {
  const sections: NavCard[][] = [
    // Core HR
    [
      {
        title: 'HR Dashboard',
        description: 'Overview of all HR metrics and KPIs',
        icon: <FaTachometerAlt className="text-3xl" />,
        path: '/admin/hr',
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      {
        title: 'Employees',
        description: 'Manage employee profiles and information',
        icon: <FaUsers className="text-3xl" />,
        path: '/admin/hr-employees',
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
      },
      {
        title: 'Attendance',
        description: 'Track daily attendance and working hours',
        icon: <FaCalendarCheck className="text-3xl" />,
        path: '/admin/hr-attendance',
        color: 'text-emerald-600',
        bgColor: 'bg-emerald-50',
      },
    ],

    // Attendance & Devices
    [
      {
        title: 'Shifts',
        description: 'Manage shifts and work schedules',
        icon: <FaClock className="text-3xl" />,
        path: '/admin/hr-shifts',
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
      },
      {
        title: 'Devices',
        description: 'Fingerprint and access control setup',
        icon: <FaUserCheck className="text-3xl" />,
        path: '/admin/hr-devices',
        color: 'text-cyan-600',
        bgColor: 'bg-cyan-50',
      },
      {
        title: 'Live Monitor',
        description: 'Real-time device and attendance monitoring',
        icon: <FaChartBar className="text-3xl" />,
        path: '/admin/hr-monitor',
        color: 'text-red-600',
        bgColor: 'bg-red-50',
      },
    ],

    // Leave & Payroll
    [
      {
        title: 'Leaves',
        description: 'Manage leave requests and approvals',
        icon: <FaCalendarCheck className="text-3xl" />,
        path: '/admin/hr-leaves',
        color: 'text-pink-600',
        bgColor: 'bg-pink-50',
      },
      {
        title: 'Payroll',
        description: 'Process salaries and generate payslips',
        icon: <FaMoneyBillWave className="text-3xl" />,
        path: '/admin/hr-payroll',
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      {
        title: 'Calendar',
        description: 'Monthly view of leaves, attendance, shifts and holidays',
        icon: <FaCalendarAlt className="text-3xl" />,
        path: '/admin/hr-calendar',
        color: 'text-rose-600',
        bgColor: 'bg-rose-50',
      },
      {
        title: 'Reports',
        description: 'Generate HR reports and analytics',
        icon: <FaFileAlt className="text-3xl" />,
        path: '/admin/hr-reports',
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-50',
      },
    ],

    // Advanced Features (New)
    [
      {
        title: 'Training Programs',
        description: 'Manage training and employee development',
        icon: <FaGraduationCap className="text-3xl" />,
        path: '/admin/hr-training',
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
        stats: 'NEW',
      },
      {
        title: 'Onboarding',
        description: 'New employee onboarding workflows',
        icon: <FaUserCheck className="text-3xl" />,
        path: '/admin/hr-onboarding',
        color: 'text-teal-600',
        bgColor: 'bg-teal-50',
        stats: 'NEW',
      },
    ],

    // Management
    [
      {
        title: 'Employee Documents',
        description: 'Store and manage all employee documents',
        icon: <FaFolder className="text-3xl" />,
        path: '/admin/hr-documents',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
        stats: 'ENHANCED',
      },
      {
        title: 'HR Analytics',
        description: 'Comprehensive HR metrics and dashboards',
        icon: <FaChartBar className="text-3xl" />,
        path: '/admin/hr-analytics',
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
        stats: 'NEW',
      },
      {
        title: 'Employee ID Cards',
        description: 'Generate, preview and print employee ID cards',
        icon: <FaUsers className="text-3xl" />,
        path: '/admin/hr-id-cards',
        color: 'text-green-700',
        bgColor: 'bg-green-50',
        stats: 'NEW',
      },
    ],
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-5xl font-bold text-slate-900 mb-3">HR Management System</h1>
          <p className="text-xl text-slate-600">Complete employee and human resources management</p>
        </div>

        {/* Navigation Sections */}
        {sections.map((section, sectionIdx) => (
          <div key={sectionIdx} className="mb-12">
            {sectionIdx === 0 && (
              <>
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Core HR</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                  {section.map((card, idx) => (
                    <NavCard key={idx} card={card} />
                  ))}
                </div>
              </>
            )}
            {sectionIdx === 1 && (
              <>
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Attendance & Scheduling</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                  {section.map((card, idx) => (
                    <NavCard key={idx} card={card} />
                  ))}
                </div>
              </>
            )}
            {sectionIdx === 2 && (
              <>
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Leave, Payroll & Calendar</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                  {section.map((card, idx) => (
                    <NavCard key={idx} card={card} />
                  ))}
                </div>
              </>
            )}
            {sectionIdx === 3 && (
              <>
                <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <span>Development & Performance</span>
                  <span className="inline-block px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">
                    NEW FEATURES
                  </span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                  {section.map((card, idx) => (
                    <NavCard key={idx} card={card} />
                  ))}
                </div>
              </>
            )}
            {sectionIdx === 4 && (
              <>
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Documents & Analytics</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {section.map((card, idx) => (
                    <NavCard key={idx} card={card} />
                  ))}
                </div>
              </>
            )}
          </div>
        ))}

        {/* Feature Highlights */}
        <div className="mt-16 bg-white rounded-lg shadow-lg p-8 border-l-4 border-accent">
          <h3 className="text-2xl font-bold text-slate-900 mb-6">Key Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: '👥', title: 'Employee Management', desc: 'Complete profiles & records' },
              { icon: '⏰', title: 'Attendance Tracking', desc: 'Fingerprint & device sync' },
              { icon: '📚', title: 'Development', desc: 'Training & certifications' },
              { icon: '⭐', title: 'Performance', desc: 'Reviews & evaluations' },
              { icon: '📄', title: 'Documents', desc: 'Secure storage & management' },
              { icon: '💼', title: 'Payroll', desc: 'Salary processing & slips' },
              { icon: '🎯', title: 'Onboarding', desc: 'New hire workflows' },
              { icon: '📊', title: 'Analytics', desc: 'Real-time dashboards' },
            ].map((feature, idx) => (
              <div key={idx} className="text-center p-4">
                <div className="text-4xl mb-2">{feature.icon}</div>
                <h4 className="font-semibold text-slate-900 mb-1">{feature.title}</h4>
                <p className="text-sm text-slate-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function NavCard({ card }: { card: NavCard }) {
  return (
    <Link
      to={card.path}
      className={`${card.bgColor} rounded-lg p-6 border border-slate-200 hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer group`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`text-4xl ${card.color} opacity-70 group-hover:opacity-100 transition`}>
          {card.icon}
        </div>
        {card.stats && (
          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded">
            {card.stats}
          </span>
        )}
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2 group-hover:text-accent transition">
        {card.title}
      </h3>
      <p className="text-slate-600 text-sm mb-4">{card.description}</p>
      <div className="flex items-center gap-2 text-accent font-medium text-sm group-hover:gap-3 transition">
        <span>Access</span>
        <FaArrowRight />
      </div>
    </Link>
  );
}
