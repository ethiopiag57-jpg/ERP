import { useState, useEffect } from 'react';
import {
  FaTimes, FaUser, FaIdCard, FaDollarSign, FaFingerprint, FaFileAlt, FaEdit,
  FaCalendarAlt, FaClock, FaChartLine, FaHistory, FaMapMarkerAlt, FaPhone,
  FaEnvelope, FaBirthdayCake, FaFlag, FaHeart, FaPassport, FaTint, FaWheelchair,
  FaBriefcase, FaUserTie, FaBuilding, FaCalendarCheck, FaFileContract, FaGlobe,
  FaMoneyBillWave, FaUniversity, FaCreditCard, FaPercent, FaPiggyBank, FaChartBar,
  FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaCoffee, FaSignInAlt, FaSignOutAlt,
  FaArrowUp, FaArrowDown, FaMedal, FaCertificate, FaTrophy, FaStar, FaPrint, FaDownload,
  FaBan, FaToggleOn, FaToggleOff, FaEllipsisV, FaTrash, FaUserSlash, FaUserCheck,
  FaPaperPlane, FaKey, FaCamera, FaSearchPlus, FaFilePdf, FaFileImage
} from 'react-icons/fa';
import type { Employee, EmployeeDocument } from '../types/hr';

interface EmployeeQuickViewProps {
  employee: Employee | null;
  onClose: () => void;
  onEdit: () => void;
  onDocs: () => void;
  onToggleStatus?: (employee: Employee) => void;
  onDelete?: (employee: Employee) => void;
  onPrintIdCard?: (employee: Employee) => void;
  onExportData?: (employee: Employee) => void;
  onSendMessage?: (employee: Employee) => void;
  onResetPassword?: (employee: Employee) => void;
  onUpdatePhoto?: (employee: Employee) => void;
}

type Tab = 'overview' | 'personal' | 'employment' | 'payroll' | 'performance' | 'documents';

export default function EmployeeQuickView({ 
  employee, 
  onClose, 
  onEdit, 
  onDocs,
  onToggleStatus,
  onDelete,
  onPrintIdCard,
  onExportData,
  onSendMessage,
  onResetPassword,
  onUpdatePhoto
}: EmployeeQuickViewProps) {
    const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [showPhotoPreview, setShowPhotoPreview] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<EmployeeDocument | null>(null);

  if (!employee) return null;

  // Calculate employee tenure
  const hireDate = new Date(employee.hireDate);
  const now = new Date();
  const tenureMonths = Math.floor((now.getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
  const tenureYears = Math.floor(tenureMonths / 12);
  const remainingMonths = tenureMonths % 12;
  const tenureText = tenureYears > 0 
    ? `${tenureYears}y ${remainingMonths}m` 
    : `${remainingMonths} months`;

  // Mock statistics (in production, fetch from API)
  const stats = {
    attendance: { present: 45, absent: 2, late: 3, leaves: 5 },
    performance: { rating: 4.5, completedTasks: 127, pendingTasks: 8 },
    documents: { total: employee.documents?.length || 0, verified: 3, pending: 1 }
  };

  // Mock recent activity
  const recentActivity = [
    { id: 1, type: 'attendance', icon: FaSignInAlt, color: 'text-green-600', text: 'Checked in at 08:02 AM', time: 'Today' },
    { id: 2, type: 'leave', icon: FaCalendarAlt, color: 'text-blue-600', text: 'Leave request approved', time: '2 days ago' },
    { id: 3, type: 'document', icon: FaFileAlt, color: 'text-purple-600', text: 'Uploaded certificate', time: '1 week ago' },
    { id: 4, type: 'promotion', icon: FaTrophy, color: 'text-amber-600', text: 'Promoted to current position', time: '2 months ago' },
  ];

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: FaChartLine },
    { id: 'personal', label: 'Personal', icon: FaUser },
    { id: 'employment', label: 'Employment', icon: FaBriefcase },
    { id: 'payroll', label: 'Payroll', icon: FaDollarSign },
    { id: 'performance', label: 'Performance', icon: FaMedal },
    { id: 'documents', label: 'Documents', icon: FaFileAlt },
  ];

  const statusColors = {
    active: 'bg-green-500',
    inactive: 'bg-gray-500',
    on_leave: 'bg-yellow-500',
    terminated: 'bg-red-500',
    probation: 'bg-blue-500',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header with photo and quick stats */}
        <div className="bg-gradient-to-br from-accent via-amber-600 to-amber-700 px-8 py-6 text-white relative overflow-hidden">
          {/* Decorative background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-32 translate-x-32" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-white rounded-full translate-y-48 -translate-x-48" />
          </div>

          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all hover:rotate-90 duration-300 z-10"
          >
            <FaTimes />
          </button>

          <div className="relative z-10">
            <div className="flex items-start gap-6 mb-6">
              {/* Photo */}
              <div className="shrink-0">
                <button 
                  onClick={() => setShowPhotoPreview(true)}
                  className="w-28 h-28 rounded-2xl bg-white/20 overflow-hidden ring-4 ring-white/30 shadow-xl hover:ring-white/50 transition-all hover:scale-105 cursor-pointer group relative"
                  title="Click to preview"
                >
                  {(employee.photoUrl || employee.photo) ? (
                    <img src={employee.photoUrl || employee.photo || undefined} alt={employee.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl font-bold bg-gradient-to-br from-white/30 to-white/10">
                      {employee.name.charAt(0)}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                    <FaSearchPlus className="text-white text-2xl" />
                  </div>
                </button>
                <div className="mt-2 text-center">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${statusColors[employee.status]} text-white shadow-lg`}>
                    {employee.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <h2 className="font-primary text-3xl mb-1 truncate">{employee.name}</h2>
                <p className="text-white/90 text-lg mb-3">{employee.positionTitle}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-lg backdrop-blur-sm">
                    <FaIdCard />
                    <span>{employee.employeeId}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-lg backdrop-blur-sm">
                    <FaBuilding />
                    <span>{employee.departmentName}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-lg backdrop-blur-sm">
                    <FaCalendarCheck />
                    <span>{tenureText} tenure</span>
                  </div>
                </div>
              </div>

              {/* Quick Stats Cards */}
              <div className="hidden lg:flex gap-3">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center min-w-[80px]">
                  <div className="text-2xl font-bold">{stats.attendance.present}</div>
                  <div className="text-xs text-white/80">Days Present</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center min-w-[80px]">
                  <div className="text-2xl font-bold flex items-center justify-center gap-1">
                    {stats.performance.rating} <FaStar className="text-yellow-300 text-sm" />
                  </div>
                  <div className="text-xs text-white/80">Rating</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center min-w-[80px]">
                  <div className="text-2xl font-bold">{stats.documents.total}</div>
                  <div className="text-xs text-white/80">Documents</div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/30">
              {tabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
                      isActive 
                        ? 'bg-white text-accent shadow-lg scale-105' 
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    <Icon className="text-sm" />
                    <span className="text-sm font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                {/* Contact Card */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <h3 className="font-primary text-lg mb-4 flex items-center gap-2 text-gray-800">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <FaEnvelope className="text-blue-600" />
                    </div>
                    <span>Contact</span>
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2">
                      <FaEnvelope className="text-gray-400 mt-1" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">Email</p>
                        <p className="font-medium text-gray-900 truncate">{employee.email}</p>
                      </div>
                    </div>
                    {employee.phone && (
                      <div className="flex items-start gap-2">
                        <FaPhone className="text-gray-400 mt-1" />
                        <div className="flex-1">
                          <p className="text-xs text-gray-500">Phone</p>
                          <p className="font-medium text-gray-900">{employee.phone}</p>
                        </div>
                      </div>
                    )}
                    {employee.address && (
                      <div className="flex items-start gap-2">
                        <FaMapMarkerAlt className="text-gray-400 mt-1" />
                        <div className="flex-1">
                          <p className="text-xs text-gray-500">Address</p>
                          <p className="text-gray-700 text-xs leading-relaxed">{employee.address}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Employment Summary */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <h3 className="font-primary text-lg mb-4 flex items-center gap-2 text-gray-800">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <FaBriefcase className="text-emerald-600" />
                    </div>
                    <span>Employment</span>
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">Hire Date</p>
                      <p className="font-medium text-gray-900">{new Date(employee.hireDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Contract Type</p>
                      <p className="font-medium text-gray-900 capitalize">{employee.contractType?.replace('_', ' ') || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Role</p>
                      <p className="font-medium text-gray-900 capitalize">{employee.role?.replace('_', ' ')}</p>
                    </div>
                  </div>
                </div>

                {/* Payroll Summary */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <h3 className="font-primary text-lg mb-4 flex items-center gap-2 text-gray-800">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                      <FaDollarSign className="text-amber-600" />
                    </div>
                    <span>Compensation</span>
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">Basic Salary</p>
                      <p className="font-primary text-2xl text-amber-600">{employee.basicSalary?.toLocaleString()} ETB</p>
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">Total Package</p>
                      <p className="font-bold text-lg text-gray-900">
                        {((employee.basicSalary || 0) + (employee.allowanceTransport || 0) + (employee.allowanceHousing || 0)).toLocaleString()} ETB
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity Timeline */}
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 flex items-center gap-2 text-gray-800">
                  <FaHistory className="text-purple-600" />
                  <span>Recent Activity</span>
                </h3>
                <div className="space-y-4">
                  {recentActivity.map((activity, idx) => {
                    const Icon = activity.icon;
                    return (
                      <div key={activity.id} className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center shrink-0 ${activity.color}`}>
                          <Icon />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{activity.text}</p>
                          <p className="text-xs text-gray-500">{activity.time}</p>
                        </div>
                        {idx < recentActivity.length - 1 && (
                          <div className="absolute left-[28px] top-[48px] w-0.5 h-12 bg-gray-200" style={{ marginTop: `${idx * 68}px` }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PERSONAL TAB */}
          {activeTab === 'personal' && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 text-gray-800">Personal Information</h3>
                <div className="space-y-4 text-sm">
                  <div className="flex items-center gap-3">
                    <FaUser className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Full Name</p>
                      <p className="font-medium">{employee.firstName} {employee.middleName} {employee.lastName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaBirthdayCake className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Date of Birth</p>
                      <p className="font-medium">{employee.dob || 'Not specified'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaFlag className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Nationality</p>
                      <p className="font-medium">{employee.nationality || 'Not specified'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaPassport className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">National ID</p>
                      <p className="font-medium">{employee.nationalId || 'Not specified'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaHeart className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Marital Status</p>
                      <p className="font-medium capitalize">{employee.maritalStatus || 'Not specified'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaTint className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Blood Type</p>
                      <p className="font-medium">{employee.bloodType || 'Not specified'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 text-gray-800">Emergency Contact</h3>
                <div className="space-y-4 text-sm">
                  {employee.emergencyContactName ? (
                    <>
                      <div className="flex items-center gap-3">
                        <FaUser className="text-red-400" />
                        <div>
                          <p className="text-xs text-gray-500">Name</p>
                          <p className="font-medium">{employee.emergencyContactName}</p>
                        </div>
                      </div>
                      {employee.emergencyContactPhone && (
                        <div className="flex items-center gap-3">
                          <FaPhone className="text-red-400" />
                          <div>
                            <p className="text-xs text-gray-500">Phone</p>
                            <p className="font-medium">{employee.emergencyContactPhone}</p>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-gray-400 text-center py-8">No emergency contact specified</p>
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-gray-100">
                  <h3 className="font-primary text-lg mb-4 text-gray-800">Biometric & Access</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                      <FaFingerprint className="text-purple-500" />
                      <div>
                        <p className="text-xs text-gray-500">Fingerprint ID</p>
                        <p className="font-medium">{employee.fingerprintId || <span className="text-gray-400">Not registered</span>}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <FaIdCard className="text-blue-500" />
                      <div>
                        <p className="text-xs text-gray-500">RFID Card</p>
                        <p className="font-medium">{employee.rfidCard || <span className="text-gray-400">Not assigned</span>}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* EMPLOYMENT TAB */}
          {activeTab === 'employment' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 text-gray-800">Employment Details</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Employee ID</p>
                      <p className="font-medium text-gray-900">{employee.employeeId}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Department</p>
                      <p className="font-medium text-gray-900">{employee.departmentName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Position</p>
                      <p className="font-medium text-gray-900">{employee.positionTitle}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Role</p>
                      <p className="font-medium text-gray-900 capitalize">{employee.role?.replace('_', ' ')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Supervisor</p>
                      <p className="font-medium text-gray-900">{employee.supervisorName || 'None'}</p>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Hire Date</p>
                      <p className="font-medium text-gray-900">{new Date(employee.hireDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Tenure</p>
                      <p className="font-medium text-gray-900">{tenureText}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Contract Type</p>
                      <p className="font-medium text-gray-900 capitalize">{employee.contractType?.replace('_', ' ') || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Employment Type</p>
                      <p className="font-medium text-gray-900 capitalize">{employee.employmentType?.replace('_', ' ') || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Work Location</p>
                      <p className="font-medium text-gray-900">{employee.workLocation || 'Head Office'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 text-gray-800">Important Dates</h3>
                <div className="grid md:grid-cols-3 gap-4">
                  {employee.probationEndDate && (
                    <div className="bg-blue-50 rounded-lg p-4">
                      <p className="text-xs text-blue-600 mb-1">Probation End</p>
                      <p className="font-medium text-gray-900">{new Date(employee.probationEndDate).toLocaleDateString()}</p>
                    </div>
                  )}
                  {employee.confirmationDate && (
                    <div className="bg-green-50 rounded-lg p-4">
                      <p className="text-xs text-green-600 mb-1">Confirmation Date</p>
                      <p className="font-medium text-gray-900">{new Date(employee.confirmationDate).toLocaleDateString()}</p>
                    </div>
                  )}
                  {employee.terminationDate && (
                    <div className="bg-red-50 rounded-lg p-4">
                      <p className="text-xs text-red-600 mb-1">Termination Date</p>
                      <p className="font-medium text-gray-900">{new Date(employee.terminationDate).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PAYROLL TAB */}
          {activeTab === 'payroll' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 text-gray-800">Salary Breakdown</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg">
                    <div>
                      <p className="text-sm text-gray-600">Basic Salary</p>
                      <p className="font-primary text-2xl text-emerald-600">{employee.basicSalary?.toLocaleString()} ETB</p>
                    </div>
                    <FaMoneyBillWave className="text-3xl text-emerald-600" />
                  </div>
                  
                  {(employee.allowanceTransport || 0) > 0 && (
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600">Transport Allowance</p>
                        <p className="font-medium text-xl text-blue-600">{employee.allowanceTransport?.toLocaleString()} ETB</p>
                      </div>
                    </div>
                  )}
                  
                  {(employee.allowanceHousing || 0) > 0 && (
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600">Housing Allowance</p>
                        <p className="font-medium text-xl text-purple-600">{employee.allowanceHousing?.toLocaleString()} ETB</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="pt-4 border-t-2 border-gray-200">
                    <div className="flex items-center justify-between">
                      <p className="text-lg font-semibold text-gray-800">Total Monthly Package</p>
                      <p className="font-primary text-3xl text-accent">
                        {((employee.basicSalary || 0) + (employee.allowanceTransport || 0) + (employee.allowanceHousing || 0)).toLocaleString()} ETB
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="font-primary text-lg mb-4 text-gray-800">Bank Details</h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Payment Method</p>
                      <p className="font-medium capitalize">{employee.paymentMethod?.replace('_', ' ') || 'Not specified'}</p>
                    </div>
                    {employee.bankCode && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Bank</p>
                        <p className="font-medium">{employee.bankCode}</p>
                      </div>
                    )}
                    {employee.bankAccountNumber && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Account Number</p>
                        <p className="font-medium font-mono">{employee.bankAccountNumber}</p>
                      </div>
                    )}
                    {employee.bankBranchName && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Branch</p>
                        <p className="font-medium">{employee.bankBranchName}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="font-primary text-lg mb-4 text-gray-800">Tax & Benefits</h3>
                  <div className="space-y-3 text-sm">
                    {employee.taxIdTin && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Tax ID (TIN)</p>
                        <p className="font-medium font-mono">{employee.taxIdTin}</p>
                      </div>
                    )}
                    {employee.pensionNumber && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Pension Number</p>
                        <p className="font-medium font-mono">{employee.pensionNumber}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Income Tax Exempt</p>
                      <p className="font-medium">{employee.incomeTaxExempt ? 'Yes' : 'No'}</p>
                    </div>
                    {employee.payGradeLevel && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Pay Grade</p>
                        <p className="font-medium">{employee.payGradeLevel}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PERFORMANCE TAB */}
          {activeTab === 'performance' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 text-center">
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-green-100 flex items-center justify-center">
                    <FaCheckCircle className="text-3xl text-green-600" />
                  </div>
                  <p className="text-3xl font-bold text-gray-900">{stats.attendance.present}</p>
                  <p className="text-sm text-gray-600">Days Present</p>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 text-center">
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-yellow-100 flex items-center justify-center">
                    <FaClock className="text-3xl text-yellow-600" />
                  </div>
                  <p className="text-3xl font-bold text-gray-900">{stats.attendance.late}</p>
                  <p className="text-sm text-gray-600">Late Arrivals</p>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 text-center">
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-blue-100 flex items-center justify-center">
                    <FaCalendarAlt className="text-3xl text-blue-600" />
                  </div>
                  <p className="text-3xl font-bold text-gray-900">{stats.attendance.leaves}</p>
                  <p className="text-sm text-gray-600">Leaves Taken</p>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="font-primary text-lg mb-4 text-gray-800">Performance Rating</h3>
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-5xl font-bold text-accent">{stats.performance.rating}</div>
                  <div className="flex gap-1">
                    {[1,2,3,4,5].map(star => (
                      <FaStar 
                        key={star} 
                        className={`text-2xl ${star <= stats.performance.rating ? 'text-yellow-400' : 'text-gray-300'}`} 
                      />
                    ))}
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-sm text-gray-500">Overall Rating</p>
                    <p className="text-xs text-gray-400">Last updated 1 month ago</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Completed Tasks</p>
                    <p className="text-2xl font-bold text-green-600">{stats.performance.completedTasks}</p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Pending Tasks</p>
                    <p className="text-2xl font-bold text-orange-600">{stats.performance.pendingTasks}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-6 shadow-sm border border-amber-200">
                <h3 className="font-primary text-lg mb-4 text-gray-800 flex items-center gap-2">
                  <FaTrophy className="text-amber-600" />
                  <span>Achievements</span>
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 bg-white rounded-lg p-3">
                    <FaMedal className="text-2xl text-amber-500" />
                    <div>
                      <p className="font-medium text-gray-900">Employee of the Month</p>
                      <p className="text-xs text-gray-500">March 2024</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 bg-white rounded-lg p-3">
                    <FaCertificate className="text-2xl text-blue-500" />
                    <div>
                      <p className="font-medium text-gray-900">Perfect Attendance Award</p>
                      <p className="text-xs text-gray-500">Q1 2024</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DOCUMENTS TAB */}
          {activeTab === 'documents' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-primary text-lg text-gray-800">Uploaded Documents</h3>
                  <button 
                    onClick={onDocs}
                    className="text-sm text-accent hover:text-accent-hover font-medium"
                  >
                    Manage Documents ?
                  </button>
                </div>
                
                {employee.documents && employee.documents.length > 0 ? (
                  <div className="space-y-2">
                    {employee.documents.map(doc => {
                      const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.url);
                      const isPdf = /\.pdf$/i.test(doc.url);
                      const canPreview = isImage || isPdf;
                      const Icon = isImage ? FaFileImage : isPdf ? FaFilePdf : FaFileAlt;
                      
                      return (
                        <button
                          key={doc.id}
                          onClick={() => canPreview && setSelectedDocument(doc)}
                          className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all group cursor-pointer"
                          title={canPreview ? "Click to preview" : "Cannot preview this file type"}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className={`text-xl ${isImage ? 'text-blue-600' : isPdf ? 'text-red-600' : 'text-accent'}`} />
                            <div className="text-left">
                              <p className="font-medium text-gray-900 text-sm">{doc.name}</p>
                              <p className="text-xs text-gray-500">{doc.type} � Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                          {canPreview && (
                            <FaSearchPlus className="text-accent group-hover:text-accent-hover transition-colors" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FaFileAlt className="text-5xl text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No documents uploaded</p>
                    <button 
                      onClick={onDocs}
                      className="mt-3 text-accent hover:text-accent-hover text-sm font-medium"
                    >
                      Upload documents
                    </button>
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <div className="flex items-center gap-3">
                    <FaCheckCircle className="text-2xl text-green-600" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">{stats.documents.verified}</p>
                      <p className="text-sm text-gray-600">Verified</p>
                    </div>
                  </div>
                </div>
                <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                  <div className="flex items-center gap-3">
                    <FaExclamationTriangle className="text-2xl text-yellow-600" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">{stats.documents.pending}</p>
                      <p className="text-sm text-gray-600">Pending</p>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex items-center gap-3">
                    <FaFileAlt className="text-2xl text-blue-600" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">{stats.documents.total}</p>
                      <p className="text-sm text-gray-600">Total</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center justify-between flex-wrap gap-3">
            {/* Left Side - Close Button */}
            <button 
              onClick={onClose} 
              className="px-5 py-2.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors font-medium"
            >
              Close
            </button>

            {/* Right Side - Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Quick Actions Dropdown */}
              <div className="relative">
                <button 
                  onClick={() => setShowMoreActions(!showMoreActions)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium border border-gray-300"
                >
                  <FaEllipsisV className="text-xs" /> 
                  <span className="hidden sm:inline">Quick Actions</span>
                </button>
                
                {showMoreActions && (
                  <>
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowMoreActions(false)}
                    />
                    
                    {/* Dropdown Menu */}
                    <div className="absolute right-0 bottom-full mb-2 w-56 bg-white rounded-lg shadow-2xl border border-gray-200 py-2 z-50 max-h-96 overflow-y-auto">
                      {/* Update Photo */}
                      {onUpdatePhoto && (
                        <button
                          onClick={() => { onUpdatePhoto(employee); setShowMoreActions(false); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors"
                        >
                          <FaCamera className="text-blue-600" />
                          <span>Update Photo</span>
                        </button>
                      )}
                      
                      {/* Print ID Card */}
                      {onPrintIdCard && (
                        <button
                          onClick={() => { onPrintIdCard(employee); setShowMoreActions(false); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors"
                        >
                          <FaPrint className="text-purple-600" />
                          <span>Print ID Card</span>
                        </button>
                      )}
                      
                      {/* Export Data */}
                      {onExportData && (
                        <button
                          onClick={() => { onExportData(employee); setShowMoreActions(false); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors"
                        >
                          <FaDownload className="text-green-600" />
                          <span>Export Data</span>
                        </button>
                      )}
                      
                      {/* Send Message */}
                      {onSendMessage && (
                        <button
                          onClick={() => { onSendMessage(employee); setShowMoreActions(false); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors"
                        >
                          <FaPaperPlane className="text-blue-600" />
                          <span>Send Message</span>
                        </button>
                      )}
                      
                      {/* Reset Password */}
                      {onResetPassword && (
                        <button
                          onClick={() => { onResetPassword(employee); setShowMoreActions(false); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm text-gray-700 transition-colors"
                        >
                          <FaKey className="text-amber-600" />
                          <span>Reset Password</span>
                        </button>
                      )}
                      
                      <div className="border-t border-gray-200 my-2" />
                      
                      {/* Toggle Status */}
                      {onToggleStatus && (
                        <button
                          onClick={() => { onToggleStatus(employee); setShowMoreActions(false); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm transition-colors"
                        >
                          {employee.status === 'active' ? (
                            <>
                              <FaToggleOff className="text-orange-600" />
                              <span className="text-orange-700">Deactivate Employee</span>
                            </>
                          ) : (
                            <>
                              <FaToggleOn className="text-green-600" />
                              <span className="text-green-700">Activate Employee</span>
                            </>
                          )}
                        </button>
                      )}
                      
                      {/* Delete */}
                      {onDelete && (
                        <button
                          onClick={() => { if(window.confirm(`Are you sure you want to delete ${employee.name}?`)) { onDelete(employee); setShowMoreActions(false); } }}
                          className="w-full px-4 py-2.5 text-left hover:bg-red-50 flex items-center gap-3 text-sm text-red-700 transition-colors"
                        >
                          <FaTrash className="text-red-600" />
                          <span>Delete Employee</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Documents Button */}
              <button 
                onClick={onDocs} 
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-500 text-white hover:bg-blue-600 rounded-lg transition-all text-sm font-medium shadow-md hover:shadow-lg"
              >
                <FaFileAlt /> 
                <span className="hidden sm:inline">Documents</span>
              </button>

              {/* Edit Button - Primary Action */}
              <button 
                onClick={onEdit} 
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-accent to-amber-600 text-white hover:from-accent-hover hover:to-amber-700 rounded-lg transition-all text-sm font-medium shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <FaEdit /> 
                <span>Edit All</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Preview Modal */}
      {showPhotoPreview && (employee.photoUrl || employee.photo) && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={() => setShowPhotoPreview(false)}>
          <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" />
          <div className="relative max-w-4xl max-h-[90vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <button 
              onClick={() => setShowPhotoPreview(false)}
              className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all hover:rotate-90 duration-300 z-10"
            >
              <FaTimes className="text-white text-xl" />
            </button>
            <img 
              src={employee.photoUrl || employee.photo || ''} 
              alt={employee.name} 
              className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {selectedDocument && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={() => setSelectedDocument(null)}>
          <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" />
          <div className="relative max-w-6xl max-h-[95vh] w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            {/* Preview Header */}
            <div className="bg-gradient-to-r from-accent to-amber-600 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                {/\.(jpg|jpeg|png|gif|webp)$/i.test(selectedDocument.url) ? (
                  <FaFileImage className="text-2xl" />
                ) : /\.pdf$/i.test(selectedDocument.url) ? (
                  <FaFilePdf className="text-2xl" />
                ) : (
                  <FaFileAlt className="text-2xl" />
                )}
                <div>
                  <h3 className="font-semibold">{selectedDocument.name}</h3>
                  <p className="text-sm text-white/80">{selectedDocument.type} � {new Date(selectedDocument.uploadedAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={selectedDocument.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors text-sm flex items-center gap-2"
                >
                  <FaDownload /> Download
                </a>
                <button 
                  onClick={() => setSelectedDocument(null)}
                  className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all hover:rotate-90 duration-300"
                >
                  <FaTimes />
                </button>
              </div>
            </div>

            {/* Preview Content */}
            <div className="flex-1 overflow-auto bg-gray-100 flex items-center justify-center p-4">
              {/\.(jpg|jpeg|png|gif|webp)$/i.test(selectedDocument.url) ? (
                <img 
                  src={selectedDocument.url} 
                  alt={selectedDocument.name} 
                  className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
                />
              ) : /\.pdf$/i.test(selectedDocument.url) ? (
                <iframe 
                  src={selectedDocument.url} 
                  className="w-full h-full rounded-lg shadow-lg bg-white"
                  title={selectedDocument.name}
                />
              ) : (
                <div className="text-center py-12">
                  <FaFileAlt className="text-6xl text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">Preview not available for this file type</p>
                  <a
                    href={selectedDocument.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors"
                  >
                    <FaDownload /> Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
