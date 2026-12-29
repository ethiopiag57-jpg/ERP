/**
 * Admin Activity Audit Log
 * Track and display all administrative actions for security and compliance
 */
import { useState } from 'react';
import { 
  FaFilter, FaDownload, FaSearch, FaUser, FaCog, FaShieldAlt,
  FaUsers, FaDoorOpen, FaUtensils, FaClock, FaExclamationTriangle
} from 'react-icons/fa';

interface AuditEntry {
  id: string;
  timestamp: string;
  user: string;
  userRole: string;
  action: string;
  category: 'settings' | 'users' | 'hr' | 'restaurant' | 'frontoffice' | 'security' | 'system';
  details: string;
  ipAddress: string;
  severity: 'info' | 'warning' | 'critical';
  changes?: {
    field: string;
    oldValue: string;
    newValue: string;
  }[];
}

export default function AdminAuditLog() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterUser, setFilterUser] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null);

  // Mock audit data - replace with API calls
  const auditLogs: AuditEntry[] = [
    {
      id: '1',
      timestamp: '2026-07-18 14:35:22',
      user: 'Admin User',
      userRole: 'admin',
      action: 'Updated HR Configuration',
      category: 'hr',
      details: 'Modified late time grace period from 10 to 15 minutes',
      ipAddress: '192.168.1.100',
      severity: 'info',
      changes: [
        { field: 'Late Time Grace Period', oldValue: '10 minutes', newValue: '15 minutes' },
        { field: 'Deduction Per Minute', oldValue: '3.00 ETB', newValue: '5.00 ETB' }
      ]
    },
    {
      id: '2',
      timestamp: '2026-07-18 13:20:15',
      user: 'Admin User',
      userRole: 'admin',
      action: 'Created New User Account',
      category: 'users',
      details: 'Created new user: john.doe@bloomaddis.com with role: receptionist',
      ipAddress: '192.168.1.100',
      severity: 'warning'
    },
    {
      id: '3',
      timestamp: '2026-07-18 11:45:30',
      user: 'System',
      userRole: 'system',
      action: 'Automated Backup Completed',
      category: 'system',
      details: 'Daily backup completed successfully (2.4 MB)',
      ipAddress: 'localhost',
      severity: 'info'
    },
    {
      id: '4',
      timestamp: '2026-07-18 10:15:08',
      user: 'Admin User',
      userRole: 'admin',
      action: 'Updated Security Settings',
      category: 'security',
      details: 'Enabled 2FA requirement for all admin users',
      ipAddress: '192.168.1.100',
      severity: 'critical',
      changes: [
        { field: '2FA Required', oldValue: 'false', newValue: 'true' },
        { field: 'Session Timeout', oldValue: '30 minutes', newValue: '60 minutes' }
      ]
    },
    {
      id: '5',
      timestamp: '2026-07-18 09:30:42',
      user: 'HR Manager',
      userRole: 'hr_manager',
      action: 'Viewed Employee Payroll',
      category: 'hr',
      details: 'Accessed payroll information for June 2026',
      ipAddress: '192.168.1.105',
      severity: 'info'
    },
    {
      id: '6',
      timestamp: '2026-07-17 16:50:12',
      user: 'Admin User',
      userRole: 'admin',
      action: 'Updated Restaurant Configuration',
      category: 'restaurant',
      details: 'Changed operating hours for dinner service',
      ipAddress: '192.168.1.100',
      severity: 'info',
      changes: [
        { field: 'Dinner Start Time', oldValue: '17:00', newValue: '18:00' },
        { field: 'Dinner End Time', oldValue: '21:00', newValue: '22:00' }
      ]
    },
    {
      id: '7',
      timestamp: '2026-07-17 15:20:55',
      user: 'Admin User',
      userRole: 'admin',
      action: 'Failed Login Attempt',
      category: 'security',
      details: 'Multiple failed login attempts detected',
      ipAddress: '203.0.113.42',
      severity: 'critical'
    },
    {
      id: '8',
      timestamp: '2026-07-17 14:10:33',
      user: 'Front Office Manager',
      userRole: 'front_office_manager',
      action: 'Updated Check-in Policy',
      category: 'frontoffice',
      details: 'Modified early check-in fee',
      ipAddress: '192.168.1.108',
      severity: 'warning',
      changes: [
        { field: 'Early Check-in Fee', oldValue: '400 ETB', newValue: '500 ETB' }
      ]
    },
  ];

  const categoryIcons: Record<string, any> = {
    settings: FaCog,
    users: FaUsers,
    hr: FaClock,
    restaurant: FaUtensils,
    frontoffice: FaDoorOpen,
    security: FaShieldAlt,
    system: FaCog
  };

  const severityColors: Record<string, string> = {
    info: 'bg-blue-100 text-blue-700',
    warning: 'bg-yellow-100 text-yellow-700',
    critical: 'bg-red-100 text-red-700'
  };

  // Filter logs
  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         log.details.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || log.category === filterCategory;
    const matchesSeverity = filterSeverity === 'all' || log.severity === filterSeverity;
    const matchesUser = filterUser === 'all' || log.user === filterUser;
    
    return matchesSearch && matchesCategory && matchesSeverity && matchesUser;
  });

  const uniqueUsers = Array.from(new Set(auditLogs.map(log => log.user)));

  const exportLogs = () => {
    const csvContent = [
      ['Timestamp', 'User', 'Role', 'Action', 'Category', 'Details', 'IP Address', 'Severity'],
      ...filteredLogs.map(log => [
        log.timestamp,
        log.user,
        log.userRole,
        log.action,
        log.category,
        log.details,
        log.ipAddress,
        log.severity
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Audit Log</h2>
          <p className="text-gray-400 text-sm">
            Track all administrative actions and system changes
          </p>
        </div>
        <button
          onClick={exportLogs}
          className="flex items-center gap-2 bg-accent text-white px-6 py-3 hover:bg-accent/90 transition-colors"
        >
          <FaDownload /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search logs..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 focus:outline-none focus:border-accent text-sm"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent text-sm"
            >
              <option value="all">All Categories</option>
              <option value="settings">Settings</option>
              <option value="users">Users</option>
              <option value="hr">HR</option>
              <option value="restaurant">Restaurant</option>
              <option value="frontoffice">Front Office</option>
              <option value="security">Security</option>
              <option value="system">System</option>
            </select>
          </div>

          {/* Severity Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              Severity
            </label>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent text-sm"
            >
              <option value="all">All Levels</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* User Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              User
            </label>
            <select
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent text-sm"
            >
              <option value="all">All Users</option>
              {uniqueUsers.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Range */}
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent text-sm"
            />
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4 text-sm text-gray-600">
        Showing {filteredLogs.length} of {auditLogs.length} log entries
      </div>

      {/* Audit Log Table */}
      <div className="bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400">Timestamp</th>
                <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400">User</th>
                <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400">Action</th>
                <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400">Category</th>
                <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400">Severity</th>
                <th className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const Icon = categoryIcons[log.category];
                return (
                  <tr 
                    key={log.id} 
                    onClick={() => setSelectedEntry(log)}
                    className="border-t border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{log.timestamp}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold shrink-0">
                          {log.user.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{log.user}</p>
                          <p className="text-xs text-gray-500">{log.userRole}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-900">{log.action}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Icon className="text-gray-400" />
                        <span className="capitalize text-gray-700">{log.category}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-tertiary uppercase tracking-[1px] px-2 py-1 ${severityColors[log.severity]}`}>
                        {log.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 max-w-md truncate">{log.details}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedEntry(null)}>
          <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100">
              <h3 className="font-primary text-2xl">Audit Log Details</h3>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1 font-tertiary uppercase tracking-[1px]">Timestamp</p>
                  <p className="text-sm font-medium text-gray-900">{selectedEntry.timestamp}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1 font-tertiary uppercase tracking-[1px]">Severity</p>
                  <span className={`text-xs font-tertiary uppercase tracking-[1px] px-2 py-1 ${severityColors[selectedEntry.severity]}`}>
                    {selectedEntry.severity}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1 font-tertiary uppercase tracking-[1px]">User</p>
                  <p className="text-sm font-medium text-gray-900">{selectedEntry.user}</p>
                  <p className="text-xs text-gray-500">{selectedEntry.userRole}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1 font-tertiary uppercase tracking-[1px]">IP Address</p>
                  <p className="text-sm font-medium text-gray-900">{selectedEntry.ipAddress}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs text-gray-500 mb-1 font-tertiary uppercase tracking-[1px]">Action</p>
                  <p className="text-sm font-medium text-gray-900">{selectedEntry.action}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs text-gray-500 mb-1 font-tertiary uppercase tracking-[1px]">Details</p>
                  <p className="text-sm text-gray-700">{selectedEntry.details}</p>
                </div>
              </div>

              {selectedEntry.changes && selectedEntry.changes.length > 0 && (
                <div className="border-t border-gray-100 pt-4">
                  <p className="text-xs text-gray-500 mb-3 font-tertiary uppercase tracking-[1px]">Changes Made</p>
                  <div className="space-y-3">
                    {selectedEntry.changes.map((change, idx) => (
                      <div key={idx} className="bg-gray-50 p-4 rounded">
                        <p className="text-sm font-medium text-gray-900 mb-2">{change.field}</p>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Old Value</p>
                            <p className="text-red-600 font-mono">{change.oldValue}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">New Value</p>
                            <p className="text-green-600 font-mono">{change.newValue}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedEntry(null)}
                className="px-6 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
