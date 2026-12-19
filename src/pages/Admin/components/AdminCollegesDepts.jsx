import { useState } from 'react';
import {
  Building2,
  GraduationCap,
  Plus,
  Edit3,
  CheckCircle2,
  XCircle,
  Loader2,
  Power,
} from 'lucide-react';
import {
  createCollegeAdmin,
  updateCollegeAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
} from '../../../services/adminService';
import {
  AdminActionGroup,
  AdminCellText,
  AdminDataTable,
  AdminEmptyRow,
  AdminIconButton,
  AdminTableContainer,
  AdminTbody,
  AdminTd,
  AdminTh,
  AdminThead,
  AdminTr,
} from './AdminTable';

const COLLEGES_COLUMNS = [
  { key: 'college', widthClass: 'w-[280px]' },
  { key: 'code', widthClass: 'w-[115px]' },
  { key: 'departments', widthClass: 'w-[115px]' },
  { key: 'registrations', widthClass: 'w-[120px]' },
  { key: 'status', widthClass: 'w-[110px]' },
  { key: 'actions', widthClass: 'w-[92px]' },
];

const DEPARTMENTS_COLUMNS = [
  { key: 'department', widthClass: 'w-[280px]' },
  { key: 'college', widthClass: 'w-[250px]' },
  { key: 'participants', widthClass: 'w-[110px]' },
  { key: 'status', widthClass: 'w-[110px]' },
  { key: 'actions', widthClass: 'w-[92px]' },
];

export function AdminColleges({ colleges, departments, registrations, onRefresh }) {
  const [form, setForm] = useState({ name: '', code: '', location: '', active: true });
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      setError('College name and code are required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId) {
        await updateCollegeAdmin(editingId, {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          location: form.location.trim(),
          active: form.active,
        });
      } else {
        await createCollegeAdmin(form);
      }
      setForm({ name: '', code: '', location: '', active: true });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save college.');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (college) => {
    await updateCollegeAdmin(college.id, { active: !college.active });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="dexus-glass rounded-3xl p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
          <Building2 className="h-5 w-5 text-cyan-700 dark:text-[#04D2FD]" />
          {editingId ? 'Edit College' : 'Add New College'}
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="dexus-label">College Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Ayya Nadar Janaki Ammal College"
              className="dexus-input"
            />
          </div>
          <div>
            <label className="dexus-label">College Code *</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="e.g., ANJAC01"
              className="dexus-input font-mono uppercase"
            />
          </div>
          <div>
            <label className="dexus-label">City / Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="Sivakasi, TN"
              className="dexus-input"
            />
          </div>
        </div>

        {error && <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{error}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-slate-900 dark:text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Update College' : 'Add College'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ name: '', code: '', location: '', active: true });
              }}
              className="rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <AdminTableContainer>
        <AdminDataTable columns={COLLEGES_COLUMNS} minWidthClass="min-w-[832px]">
          <AdminThead>
            <tr>
              <AdminTh>College</AdminTh>
              <AdminTh>Code</AdminTh>
              <AdminTh align="right">Departments</AdminTh>
              <AdminTh align="right">Registrations</AdminTh>
              <AdminTh>Status</AdminTh>
              <AdminTh align="right">Actions</AdminTh>
            </tr>
          </AdminThead>
          <AdminTbody>
            {colleges.length === 0 ? (
              <AdminEmptyRow colSpan={6} message="No colleges configured yet." />
            ) : (
              colleges.map((c) => {
                const deptCount = departments.filter((d) => d.collegeId === c.id).length;
                const regCount = registrations.filter((r) => r.collegeId === c.id).length;
                return (
                  <AdminTr key={c.id}>
                    <AdminTd>
                      <AdminCellText
                        value={c.name}
                        subValue={c.location || ''}
                        lines={2}
                        className="font-semibold text-slate-900 dark:text-white"
                      />
                    </AdminTd>
                    <AdminTd>
                      <AdminCellText
                        value={c.code}
                        mono
                        lines={1}
                        className="font-semibold text-cyan-700 dark:text-[#40F0FF]"
                      />
                    </AdminTd>
                    <AdminTd align="right">
                      <span className="font-mono text-slate-600 dark:text-slate-300">{deptCount}</span>
                    </AdminTd>
                    <AdminTd align="right">
                      <span className="font-mono text-slate-600 dark:text-slate-300">{regCount}</span>
                    </AdminTd>
                    <AdminTd>
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          c.active
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {c.active ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <XCircle className="h-3 w-3 shrink-0" />}
                        {c.active ? 'Active' : 'Inactive'}
                      </span>
                    </AdminTd>
                    <AdminTd align="right">
                      <AdminActionGroup>
                        <AdminIconButton
                          icon={Edit3}
                          label="Edit College"
                          variant="neutral"
                          onClick={() => {
                            setEditingId(c.id);
                            setForm({
                              name: c.name || '',
                              code: c.code || '',
                              location: c.location || '',
                              active: c.active !== false,
                            });
                          }}
                        />
                        <AdminIconButton
                          icon={Power}
                          label={c.active ? 'Deactivate College' : 'Activate College'}
                          variant={c.active ? 'rose' : 'cyan'}
                          onClick={() => toggleActive(c)}
                        />
                      </AdminActionGroup>
                    </AdminTd>
                  </AdminTr>
                );
              })
            )}
          </AdminTbody>
        </AdminDataTable>
      </AdminTableContainer>
    </div>
  );
}

export function AdminDepartments({ colleges, departments, students, onRefresh }) {
  const [form, setForm] = useState({ name: '', collegeId: colleges[0]?.id || '', active: true });
  const [editingId, setEditingId] = useState(null);
  const [filterCollegeId, setFilterCollegeId] = useState('ALL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.collegeId) {
      setError('Department name and college are required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId) {
        await updateDepartmentAdmin(editingId, {
          name: form.name.trim(),
          collegeId: form.collegeId,
          active: form.active,
        });
      } else {
        await createDepartmentAdmin(form);
      }
      setForm({ name: '', collegeId: form.collegeId, active: true });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save department.');
    } finally {
      setBusy(false);
    }
  };

  const filteredDepts =
    filterCollegeId === 'ALL'
      ? departments
      : filterCollegeId === 'CUSTOM'
      ? departments.filter((d) => Boolean(d.isCustom))
      : departments.filter((d) => d.collegeId === filterCollegeId);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="dexus-glass rounded-3xl p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
          <GraduationCap className="h-5 w-5 text-[#D946EF]" />
          {editingId ? 'Edit Department' : 'Add New Department'}
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="dexus-label">Assign to College *</label>
            <select
              value={form.collegeId}
              onChange={(e) => setForm((f) => ({ ...f, collegeId: e.target.value }))}
              className="dexus-input"
            >
              <option value="">Select college...</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="dexus-label">Department Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Data Science"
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
            {editingId ? 'Update Department' : 'Add Department'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ name: '', collegeId: colleges[0]?.id || '', active: true });
              }}
              className="rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Showing {filteredDepts.length} departments ({departments.filter((d) => d.isCustom).length} custom)
        </span>
        <select
          value={filterCollegeId}
          onChange={(e) => setFilterCollegeId(e.target.value)}
          className="dexus-input max-w-xs py-2 text-xs"
        >
          <option value="ALL">All Colleges</option>
          <option value="CUSTOM">Student-Created Custom Options</option>
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <AdminTableContainer>
        <AdminDataTable columns={DEPARTMENTS_COLUMNS} minWidthClass="min-w-[842px]">
          <AdminThead>
            <tr>
              <AdminTh>Department</AdminTh>
              <AdminTh>College</AdminTh>
              <AdminTh align="right">Participants</AdminTh>
              <AdminTh>Status</AdminTh>
              <AdminTh align="right">Actions</AdminTh>
            </tr>
          </AdminThead>
          <AdminTbody>
            {filteredDepts.length === 0 ? (
              <AdminEmptyRow colSpan={5} message="No departments match the current filter." />
            ) : (
              filteredDepts.map((d) => {
                const col = colleges.find((c) => c.id === d.collegeId);
                const stuCount = students.filter(
                  (s) =>
                    s.departmentId === d.id ||
                    (d.departmentId && s.departmentId === d.departmentId && s.collegeId === d.collegeId)
                ).length;
                return (
                  <AdminTr key={d.id}>
                    <AdminTd>
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span
                          title={d.name || undefined}
                          className="line-clamp-2 break-words font-semibold text-slate-900 dark:text-white"
                        >
                          {d.name || '—'}
                        </span>
                        {d.isCustom && (
                          <span className="shrink-0 rounded-full border border-fuchsia-400/35 bg-fuchsia-400/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-200">
                            Custom
                          </span>
                        )}
                      </div>
                      {d.isCustom && d.createdBy && (
                        <p
                          title={`Added by team UID: ${d.createdBy}`}
                          className="mt-0.5 truncate font-mono text-[10px] font-normal text-slate-500 dark:text-slate-400"
                        >
                          Added by team UID: {String(d.createdBy).slice(0, 10)}…
                        </p>
                      )}
                    </AdminTd>
                    <AdminTd>
                      <AdminCellText
                        value={col?.name || d.collegeName || d.collegeId}
                        lines={2}
                        className="text-slate-600 dark:text-slate-300"
                      />
                    </AdminTd>
                    <AdminTd align="right">
                      <span className="font-mono text-slate-600 dark:text-slate-300">{stuCount}</span>
                    </AdminTd>
                    <AdminTd>
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          d.active
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {d.active ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <XCircle className="h-3 w-3 shrink-0" />}
                        {d.active ? 'Active' : 'Inactive'}
                      </span>
                    </AdminTd>
                    <AdminTd align="right">
                      <AdminActionGroup>
                        <AdminIconButton
                          icon={Edit3}
                          label="Edit Department"
                          variant="neutral"
                          onClick={() => {
                            setEditingId(d.id);
                            setForm({
                              name: d.name || '',
                              collegeId: d.collegeId || '',
                              active: d.active !== false,
                            });
                          }}
                        />
                        <AdminIconButton
                          icon={Power}
                          label={d.active ? 'Deactivate Department' : 'Activate Department'}
                          variant={d.active ? 'rose' : 'cyan'}
                          onClick={async () => {
                            await updateDepartmentAdmin(d.id, { active: !d.active });
                            await onRefresh();
                          }}
                        />
                      </AdminActionGroup>
                    </AdminTd>
                  </AdminTr>
                );
              })
            )}
          </AdminTbody>
        </AdminDataTable>
      </AdminTableContainer>
    </div>
  );
}
