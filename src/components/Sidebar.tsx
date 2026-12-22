import type { User } from 'firebase/auth';
import {
  BookOpenCheck,
  ClipboardCheck,
  Eye,
  FileSearch,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppTheme, AppView } from '../types/agribusiness';
import { ThemeSwitcher } from './ThemeSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  overdueCount: number;
  pendingDefenseCount?: number;
  totalFilesCount?: number;
  announcementCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenMobile?: () => void;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  theme: AppTheme;
  onSelectTheme: (theme: AppTheme) => void;
  onOpenStudentPreview?: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Progres Mingguan', shortLabel: 'Progres', icon: LayoutDashboard },
  { id: 'auditor', label: 'Audit Skripsi & AI', shortLabel: 'Audit', icon: ClipboardCheck },
  { id: 'defense', label: 'Simulasi Sidang', shortLabel: 'Sidang', icon: GraduationCap },
  { id: 'manuscript', label: 'Review Manuskrip', shortLabel: 'Manuskrip', icon: BookOpenCheck },
  { id: 'sparring', label: 'Diskusi Ilmiah', shortLabel: 'Diskusi', icon: MessageSquareText },
  { id: 'forensics', label: 'Forensik Data', shortLabel: 'Forensik', icon: FileSearch },
  { id: 'curriculum', label: 'Kurikulum & Hibah', shortLabel: 'Kurikulum', icon: Scale },
  { id: 'announcements', label: 'Pengumuman', shortLabel: 'Info', icon: Megaphone },
  { id: 'files', label: 'Manajemen Berkas', shortLabel: 'Berkas', icon: FolderOpen },
  { id: 'adminAccess', label: 'Akses Admin', shortLabel: 'Admin', icon: ShieldCheck },
];

const STUDIO_MOBILE_TABS: AppView[] = ['overview', 'auditor', 'defense', 'announcements'];

export function Sidebar({
  activeView,
  onSelectView,
  overdueCount,
  pendingDefenseCount = 0,
  totalFilesCount = 0,
  announcementCount = 0,
  mobileOpen,
  onCloseMobile,
  onOpenMobile,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  theme,
  onSelectTheme,
  onOpenStudentPreview,
}: SidebarProps) {
  function getBadgeCount(id: AppView): { count: number; color: string; label: string } | null {
    if (id === 'overview' && overdueCount > 0) {
      return { count: overdueCount, color: 'text-[#FCD34D]', label: `${overdueCount} mahasiswa terlambat` };
    }
    if (id === 'defense' && pendingDefenseCount > 0) {
      return { count: pendingDefenseCount, color: 'text-[#FCD34D]', label: `${pendingDefenseCount} pengajuan simulasi sidang` };
    }
    if (id === 'files' && totalFilesCount > 0) {
      return { count: totalFilesCount, color: 'text-[#86EFAC]', label: `${totalFilesCount} total berkas` };
    }
    if (id === 'announcements' && announcementCount > 0) {
      return { count: announcementCount, color: 'text-[#93C5FD]', label: `${announcementCount} pengumuman terkirim` };
    }
    return null;
  }

  const drawerBg =
    theme === 'studio'
      ? 'bg-[#0F1815] text-[#ECF3F0] border-r border-[#243630]'
      : theme === 'jurnal'
        ? 'bg-[#FBF8F2] text-[#181512] border-r border-[#D6CFC2]'
        : 'bg-[#143628] text-[#ECF2EE]';

  const isLightDrawer = theme === 'jurnal';

  const standardDrawerContent = (
    <div className={`flex h-full flex-col ${drawerBg}`}>
      <div
        className={`flex items-center justify-between px-5 py-6 border-b ${
          isLightDrawer ? 'border-[#D6CFC2]' : 'border-white/10'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/logo.png"
            alt="Logo AgriProf Co-Pilot"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-lg object-cover border border-white/15 shrink-0"
          />
          <div className="min-w-0">
            <div
              className={`font-display text-lg font-semibold tracking-tight truncate ${
                isLightDrawer ? 'text-[#7C2D12]' : 'text-white'
              }`}
            >
              AgriProf Co-Pilot
            </div>
            <p className={`mt-0.5 text-[11px] truncate ${isLightDrawer ? 'text-[#6F6558]' : 'text-[#A8BCB1]'}`}>
              Asisten Akademik Agribisnis
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className={`lg:hidden rounded-md p-1.5 ${
            isLightDrawer
              ? 'text-[#4B4339] hover:bg-[#F2ECE1]'
              : 'text-[#A8BCB1] hover:bg-white/10 hover:text-white'
          }`}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          const badge = getBadgeCount(item.id);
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
                isLightDrawer
                  ? isActive
                    ? 'bg-[#F4E9E3] text-[#7C2D12]'
                    : 'text-[#4B4339] hover:bg-[#F2ECE1] hover:text-[#181512]'
                  : isActive
                    ? theme === 'studio'
                      ? 'bg-[#10B981]/20 text-[#34D399]'
                      : 'bg-white/14 text-white'
                    : 'text-[#C2D1C8] hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badge && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isLightDrawer ? 'text-[#7C2D12] font-semibold' : badge.color
                  }`}
                  aria-label={badge.label}
                >
                  {badge.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div
        className={`border-t px-4 py-4 ${
          isLightDrawer ? 'border-[#D6CFC2]' : 'border-white/10'
        }`}
      >
        {user ? (
          <div className="space-y-3">
            <div className="min-w-0">
              <p
                className={`truncate text-xs font-medium ${
                  isLightDrawer ? 'text-[#181512]' : 'text-white'
                }`}
              >
                {user.displayName || 'Dosen Pembimbing'}
              </p>
              <p
                className={`truncate text-xs ${
                  isLightDrawer ? 'text-[#6F6558]' : 'text-[#A8BCB1]'
                }`}
              >
                {user.email}
              </p>
              <p
                className={`mt-1 text-[11px] ${
                  isLightDrawer ? 'text-[#7C2D12]' : 'text-[#86A895]'
                }`}
              >
                Tersinkronisasi ke Cloud
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className={`flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                isLightDrawer
                  ? 'border-[#B8AE9E] text-[#181512] hover:bg-[#F2ECE1]'
                  : 'border-white/20 text-white hover:bg-white/10'
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className={`text-xs leading-relaxed ${isLightDrawer ? 'text-[#6F6558]' : 'text-[#A8BCB1]'}`}>
              Mode lokal aktif. Masuk dengan Google untuk menyimpan riwayat lintas perangkat.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className={`flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                isLightDrawer
                  ? 'bg-[#7C2D12] text-white hover:bg-[#5C200C]'
                  : 'bg-white text-[#143628] hover:bg-[#EAF1EC]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{authBusy ? 'Memproses...' : 'Masuk dengan Google'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // LAYOUT 2: JURNAL EDITORIAL — Broadsheet Top Masthead + Horizontal Underlined Tab Ribbon (no desktop sidebar)
  if (theme === 'jurnal') {
    return (
      <>
        <header className="w-full border-b border-[#D6CFC2] bg-[#FBF8F2] sticky top-0 z-30">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-8 pt-3.5 pb-2.5 flex items-center justify-between gap-4 border-b border-[#D6CFC2]/70">
            <div className="flex items-center gap-3 min-w-0">
              {onOpenMobile && (
                <button
                  type="button"
                  onClick={onOpenMobile}
                  aria-label="Buka menu navigasi"
                  className="lg:hidden rounded p-1.5 text-[#181512] hover:bg-[#F2ECE1] shrink-0"
                >
                  <Menu className="h-5 w-5" />
                </button>
              )}
              <img
                src="/logo.png"
                alt="Logo AgriProf Co-Pilot"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-xs object-cover border border-[#B8AE9E] shrink-0"
              />
              <div className="min-w-0">
                <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#181512] truncate">
                  AgriProf <span className="text-[#7C2D12]">Co-Pilot</span>
                </div>
                <p className="text-[11px] text-[#6F6558] hidden sm:block">
                  Edisi Bimbingan & Penelitian · Program Studi Ekonomi Pertanian & Agribisnis
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeSwitcher theme={theme} onSelectTheme={onSelectTheme} variant="editorial" />
              <PWAInstallButton variant="light" />
              {onOpenStudentPreview && (
                <button
                  type="button"
                  onClick={onOpenStudentPreview}
                  className="inline-flex items-center gap-1.5 rounded-xs border border-[#B8AE9E] bg-[#FFFDF9] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#181512] hover:bg-[#F2ECE1] whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden md:inline">Portal Mahasiswa</span>
                </button>
              )}
              {user && (
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Keluar dari akun"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xs border border-[#B8AE9E] px-2.5 py-1.5 text-xs font-medium text-[#4B4339] hover:bg-[#F2ECE1]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Keluar</span>
                </button>
              )}
            </div>
          </div>

          {/* Broadsheet underlined horizontal navigation strip */}
          <nav
            aria-label="Navigasi edisi"
            className="hidden lg:block max-w-[1180px] mx-auto px-8 overflow-x-auto"
          >
            <div className="flex items-center gap-6">
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                const badge = getBadgeCount(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectView(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
                      isActive
                        ? 'border-[#7C2D12] text-[#7C2D12] font-semibold'
                        : 'border-transparent text-[#4B4339] hover:text-[#181512]'
                    }`}
                  >
                    <span>{item.shortLabel === 'Progres' ? 'Progres' : item.label.replace(' & AI', '')}</span>
                    {badge && (
                      <span className="ml-1.5 font-mono text-[10px] tabular-nums text-[#7C2D12]">
                        ({badge.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Tutup latar belakang menu"
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/40"
            />
            <aside className="relative w-72 max-w-[85vw] h-full shadow-xl">
              {standardDrawerContent}
            </aside>
          </div>
        )}
      </>
    );
  }

  // LAYOUT 3: STUDIO MALAM — Slim Icon-First Left Rail + Floating Mobile Bottom Bar
  if (theme === 'studio') {
    return (
      <>
        <aside className="hidden lg:flex w-[76px] shrink-0 flex-col items-center justify-between border-r border-[#243630] bg-[#0F1815] sticky top-0 h-screen py-4 z-40">
          <div className="flex flex-col items-center gap-3 w-full">
            <button
              type="button"
              onClick={() => onSelectView('overview')}
              title="AgriProf Co-Pilot"
              aria-label="AgriProf Co-Pilot Beranda"
              className="flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden border border-[#324A42] shadow-sm hover:opacity-90 transition-opacity"
            >
              <img
                src="/logo.png"
                alt="Logo AgriProf Co-Pilot"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </button>

            <nav aria-label="Navigasi rel ikon" className="mt-2 flex flex-col items-center gap-1.5 w-full px-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                const badge = getBadgeCount(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectView(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                      isActive
                        ? 'bg-[#10B981]/20 text-[#34D399]'
                        : 'text-[#88A096] hover:bg-[#182521] hover:text-[#ECF3F0]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {badge && (
                      <span
                        className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full bg-[#059669] px-1 font-mono text-[9px] font-semibold leading-4 text-white text-center"
                        aria-label={badge.label}
                      >
                        {badge.count > 99 ? '99+' : badge.count}
                      </span>
                    )}
                    <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-md border border-[#324A42] bg-[#121C19] px-2.5 py-1 text-xs font-medium text-[#ECF3F0] shadow-lg group-hover:block z-50">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                title={`Keluar (${user.email ?? 'Akun'})`}
                aria-label="Keluar"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#243630] text-[#88A096] hover:bg-[#182521] hover:text-[#ECF3F0]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </aside>

        {/* Floating Mobile Bottom Quick-Nav Bar */}
        <nav
          aria-label="Navigasi cepat bawah"
          className="lg:hidden fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-2xl border border-[#243630] bg-[#0F1815]/95 backdrop-blur-md px-2 py-2 shadow-2xl"
        >
          {STUDIO_MOBILE_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const isActive = activeView === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => onSelectView(tabId)}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-medium transition-colors ${
                  isActive ? 'bg-[#10B981]/20 text-[#34D399]' : 'text-[#88A096]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
          {onOpenMobile && (
            <button
              type="button"
              onClick={onOpenMobile}
              className="flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-medium text-[#88A096]"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
          )}
        </nav>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Tutup latar belakang menu"
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60"
            />
            <aside className="relative w-72 max-w-[85vw] h-full shadow-xl">
              {standardDrawerContent}
            </aside>
          </div>
        )}
      </>
    );
  }

  // LAYOUT 1: BOTANI KLASIK (Default — exact original w-64 forest green sidebar)
  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#DDE2DA] sticky top-0 h-screen">
        {standardDrawerContent}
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
            {standardDrawerContent}
          </aside>
        </div>
      )}
    </>
  );
}
