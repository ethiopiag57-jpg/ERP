import React, { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCheckCircle, FaClock, FaUser, FaClipboardList } from 'react-icons/fa';

interface EmployeeOnboarding {
  id: number;
  employee: number;
  employee_name: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'delayed';
  buddy_assigned: number | null;
  buddy_name: string | null;
  start_date: string;
  expected_completion: string;
  actual_completion: string | null;
  notes: string;
  task_completions: TaskCompletion[];
  completion_percentage: number;
  created_at: string;
}

interface TaskCompletion {
  id: number;
  task: number;
  task_title: string;
  status: 'pending' | 'completed' | 'skipped';
  completed_by: number | null;
  completed_by_name: string | null;
  completed_at: string | null;
  notes: string;
}

export default function HREmployeeOnboarding() {
  const [onboardings, setOnboardings] = useState<EmployeeOnboarding[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'not_started' | 'in_progress' | 'completed' | 'delayed'>('all');
  const [selectedOnboarding, setSelectedOnboarding] = useState<EmployeeOnboarding | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    employee: '',
    buddy_assigned: '',
    start_date: '',
    expected_completion: '',
    notes: '',
  });

  useEffect(() => {
    loadOnboardings();
  }, []);

  const loadOnboardings = () => {
    setLoading(true);
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/onboarding/employee-onboarding/`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
    })
      .then(r => r.json())
      .then(data => setOnboardings(Array.isArray(data) ? data : data.results ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const saveOnboarding = async () => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/onboarding/employee-onboarding/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
          },
          body: JSON.stringify(form),
        }
      );
      
      if (res.ok) {
        loadOnboardings();
        setShowModal(false);
        setForm({
          employee: '', buddy_assigned: '', start_date: '',
          expected_completion: '', notes: '',
        });
      }
    } catch (error) {
      console.error('Error saving onboarding:', error);
    }
  };

  const updateTaskCompletion = async (taskCompletionId: number, status: 'pending' | 'completed' | 'skipped') => {
    try {
      await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/onboarding/task-completions/${taskCompletionId}/`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      loadOnboardings();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'in_progress':
        return 'bg-blue-100 text-blue-700';
      case 'delayed':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-yellow-100 text-yellow-700';
    }
  };

  const filteredOnboardings = onboardings.filter(ob => {
    const matchSearch = ob.employee_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || ob.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-3 mb-2">
            <FaUser className="text-accent" />
            Employee Onboarding
          </h1>
          <p className="text-slate-600">Manage new employee onboarding process and task tracking</p>
        </div>

        {/* Controls */}
        <div className="flex justify-between items-center mb-6 gap-4">
          <div className="flex gap-4 flex-1">
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="all">All Status</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="delayed">Delayed</option>
            </select>
          </div>
          <button
            onClick={() => {
              setSelectedOnboarding(null);
              setForm({
                employee: '', buddy_assigned: '', start_date: '',
                expected_completion: '', notes: '',
              });
              setShowModal(true);
            }}
            className="flex items-center gap-2 bg-accent text-white px-6 py-2 rounded-lg hover:bg-accent/90 transition"
          >
            <FaPlus /> New Onboarding
          </button>
        </div>

        {/* Onboarding List */}
        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="space-y-4">
            {filteredOnboardings.map((onboarding) => (
              <div
                key={onboarding.id}
                className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer"
                onClick={() => setSelectedOnboarding(onboarding)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-900">{onboarding.employee_name}</h3>
                    <p className="text-sm text-slate-600">
                      Hire Date: {onboarding.start_date} • Expected Completion: {onboarding.expected_completion}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-accent mb-2">{onboarding.completion_percentage}%</div>
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(onboarding.status)}`}>
                      {onboarding.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-200 rounded-full h-2 mb-4 overflow-hidden">
                  <div
                    className="bg-accent h-full transition-all"
                    style={{ width: `${onboarding.completion_percentage}%` }}
                  ></div>
                </div>

                {/* Quick Info */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="p-3 bg-slate-50 rounded">
                    <p className="text-slate-600 text-xs mb-1">Total Tasks</p>
                    <p className="font-semibold text-slate-900">{onboarding.task_completions.length}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded">
                    <p className="text-slate-600 text-xs mb-1">Completed</p>
                    <p className="font-semibold text-green-700">
                      {onboarding.task_completions.filter(t => t.status === 'completed').length}
                    </p>
                  </div>
                  <div className="p-3 bg-yellow-50 rounded">
                    <p className="text-slate-600 text-xs mb-1">Pending</p>
                    <p className="font-semibold text-yellow-700">
                      {onboarding.task_completions.filter(t => t.status === 'pending').length}
                    </p>
                  </div>
                  {onboarding.buddy_name && (
                    <div className="p-3 bg-blue-50 rounded">
                      <p className="text-slate-600 text-xs mb-1">Buddy</p>
                      <p className="font-semibold text-blue-700">{onboarding.buddy_name}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedOnboarding && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 my-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{selectedOnboarding.employee_name}</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Progress: {selectedOnboarding.completion_percentage}%
                </p>
              </div>
              <button
                onClick={() => setSelectedOnboarding(null)}
                className="text-slate-500 hover:text-slate-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Tasks */}
            <div className="mb-6">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <FaClipboardList /> Onboarding Tasks
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {selectedOnboarding.task_completions.map((task) => (
                  <div
                    key={task.id}
                    className="p-4 border border-slate-200 rounded-lg flex justify-between items-start"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{task.task_title}</p>
                      {task.notes && (
                        <p className="text-sm text-slate-600 mt-1">{task.notes}</p>
                      )}
                      {task.completed_by_name && (
                        <p className="text-xs text-slate-500 mt-1">
                          Completed by {task.completed_by_name} on {task.completed_at}
                        </p>
                      )}
                    </div>
                    <select
                      value={task.status}
                      onChange={(e) => updateTaskCompletion(task.id, e.target.value as any)}
                      className={`px-3 py-1 rounded text-sm font-medium border-0 focus:outline-none focus:ring-2 focus:ring-accent ${
                        task.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : task.status === 'skipped'
                          ? 'bg-gray-100 text-gray-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="skipped">Skipped</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* General Info */}
            <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-slate-50 rounded-lg">
              <div>
                <p className="text-xs text-slate-600 mb-1">Status</p>
                <p className="font-semibold text-slate-900">
                  {selectedOnboarding.status.replace('_', ' ').toUpperCase()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 mb-1">Expected Completion</p>
                <p className="font-semibold text-slate-900">{selectedOnboarding.expected_completion}</p>
              </div>
              {selectedOnboarding.buddy_name && (
                <div>
                  <p className="text-xs text-slate-600 mb-1">Buddy Assigned</p>
                  <p className="font-semibold text-slate-900">{selectedOnboarding.buddy_name}</p>
                </div>
              )}
              {selectedOnboarding.actual_completion && (
                <div>
                  <p className="text-xs text-slate-600 mb-1">Actual Completion</p>
                  <p className="font-semibold text-slate-900">{selectedOnboarding.actual_completion}</p>
                </div>
              )}
            </div>

            {selectedOnboarding.notes && (
              <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
                <p className="text-xs font-semibold text-blue-700 mb-2">Notes</p>
                <p className="text-sm text-blue-900">{selectedOnboarding.notes}</p>
              </div>
            )}

            <button
              onClick={() => setSelectedOnboarding(null)}
              className="w-full px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold mb-6">Start New Onboarding</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Employee ID</label>
                <input
                  type="text"
                  value={form.employee}
                  onChange={(e) => setForm({ ...form, employee: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Buddy (Optional)</label>
                <input
                  type="text"
                  value={form.buddy_assigned}
                  onChange={(e) => setForm({ ...form, buddy_assigned: e.target.value })}
                  placeholder="Employee ID"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expected Completion</label>
                <input
                  type="date"
                  value={form.expected_completion}
                  onChange={(e) => setForm({ ...form, expected_completion: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={saveOnboarding}
                className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition"
              >
                Start Onboarding
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
