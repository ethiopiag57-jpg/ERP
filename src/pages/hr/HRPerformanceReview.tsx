import React, { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaStar, FaPaperPlane } from 'react-icons/fa';

interface PerformanceReview {
  id: number;
  employee: number;
  employee_name: string;
  reviewer: number | null;
  reviewer_name: string | null;
  review_period_from: string;
  review_period_to: string;
  performance_rating: 'poor' | 'below_avg' | 'average' | 'good' | 'excellent';
  communication_rating: 'poor' | 'below_avg' | 'average' | 'good' | 'excellent';
  teamwork_rating: 'poor' | 'below_avg' | 'average' | 'good' | 'excellent';
  attendance_rating: 'poor' | 'below_avg' | 'average' | 'good' | 'excellent';
  technical_skills_rating: 'poor' | 'below_avg' | 'average' | 'good' | 'excellent';
  strengths: string;
  improvements: string;
  goals_next_period: string;
  overall_comment: string;
  is_submitted: boolean;
  submitted_at: string | null;
  created_at: string;
}

const RATING_OPTIONS = [
  { value: 'poor', label: 'Poor (1)', color: 'text-red-600' },
  { value: 'below_avg', label: 'Below Average (2)', color: 'text-orange-600' },
  { value: 'average', label: 'Average (3)', color: 'text-yellow-600' },
  { value: 'good', label: 'Good (4)', color: 'text-blue-600' },
  { value: 'excellent', label: 'Excellent (5)', color: 'text-green-600' },
];

export default function HRPerformanceReview() {
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterSubmitted, setFilterSubmitted] = useState<'all' | 'submitted' | 'pending'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingReview, setEditingReview] = useState<PerformanceReview | null>(null);

  const [form, setForm] = useState({
    employee: '',
    review_period_from: '',
    review_period_to: '',
    performance_rating: 'average' as 'poor' | 'below_avg' | 'average' | 'good' | 'excellent',
    communication_rating: 'average' as 'poor' | 'below_avg' | 'average' | 'good' | 'excellent',
    teamwork_rating: 'average' as 'poor' | 'below_avg' | 'average' | 'good' | 'excellent',
    attendance_rating: 'average' as 'poor' | 'below_avg' | 'average' | 'good' | 'excellent',
    technical_skills_rating: 'average' as 'poor' | 'below_avg' | 'average' | 'good' | 'excellent',
    strengths: '',
    improvements: '',
    goals_next_period: '',
    overall_comment: '',
  });

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = () => {
    setLoading(true);
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/performance/reviews/`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
    })
      .then(r => r.json())
      .then(data => setReviews(Array.isArray(data) ? data : data.results ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const saveReview = async () => {
    const url = editingReview
      ? `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/performance/reviews/${editingReview.id}/`
      : `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/performance/reviews/`;
    
    const method = editingReview ? 'PATCH' : 'POST';
    
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}`,
        },
        body: JSON.stringify(form),
      });
      
      if (res.ok) {
        loadReviews();
        setShowModal(false);
        setForm({
          employee: '', review_period_from: '', review_period_to: '',
          performance_rating: 'average', communication_rating: 'average',
          teamwork_rating: 'average', attendance_rating: 'average',
          technical_skills_rating: 'average',
          strengths: '', improvements: '', goals_next_period: '', overall_comment: '',
        });
        setEditingReview(null);
      }
    } catch (error) {
      console.error('Error saving review:', error);
    }
  };

  const submitReview = async (reviewId: number) => {
    if (!confirm('Submit this review for approval?')) return;
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/performance/reviews/${reviewId}/submit/`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
        }
      );
      if (res.ok) loadReviews();
    } catch (error) {
      console.error('Error submitting review:', error);
    }
  };

  const deleteReview = async (id: number) => {
    if (!confirm('Delete this review?')) return;
    try {
      await fetch(
        `${import.meta.env.VITE_API_BASE_URL ?? '/api/v1'}/hr/performance/reviews/${id}/`,
        {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('abh_access_token') ?? ''}` }
        }
      );
      loadReviews();
    } catch (error) {
      console.error('Error deleting review:', error);
    }
  };

  const getRatingLabel = (value: string) => {
    return RATING_OPTIONS.find(r => r.value === value)?.label || value;
  };

  const getRatingColor = (value: string) => {
    return RATING_OPTIONS.find(r => r.value === value)?.color || '';
  };

  const filteredReviews = reviews.filter(r => {
    const matchSearch = r.employee_name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filterSubmitted === 'all' ||
                       (filterSubmitted === 'submitted' && r.is_submitted) ||
                       (filterSubmitted === 'pending' && !r.is_submitted);
    return matchSearch && matchFilter;
  });

  const calculateAverageRating = (review: PerformanceReview) => {
    const ratings = [
      review.performance_rating,
      review.communication_rating,
      review.teamwork_rating,
      review.attendance_rating,
      review.technical_skills_rating,
    ];
    const ratingValues = ratings.map(r => {
      const opt = RATING_OPTIONS.find(ro => ro.value === r);
      return parseInt(opt?.label.match(/\d+/)?.[0] || '3');
    });
    return (ratingValues.reduce((a, b) => a + b, 0) / ratingValues.length).toFixed(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 flex items-center gap-3 mb-2">
            <FaStar className="text-accent" />
            Performance Reviews
          </h1>
          <p className="text-slate-600">Conduct and manage employee performance evaluations</p>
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
              value={filterSubmitted}
              onChange={(e) => setFilterSubmitted(e.target.value as any)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="all">All Reviews</option>
              <option value="submitted">Submitted</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <button
            onClick={() => {
              setEditingReview(null);
              setForm({
                employee: '', review_period_from: '', review_period_to: '',
                performance_rating: 'average', communication_rating: 'average',
                teamwork_rating: 'average', attendance_rating: 'average',
                technical_skills_rating: 'average',
                strengths: '', improvements: '', goals_next_period: '', overall_comment: '',
              });
              setShowModal(true);
            }}
            className="flex items-center gap-2 bg-accent text-white px-6 py-2 rounded-lg hover:bg-accent/90 transition"
          >
            <FaPlus /> New Review
          </button>
        </div>

        {/* Reviews List */}
        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <div key={review.id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-900">{review.employee_name}</h3>
                    <p className="text-sm text-slate-600">
                      Review Period: {review.review_period_from} to {review.review_period_to}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${getRatingColor(
                      RATING_OPTIONS[Math.round(parseFloat(calculateAverageRating(review)) - 1)]?.value || 'average'
                    )}`}>
                      {calculateAverageRating(review)}/5
                    </div>
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium mt-2 ${
                      review.is_submitted ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {review.is_submitted ? 'Submitted' : 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Ratings */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                  {[
                    { label: 'Performance', rating: review.performance_rating },
                    { label: 'Communication', rating: review.communication_rating },
                    { label: 'Teamwork', rating: review.teamwork_rating },
                    { label: 'Attendance', rating: review.attendance_rating },
                    { label: 'Technical Skills', rating: review.technical_skills_rating },
                  ].map((item) => (
                    <div key={item.label} className="p-3 bg-slate-50 rounded border border-slate-200">
                      <p className="text-xs font-medium text-slate-600 mb-1">{item.label}</p>
                      <p className={`font-semibold ${getRatingColor(item.rating)}`}>
                        {getRatingLabel(item.rating)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Comments */}
                {review.strengths && (
                  <div className="mb-3 p-3 bg-green-50 border-l-4 border-green-500 rounded">
                    <p className="text-xs font-semibold text-green-700 mb-1">Strengths</p>
                    <p className="text-sm text-green-900">{review.strengths}</p>
                  </div>
                )}

                {review.improvements && (
                  <div className="mb-3 p-3 bg-orange-50 border-l-4 border-orange-500 rounded">
                    <p className="text-xs font-semibold text-orange-700 mb-1">Areas for Improvement</p>
                    <p className="text-sm text-orange-900">{review.improvements}</p>
                  </div>
                )}

                {review.goals_next_period && (
                  <div className="mb-3 p-3 bg-blue-50 border-l-4 border-blue-500 rounded">
                    <p className="text-xs font-semibold text-blue-700 mb-1">Goals for Next Period</p>
                    <p className="text-sm text-blue-900">{review.goals_next_period}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 justify-end mt-4 pt-4 border-t border-slate-200">
                  {!review.is_submitted && (
                    <button
                      onClick={() => submitReview(review.id)}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                    >
                      <FaPaperPlane /> Submit
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingReview(review);
                      setForm({
                        employee: review.employee.toString(),
                        review_period_from: review.review_period_from,
                        review_period_to: review.review_period_to,
                        performance_rating: review.performance_rating,
                        communication_rating: review.communication_rating,
                        teamwork_rating: review.teamwork_rating,
                        attendance_rating: review.attendance_rating,
                        technical_skills_rating: review.technical_skills_rating,
                        strengths: review.strengths,
                        improvements: review.improvements,
                        goals_next_period: review.goals_next_period,
                        overall_comment: review.overall_comment,
                      });
                      setShowModal(true);
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                    title="Edit"
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={() => deleteReview(review.id)}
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

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-8 max-w-3xl w-full mx-4 my-8">
            <h2 className="text-2xl font-bold mb-6">
              {editingReview ? 'Edit' : 'New'} Performance Review
            </h2>

            <div className="space-y-6 max-h-96 overflow-y-auto">
              {/* Basic Info */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Employee</label>
                  <input
                    type="text"
                    placeholder="Employee ID"
                    value={form.employee}
                    onChange={(e) => setForm({ ...form, employee: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">From</label>
                  <input
                    type="date"
                    value={form.review_period_from}
                    onChange={(e) => setForm({ ...form, review_period_from: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">To</label>
                  <input
                    type="date"
                    value={form.review_period_to}
                    onChange={(e) => setForm({ ...form, review_period_to: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Ratings */}
              <div>
                <h3 className="font-semibold text-slate-900 mb-4">Performance Ratings</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { key: 'performance_rating', label: 'Performance' },
                    { key: 'communication_rating', label: 'Communication' },
                    { key: 'teamwork_rating', label: 'Teamwork' },
                    { key: 'attendance_rating', label: 'Attendance' },
                    { key: 'technical_skills_rating', label: 'Technical Skills' },
                  ].map((item) => (
                    <div key={item.key}>
                      <label className="block text-sm font-medium text-slate-700 mb-2">{item.label}</label>
                      <select
                        value={form[item.key as keyof typeof form] as string}
                        onChange={(e) => setForm({ ...form, [item.key]: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                      >
                        {RATING_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comments */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Strengths</label>
                <textarea
                  value={form.strengths}
                  onChange={(e) => setForm({ ...form, strengths: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Areas for Improvement</label>
                <textarea
                  value={form.improvements}
                  onChange={(e) => setForm({ ...form, improvements: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Goals for Next Period</label>
                <textarea
                  value={form.goals_next_period}
                  onChange={(e) => setForm({ ...form, goals_next_period: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Overall Comment</label>
                <textarea
                  value={form.overall_comment}
                  onChange={(e) => setForm({ ...form, overall_comment: e.target.value })}
                  rows={2}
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
                onClick={saveReview}
                className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition"
              >
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
