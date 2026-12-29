/**
 * HRReports — fetches real attendance summary from /api/v1/hr/reports/attendance/
 * and provides per-report CSV downloads.
 */
import { useState, useEffect } from 'react';
import { useHR } from '../../context/HRContext';
import { fetchHRAttendanceSummary, type ApiAttendanceSummary } from '../../api';
import { FaDownload, FaChartBar, FaSpinner } from 'react-icons/fa';

function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
}

export default function HRReports() {
  const { leaves } = useHR();
  const [month,   setMonth]   = useState(new Date().toISOString().slice(0, 7));
  const [summary, setSummary] = useState<ApiAttendanceSummary[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch from real API whenever month changes
  useEffect(() => {
    setLoading(true);
    fetchHRAttendanceSummary(month)
      .then(data => setSummary(data))
      .catch(() => setSummary([]))
      .finally(() => setLoading(false));
  }, [month]);

  // ── Per-report CSV generators ──────────────────────────────────────────────
  const exportSummary = () => {
    downloadCSV(`attendance-summary-${month}.csv`, [
      ['Employee', 'Department', 'Present', 'Late', 'Absent', 'On Leave', 'Total Hours', 'Overtime Hrs', 'Late Mins'],
      ...summary.map(s => [s.name, s.department, s.present, s.late, s.absent, s.on_leave, s.total_hours.toFixed(1), s.overtime.toFixed(1), s.late_minutes]),
    ]);
  };

  const exportLate = () => {
    const late = summary.filter(s => s.late > 0);
    downloadCSV(`late-arrivals-${month}.csv`, [
      ['Employee', 'Department', 'Late Days', 'Total Late Minutes'],
      ...late.map(s => [s.name, s.department, s.late, s.late_minutes]),
    ]);
  };

  const exportAbsent = () => {
    const absent = summary.filter(s => s.absent > 0);
    downloadCSV(`absent-report-${month}.csv`, [
      ['Employee', 'Department', 'Absent Days'],
      ...absent.map(s => [s.name, s.department, s.absent]),
    ]);
  };

  const exportOvertime = () => {
    const ot = summary.filter(s => s.overtime > 0);
    downloadCSV(`overtime-report-${month}.csv`, [
      ['Employee', 'Department', 'Overtime Hours'],
      ...ot.map(s => [s.name, s.department, s.overtime.toFixed(1)]),
    ]);
  };

  const exportLeaves = () => {
    downloadCSV(`leave-report-${month}.csv`, [
      ['Employee', 'Department', 'Leave Type', 'From', 'To', 'Days', 'Status'],
      ...leaves
        .filter(l => l.startDate.startsWith(month) || l.endDate.startsWith(month))
        .map(l => [l.employeeName, l.department, l.leaveTypeName, l.startDate, l.endDate, l.days, l.status]),
    ]);
  };

  const reports = [
    { title: 'Attendance Summary',  desc: 'Monthly attendance by employee — present, late, absent, hours.', fn: exportSummary, key: 'summary'  },
    { title: 'Late Arrivals',       desc: 'Employees with late arrivals and total late minutes.',            fn: exportLate,    key: 'late'     },
    { title: 'Absent Report',       desc: 'Employees marked absent this month.',                            fn: exportAbsent,  key: 'absent'   },
    { title: 'Overtime Report',     desc: 'Employees with overtime hours this month.',                      fn: exportOvertime,key: 'overtime' },
    { title: 'Leave Report',        desc: 'All leave requests for the selected period.',                    fn: exportLeaves,  key: 'leaves'   },
  ];

  // ── KPI totals from API summary ────────────────────────────────────────────
  const totalPresent  = summary.reduce((s, r) => s + r.present,  0);
  const totalLate     = summary.reduce((s, r) => s + r.late,     0);
  const totalAbsent   = summary.reduce((s, r) => s + r.absent,   0);
  const totalOvertime = summary.reduce((s, r) => s + r.overtime, 0);

  return (
    <div className="flex flex-col -m-6 lg:-m-8">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
            <h1 className="font-primary text-3xl text-gray-900">Reports</h1>
          </div>
          <div className="flex items-center gap-3">
            <input type="month" value={month} onChange={e => setMonth(e.target.value)}
              className="border border-gray-200 bg-gray-100 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-accent" />
            <button onClick={exportSummary}
              className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
              <FaDownload /> Export All
            </button>
          </div>
        </div>

        {/* KPI row */}
        <div className="flex gap-3 mt-4 flex-wrap">
          {[
            { l: 'Employees',    v: summary.length,               c: 'text-white'        },
            { l: 'Present Days', v: totalPresent,                  c: 'text-emerald-400'  },
            { l: 'Late Days',    v: totalLate,                     c: 'text-orange-400'   },
            { l: 'Absent Days',  v: totalAbsent,                   c: 'text-red-400'      },
            { l: 'Overtime Hrs', v: totalOvertime.toFixed(1) + 'h',c: 'text-accent'       },
          ].map(s => (
            <div key={s.l} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
              <p className={`font-primary text-xl ${s.c}`}>{s.v}</p>
              <p className="text-gray-400 text-[9px] font-tertiary uppercase tracking-[1px]">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-6">
        {/* Report download cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reports.map(r => (
            <div key={r.key} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col">
              <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                <FaChartBar className="text-accent" />
              </div>
              <h3 className="font-primary text-base text-gray-800 mb-1">{r.title}</h3>
              <p className="text-xs text-gray-400 flex-1 mb-4">{r.desc}</p>
              <button onClick={r.fn} disabled={loading}
                className="flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50">
                {loading ? <FaSpinner className="animate-spin" /> : <FaDownload />}
                Download CSV
              </button>
            </div>
          ))}
        </div>

        {/* Live Attendance Summary Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
            <h3 className="font-primary text-lg">
              Monthly Summary — {month}
            </h3>
            <div className="flex items-center gap-3">
              {loading && <FaSpinner className="text-accent animate-spin text-sm" />}
              <span className="text-xs text-gray-400">{summary.length} employees</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Employee', 'Department', 'Present', 'Late', 'Absent', 'On Leave', 'Total Hrs', 'Overtime', 'Late Mins'].map(h => (
                    <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className="text-center py-12 text-gray-300">
                    <FaSpinner className="animate-spin text-2xl mx-auto mb-2 text-accent/40" />
                    <p>Loading report…</p>
                  </td></tr>
                ) : summary.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-12 text-gray-300">No attendance data for {month}.</td></tr>
                ) : summary.map((s, i) => (
                  <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{s.department}</td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{s.present}</td>
                    <td className="px-4 py-3 text-orange-500">{s.late}</td>
                    <td className="px-4 py-3 text-red-500">{s.absent}</td>
                    <td className="px-4 py-3 text-purple-500">{s.on_leave}</td>
                    <td className="px-4 py-3 text-accent font-medium">{s.total_hours.toFixed(1)}h</td>
                    <td className="px-4 py-3 text-teal-600">{s.overtime.toFixed(1)}h</td>
                    <td className="px-4 py-3 text-red-400 text-xs">{s.late_minutes}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
