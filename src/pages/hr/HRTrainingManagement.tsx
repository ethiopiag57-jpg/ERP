import React, { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaGraduationCap, FaCertificate } from 'react-icons/fa';

interface TrainingProgram {
  id: number;
  title: string;
  description: string;
  provider: string;
  duration_hours: number;
  certificate_required: boolean;
  cost: number;
  status: 'active' | 'inactive' | 'archived';
  departments_list: string[];
  created_at: string;
  updated_at: string;
}

interface EmployeeTraining {
  id: number;
  employee: number;
  employee_name: string;
  program: number;
  program_title: string;
  start_date: string;
  end_date: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  score: number | null;
  certificate_url: string;
  notes: string;
  created_at: string;
}

export default function HRTrainingManagement() {
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [trainings, setTrainings] = useState<EmployeeTraining[]>([]);
  const [activeTab, setActiveTab] = useState<'programs' | 'employee-trainings'>('programs');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'archived'>('all');

  // Modal states
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState<TrainingProgram | null>(null);
  const [editingTraining, setEditingTraining] = useState<EmployeeTraining | null>(null);

  // Form data
  const [programForm, setProgramForm] = useState({
    title: '',
    description: '',
    provider: '',
    duration_hours: 8,
    certificate_required: true,
    cost: 0,
    status: 'active' as 'active' | 'inactive' | 'archived',
  });

  const [trainingForm, setTrainingForm] = useState({
    employee: '',
    program: '',
    start_date: '',
    end_date: '',
    status: 'pending' as const,
    score: '',
    certificate_url: '',
    notes: '',
  });

  // Load data
  useEffect(() => {
    loadPrograms();
    loadTrainings();
  }, []);

  const loadPrograms = () => {
    setLoading(true);
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/training/programs/`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
    })
      .then(r => r.json())
      .then(data => setPrograms(Array.isArray(data) ? data : data.results ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const loadTrainings = () => {
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/training/employee-training/`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
    })
      .then(r => r.json())
      .then(data => setTrainings(Array.isArray(data) ? data : data.results ?? []))
      .catch(console.error);
  };

  const saveProgram = async () => {
    const url = editingProgram
      ? `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/training/programs/${editingProgram.id}/`
      : `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/training/programs/`;
    
    const method = editingProgram ? 'PATCH' : 'POST';
    
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
        },
        body: JSON.stringify(programForm),
      });
      
      if (res.ok) {
        loadPrograms();
        setShowProgramModal(false);
        setProgramForm({
          title: '', description: '', provider: '', duration_hours: 8,
          certificate_required: true, cost: 0, status: 'active',
        });
        setEditingProgram(null);
      }
    } catch (error) {
      console.error('Error saving program:', error);
    }
  };

  const deleteProgram = async (id: number) => {
    if (!confirm('Delete this training program?')) return;
    try {
      await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/training/programs/${id}/`,
        {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
        }
      );
      loadPrograms();
    } catch (error) {
      console.error('Error deleting program:', error);
    }
  };

  const filteredPrograms = programs.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) ||
                       p.provider.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-3 mb-2">
            <FaGraduationCap className="text-accent" />
            Training Management
          </h1>
          <p className="text-slate-600">Manage training programs and track employee development</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('programs')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'programs'
                ? 'border-b-2 border-accent text-accent'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Training Programs
          </button>
          <button
            onClick={() => setActiveTab('employee-trainings')}
            className={`px-6 py-3 font-medium transition ${
              activeTab === 'employee-trainings'
                ? 'border-b-2 border-accent text-accent'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Employee Trainings
          </button>
        </div>

        {/* Programs Tab */}
        {activeTab === 'programs' && (
          <div>
            {/* Controls */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex gap-4 flex-1">
                <input
                  type="text"
                  placeholder="Search programs..."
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
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setEditingProgram(null);
                  setProgramForm({
                    title: '', description: '', provider: '', duration_hours: 8,
                    certificate_required: true, cost: 0, status: 'active',
                  });
                  setShowProgramModal(true);
                }}
                className="flex items-center gap-2 bg-accent text-white px-6 py-2 rounded-lg hover:bg-accent/90 transition"
              >
                <FaPlus /> Add Program
              </button>
            </div>

            {/* Programs Grid */}
            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPrograms.map((program) => (
                  <div key={program.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-lg font-semibold text-slate-900 flex-1">{program.title}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        program.status === 'active' ? 'bg-green-100 text-green-700' :
                        program.status === 'inactive' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {program.status}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 mb-3">{program.description}</p>

                    <div className="space-y-2 text-sm mb-4">
                      <p><span className="font-medium text-slate-700">Provider:</span> {program.provider}</p>
                      <p><span className="font-medium text-slate-700">Duration:</span> {program.duration_hours} hours</p>
                      <p><span className="font-medium text-slate-700">Cost:</span> ETB {program.cost.toLocaleString()}</p>
                      <p className="flex items-center gap-2">
                        <span className="font-medium text-slate-700">Certificate:</span>
                        {program.certificate_required ? (
                          <FaCheck className="text-green-600" />
                        ) : (
                          <FaTimes className="text-red-600" />
                        )}
                      </p>
                    </div>

                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => {
                          setEditingProgram(program);
                          setProgramForm({
                            title: program.title,
                            description: program.description,
                            provider: program.provider,
                            duration_hours: program.duration_hours,
                            certificate_required: program.certificate_required,
                            cost: program.cost,
                            status: program.status,
                          });
                          setShowProgramModal(true);
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                        title="Edit"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => deleteProgram(program.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                        title="Delete"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Employee Trainings Tab */}
        {activeTab === 'employee-trainings' && (
          <div>
            <div className="overflow-x-auto bg-white rounded-lg shadow">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-slate-900">Employee</th>
                    <th className="px-6 py-4 text-left font-semibold text-slate-900">Program</th>
                    <th className="px-6 py-4 text-left font-semibold text-slate-900">Status</th>
                    <th className="px-6 py-4 text-left font-semibold text-slate-900">Dates</th>
                    <th className="px-6 py-4 text-left font-semibold text-slate-900">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {trainings.map((training) => (
                    <tr key={training.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">{training.employee_name}</td>
                      <td className="px-6 py-4">{training.program_title}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          training.status === 'completed' ? 'bg-green-100 text-green-700' :
                          training.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                          training.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {training.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        {training.start_date} {training.end_date && `to ${training.end_date}`}
                      </td>
                      <td className="px-6 py-4">
                        {training.score ? (
                          <span className="flex items-center gap-1">
                            <FaCertificate className="text-accent" />
                            {training.score}%
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Program Modal */}
      {showProgramModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4">
            <h2 className="text-2xl font-bold mb-6">
              {editingProgram ? 'Edit' : 'Add'} Training Program
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Program Title</label>
                <input
                  type="text"
                  value={programForm.title}
                  onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={programForm.description}
                  onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Provider</label>
                  <input
                    type="text"
                    value={programForm.provider}
                    onChange={(e) => setProgramForm({ ...programForm, provider: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Duration (hours)</label>
                  <input
                    type="number"
                    value={programForm.duration_hours}
                    onChange={(e) => setProgramForm({ ...programForm, duration_hours: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cost (ETB)</label>
                  <input
                    type="number"
                    value={programForm.cost}
                    onChange={(e) => setProgramForm({ ...programForm, cost: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={programForm.status}
                    onChange={(e) => setProgramForm({ ...programForm, status: e.target.value as any })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={programForm.certificate_required}
                  onChange={(e) => setProgramForm({ ...programForm, certificate_required: e.target.checked })}
                />
                <span className="text-sm font-medium text-slate-700">Certificate Required</span>
              </label>
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowProgramModal(false)}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={saveProgram}
                className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition"
              >
                Save Program
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
