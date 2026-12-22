import { useState } from 'react';
import {
  ArrowUpRight,
  FileText,
  FolderOpen,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  AppAdminConfig,
  StudentSubmissionRecord,
} from '../types/agribusiness';
import { isValidEmailFormat, normalizeEmail } from '../utils/adminRoles';

interface AdminAccessViewProps {
  adminConfig: AppAdminConfig;
  currentAdminEmail: string;
  submissions: StudentSubmissionRecord[];
  onSaveBackupAdmins: (emails: string[]) => Promise<void>;
  onOpenSubmissionInAudit: (submission: StudentSubmissionRecord) => void;
  onOpenFileManager?: () => void;
}

export function AdminAccessView({
  adminConfig,
  currentAdminEmail,
  submissions,
  onSaveBackupAdmins,
  onOpenSubmissionInAudit,
  onOpenFileManager,
}: AdminAccessViewProps) {
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleAddBackupAdmin(e: React.FormEvent) {
    e.preventDefault();
    const clean = normalizeEmail(newEmail);
    setError(null);
    setNotice(null);

    if (!isValidEmailFormat(clean)) {
      setError('Masukkan alamat email Google yang valid (contoh: nama@mail.ugm.ac.id).');
      return;
    }
    if (clean === adminConfig.primaryAdminEmail) {
      setError('Email tersebut sudah terdaftar sebagai Admin Utama.');
      return;
    }
    if (adminConfig.backupAdminEmails.includes(clean)) {
      setError('Email tersebut sudah ada di daftar Admin Cadangan.');
      return;
    }

    setSaving(true);
    try {
      await onSaveBackupAdmins([...adminConfig.backupAdminEmails, clean]);
      setNewEmail('');
      setNotice(`Akun cadangan ${clean} berhasil ditambahkan.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan daftar admin cadangan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveBackupAdmin(targetEmail: string) {
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const next = adminConfig.backupAdminEmails.filter((e) => e !== targetEmail);
      await onSaveBackupAdmins(next);
      setNotice(`Akses admin untuk ${targetEmail} telah dicabut.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus admin cadangan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Pengaturan Keamanan &amp; Kotak Masuk Mahasiswa
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Akses Admin &amp; Berkas Masuk
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Atur akun Google cadangan yang berhak mengakses konsol penuh dosen/admin, serta periksa berkas skripsi (DOC/PDF) yang diunggah mahasiswa melalui Dashboard Mahasiswa.
          </p>
        </div>
        {onOpenFileManager && (
          <button
            type="button"
            onClick={onOpenFileManager}
            className="inline-flex items-center gap-2 rounded-md border border-[#143628]/30 bg-[#E8F0EB] px-4 py-2 text-xs font-semibold text-[#143628] hover:bg-[#DCE7DF] whitespace-nowrap shrink-0"
          >
            <FolderOpen className="h-4 w-4" />
            <span>Buka Manajemen Berkas</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs text-[#166534]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Backup Admin Manager */}
        <section className="xl:col-span-5 rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-[#143628]">
              <ShieldCheck className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-[#17211C]">
                Daftar Akun Admin
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#6C7A72]">
              Hanya akun utama dan akun cadangan di bawah ini yang dapat membuka fitur lengkap aplikasi dan seluruh modul AI.
            </p>
          </div>

          <div className="rounded-md border border-[#DCE6DF] bg-[#F4F8F5] px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#143628] flex items-center gap-1.5">
                <Lock className="h-3 w-3" />
                <span>Admin Utama (Terkunci)</span>
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#17211C] break-all">
                {adminConfig.primaryAdminEmail}
              </div>
            </div>
          </div>

          <form onSubmit={handleAddBackupAdmin} className="space-y-2.5">
            <label htmlFor="backup-admin-email" className="block text-xs font-medium text-[#17211C]">
              Tambah Akun Google Admin Cadangan
            </label>
            <div className="flex gap-2">
              <input
                id="backup-admin-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="email.backup@gmail.com"
                className="flex-1 min-w-0 rounded-md border border-[#DDE2DA] px-3 py-2 text-xs font-mono focus:border-[#143628] focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#143628] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </form>

          <div className="border-t border-[#EEF1EC] pt-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#526058]">
              Admin Cadangan ({adminConfig.backupAdminEmails.length})
            </h3>
            {adminConfig.backupAdminEmails.length === 0 ? (
              <p className="text-xs text-[#6C7A72]">
                Belum ada akun cadangan yang ditambahkan.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF1EC]">
                {adminConfig.backupAdminEmails.map((email) => (
                  <li key={email} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-[#17211C] break-all">{email}</span>
                    <button
                      type="button"
                      disabled={saving || email === normalizeEmail(currentAdminEmail)}
                      onClick={() => void handleRemoveBackupAdmin(email)}
                      title={
                        email === normalizeEmail(currentAdminEmail)
                          ? 'Tidak dapat mencabut akun yang sedang aktif'
                          : 'Cabut akses admin'
                      }
                      className="rounded p-1.5 text-[#6C7A72] hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Student Submissions Inbox */}
        <section className="xl:col-span-7 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
          <div className="border-b border-[#DDE2DA] px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17211C]">
                Berkas Skripsi Masuk dari Mahasiswa
              </h2>
              <p className="mt-0.5 text-xs text-[#6C7A72]">
                Dokumen DOC/DOCX/PDF yang diunggah mahasiswa siap dibuka langsung di modul Audit Skripsi.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#143628] whitespace-nowrap">
              {submissions.length} berkas
            </span>
          </div>

          {submissions.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-[#6C7A72]">
              Belum ada berkas yang diunggah melalui Portal Mahasiswa.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1EC]">
              {submissions.map((sub) => (
                <div key={sub.id} className="p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#17211C]">
                      <FileText className="h-4 w-4 text-[#143628] shrink-0" />
                      <span className="truncate">{sub.fileName}</span>
                    </div>
                    <div className="text-xs text-[#4D5B53]">
                      <span className="font-medium text-[#17211C]">{sub.studentName}</span> ({sub.nim}) · {sub.stageLabel}
                    </div>
                    <div className="text-[11px] text-[#6C7A72] font-mono">
                      {sub.fileType} · {(sub.fileSize / 1024).toFixed(1)} KB ·{' '}
                      {new Date(sub.createdAtIso).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                    {sub.notes && (
                      <p className="text-xs text-[#4D5B53] bg-[#F6F7F4] rounded px-3 py-1.5 mt-1.5">
                        Catatan: {sub.notes}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSubmissionInAudit(sub)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#143628] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] whitespace-nowrap shrink-0"
                  >
                    <span>Buka di Audit Skripsi</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
