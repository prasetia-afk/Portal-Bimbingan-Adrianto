import { useState } from 'react';
import type { User } from 'firebase/auth';
import { GraduationCap, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import type { AppTheme } from '../types/agribusiness';
import { ThemeSwitcher } from './ThemeSwitcher';

interface AuthGateProps {
  user: User | null;
  authBusy: boolean;
  errorMessage: string | null;
  selectedPortal: 'admin' | 'student';
  onSelectPortal: (portal: 'admin' | 'student') => void;
  onSignIn: (portal: 'admin' | 'student') => void;
  onSignOut: () => void;
  deniedAdminEmail?: string | null;
  theme?: AppTheme;
  onSelectTheme?: (theme: AppTheme) => void;
}

export function AuthGate({
  user,
  authBusy,
  errorMessage,
  selectedPortal,
  onSelectPortal,
  onSignIn,
  onSignOut,
  deniedAdminEmail,
  theme = 'botani',
  onSelectTheme,
}: AuthGateProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#17211C] flex flex-col">
      <header className="border-b border-[#DDE2DA] bg-white/90 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo.png"
            alt="Logo Sistem Bimbingan Agribisnis"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover border border-black/10 shrink-0"
          />
          <div className="font-display text-lg font-semibold tracking-tight text-[#143628] truncate">
            Sistem Bimbingan Agribisnis
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-[#6C7A72] hidden md:inline">
            Prodi Ekonomi Pertanian & Agribisnis
          </span>
          {onSelectTheme && (
            <ThemeSwitcher
              theme={theme}
              onSelectTheme={onSelectTheme}
              variant={theme === 'studio' ? 'dark' : theme === 'jurnal' ? 'editorial' : 'light'}
            />
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div
          className={`w-full overflow-hidden border border-[#DDE2DA] bg-white shadow-xs ${
            theme === 'jurnal'
              ? 'max-w-[680px] rounded-xs flex flex-col'
              : theme === 'studio'
                ? 'max-w-[920px] grid grid-cols-1 md:grid-cols-12 rounded-2xl'
                : 'max-w-[960px] grid grid-cols-1 md:grid-cols-12 rounded-xl'
          }`}
        >
          {/* Archival / Masthead panel */}
          <div
            className={`studio-hero-panel bg-[#143628] text-[#ECF2EE] flex flex-col justify-between ${
              theme === 'jurnal'
                ? 'p-7 sm:p-8 gap-4 border-b border-[#D6CFC2]'
                : 'md:col-span-5 p-7 sm:p-9 gap-8'
            }`}
          >
            <div>
              <img
                src="/logo.png"
                alt="Emblem Akademik Agribisnis"
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-xl object-cover border border-white/20 mb-4 shadow-xs"
              />
              <p className="text-[11px] font-mono tracking-wide text-[#E2E8E4]/80 uppercase">
                Portal Akademik
              </p>
              <h1
                className={`mt-2.5 font-display font-semibold leading-tight text-white ${
                  theme === 'jurnal' ? 'text-3xl sm:text-4xl' : 'text-3xl'
                }`}
              >
                {selectedPortal === 'admin'
                  ? 'Ruang Kerja Adrianto'
                  : 'Portal Mahasiswa Bimbingan'}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#E2ECE6]">
                {selectedPortal === 'admin'
                  ? 'Akses khusus guna mengelola bimbingan skripsi, telaah manuskrip, dan evaluasi penelitian.'
                  : 'Daftarkan data tugas akhir Anda, unggah draf skripsi dalam format DOC atau PDF, lihat lembar pemeriksaan lengkap dari dosen, dan berlatih simulasi sidang mandiri.'}
              </p>
            </div>

            <div className="border-t border-white/15 pt-4 space-y-1 text-xs text-[#E2ECE6]/85">
              {selectedPortal === 'admin' ? (
                <p className="text-white font-medium">Akses Terbatas</p>
              ) : (
                <>
                  <p className="text-white font-medium">Tahapan Mahasiswa</p>
                  <p>Pendaftaran · Unggah Berkas · Hasil Evaluasi · Latihan Sidang</p>
                </>
              )}
            </div>
          </div>

          {/* Auth controls */}
          <div
            className={`p-7 sm:p-10 flex flex-col justify-center space-y-6 ${
              theme === 'jurnal' ? '' : 'md:col-span-7'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-[#6C7A72]">Pilih Portal Masuk</p>
              <div className="mt-2 grid grid-cols-2 gap-2 p-1 bg-[#EFF2ED] rounded-lg">
                <button
                  type="button"
                  onClick={() => onSelectPortal('admin')}
                  className={`flex items-center justify-center gap-2 rounded-md py-2.5 text-xs font-semibold transition-colors ${
                    selectedPortal === 'admin'
                      ? 'bg-white text-[#143628] shadow-xs'
                      : 'text-[#4D5B53] hover:text-[#17211C]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Dosen / Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPortal('student')}
                  className={`flex items-center justify-center gap-2 rounded-md py-2.5 text-xs font-semibold transition-colors ${
                    selectedPortal === 'student'
                      ? 'bg-white text-[#143628] shadow-xs'
                      : 'text-[#4D5B53] hover:text-[#17211C]'
                  }`}
                >
                  <GraduationCap className="h-4 w-4" />
                  <span>Mahasiswa</span>
                </button>
              </div>
            </div>

            {deniedAdminEmail && selectedPortal === 'admin' && (
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-2 text-xs text-[#991B1B]">
                <p className="font-semibold">Akun ini tidak memiliki hak akses Admin</p>
                <p className="leading-relaxed">
                  Email <span className="font-mono break-all">{deniedAdminEmail}</span> belum terdaftar sebagai akun utama maupun admin cadangan. Silakan masuk melalui <strong>Portal Mahasiswa</strong> atau ganti akun Google Anda.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectPortal('student')}
                    className="rounded-md bg-[#143628] px-3 py-1.5 font-medium text-white hover:bg-[#1D4A37]"
                  >
                    Buka Portal Mahasiswa
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 rounded-md border border-[#FCA5A5] bg-white px-3 py-1.5 font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Ganti Akun Google</span>
                  </button>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
                {errorMessage}
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm text-[#4D5B53] leading-relaxed">
                {selectedPortal === 'admin'
                  ? 'Masuk menggunakan akun Google admin utama atau akun admin cadangan yang telah ditambahkan.'
                  : 'Masuk menggunakan akun Google Anda untuk mendaftar sebagai mahasiswa bimbingan, mengunggah berkas skripsi, dan melihat hasil pemeriksaan.'}
              </p>

              {!user ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onMouseEnter={() => setHovered(true)}
                  onMouseLeave={() => setHovered(false)}
                  onClick={() => onSignIn(selectedPortal)}
                  className={`flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#143628] px-5 py-3 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                    hovered ? 'bg-[#1D4A37]' : ''
                  }`}
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {authBusy
                      ? 'Menghubungkan ke Google...'
                      : selectedPortal === 'admin'
                        ? 'Masuk Admin dengan Google'
                        : 'Masuk Mahasiswa dengan Google'}
                  </span>
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="rounded-md border border-[#DDE2DA] bg-[#F6F7F4] px-4 py-2.5 text-xs">
                    <p className="text-[#6C7A72]">Sedang masuk sebagai:</p>
                    <p className="font-mono font-medium text-[#17211C] break-all">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedPortal === 'student' && (
                      <button
                        type="button"
                        onClick={() => onSelectPortal('student')}
                        className="flex-1 rounded-lg bg-[#143628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37]"
                      >
                        Lanjutkan ke Dashboard Mahasiswa
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C5CEC2] bg-white px-4 py-2.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
