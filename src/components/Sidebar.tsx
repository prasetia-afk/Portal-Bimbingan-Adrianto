import type { User } from 'firebase/auth';
import {
  BookOpenCheck,
  ClipboardCheck,
  FileSearch,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquareText,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppView } from '../types/agribusiness';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  overdueCount: number;
  pendingDefenseCount?: number;
  totalFilesCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Progres Mingguan', icon: LayoutDashboard },
  { id: 'auditor', label: 'Audit Skripsi & AI', icon: ClipboardCheck },
  { id: 'defense', label: 'Simulasi Sidang', icon: GraduationCap },
  { id: 'manuscript', label: 'Review Manuskrip', icon: BookOpenCheck },
  { id: 'sparring', label: 'Diskusi Ilmiah', icon: MessageSquareText },
  { id: 'forensics', label: 'Forensik Data', icon: FileSearch },
  { id: 'curriculum', label: 'Kurikulum & Hibah', icon: Scale },
  { id: 'files', label: 'Manajemen Berkas', icon: FolderOpen },
  { id: 'adminAccess', label: 'Akses Admin', icon: ShieldCheck },
];

export function Sidebar({
  activeView,
  onSelectView,
  overdueCount,
  pendingDefenseCount = 0,
  totalFilesCount = 0,
  mobileOpen,
  onCloseMobile,
  user,
  authBusy,
  onSignIn,
  onSignOut,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-[#143628] text-[#ECF2EE]">
      <div className="flex items-center justify-between px-5 py-6 border-b border-white/10">
        <div>
          <div className="font-display text-xl font-semibold tracking-tight text-white">
            AgriProf Co-Pilot
          </div>
          <p className="mt-0.5 text-xs text-[#A8BCB1]">
            Asisten Akademik Agribisnis
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden rounded-md p-1.5 text-[#A8BCB1] hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white/14 text-white'
                  : 'text-[#C2D1C8] hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'overview' && overdueCount > 0 && (
                <span
                  className="font-mono text-xs tabular-nums text-[#FCD34D]"
                  aria-label={`${overdueCount} mahasiswa terlambat`}
                >
                  {overdueCount}
                </span>
              )}
              {item.id === 'defense' && pendingDefenseCount > 0 && (
                <span
                  className="font-mono text-xs tabular-nums text-[#FCD34D]"
                  aria-label={`${pendingDefenseCount} pengajuan simulasi sidang`}
                >
                  {pendingDefenseCount}
                </span>
              )}
              {item.id === 'files' && totalFilesCount > 0 && (
                <span
                  className="font-mono text-xs tabular-nums text-[#86EFAC]"
                  aria-label={`${totalFilesCount} total berkas`}
                >
                  {totalFilesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        {user ? (
          <div className="space-y-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white">
                {user.displayName || 'Dosen Pembimbing'}
              </p>
              <p className="truncate text-xs text-[#A8BCB1]">
                {user.email}
              </p>
              <p className="mt-1 text-[11px] text-[#86A895]">
                Tersinkronisasi ke Cloud
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed text-[#A8BCB1]">
              Mode lokal aktif. Masuk dengan Google untuk menyimpan riwayat lintas perangkat.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-white px-3 py-2 text-xs font-semibold text-[#143628] transition-colors hover:bg-[#EAF1EC] disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{authBusy ? 'Memproses...' : 'Masuk dengan Google'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#DDE2DA] sticky top-0 h-screen">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup latar belakang menu"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/40"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
