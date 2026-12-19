import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  UserCheck,
  X,
} from 'lucide-react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { updateTeamParticipantNames } from '../../firebase/firestore';
import LotEmblem from '../LotEmblem/LotEmblem';

export default function EditParticipantsModal({
  isOpen,
  onClose,
  userId,
  teamIdentity,
  registrations = [],
  onSaved,
}) {
  useBodyScrollLock(isOpen);

  const activeRegistrations = useMemo(
    () => (registrations || []).filter((reg) => reg && reg.registrationStatus !== 'cancelled'),
    [registrations]
  );

  const primaryReg = activeRegistrations[0] || null;

  // Deduplicate existing participants across active registrations by participantId / phone
  const initialParticipants = useMemo(() => {
    const map = new Map();
    const fallbackDept = primaryReg?.departmentName || primaryReg?.programmeGroup || '';

    activeRegistrations.forEach((reg) => {
      (reg.members || []).forEach((member, idx) => {
        const key = member.participantId || member.phone || `${reg.id}-${idx}`;
        if (!map.has(key)) {
          map.set(key, {
            participantId: member.participantId || '',
            phone: member.phone || '',
            name: member.name || '',
            individualProgramme:
              member.individualProgramme || member.programme || fallbackDept,
          });
        }
      });
    });

    return Array.from(map.values());
  }, [activeRegistrations, primaryReg]);

  const [participants, setParticipants] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Reset form state whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setParticipants(initialParticipants.map((p) => ({ ...p })));
    setError('');
    setSuccessMsg('');
  }, [isOpen, initialParticipants]);

  // Close on Escape when not saving
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, saving, onClose]);

  const handleNameChange = (index, value) => {
    setError('');
    setSuccessMsg('');
    setParticipants((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, name: value } : p))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    // Client-side empty/short name validation with trimming
    for (let i = 0; i < participants.length; i += 1) {
      const cleaned = String(participants[i]?.name || '').trim().replace(/\s+/g, ' ');
      if (!cleaned) {
        setError(`Participant ${i + 1} name cannot be empty.`);
        return;
      }
      if (cleaned.length < 2) {
        setError(`Participant ${i + 1} name must be at least 2 characters.`);
        return;
      }
    }

    const hasChanges = participants.some((p, idx) => {
      const nextName = String(p?.name || '').trim().replace(/\s+/g, ' ');
      const prevName = String(initialParticipants[idx]?.name || '').trim().replace(/\s+/g, ' ');
      return nextName !== prevName;
    });

    if (!hasChanges) {
      setSuccessMsg('No changes to save.');
      setTimeout(() => {
        onClose();
      }, 500);
      return;
    }

    setSaving(true);
    setError('');
    setSuccessMsg('');

    try {
      await updateTeamParticipantNames({
        userId,
        registrations: activeRegistrations,
        participantEdits: participants,
      });

      if (typeof onSaved === 'function') {
        await onSaved();
      }
      setSuccessMsg('Participant names updated successfully.');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(err?.message || 'Could not update participant names. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const lotDisplay =
    teamIdentity?.teamName ||
    teamIdentity?.lotName ||
    primaryReg?.teamName ||
    primaryReg?.lotName ||
    'Assigned Lot';

  const collegeDisplay = primaryReg?.collegeName || '—';
  const departmentDisplay =
    primaryReg?.departmentName || primaryReg?.programmeGroup || '—';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-md dark:bg-black/75 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-participant-names-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-300/90 bg-white text-slate-900 shadow-2xl shadow-slate-900/20 dark:border-white/15 dark:bg-[#0B0D14] dark:text-slate-100 dark:shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-white/10 sm:px-6 sm:py-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">
              My Pass • Name Corrections
            </p>
            <h2
              id="edit-participant-names-title"
              className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl"
            >
              Edit Participant Names
            </h2>
          </div>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            disabled={saving}
            aria-label="Close edit participant names"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-600 transition hover:border-slate-400 hover:text-slate-950 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-white/30 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            data-modal-scroll-region="true"
            className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
          >
            {/* Read-Only Team & Lot Summary */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <LotEmblem
                    lotName={teamIdentity?.lotName || primaryReg?.lotName}
                    lotId={teamIdentity?.lotId || primaryReg?.lotId}
                    size={40}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-200">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>Allocated Team Lot (Read-Only)</span>
                    </div>
                    <p className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                      {lotDisplay}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300 sm:grid-cols-2">
                <div className="flex min-w-0 items-start gap-2">
                  <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                  <div className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                      College
                    </span>
                    <span className="block truncate font-medium text-slate-800 dark:text-slate-200">
                      {collegeDisplay}
                    </span>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-2">
                  <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                  <div className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                      Department
                    </span>
                    <span className="block truncate font-medium text-slate-800 dark:text-slate-200">
                      {departmentDisplay}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Editable Participant Names */}
            <div className="space-y-3.5">
              {participants.map((participant, idx) => (
                <div
                  key={participant.participantId || participant.phone || idx}
                  className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-cyan-600/15 text-xs font-bold text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-300">
                        {idx + 1}
                      </span>
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Participant {idx + 1}
                      </span>
                    </div>
                    {participant.individualProgramme && (
                      <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                        {participant.individualProgramme}
                      </span>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`edit-participant-name-${idx}`}
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Participant Name
                    </label>
                    <input
                      id={`edit-participant-name-${idx}`}
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={participant.name}
                      onChange={(e) => handleNameChange(idx, e.target.value)}
                      placeholder="Enter participant full name"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-cyan-600 dark:border-white/15 dark:bg-[#06070B] dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Error Banner */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-rose-600/30 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/10 dark:text-rose-200 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Banner */}
            {successMsg && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl border border-emerald-600/30 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-200 sm:text-sm"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-white/10 dark:bg-[#0B0D14] sm:flex-row sm:items-center sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-white/30 dark:hover:text-white sm:w-auto sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || participants.length === 0}
              className="dexus-shimmer-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-[#06070B] dark:hover:bg-cyan-50 sm:w-auto sm:text-sm"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
