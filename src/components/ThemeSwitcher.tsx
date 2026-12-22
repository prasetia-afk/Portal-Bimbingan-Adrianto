import { useEffect, useRef, useState } from 'react';
import { Check, MoonStar, Newspaper, Palette, Sprout } from 'lucide-react';
import type { AppTheme } from '../types/agribusiness';

interface ThemeOption {
  id: AppTheme;
  label: string;
  subtitle: string;
  swatch: string;
  bgPreview: string;
  icon: typeof Sprout;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'botani',
    label: 'Botani Klasik',
    subtitle: 'Default · Bilah sisi hijau hutan',
    swatch: '#143628',
    bgPreview: '#F6F7F4',
    icon: Sprout,
  },
  {
    id: 'jurnal',
    label: 'Jurnal Editorial',
    subtitle: 'Gading hangat · Navigasi atas',
    swatch: '#7C2D12',
    bgPreview: '#FBF8F2',
    icon: Newspaper,
  },
  {
    id: 'studio',
    label: 'Studio Malam',
    subtitle: 'Mode gelap · Rel ikon ramping',
    swatch: '#34D399',
    bgPreview: '#0B1210',
    icon: MoonStar,
  },
];

interface ThemeSwitcherProps {
  theme: AppTheme;
  onSelectTheme: (theme: AppTheme) => void;
  variant?: 'light' | 'dark' | 'editorial';
  align?: 'left' | 'right';
}

export function ThemeSwitcher({
  theme,
  onSelectTheme,
  variant = 'light',
  align = 'right',
}: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const current = THEME_OPTIONS.find((item) => item.id === theme) ?? THEME_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const triggerClass =
    variant === 'dark'
      ? 'border-white/25 bg-white/10 text-white hover:bg-white/15'
      : variant === 'editorial'
        ? 'border-[#C9BFAF] bg-[#FBF8F2] text-[#181512] hover:bg-[#F2ECE1]'
        : 'border-[#C5CEC2] bg-white text-[#17211C] hover:bg-[#EFF2ED]';

  const menuClass =
    theme === 'studio'
      ? 'border-[#243630] bg-[#121C19] text-[#ECF3F0]'
      : theme === 'jurnal'
        ? 'border-[#C9BFAF] bg-[#FBF8F2] text-[#181512]'
        : 'border-[#DDE2DA] bg-white text-[#17211C]';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Pilih tema tampilan"
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${triggerClass}`}
      >
        <Palette className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">{current.label}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Pilihan tema aplikasi"
          className={`absolute top-full mt-2 w-64 rounded-lg border p-1.5 shadow-lg z-50 ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuClass}`}
        >
          <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium opacity-70">
            Pilih Tema & Tata Letak
          </p>
          <div className="space-y-1">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = option.id === theme;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onSelectTheme(option.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? theme === 'studio'
                        ? 'bg-[#10B981]/15 text-[#ECF3F0]'
                        : theme === 'jurnal'
                          ? 'bg-[#7C2D12]/10 text-[#181512]'
                          : 'bg-[#E8F0EB] text-[#143628]'
                      : theme === 'studio'
                        ? 'hover:bg-white/5 text-[#ECF3F0]'
                        : theme === 'jurnal'
                          ? 'hover:bg-[#F2ECE1] text-[#181512]'
                          : 'hover:bg-[#F6F7F4] text-[#17211C]'
                  }`}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-black/15"
                    style={{ backgroundColor: option.bgPreview, color: option.swatch }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold truncate">{option.label}</span>
                    <span className="block text-[11px] opacity-70 truncate">{option.subtitle}</span>
                  </span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
