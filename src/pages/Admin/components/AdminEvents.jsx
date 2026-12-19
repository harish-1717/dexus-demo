import { useState } from 'react';
import { Sparkles, Plus, Edit3, Trash2, Loader2 } from 'lucide-react';
import {
  createEventAdmin,
  updateEventAdmin,
  deleteEventAdmin,
} from '../../../services/adminService';
import { invalidateEventsCache } from '../../../hooks/useEvents';

const EMPTY_EVENT = {
  name: '',
  category: 'Technical',
  description: '',
  registrationFee: 200,
  pricingModel: 'per_person',
  teamBased: false,
  minMembers: 1,
  maxMembers: 1,
  registrationOpen: true,
  venue: '',
  schedule: '',
};

export default function AdminEvents({ events, onRefresh }) {
  const [form, setForm] = useState(EMPTY_EVENT);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Event name is required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = {
        ...form,
        registrationFee: Number(form.registrationFee) || 0,
        minMembers: Math.max(1, Number(form.minMembers) || 1),
        maxMembers: Math.max(Number(form.minMembers) || 1, Number(form.maxMembers) || 1),
        teamBased: Boolean(form.teamBased || Number(form.maxMembers) > 1),
      };
      if (editingId) {
        await updateEventAdmin(editingId, payload);
      } else {
        await createEventAdmin(payload);
      }
      invalidateEventsCache();
      setForm(EMPTY_EVENT);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save event.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete event "${ev.name}"? Consider closing registration instead if users already registered.`)) {
      return;
    }
    await deleteEventAdmin(ev.id);
    invalidateEventsCache();
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="dexus-glass rounded-3xl p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
          <Sparkles className="h-5 w-5 text-cyan-700 dark:text-[#04D2FD]" />
          {editingId ? 'Edit Event' : 'Create New Event'}
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="dexus-label">Event Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., PYTHON CLASH"
              className="dexus-input"
            />
          </div>

          <div>
            <label className="dexus-label">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="dexus-input"
            >
              <option value="Technical">Technical</option>
              <option value="Non-Technical">Non-Technical</option>
            </select>
          </div>

          <div>
            <label className="dexus-label">Pricing Model *</label>
            <select
              value={form.pricingModel}
              onChange={(e) => setForm((f) => ({ ...f, pricingModel: e.target.value }))}
              className="dexus-input"
            >
              <option value="per_person">Per Person</option>
              <option value="per_team">Per Team</option>
            </select>
          </div>

          <div>
            <label className="dexus-label">Registration Fee (₹) *</label>
            <input
              type="number"
              min={0}
              value={form.registrationFee}
              onChange={(e) => setForm((f) => ({ ...f, registrationFee: e.target.value }))}
              className="dexus-input font-mono"
            />
          </div>

          <div>
            <label className="dexus-label">Min Members</label>
            <input
              type="number"
              min={1}
              value={form.minMembers}
              onChange={(e) => setForm((f) => ({ ...f, minMembers: e.target.value }))}
              className="dexus-input font-mono"
            />
          </div>

          <div>
            <label className="dexus-label">Max Members</label>
            <input
              type="number"
              min={1}
              value={form.maxMembers}
              onChange={(e) => setForm((f) => ({ ...f, maxMembers: e.target.value }))}
              className="dexus-input font-mono"
            />
          </div>

          <div className="flex items-end gap-4 pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={form.teamBased}
                onChange={(e) => setForm((f) => ({ ...f, teamBased: e.target.checked }))}
                className="h-4 w-4"
              />
              Team Based
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={form.registrationOpen}
                onChange={(e) => setForm((f) => ({ ...f, registrationOpen: e.target.checked }))}
                className="h-4 w-4"
              />
              Open
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="dexus-label">Venue</label>
            <input
              type="text"
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              placeholder="e.g., CS Lab 1"
              className="dexus-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="dexus-label">Schedule</label>
            <input
              type="text"
              value={form.schedule}
              onChange={(e) => setForm((f) => ({ ...f, schedule: e.target.value }))}
              placeholder="e.g., 23 Dec 2026 · 10:00 AM"
              className="dexus-input"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label className="dexus-label">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Event overview..."
              className="dexus-input"
            />
          </div>
        </div>

        {error && <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{error}</p>}

        <div className="mt-4 flex gap-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-slate-900 dark:text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Update Event' : 'Create Event'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_EVENT);
              }}
              className="rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Events List */}
      <div className="grid gap-4 md:grid-cols-2">
        {events.map((ev) => (
          <div key={ev.id} className="dexus-glass flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-700 dark:text-[#40F0FF]">
                    {ev.category}
                  </span>
                  <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">{ev.name}</h4>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    ev.registrationOpen
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {ev.registrationOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-amber-800 dark:text-amber-300">
                  ₹{ev.registrationFee} ({ev.pricingModel === 'per_team' ? 'per team' : 'per person'})
                </span>
                <span>
                  Team: {ev.minMembers}–{ev.maxMembers}
                </span>
                {ev.venue && <span>{ev.venue}</span>}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-300/80 dark:border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditingId(ev.id);
                  setForm({
                    name: ev.name || '',
                    category: ev.category || 'Technical',
                    description: ev.description || '',
                    registrationFee: ev.registrationFee ?? 200,
                    pricingModel: ev.pricingModel || 'per_person',
                    teamBased: Boolean(ev.teamBased),
                    minMembers: ev.minMembers ?? 1,
                    maxMembers: ev.maxMembers ?? 1,
                    registrationOpen: ev.registrationOpen !== false,
                    venue: ev.venue || '',
                    schedule: ev.schedule || '',
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:border-cyan-400/40"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateEventAdmin(ev.id, { registrationOpen: !ev.registrationOpen });
                  invalidateEventsCache();
                  await onRefresh();
                }}
                className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-[#40F0FF]"
              >
                {ev.registrationOpen ? 'Close Reg' : 'Open Reg'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(ev)}
                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
