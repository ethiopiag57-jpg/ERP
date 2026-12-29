/**
 * AdminGallery — manage "Our Gallery" story posts.
 * Upload / edit / delete posts shown in the Gallery & Instagram section.
 * API: /api/v1/config/story-posts/
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FaPlus, FaEdit, FaTrash, FaSpinner, FaSave, FaTimes,
  FaImage, FaToggleOn, FaToggleOff, FaLock, FaHashtag,
  FaLink, FaAlignLeft, FaEye, FaEyeSlash,
} from 'react-icons/fa';
import * as api from '../../api';
import type { ApiStoryPost } from '../../api';
import { useBooking } from '../../context/BookingContext';

// ─────────────────────────────────────────────────────────────────────────────

interface PostForm {
  caption:   string;
  hashtag:   string;
  category:  string;
  link:      string;
  is_active: boolean;
  order:     string;
  imageFile: File | null;
  imageUrl:  string;
}

const BLANK: PostForm = {
  caption: '', hashtag: '', category: '', link: '',
  is_active: true, order: '0',
  imageFile: null, imageUrl: '',
};

const CATEGORY_OPTIONS = [
  { value: '',         label: 'All / Uncategorised' },
  { value: 'Rooms',    label: 'Rooms'    },
  { value: 'Suites',   label: 'Suites'   },
  { value: 'Dining',   label: 'Dining'   },
  { value: 'Wellness', label: 'Wellness' },
];

// ─────────────────────────────────────────────────────────────────────────────

export default function AdminGallery() {
  const { currentAdmin, rolePermissionsDb, rolePermsLoaded } = useBooking();

  // Admin always has full access; other roles need gallery.manage permission
  const canManage = currentAdmin?.role === 'admin' ||
    (rolePermsLoaded && (rolePermissionsDb[currentAdmin?.role ?? ''] ?? []).some(
      p => p === 'gallery.manage' || p === 'press_awards.manage'
    ));

  const [posts,     setPosts]     = useState<ApiStoryPost[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [loadErr,   setLoadErr]   = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editId,    setEditId]    = useState<number | null>(null);
  const [form,      setForm]      = useState<PostForm>(BLANK);
  const [preview,   setPreview]   = useState<string | null>(null);
  const [saving,    setSaving]    = useState(false);
  const [saveErr,   setSaveErr]   = useState<string | null>(null);

  const [deleteId,  setDeleteId]  = useState<number | null>(null);
  const [deleting,  setDeleting]  = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(() => {
    setLoading(true); setLoadErr(null);
    api.fetchGalleryPosts()
      .then(setPosts)
      .catch(() => setLoadErr('Could not load gallery posts. Check backend connection.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const imgSrc = (post: ApiStoryPost): string =>
    post.image_file_url || post.image_url || '';

  const openAdd = () => {
    setEditId(null); setForm(BLANK); setPreview(null); setSaveErr(null);
    setModalOpen(true);
  };

  const openEdit = (post: ApiStoryPost) => {
    setEditId(post.id);
    setForm({
      caption:   post.caption,
      hashtag:   post.hashtag,
      category:  (post as any).category ?? '',
      link:      post.link,
      is_active: post.is_active,
      order:     String(post.order),
      imageFile: null,
      imageUrl:  post.image_url,
    });
    setPreview(imgSrc(post) || null);
    setSaveErr(null);
    setModalOpen(true);
  };

  const closeModal = () => { setModalOpen(false); setPreview(null); };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setForm(f => ({ ...f, imageFile: file }));
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
    }
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true); setSaveErr(null);
    try {
      const fd = new FormData();
      fd.append('caption',   form.caption.trim());
      fd.append('hashtag',   form.hashtag.trim());
      fd.append('category',  form.category);
      fd.append('link',      form.link.trim());
      fd.append('is_active', form.is_active ? 'true' : 'false');
      fd.append('order',     String(Number(form.order) || 0));
      if (form.imageFile) fd.append('image', form.imageFile);
      else if (form.imageUrl.trim()) fd.append('image_url', form.imageUrl.trim());

      if (editId) {
        const updated = await api.updateGalleryPost(editId, fd);
        setPosts(prev => prev.map(p => p.id === editId ? updated : p));
      } else {
        const created = await api.createGalleryPost(fd);
        setPosts(prev => [...prev, created]);
      }
      closeModal();
    } catch (err: any) {
      const detail = err?.body?.detail ?? err?.body?.non_field_errors?.[0] ?? 'Save failed. Try again.';
      setSaveErr(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id: number) => {
    if (!confirm('Delete this gallery post? This cannot be undone.')) return;
    setDeleteId(id); setDeleting(true);
    try {
      await api.deleteGalleryPost(id);
      setPosts(prev => prev.filter(p => p.id !== id));
    } catch {
      alert('Delete failed.');
    } finally {
      setDeleteId(null); setDeleting(false);
    }
  };

  // ── Toggle active ─────────────────────────────────────────────────────────
  const toggleActive = async (post: ApiStoryPost) => {
    try {
      const fd = new FormData();
      fd.append('is_active', post.is_active ? 'false' : 'true');
      const updated = await api.updateGalleryPost(post.id, fd);
      setPosts(prev => prev.map(p => p.id === post.id ? updated : p));
    } catch {}
  };

  // ─────────────────────────────────────────────────────────────────────────
  const inp = 'w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition';

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Our Gallery</h2>
          <p className="text-gray-400 text-sm">
            Manage the gallery posts shown on your homepage — upload, edit, or remove images.
          </p>
        </div>
        {canManage && (
          <button onClick={openAdd}
            className="flex items-center gap-2 px-6 py-3 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs hover:bg-accent-hover transition">
            <FaPlus className="text-xs" /> Add Post
          </button>
        )}
      </div>

      {/* Read-only notice */}
      {!canManage && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 text-sm mb-6">
          <FaLock className="shrink-0 text-amber-400" />
          <span>You have <strong>view-only</strong> access. Contact an administrator to enable editing.</span>
        </div>
      )}

      {/* Load error */}
      {loadErr && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm mb-6">{loadErr}</div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <FaSpinner className="animate-spin text-accent text-3xl" />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 text-gray-300">
          <FaImage className="text-5xl mx-auto mb-4" />
          <p className="font-tertiary uppercase tracking-[3px] text-sm">No gallery posts yet</p>
          {canManage && (
            <button onClick={openAdd}
              className="mt-4 flex items-center gap-2 px-5 py-2.5 border border-accent text-accent hover:bg-accent hover:text-white transition text-xs font-tertiary uppercase tracking-[2px] mx-auto">
              <FaPlus /> Add First Post
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {posts.map(post => {
            const src = imgSrc(post);
            return (
              <div key={post.id}
                className={`group relative bg-white border overflow-hidden transition-all
                  ${post.is_active ? 'border-gray-100 hover:border-accent/30 hover:shadow-md' : 'border-gray-100 opacity-50'}`}>

                {/* Image */}
                <div className="relative h-44 bg-gray-100 overflow-hidden">
                  {src ? (
                    <img src={src} alt={post.caption || post.hashtag}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FaImage className="text-gray-200 text-4xl" />
                    </div>
                  )}
                  {/* Active badge */}
                  <div className={`absolute top-2 left-2 px-2 py-0.5 text-[8px] font-tertiary uppercase tracking-[1px]
                    ${post.is_active ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'}`}>
                    {post.is_active ? 'Active' : 'Hidden'}
                  </div>
                </div>

                {/* Info */}
                <div className="px-3 py-3">
                  {post.caption && (
                    <p className="text-gray-700 text-xs leading-snug line-clamp-2 mb-1">{post.caption}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {(post as any).category && (
                      <span className="text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 bg-accent/10 text-accent">
                        {(post as any).category}
                      </span>
                    )}
                    {post.hashtag && (
                      <p className="text-accent text-[10px] font-tertiary">{post.hashtag}</p>
                    )}
                  </div>
                  <p className="text-gray-300 text-[9px] font-tertiary mt-0.5">Order: {post.order}</p>
                </div>

                {/* Actions */}
                {canManage && (
                  <div className="flex items-center justify-between px-3 pb-3 gap-1.5">
                    {/* Toggle active */}
                    <button onClick={() => toggleActive(post)}
                      title={post.is_active ? 'Hide post' : 'Show post'}
                      className={`text-xl transition-colors ${post.is_active ? 'text-green-500 hover:text-green-600' : 'text-gray-300 hover:text-green-400'}`}>
                      {post.is_active ? <FaToggleOn /> : <FaToggleOff />}
                    </button>
                    <div className="flex gap-1.5">
                      <button onClick={() => openEdit(post)}
                        className="w-8 h-8 border border-gray-200 flex items-center justify-center text-gray-400 hover:text-accent hover:border-accent transition text-sm">
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDelete(post.id)}
                        disabled={deleting && deleteId === post.id}
                        className="w-8 h-8 border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-500 hover:border-red-300 transition text-sm disabled:opacity-50">
                        {deleting && deleteId === post.id
                          ? <FaSpinner className="animate-spin text-xs" />
                          : <FaTrash className="text-xs" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add / Edit Modal ─────────────────────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="font-primary text-xl">{editId ? 'Edit Post' : 'Add Gallery Post'}</h3>
              <button onClick={closeModal}
                className="text-gray-400 hover:text-gray-600 transition text-lg">
                <FaTimes />
              </button>
            </div>

            <div className="p-6 space-y-5">

              {/* Image upload */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">
                  <FaImage className="inline mr-1.5 text-accent" /> Image
                </label>

                {/* Preview */}
                {preview ? (
                  <div className="relative mb-3 h-48 bg-gray-100 overflow-hidden">
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      onClick={() => { setPreview(null); setForm(f => ({ ...f, imageFile: null })); }}
                      className="absolute top-2 right-2 w-7 h-7 bg-black/60 text-white flex items-center justify-center hover:bg-red-500 transition">
                      <FaTimes className="text-xs" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileRef.current?.click()}
                    className="mb-3 h-32 border-2 border-dashed border-gray-200 flex flex-col items-center
                      justify-center cursor-pointer hover:border-accent/50 hover:bg-accent/5 transition">
                    <FaImage className="text-gray-200 text-3xl mb-2" />
                    <p className="font-tertiary text-[10px] uppercase tracking-[2px] text-gray-300">Click to upload</p>
                  </div>
                )}

                <input
                  ref={fileRef} type="file" accept="image/*"
                  className="hidden" onChange={handleFileChange}
                />
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="w-full py-2.5 border border-dashed border-gray-200 text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:border-accent hover:text-accent transition">
                  {form.imageFile ? 'Change Image' : 'Upload Image'}
                </button>
              </div>

              {/* External URL (if no file) */}
              {!form.imageFile && (
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    <FaLink className="inline mr-1.5 text-accent" /> Or External Image URL
                  </label>
                  <input
                    value={form.imageUrl}
                    onChange={e => {
                      setForm(f => ({ ...f, imageUrl: e.target.value }));
                      setPreview(e.target.value || null);
                    }}
                    placeholder="https://example.com/photo.jpg"
                    className={inp}
                  />
                </div>
              )}

              {/* Caption */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  <FaAlignLeft className="inline mr-1.5 text-accent" /> Caption
                </label>
                <textarea
                  value={form.caption}
                  onChange={e => setForm(f => ({ ...f, caption: e.target.value }))}
                  rows={2}
                  placeholder="A beautiful caption for this photo…"
                  className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition resize-none"
                />
              </div>

              {/* Hashtag */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  <FaHashtag className="inline mr-1.5 text-accent" /> Hashtag
                </label>
                <input
                  value={form.hashtag}
                  onChange={e => setForm(f => ({ ...f, hashtag: e.target.value }))}
                  placeholder="#BloomAddis"
                  className={inp}
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_OPTIONS.map(opt => (
                    <button key={opt.value} type="button"
                      onClick={() => setForm(f => ({ ...f, category: opt.value }))}
                      className={`px-4 py-2 text-xs font-tertiary uppercase tracking-[2px] border transition
                        ${form.category === opt.value
                          ? 'bg-accent text-white border-accent'
                          : 'border-gray-200 text-gray-400 hover:border-accent/40 hover:text-accent'}`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Link */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  <FaLink className="inline mr-1.5 text-accent" /> Link (optional)
                </label>
                <input
                  value={form.link}
                  onChange={e => setForm(f => ({ ...f, link: e.target.value }))}
                  placeholder="https://instagram.com/post/..."
                  className={inp}
                />
              </div>

              {/* Order + Active */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number" min={0} value={form.order}
                    onChange={e => setForm(f => ({ ...f, order: e.target.value }))}
                    className={inp}
                  />
                </div>
                <div className="flex items-end pb-0.5">
                  <div className="flex items-center justify-between w-full p-3 bg-gray-50 border border-gray-200">
                    <span className="flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] text-gray-500">
                      {form.is_active ? <FaEye className="text-green-500" /> : <FaEyeSlash className="text-gray-300" />}
                      {form.is_active ? 'Visible' : 'Hidden'}
                    </span>
                    <button type="button"
                      onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                      className={`relative w-10 h-5 rounded-full transition-colors ${form.is_active ? 'bg-accent' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${form.is_active ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>

              {saveErr && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm">{saveErr}</div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
              <button onClick={closeModal}
                className="px-5 py-2.5 border border-gray-200 text-gray-500 hover:border-gray-300 font-tertiary uppercase tracking-[2px] text-xs transition">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs hover:bg-accent-hover transition disabled:opacity-50">
                {saving ? <FaSpinner className="animate-spin" /> : <FaSave />}
                {saving ? 'Saving…' : editId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
