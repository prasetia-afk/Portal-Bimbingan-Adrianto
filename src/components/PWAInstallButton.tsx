import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'light' | 'dark';
}

export function PWAInstallButton({ variant = 'light' }: PWAInstallButtonProps) {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  async function handleClick() {
    if (canInstall) {
      await install();
    } else {
      setShowGuide(true);
    }
  }

  const buttonClasses =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 rounded-md border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] whitespace-nowrap';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">Pasang App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#DDE2DA] bg-white p-5 text-[#17211C] shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">Pasang di Layar Utama</h3>
                <p className="mt-0.5 text-xs text-[#6C7A72]">
                  Gunakan aplikasi seperti aplikasi seluler layar penuh.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan pasang"
                className="rounded p-1 text-[#6C7A72] hover:bg-[#EFF2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-[#4D5B53]">
                <li>
                  Ketuk ikon <strong className="text-[#17211C]">Bagikan</strong>{' '}
                  <Share className="inline h-3.5 w-3.5 align-text-bottom text-[#143628]" /> di bilah bawah Safari.
                </li>
                <li>Gulir ke bawah lalu pilih <strong className="text-[#17211C]">Tambahkan ke Layar Utama</strong>.</li>
                <li>Ketuk <strong className="text-[#17211C]">Tambah</strong> di pojok kanan atas.</li>
              </ol>
            ) : (
              <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-[#4D5B53]">
                <li>Buka menu titik tiga (<strong className="text-[#17211C]">⋮</strong>) di pojok kanan atas Chrome atau browser Anda.</li>
                <li>Pilih <strong className="text-[#17211C]">Tambahkan ke layar utama</strong> atau <strong className="text-[#17211C]">Instal aplikasi</strong>.</li>
                <li>Konfirmasi pemasangan agar ikon AgriProf muncul di ponsel Anda.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-md bg-[#143628] py-2 text-xs font-semibold text-white hover:bg-[#1D4A37]"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const { isOnline } = usePWAInstall();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-50 flex items-center justify-center gap-2 rounded-md border border-[#FDE68A] bg-[#FEF3C7] px-3.5 py-2 text-xs font-medium text-[#92400E] shadow-md">
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Anda sedang offline — sebagian fitur sinkronisasi ditunda.</span>
    </div>
  );
}
