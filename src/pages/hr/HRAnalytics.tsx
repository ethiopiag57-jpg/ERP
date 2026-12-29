import React, { useState, useEffect } from 'react';
import { FaChartBar, FaUsers, FaCalendarCheck, FaGraduationCap, FaStar, FaUserCheck } from 'react-icons/fa';

interface Analytics {
  employees: {
    total_active: number;
    new_this_month: number;
  };
  attendance: {
    present_today: number;
    absent_today: number;
    late_today: number;
    total_today: number;
  };
  leaves: {
    pending: number;
    approved_this_month: number;
  };
  training: {
    completed: number;
    pending: number;
  };
  performance: {
    submitted_reviews: number;
    pending_reviews: number;
  };
  onboarding: {
    completed: number;
    in_progress: number;
    delayed: number;
  };
}

interface StatCard {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

export default function HRAnalytics() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = () => {
    setLoading(true);
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/analytics/`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
    })
      .then(r => r.json())
      .then(data => setAnalytics(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  if (loading || !analytics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
          <p className="mt-4 text-slate-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const statCards: StatCard[] = [
    // Employee Stats
    {
      title: 'Active Employees',
      value: analytics.employees.total_active,
      subtitle: 'On payroll',
      icon: <FaUsers className="text-2xl" />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'New Hires',
      value: analytics.employees.new_this_month,
      subtitle: 'This month',
      icon: <FaUserCheck className="text-2xl" />,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },

    // Attendance Stats
    {
      title: 'Present Today',
      value: analytics.attendance.present_today,
      subtitle: `of ${analytics.attendance.total_today}`,
      icon: <FaCalendarCheck className="text-2xl" />,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      title: 'Absent Today',
      value: analytics.attendance.absent_today,
      subtitle: 'Unexcused',
      icon: <FaCalendarCheck className="text-2xl" />,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    {
      title: 'Late Arrivals',
      value: analytics.attendance.late_today,
      subtitle: 'Today',
      icon: <FaCalendarCheck className="text-2xl" />,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },

    // Leave Stats
    {
      title: 'Pending Leaves',
      value: analytics.leaves.pending,
      subtitle: 'Awaiting approval',
      icon: <FaCalendarCheck className="text-2xl" />,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'Approved Leaves',
      value: analytics.leaves.approved_this_month,
      subtitle: 'This month',
      icon: <FaCalendarCheck className="text-2xl" />,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },

    // Training Stats
    {
      title: 'Completed Trainings',
      value: analytics.training.completed,
      subtitle: 'Employees certified',
      icon: <FaGraduationCap className="text-2xl" />,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Pending Trainings',
      value: analytics.training.pending,
      subtitle: 'In progress',
      icon: <FaGraduationCap className="text-2xl" />,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
    },

    // Performance Stats
    {
      title: 'Submitted Reviews',
      value: analytics.performance.submitted_reviews,
      subtitle: 'Completed',
      icon: <FaStar className="text-2xl" />,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
    },
    {
      title: 'Pending Reviews',
      value: analytics.performance.pending_reviews,
      subtitle: 'In draft',
      icon: <FaStar className="text-2xl" />,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
    },

    // Onboarding Stats
    {
      title: 'Completed Onboarding',
      value: analytics.onboarding.completed,
      subtitle: 'New employees',
      icon: <FaUserCheck className="text-2xl" />,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
    },
    {
      title: 'In Progress Onboarding',
      value: analytics.onboarding.in_progress,
      subtitle: 'Being onboarded',
      icon: <FaUserCheck className="text-2xl" />,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
    },
    {
      title: 'Delayed Onboarding',
      value: analytics.onboarding.delayed,
      subtitle: 'Behind schedule',
      icon: <FaUserCheck className="text-2xl" />,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-3 mb-2">
            <FaChartBar className="text-accent" />
            HR Analytics Dashboard
          </h1>
          <p className="text-slate-600">Real-time HR metrics and insights</p>
        </div>

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {statCards.map((card, idx) => (
            <div
              key={idx}
              className={`${card.bgColor} rounded-lg p-6 border border-slate-200 hover:shadow-lg transition`}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-1">{card.title}</p>
                  <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
                  {card.subtitle && (
                    <p className="text-xs text-slate-500 mt-1">{card.subtitle}</p>
                  )}
                </div>
                <div className={`${card.color} opacity-20`}>
                  {card.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Cards */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Attendance Summary */}
          <div className="bg-white rounded-lg shadow-md p-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <FaCalendarCheck className="text-amber-600" />
              Attendance Summary
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Present</span>
                <span className="font-bold text-green-600">{analytics.attendance.present_today}</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Absent</span>
                <span className="font-bold text-red-600">{analytics.attendance.absent_today}</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Late</span>
                <span className="font-bold text-orange-600">{analytics.attendance.late_today}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-slate-600 font-medium">Total</span>
                <span className="font-bold text-slate-900">{analytics.attendance.total_today}</span>
              </div>
            </div>

            {analytics.attendance.total_today > 0 && (
              <div className="mt-6 space-y-2">
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-green-600 h-full"
                    style={{
                      width: `${(analytics.attendance.present_today / analytics.attendance.total_today) * 100}%`,
                    }}
                  ></div>
                </div>
                <p className="text-xs text-slate-600 text-center">
                  {((analytics.attendance.present_today / analytics.attendance.total_today) * 100).toFixed(1)}% Present
                </p>
              </div>
            )}
          </div>

          {/* Training Summary */}
          <div className="bg-white rounded-lg shadow-md p-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <FaGraduationCap className="text-purple-600" />
              Training Overview
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Completed</span>
                <span className="font-bold text-purple-600">{analytics.training.completed}</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Pending</span>
                <span className="font-bold text-indigo-600">{analytics.training.pending}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-slate-600 font-medium">Total</span>
                <span className="font-bold text-slate-900">
                  {analytics.training.completed + analytics.training.pending}
                </span>
              </div>
            </div>

            {(analytics.training.completed + analytics.training.pending) > 0 && (
              <div className="mt-6 space-y-2">
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-purple-600 h-full"
                    style={{
                      width: `${(analytics.training.completed / (analytics.training.completed + analytics.training.pending)) * 100}%`,
                    }}
                  ></div>
                </div>
                <p className="text-xs text-slate-600 text-center">
                  {((analytics.training.completed / (analytics.training.completed + analytics.training.pending)) * 100).toFixed(1)}% Complete
                </p>
              </div>
            )}
          </div>

          {/* Onboarding Summary */}
          <div className="bg-white rounded-lg shadow-md p-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <FaUserCheck className="text-teal-600" />
              Onboarding Status
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Completed</span>
                <span className="font-bold text-teal-600">{analytics.onboarding.completed}</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">In Progress</span>
                <span className="font-bold text-cyan-600">{analytics.onboarding.in_progress}</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                <span className="text-slate-600">Delayed</span>
                <span className="font-bold text-red-600">{analytics.onboarding.delayed}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-slate-600 font-medium">Total</span>
                <span className="font-bold text-slate-900">
                  {analytics.onboarding.completed + analytics.onboarding.in_progress + analytics.onboarding.delayed}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Performance Reviews */}
        <div className="mt-8 bg-white rounded-lg shadow-md p-8">
          <h2 className="text-xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
            <FaStar className="text-amber-600" />
            Performance Reviews
          </h2>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-slate-600 mb-2">Submitted Reviews</p>
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-amber-600">{analytics.performance.submitted_reviews}</p>
                    <p className="text-xs text-slate-600 mt-1">Completed</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-600 mb-2">Pending Reviews</p>
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-rose-100 to-red-100 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-rose-600">{analytics.performance.pending_reviews}</p>
                    <p className="text-xs text-slate-600 mt-1">In Draft</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Last Updated */}
        <div className="mt-8 text-center text-sm text-slate-500">
          Last updated: {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  );
}
