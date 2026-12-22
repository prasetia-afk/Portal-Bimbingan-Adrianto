import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CalendarPlus,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { ANALYSIS_CLUSTERS } from '../data/knowledgeBase';
import type {
  Concentration,
  ExtractedDocumentResult,
  StudentRecord,
  ThesisStage,
  WeeklyLogRecord,
  WeeklyLogStatus,
} from '../types/agribusiness';
import {
  clampPercent,
  getCheckInStatus,
  summarizeCohort,
} from '../utils/rubric';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';

interface OverviewViewProps {
  students: StudentRecord[];
  weeklyLogs: WeeklyLogRecord[];
  onAddStudent: (student: Omit<StudentRecord, 'id' | 'ownerId' | 'createdAtIso' | 'updatedAtIso'>) => Promise<void>;
  onLogProgress: (
    studentId: string,
    payload: {
      weekNumber: number;
      milestone: string;
      progressDelta: number;
      newStage: ThesisStage;
      blocker: string;
      advisorNote: string;
      nextTarget: string;
      status: WeeklyLogStatus;
    }
  ) => Promise<void>;
  onSelectForAudit: (studentId: string) => void;
  onSelectForDefense: (studentId: string) => void;
  isSignedIn: boolean;
  onSeedCloud?: () => Promise<void>;
}

const STAGES: ThesisStage[] = [
  'Proposal',
  'Turun Lapang',
  'Olah Data',
  'Draft Bab IV-V',
  'Siap Sidang',
  'Pascasidang',
];

function verdictTextClass(status: string) {
  if (status === 'Layak Seminar / Sidang' || status === 'On Track') return 'text-[#15803D]';
  if (status === 'Revisi Minor' || status === 'Perlu Perhatian') return 'text-[#B45309]';
  return 'text-[#B91C1C]';
}

export function OverviewView({
  students,
  weeklyLogs,
  onAddStudent,
  onLogProgress,
  onSelectForAudit,
  onSelectForDefense,
  isSignedIn,
  onSeedCloud,
}: OverviewViewProps) {
  const [filter, setFilter] = useState<'Semua' | 'On Track' | 'Perlu Perhatian' | 'Terlambat'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [activeStudentId, setActiveStudentId] = useState<string>(students[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add Student Form state
  const [newNim, setNewNim] = useState('');
  const [newName, setNewName] = useState('');
  const [newConcentration, setNewConcentration] = useState<Concentration>('Agribisnis');
  const [newStage, setNewStage] = useState<ThesisStage>('Proposal');
  const [newTitle, setNewTitle] = useState('');
  const [newCluster, setNewCluster] = useState(ANALYSIS_CLUSTERS[0].cluster);
  const [newMethod, setNewMethod] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');

  // Log Weekly Progress Form state
  const [logWeek, setLogWeek] = useState(14);
  const [logMilestone, setLogMilestone] = useState('');
  const [logDelta, setLogDelta] = useState(5);
  const [logStage, setLogStage] = useState<ThesisStage>('Olah Data');
  const [logBlocker, setLogBlocker] = useState('');
  const [logNote, setLogNote] = useState('');
  const [logNextTarget, setLogNextTarget] = useState('');
  const [logStatus, setLogStatus] = useState<WeeklyLogStatus>('On Track');
  const [logDocMeta, setLogDocMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);

  const cohort = useMemo(() => summarizeCohort(students), [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const checkStatus = getCheckInStatus(s.daysSinceCheckIn);
      if (filter !== 'Semua' && checkStatus !== filter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nim.toLowerCase().includes(q) ||
        s.thesisTitle.toLowerCase().includes(q) ||
        s.researchMethod.toLowerCase().includes(q)
      );
    });
  }, [students, filter, searchQuery]);

  const chartData = useMemo(
    () =>
      students.map((s) => ({
        name: s.name.split(' ')[0],
        progres: s.progressPercent,
        kesiapan: s.readinessScore,
      })),
    [students]
  );

  const studentNameMap = useMemo(
    () => Object.fromEntries(students.map((s) => [s.id, s.name])),
    [students]
  );

  function openLogModal(student?: StudentRecord) {
    const target = student ?? students[0];
    if (!target) return;
    setActiveStudentId(target.id);
    setLogStage(target.stage);
    setLogNextTarget(target.nextTarget);
    setLogWeek(Math.min(20, Math.max(1, weeklyLogs.filter((l) => l.studentId === target.id).length + 1)));
    setErrorMessage(null);
    setShowLogModal(true);
  }

  async function handleSubmitStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newNim.trim() || newTitle.trim().length < 5) {
      setErrorMessage('Nama, NIM, dan judul skripsi (minimal 5 karakter) wajib diisi.');
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    try {
      await onAddStudent({
        nim: newNim.trim(),
        name: newName.trim(),
        concentration: newConcentration,
        stage: newStage,
        thesisTitle: newTitle.trim(),
        analysisCluster: newCluster,
        researchMethod: newMethod.trim() || 'Perlu ditetapkan',
        studentEmail: newStudentEmail.trim().toLowerCase() || undefined,
        progressPercent: newStage === 'Proposal' ? 15 : 40,
        readinessScore: 55,
        readinessStatus: 'Revisi Mayor',
        lastCheckInDate: new Date().toISOString().slice(0, 10),
        nextTarget: 'Finalisasi matriks keselarasan Bab I–III',
        daysSinceCheckIn: 0,
      });
      setShowAddStudent(false);
      setNewNim('');
      setNewName('');
      setNewTitle('');
      setNewMethod('');
      setNewStudentEmail('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal menambah mahasiswa.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitLog(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStudentId || logMilestone.trim().length < 3) {
      setErrorMessage('Pilih mahasiswa dan isi capaian mingguan minimal 3 karakter.');
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    try {
      await onLogProgress(activeStudentId, {
        weekNumber: Number(logWeek) || 1,
        milestone: logMilestone.trim(),
        progressDelta: clampPercent(Math.abs(Number(logDelta) || 0)) * (Number(logDelta) < 0 ? -1 : 1),
        newStage: logStage,
        blocker: logBlocker.trim(),
        advisorNote: logNote.trim(),
        nextTarget: logNextTarget.trim(),
        status: logStatus,
      });
      setShowLogModal(false);
      setLogMilestone('');
      setLogBlocker('');
      setLogNote('');
      setLogDocMeta(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal menyimpan log progres.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Command Center · Pembimbingan Skripsi & Progres Riset
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Pelacakan Progres Mingguan
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Pantau kemajuan mahasiswa bimbingan lintas tahap proposal hingga siap sidang, identifikasi keterlambatan melapor (&gt;14 hari), dan catat capaian mingguan secara terstruktur.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isSignedIn && students.length === 0 && onSeedCloud && (
            <button
              type="button"
              onClick={onSeedCloud}
              className="inline-flex items-center gap-2 rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] whitespace-nowrap"
            >
              <span>Muat 6 Mahasiswa Contoh</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openLogModal()}
            disabled={students.length === 0}
            className="inline-flex items-center gap-2 rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] transition-colors hover:bg-[#EFF2ED] disabled:opacity-50 whitespace-nowrap"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Catat Progres</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setShowAddStudent(true);
            }}
            className="inline-flex items-center gap-2 rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4A37] whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" />
            <span>Tambah Mahasiswa</span>
          </button>
        </div>
      </div>

      {/* KPI Strip (single elevation, flat hairlines, no pill clutter) */}
      <section aria-label="Ringkasan bimbingan" className="grid grid-cols-2 lg:grid-cols-4 border border-[#DDE2DA] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DDE2DA] rounded-lg overflow-hidden">
        <div className="p-5">
          <p className="text-xs font-medium text-[#6C7A72]">Mahasiswa Bimbingan</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#17211C]">
            {cohort.total}
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Aktif semester ini</p>
        </div>
        <div className="p-5 border-l border-[#DDE2DA] lg:border-l-0">
          <p className="text-xs font-medium text-[#6C7A72]">Rata-rata Progres</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#17211C]">
            {cohort.avgProgress}%
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Skor kesiapan rata-rata {cohort.avgReadiness}/100</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#6C7A72]">Layak Seminar / Sidang</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#15803D]">
            {cohort.readyCount}
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Ambang skor rubrik ≥ 85</p>
        </div>
        <div className="p-5 border-l border-[#DDE2DA] lg:border-l-0">
          <p className="text-xs font-medium text-[#6C7A72]">Perlu Tindak Lanjut</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#B91C1C]">
            {cohort.overdueCount}
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Tidak melapor &gt; 14 hari ({cohort.attentionCount} perhatian)</p>
        </div>
      </section>

      {/* Full-width Cohort Table (no horizontal clipping at 1440px) */}
      <section className="bg-white border border-[#DDE2DA] rounded-lg overflow-hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#DDE2DA] p-4">
          <div className="flex items-center gap-1 p-1 bg-[#EFF2ED] rounded-md overflow-x-auto">
            {(['Semua', 'On Track', 'Perlu Perhatian', 'Terlambat'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-white text-[#17211C] shadow-xs'
                    : 'text-[#4D5B53] hover:text-[#17211C]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7A72]" />
            <label htmlFor="cohort-search" className="sr-only">Cari mahasiswa atau judul</label>
            <input
              id="cohort-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIM, metode..."
              className="w-full rounded-md border border-[#DDE2DA] bg-[#F6F7F4] py-1.5 pl-8 pr-3 text-xs text-[#17211C] placeholder:text-[#6C7A72] focus:border-[#143628] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#17211C]">Belum ada mahasiswa yang cocok</p>
            <p className="mt-1 text-xs text-[#6C7A72]">
              Ubah filter pencarian atau tambahkan mahasiswa bimbingan baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE2DA] bg-[#FAFBFA] text-[11px] font-semibold text-[#526058]">
                  <th className="py-3 px-5">Mahasiswa & Judul</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tahap & Metode</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Progres</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Skor AI</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status Lapor</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EC] text-sm">
                {filteredStudents.map((student) => {
                  const checkStatus = getCheckInStatus(student.daysSinceCheckIn);
                  return (
                    <tr key={student.id} className="hover:bg-[#F9FAF8] transition-colors align-top">
                      <td className="py-3.5 px-5 max-w-md">
                        <div className="font-semibold text-[#17211C]">{student.name}</div>
                        <div className="mt-0.5 text-xs text-[#6C7A72] tabular-nums">
                          {student.nim} · {student.concentration}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4D5B53] line-clamp-2">
                          {student.thesisTitle}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-[#17211C]">{student.stage}</div>
                        <div className="mt-0.5 text-[11px] text-[#6C7A72] max-w-[200px] truncate" title={student.researchMethod}>
                          {student.researchMethod}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold tabular-nums text-[#17211C]">
                          {student.progressPercent}%
                        </div>
                        <div className="mt-1.5 ml-auto h-1.5 w-20 rounded-full bg-[#E5EAE3] overflow-hidden">
                          <div
                            className="h-full bg-[#143628]"
                            style={{ width: `${clampPercent(student.progressPercent)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className={`font-mono text-xs font-semibold tabular-nums ${verdictTextClass(student.readinessStatus)}`}>
                          {student.readinessScore}/100
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6C7A72]">
                          {student.readinessStatus}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className={`text-xs font-semibold ${verdictTextClass(checkStatus)}`}>
                          {checkStatus}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6C7A72] tabular-nums">
                          {student.daysSinceCheckIn === 0
                            ? 'Hari ini'
                            : `${student.daysSinceCheckIn} hari lalu`}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openLogModal(student)}
                            className="text-xs font-medium text-[#4D5B53] hover:text-[#17211C] underline-offset-2 hover:underline"
                            aria-label={`Catat progres untuk ${student.name}`}
                          >
                            Log
                          </button>
                          <span className="text-[#CBD3C9]" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onSelectForAudit(student.id)}
                            className="text-xs font-medium text-[#143628] hover:underline underline-offset-2"
                            aria-label={`Audit skripsi ${student.name}`}
                          >
                            Audit
                          </button>
                          <span className="text-[#CBD3C9]" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onSelectForDefense(student.id)}
                            className="text-xs font-medium text-[#143628] hover:underline underline-offset-2 inline-flex items-center gap-0.5"
                            aria-label={`Simulasi sidang ${student.name}`}
                          >
                            Sidang
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom Split: Chart + Weekly Progress Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 bg-white border border-[#DDE2DA] rounded-lg p-5">
          <h2 className="font-display text-lg font-semibold text-[#17211C]">
            Progres vs Kesiapan
          </h2>
          <p className="mt-1 text-xs text-[#6C7A72]">
            Perbandingan persentase penyelesaian naskah terhadap skor rubrik 100 poin.
          </p>
          <div className="mt-5 h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4D5B53' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6C7A72' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DDE2DA',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="progres" name="Progres (%)" fill="#143628" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="kesiapan" name="Skor Kesiapan" fill="#84A995" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#6C7A72]">
                Tambahkan mahasiswa untuk menampilkan grafik.
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center gap-4 border-t border-[#EEF1EC] pt-3 text-xs text-[#4D5B53]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#143628]" aria-hidden="true" />
              Progres (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#84A995]" aria-hidden="true" />
              Skor Rubrik
            </span>
          </div>
        </section>

        <section className="xl:col-span-7 bg-white border border-[#DDE2DA] rounded-lg overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#DDE2DA] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#17211C]">
              Log Bimbingan Mingguan Terbaru
            </h2>
            <p className="text-xs text-[#6C7A72]">
              Rekam jejak capaian, kendala lapangan, dan arahan dosen pembimbing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLogModal()}
            disabled={students.length === 0}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143628] hover:underline disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Log</span>
          </button>
        </div>
        {weeklyLogs.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#6C7A72]">
            Belum ada catatan progres mingguan. Klik &ldquo;Catat Progres&rdquo; untuk memulai.
          </div>
        ) : (
          <div className="divide-y divide-[#EEF1EC]">
            {weeklyLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 px-5 py-4 text-sm">
                <div className="md:col-span-3">
                  <div className="font-semibold text-[#17211C]">
                    {studentNameMap[log.studentId] ?? 'Mahasiswa'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#6C7A72] tabular-nums">
                    <div>Minggu ke-{log.weekNumber}</div>
                    <div className="whitespace-nowrap">{log.logDate}</div>
                  </div>
                </div>
                <div className="md:col-span-6 space-y-1">
                  <p className="text-xs font-medium text-[#17211C]">{log.milestone}</p>
                  {log.blocker && (
                    <p className="text-xs text-[#6C7A72]">
                      Kendala: {log.blocker}
                    </p>
                  )}
                  {log.advisorNote && (
                    <p className="text-xs text-[#143628]">
                      Arahan: {log.advisorNote}
                    </p>
                  )}
                </div>
                <div className="md:col-span-3 flex md:flex-col md:items-end justify-between gap-1 text-xs">
                  <span className={`font-semibold ${verdictTextClass(log.status)}`}>
                    {log.status}
                  </span>
                  <span className="font-mono tabular-nums text-[#4D5B53]">
                    {log.progressDelta >= 0 ? `+${log.progressDelta}%` : `${log.progressDelta}%`} progres
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
        </section>
      </div>

      {/* Modal: Tambah Mahasiswa */}
      {showAddStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-student-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#DDE2DA] bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DDE2DA] px-5 py-4">
              <h2 id="add-student-title" className="font-display text-lg font-semibold text-[#17211C]">
                Tambah Mahasiswa Bimbingan
              </h2>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setShowAddStudent(false)}
                className="rounded p-1 text-[#6C7A72] hover:bg-[#EFF2ED] hover:text-[#17211C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitStudent} className="p-5 space-y-4">
              {errorMessage && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {errorMessage}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="std-name" className="block text-xs font-medium text-[#17211C]">
                    Nama Lengkap
                  </label>
                  <input
                    id="std-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="mis. Aulia Rahman"
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="std-nim" className="block text-xs font-medium text-[#17211C]">
                    NIM
                  </label>
                  <input
                    id="std-nim"
                    type="text"
                    required
                    value={newNim}
                    onChange={(e) => setNewNim(e.target.value)}
                    placeholder="23/512000/PN/18200"
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm font-mono focus:border-[#143628] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="std-conc" className="block text-xs font-medium text-[#17211C]">
                    Minat / Konsentrasi
                  </label>
                  <select
                    id="std-conc"
                    value={newConcentration}
                    onChange={(e) => setNewConcentration(e.target.value as Concentration)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  >
                    <option value="Agribisnis">Agribisnis</option>
                    <option value="Ekonomi Pertanian">Ekonomi Pertanian</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="std-stage" className="block text-xs font-medium text-[#17211C]">
                    Tahap Saat Ini
                  </label>
                  <select
                    id="std-stage"
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as ThesisStage)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="std-title" className="block text-xs font-medium text-[#17211C]">
                  Judul Tugas Akhir / Skripsi
                </label>
                <textarea
                  id="std-title"
                  required
                  rows={2}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Tuliskan judul penelitian mahasiswa..."
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="std-cluster" className="block text-xs font-medium text-[#17211C]">
                    Klaster Analisis
                  </label>
                  <select
                    id="std-cluster"
                    value={newCluster}
                    onChange={(e) => setNewCluster(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
                  >
                    {ANALYSIS_CLUSTERS.map((c) => (
                      <option key={c.id} value={c.cluster}>{c.cluster}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="std-method" className="block text-xs font-medium text-[#17211C]">
                    Alat Analisis Utama
                  </label>
                  <input
                    id="std-method"
                    type="text"
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value)}
                    placeholder="mis. SFA, Logit, Hayami, PAM"
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="std-email" className="block text-xs font-medium text-[#17211C]">
                  Email Google Mahasiswa (opsional, untuk sinkronisasi Portal Mahasiswa)
                </label>
                <input
                  id="std-email"
                  type="email"
                  value={newStudentEmail}
                  onChange={(e) => setNewStudentEmail(e.target.value)}
                  placeholder="mis. mahasiswa@mail.ugm.ac.id"
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EEF1EC]">
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="rounded-md border border-[#DDE2DA] px-4 py-2 text-xs font-medium text-[#4D5B53] hover:bg-[#EFF2ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Mahasiswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Catat Progres Mingguan */}
      {showLogModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-progress-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#DDE2DA] bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DDE2DA] px-5 py-4">
              <h2 id="log-progress-title" className="font-display text-lg font-semibold text-[#17211C]">
                Catat Progres Mingguan
              </h2>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setShowLogModal(false)}
                className="rounded p-1 text-[#6C7A72] hover:bg-[#EFF2ED] hover:text-[#17211C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitLog} className="p-5 space-y-4">
              {errorMessage && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {errorMessage}
                </div>
              )}
              <div>
                <label htmlFor="log-student" className="block text-xs font-medium text-[#17211C]">
                  Mahasiswa
                </label>
                <select
                  id="log-student"
                  value={activeStudentId}
                  onChange={(e) => setActiveStudentId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.nim})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="log-week" className="block text-xs font-medium text-[#17211C]">
                    Minggu ke-
                  </label>
                  <input
                    id="log-week"
                    type="number"
                    min={1}
                    max={52}
                    value={logWeek}
                    onChange={(e) => setLogWeek(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm font-mono tabular-nums focus:border-[#143628] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="log-delta" className="block text-xs font-medium text-[#17211C]">
                    Perubahan (%)
                  </label>
                  <input
                    id="log-delta"
                    type="number"
                    min={-50}
                    max={50}
                    value={logDelta}
                    onChange={(e) => setLogDelta(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm font-mono tabular-nums focus:border-[#143628] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="log-status" className="block text-xs font-medium text-[#17211C]">
                    Status
                  </label>
                  <select
                    id="log-status"
                    value={logStatus}
                    onChange={(e) => setLogStatus(e.target.value as WeeklyLogStatus)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-2.5 py-2 text-xs focus:border-[#143628] focus:outline-none"
                  >
                    <option value="On Track">On Track</option>
                    <option value="Perlu Perhatian">Perlu Perhatian</option>
                    <option value="Terlambat">Terlambat</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="log-stage" className="block text-xs font-medium text-[#17211C]">
                  Pembaruan Tahap Skripsi
                </label>
                <select
                  id="log-stage"
                  value={logStage}
                  onChange={(e) => setLogStage(e.target.value as ThesisStage)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="log-milestone" className="block text-xs font-medium text-[#17211C]">
                  Capaian Minggu Ini
                </label>
                <input
                  id="log-milestone"
                  type="text"
                  required
                  value={logMilestone}
                  onChange={(e) => setLogMilestone(e.target.value)}
                  placeholder="mis. Selesai tabulasi 80 responden dan uji validitas"
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="log-blocker" className="block text-xs font-medium text-[#17211C]">
                  Kendala / Anomali (opsional)
                </label>
                <input
                  id="log-blocker"
                  type="text"
                  value={logBlocker}
                  onChange={(e) => setLogBlocker(e.target.value)}
                  placeholder="mis. Data TKDK belum dipisahkan"
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="log-note" className="block text-xs font-medium text-[#17211C]">
                  Arahan Dosen Pembimbing
                </label>
                <textarea
                  id="log-note"
                  rows={2}
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="Tindak lanjut yang wajib dikerjakan minggu depan..."
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <DocumentUploadDropzone
                compact
                label="Lampiran Catatan / Laporan Mingguan (.doc, .docx, .pdf)"
                uploadedMeta={logDocMeta}
                onExtracted={(res) => {
                  setLogDocMeta({
                    fileName: res.fileName,
                    fileSize: res.fileSize,
                    fileType: res.fileType,
                    charCount: res.charCount,
                  });
                  if (!logMilestone.trim()) {
                    setLogMilestone(`Laporan ${res.fileName.replace(/\.(docx?|pdf|txt)$/i, '')}`.slice(0, 140));
                  }
                  setLogNote((prev) =>
                    prev ? prev : res.text.replace(/\s+/g, ' ').trim().slice(0, 520)
                  );
                }}
                onClear={() => setLogDocMeta(null)}
              />
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EEF1EC]">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="rounded-md border border-[#DDE2DA] px-4 py-2 text-xs font-medium text-[#4D5B53] hover:bg-[#EFF2ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
