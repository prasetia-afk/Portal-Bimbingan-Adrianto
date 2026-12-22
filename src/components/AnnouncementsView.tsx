import { useMemo, useState } from 'react';
import { CheckCircle2, Megaphone, Send, Trash2, Users } from 'lucide-react';
import type {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementRecord,
  StudentRecord,
} from '../types/agribusiness';

interface AnnouncementsViewProps {
  students: StudentRecord[];
  announcements: AnnouncementRecord[];
  onCreateAnnouncement: (payload: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    priority: AnnouncementPriority;
    targetAudience: AnnouncementAudience;
    targetStudentId?: string;
    targetStudentUid?: string;
    targetStudentEmail?: string;
    targetStudentName?: string;
  }) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
}

const CATEGORIES: AnnouncementCategory[] = [
  'Umum',
  'Jadwal Bimbingan',
  'Tenggat Revisi',
  'Seminar / Sidang',
];

const PRIORITIES: AnnouncementPriority[] = ['Normal', 'Penting', 'Mendesak'];

function priorityTextClass(priority: AnnouncementPriority): string {
  if (priority === 'Mendesak') return 'text-[#B91C1C] font-semibold';
  if (priority === 'Penting') return 'text-[#B45309] font-semibold';
  return 'text-[#4D5B53]';
}

export function AnnouncementsView({
  students,
  announcements,
  onCreateAnnouncement,
  onDeleteAnnouncement,
}: AnnouncementsViewProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('Umum');
  const [priority, setPriority] = useState<AnnouncementPriority>('Normal');
  const [targetAudience, setTargetAudience] = useState<AnnouncementAudience>('all');
  const [targetStudentId, setTargetStudentId] = useState(students[0]?.id ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [filterAudience, setFilterAudience] = useState<'all' | 'broadcast' | 'direct'>('all');
  const [pendingDelete, setPendingDelete] = useState<AnnouncementRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    if (filterAudience === 'broadcast') {
      return announcements.filter((a) => a.targetAudience === 'all');
    }
    if (filterAudience === 'direct') {
      return announcements.filter((a) => a.targetAudience === 'student');
    }
    return announcements;
  }, [announcements, filterAudience]);

  const broadcastCount = announcements.filter((a) => a.targetAudience === 'all').length;
  const urgentCount = announcements.filter((a) => a.priority === 'Mendesak').length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < 3 || cleanTitle.length > 160) {
      setError('Judul pengumuman wajib diisi antara 3 hingga 160 karakter.');
      return;
    }
    if (cleanBody.length < 5 || cleanBody.length > 3000) {
      setError('Isi pengumuman wajib diisi antara 5 hingga 3000 karakter.');
      return;
    }

    let targetStudent: StudentRecord | undefined;
    if (targetAudience === 'student') {
      targetStudent = students.find((s) => s.id === targetStudentId);
      if (!targetStudent) {
        setError('Pilih mahasiswa tujuan terlebih dahulu.');
        return;
      }
      if (!targetStudent.studentUid && !targetStudent.studentEmail) {
        setError(
          'Mahasiswa ini belum menautkan akun portal (UID/email). Minta mahasiswa mendaftar di portal terlebih dahulu.'
        );
        return;
      }
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await onCreateAnnouncement({
        title: cleanTitle,
        body: cleanBody,
        category,
        priority,
        targetAudience,
        targetStudentId: targetStudent?.id,
        targetStudentUid: targetStudent?.studentUid,
        targetStudentEmail: targetStudent?.studentEmail,
        targetStudentName: targetStudent?.name,
      });
      setTitle('');
      setBody('');
      setCategory('Umum');
      setPriority('Normal');
      setSuccess(
        targetAudience === 'all'
          ? 'Pengumuman berhasil dikirim ke seluruh portal mahasiswa.'
          : `Pengumuman berhasil dikirim khusus ke ${targetStudent?.name ?? 'mahasiswa tujuan'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pengumuman.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await onDeleteAnnouncement(pendingDelete.id);
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">Komunikasi Bimbingan</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#17211C]">
            Pengumuman Mahasiswa
          </h1>
          <p className="mt-2 text-sm text-[#4D5B53] max-w-2xl">
            Kirim informasi jadwal bimbingan, tenggat revisi, atau pemberitahuan seminar langsung ke tab Pengumuman di portal mahasiswa secara real-time.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <p className="text-xs text-[#6C7A72]">Total</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-[#17211C]">
              {announcements.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6C7A72]">Siaran Umum</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-[#143628]">
              {broadcastCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6C7A72]">Mendesak</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C]">
              {urgentCount}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-[#EEF1EC] pb-3">
            <Megaphone className="h-4 w-4 text-[#143628]" />
            <h2 className="font-display text-xl font-semibold text-[#17211C]">
              Tulis Pengumuman Baru
            </h2>
          </div>

          {error && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 text-xs text-[#166534] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div>
            <label htmlFor="ann-title" className="block text-xs font-medium text-[#17211C]">
              Judul Pengumuman
            </label>
            <input
              id="ann-title"
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="mis. Jadwal Bimbingan Pekan Depan & Tenggat Bab IV"
              className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#6C7A72] font-mono tabular-nums text-right">
              {title.length}/160
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ann-category" className="block text-xs font-medium text-[#17211C]">
                Kategori
              </label>
              <select
                id="ann-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ann-priority" className="block text-xs font-medium text-[#17211C]">
                Prioritas
              </label>
              <select
                id="ann-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
              >
                {PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#17211C]">Penerima</p>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFF2ED] rounded-md">
              <button
                type="button"
                onClick={() => setTargetAudience('all')}
                className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors ${
                  targetAudience === 'all'
                    ? 'bg-white text-[#143628] shadow-xs'
                    : 'text-[#4D5B53] hover:text-[#17211C]'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Semua Mahasiswa</span>
              </button>
              <button
                type="button"
                onClick={() => setTargetAudience('student')}
                className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors ${
                  targetAudience === 'student'
                    ? 'bg-white text-[#143628] shadow-xs'
                    : 'text-[#4D5B53] hover:text-[#17211C]'
                }`}
              >
                <span>Mahasiswa Tertentu</span>
              </button>
            </div>

            {targetAudience === 'student' && (
              <div className="pt-1">
                <label htmlFor="ann-student" className="block text-[11px] font-medium text-[#6C7A72]">
                  Pilih Mahasiswa Tujuan
                </label>
                <select
                  id="ann-student"
                  value={targetStudentId}
                  onChange={(e) => setTargetStudentId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
                >
                  {students.length === 0 && <option value="">Belum ada mahasiswa</option>}
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.nim}){s.studentEmail ? '' : ' — belum login portal'}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="ann-body" className="block text-xs font-medium text-[#17211C]">
              Isi Pengumuman
            </label>
            <textarea
              id="ann-body"
              required
              rows={5}
              maxLength={3000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Tuliskan instruksi lengkap, jadwal, atau catatan penting bagi mahasiswa..."
              className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm leading-relaxed focus:border-[#143628] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#6C7A72] font-mono tabular-nums text-right">
              {body.length}/3000
            </p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#143628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? 'Mengirim...' : 'Kirim ke Portal Mahasiswa'}</span>
            </button>
          </div>
        </form>

        <section className="xl:col-span-7 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
          <div className="border-b border-[#DDE2DA] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#17211C]">
              Riwayat Pengumuman Terkirim
            </h2>
            <div className="flex items-center gap-1 p-0.5 bg-[#EFF2ED] rounded-md text-xs">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'broadcast', label: 'Umum' },
                  { id: 'direct', label: 'Khusus' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilterAudience(item.id)}
                  className={`px-2.5 py-1 rounded font-medium ${
                    filterAudience === item.id
                      ? 'bg-white text-[#143628] shadow-xs'
                      : 'text-[#4D5B53] hover:text-[#17211C]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-14 text-center text-xs text-[#6C7A72]">
              Belum ada pengumuman yang dikirim pada kategori ini.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1EC]">
              {filtered.map((item) => (
                <article key={item.id} className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6C7A72]">
                        <span className={priorityTextClass(item.priority)}>{item.priority}</span>
                        <span>·</span>
                        <span>{item.category}</span>
                        <span>·</span>
                        <span>
                          {item.targetAudience === 'all'
                            ? 'Semua Mahasiswa'
                            : `Khusus: ${item.targetStudentName || item.targetStudentEmail || 'Mahasiswa'}`}
                        </span>
                        <span>·</span>
                        <span className="font-mono">
                          {new Date(item.createdAtIso).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#17211C] break-words">
                        {item.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Hapus pengumuman ${item.title}`}
                      className="shrink-0 rounded-md p-1.5 text-[#6C7A72] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-[#4D5B53] whitespace-pre-line break-words">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-ann-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[#DDE2DA] bg-white p-6 space-y-4 shadow-xl">
            <h3 id="del-ann-title" className="font-display text-lg font-semibold text-[#17211C]">
              Hapus Pengumuman?
            </h3>
            <p className="text-xs leading-relaxed text-[#4D5B53]">
              Pengumuman <strong>{pendingDelete.title}</strong> akan dihapus permanen dan tidak lagi tampil di portal mahasiswa.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="rounded-md bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
