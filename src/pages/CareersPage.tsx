/**
 * CareersPage — public job board for candidates (RM-03 Application Portal).
 * Accessible at /careers — no login required.
 * Supports ?vacancy=ID deep link to auto-open a specific vacancy.
 */
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaBriefcase, FaBuilding, FaMoneyBillWave, FaCalendarAlt, FaCheckCircle, FaTimes, FaUpload, FaSearch, FaUsers, FaClock } from 'react-icons/fa';
import * as api from '../api';
import type { Vacancy } from '../types/recruitment';

function JobCard({ vacancy, onApply }: { vacancy: Vacancy; onApply: (v: Vacancy) => void }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-accent/20 transition-all duration-200 overflow-hidden group">
      {/* top stripe */}
      <div className="h-1 w-full bg-gradient-to-r from-accent to-accent/60" />
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            {/* dept badge */}
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium bg-accent/10 text-accent px-2.5 py-1 rounded-full mb-3">
              <FaBuilding className="text-[8px]" /> {vacancy.department_name}
            </span>
            <h3 className="font-primary text-xl mb-2 group-hover:text-accent transition-colors">{vacancy.job_title}</h3>

            <div className="flex flex-wrap gap-4 text-xs text-gray-500 mb-4">
              <span className="flex items-center gap-1.5">
                <FaMoneyBillWave className="text-accent" />
                {Number(vacancy.salary_min).toLocaleString()} – {Number(vacancy.salary_max).toLocaleString()} ETB
              </span>
              <span className="flex items-center gap-1.5">
                <FaClock className="text-accent" /> Posted {vacancy.days_open}d ago
              </span>
              <span className="flex items-center gap-1.5">
                <FaUsers className="text-accent" /> {vacancy.application_count} applicant{vacancy.application_count !== 1 ? 's' : ''}
              </span>
            </div>

            {vacancy.description && (
              <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">{vacancy.description}</p>
            )}
          </div>

          <button
            onClick={() => onApply(vacancy)}
            className="shrink-0 bg-accent text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-accent/90 transition-colors shadow-sm shadow-accent/20 whitespace-nowrap">
            Apply Now
          </button>
        </div>

        {vacancy.requirements && (
          <div className="mt-4 pt-4 border-t border-gray-50">
            <p className="text-[10px] font-medium uppercase tracking-[1.5px] text-gray-400 mb-1.5">Requirements</p>
            <p className="text-xs text-gray-500 line-clamp-2">{vacancy.requirements}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CareersPage() {
  const [searchParams] = useSearchParams();
  const [vacancies, setVacancies]   = useState<Vacancy[]>([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState<Vacancy | null>(null);
  const [submitted, setSubmitted]   = useState(false);
  const [error, setError]           = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch]         = useState('');
  const [form, setForm]             = useState({ full_name: '', email: '', phone: '', cover_letter: '' });
  const [cvFile, setCvFile]         = useState<File | null>(null);

  useEffect(() => {
    api.fetchPublicVacancies()
      .then(d => {
        const list: Vacancy[] = Array.isArray(d) ? d : (d as { results?: Vacancy[] }).results ?? [];
        setVacancies(list);
        // Deep link: auto-open vacancy from ?vacancy=ID
        const idParam = searchParams.get('vacancy');
        if (idParam) {
          const target = list.find(v => String(v.id) === idParam);
          if (target) setSelected(target);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [searchParams]);

  const filtered = vacancies.filter(v =>
    !search ||
    v.job_title.toLowerCase().includes(search.toLowerCase()) ||
    v.department_name.toLowerCase().includes(search.toLowerCase())
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError('');
    if (!cvFile) { setError('Please upload your CV (PDF or DOCX).'); return; }
    if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(cvFile.type)) {
      setError('CV must be PDF or DOCX format.'); return;
    }
    if (cvFile.size > 5 * 1024 * 1024) { setError('CV must be smaller than 5 MB.'); return; }

    const fd = new FormData();
    fd.append('vacancy',      String(selected.id));
    fd.append('full_name',    form.full_name);
    fd.append('email',        form.email);
    fd.append('phone',        form.phone);
    fd.append('cover_letter', form.cover_letter);
    fd.append('cv_file',      cvFile);

    setSubmitting(true);
    try {
      await api.submitApplication(fd);
      setSubmitted(true);
    } catch (err: unknown) {
      const body = (err as { body?: { detail?: string } }).body;
      setError(body?.detail ?? 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setSubmitted(false); setSelected(null); setCvFile(null);
    setForm({ full_name: '', email: '', phone: '', cover_letter: '' });
    setError('');
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero ── */}
      <div className="relative bg-white border-b border-gray-100 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-6 py-16 text-center">
          <p className="font-tertiary uppercase tracking-[4px] text-xs text-accent mb-3">Bloom Addis Hotel</p>
          <h1 className="font-primary text-4xl md:text-5xl mb-4">Join Our Team</h1>
          <p className="text-gray-500 text-lg max-w-xl mx-auto leading-relaxed">
            We're building something special in Addis Ababa. Explore open positions and grow your career with us.
          </p>
          {!loading && vacancies.length > 0 && (
            <p className="mt-4 text-sm text-accent font-medium">{vacancies.length} open position{vacancies.length !== 1 ? 's' : ''}</p>
          )}
        </div>
      </div>

      {/* ── Search ── */}
      <div className="max-w-4xl mx-auto px-6 pt-8 pb-2">
        <div className="relative">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by job title or department…"
            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:border-accent shadow-sm" />
        </div>
      </div>

      {/* ── Job list ── */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {loading && (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-400">Loading positions…</p>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <FaBriefcase className="mx-auto text-5xl text-gray-200 mb-4" />
            <p className="text-gray-400 font-medium">
              {vacancies.length === 0 ? 'No open positions right now.' : 'No positions match your search.'}
            </p>
            <p className="text-sm text-gray-300 mt-1">
              {vacancies.length === 0 ? 'Check back soon — we&#39;re growing!' : 'Try a different keyword.'}
            </p>
          </div>
        )}

        <div className="space-y-4">
          {filtered.map(v => (
            <JobCard key={v.id} vacancy={v} onApply={setSelected} />
          ))}
        </div>
      </div>

      {/* ── Application Modal ── */}
      {selected && !submitted && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-8 px-4 pb-12 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">

            {/* Modal header */}
            <div className="bg-gradient-to-r from-accent/10 to-transparent border-b border-gray-100 px-6 py-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-tertiary uppercase tracking-[2px] text-accent mb-1">Application</p>
                  <h3 className="font-primary text-xl">{selected.job_title}</h3>
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1.5">
                    <FaBuilding className="text-[9px]" /> {selected.department_name}
                    <span className="mx-1">·</span>
                    {Number(selected.salary_min).toLocaleString()} – {Number(selected.salary_max).toLocaleString()} ETB
                  </p>
                </div>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100 transition-colors">
                  <FaTimes />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1.5">Full Name *</label>
                  <input value={form.full_name}
                    onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
                    placeholder="Abebe Girma" required />
                </div>
                <div>
                  <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1.5">Email *</label>
                  <input type="email" value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
                    placeholder="your@email.com" required />
                </div>
                <div>
                  <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1.5">Phone</label>
                  <input value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors"
                    placeholder="+251 9XX XXX XXX" />
                </div>
              </div>

              {/* CV Upload */}
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1.5">CV / Resume * <span className="normal-case text-gray-400">(PDF or DOCX, max 5 MB)</span></label>
                <label className={`flex items-center gap-3 border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors
                  ${cvFile ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-accent/50'}`}>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cvFile ? 'bg-accent text-white' : 'bg-gray-100 text-gray-400'}`}>
                    <FaUpload className="text-sm" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${cvFile ? 'text-accent' : 'text-gray-500'}`}>
                      {cvFile ? cvFile.name : 'Click to upload your CV'}
                    </p>
                    {cvFile && <p className="text-xs text-gray-400">{(cvFile.size / 1024).toFixed(0)} KB</p>}
                  </div>
                  <input type="file" accept=".pdf,.docx" className="hidden"
                    onChange={e => setCvFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>

              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[1.5px] text-gray-500 mb-1.5">Cover Letter <span className="normal-case text-gray-400">(optional)</span></label>
                <textarea value={form.cover_letter}
                  onChange={e => setForm(f => ({ ...f, cover_letter: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-colors resize-none leading-relaxed"
                  rows={4} placeholder="Tell us why you're a great fit for this role…" />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                  <FaTimes className="shrink-0 text-xs" /> {error}
                </div>
              )}

              <p className="text-xs text-gray-400 leading-relaxed">
                By submitting, you'll receive a confirmation email within 60 seconds.
                We review applications within 48 hours.
              </p>

              <div className="flex gap-3 justify-end pt-1">
                <button type="button" onClick={resetForm}
                  className="px-5 py-2.5 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="px-6 py-2.5 text-sm bg-accent text-white rounded-xl hover:bg-accent/90 disabled:opacity-60 transition-colors shadow-sm shadow-accent/20">
                  {submitting ? 'Submitting…' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Success screen ── */}
      {submitted && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-10 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <FaCheckCircle className="text-3xl text-green-500" />
            </div>
            <h3 className="font-primary text-2xl mb-2">Application Received!</h3>
            <p className="text-gray-500 text-sm mb-6 leading-relaxed">
              Thank you for applying. A confirmation email is on its way.
              Our HR team will review your application within 48 hours.
            </p>
            <button onClick={resetForm}
              className="bg-accent text-white px-8 py-3 rounded-xl hover:bg-accent/90 transition-colors shadow-sm shadow-accent/20">
              Browse More Positions
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


