import { Download, Keyboard, Laptop, X } from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isMacSafari: boolean;
  isIOS: boolean;
  onInstallPrompt: () => void;
  onClose: () => void;
}

export function InstallModal({
  isOpen,
  isInstallable,
  isInstalled,
  isMacSafari,
  isIOS,
  onInstallPrompt,
  onClose,
}: InstallModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="MacBook Air M1 kurulumu"
        onClick={(e) => e.stopPropagation()}
        className="st-fade-up w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-5"
        style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
            >
              <Laptop className="h-5 w-5" style={{ color: 'var(--st-accent)' }} />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold">MacBook Air M1 Uygulaması</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--st-text-secondary)' }}>
                Çevrimdışı çalışan masaüstü uygulama olarak ekle
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kurulum penceresini kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
            style={{ backgroundColor: 'var(--st-surface)', color: 'var(--st-text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isInstalled ? (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--st-text-secondary)' }}>
            Uygulama zaten bağımsız masaüstü modunda çalışıyor. Tüm verilerin çevrimdışı olarak cihazında saklanır.
          </p>
        ) : isInstallable ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed" style={{ color: 'var(--st-text-secondary)' }}>
              Tek tıkla MacBook Dock&apos;una ve Uygulamalar klasörüne bağımsız pencere olarak kurabilirsin.
            </p>
            <button
              type="button"
              onClick={() => {
                onInstallPrompt();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
            >
              <Download className="h-4 w-4" />
              <span>Hemen Kur</span>
            </button>
          </div>
        ) : isIOS ? (
          <ol className="space-y-2.5 text-sm leading-relaxed list-decimal list-inside" style={{ color: 'var(--st-text-secondary)' }}>
            <li>Safari alt çubuğundaki <strong>Paylaş</strong> simgesine dokun.</li>
            <li>Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seç.</li>
          </ol>
        ) : (
          <div className="space-y-4 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
            <div className="rounded-xl border p-4 space-y-1.5" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
              <p className="font-semibold text-xs" style={{ color: 'var(--st-text-primary)' }}>
                {isMacSafari ? 'Safari (Önerilen — Hızlı Kurulum)' : 'Safari ile Dock’a Ekle (macOS)'}
              </p>
              <p className="text-xs leading-relaxed">
                Üst menüden <strong>Dosya → Dock&apos;a Ekle…</strong> yolunu seç. M1 işlemcide anında yerel pencere gibi açılır.
              </p>
            </div>
            <div className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
              <p className="font-semibold text-xs" style={{ color: 'var(--st-text-primary)' }}>
                Yerel Apple Silicon (.dmg / ARM64) Paketle
              </p>
              <p className="text-xs leading-relaxed">
                Üst Menü Çubuğu canlı sayacı, Dock rozeti ve global kısayollarla (<code>⌘⇧Space</code>, <code>⌘⇧P</code>) gerçek <code>StudiesTimer.app</code> derlemek için proje klasöründe şu komutu çalıştır:
              </p>
              <pre
                className="rounded-lg border px-3 py-2 text-[11px] font-mono overflow-x-auto"
                style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-accent)' }}
              >
                npm run dist:mac-arm64
              </pre>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--st-text-muted)' }}>
                Derlenen <code>arm64.dmg</code> dosyası <code>release/</code> klasöründe oluşur.
              </p>
            </div>
          </div>
        )}

        <div className="pt-2 border-t flex items-center justify-between text-xs" style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-muted)' }}>
          <span>İpucu: <kbd className="font-mono">Space</kbd> başlat, <kbd className="font-mono">F</kbd> tam ekran</span>
          <button
            type="button"
            onClick={onClose}
            className="font-medium cursor-pointer"
            style={{ color: 'var(--st-text-primary)' }}
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Space', label: 'Başlat / Duraklat' },
  { key: 'R', label: 'Zamanlayıcıyı sıfırla' },
  { key: 'F', label: 'Tam ekran odak modu' },
  { key: 'M', label: 'Mini zamanlayıcı penceresi' },
  { key: 'S', label: 'Ortam sesleri mikseri' },
  { key: 'T', label: 'Odak görevleri paneli' },
  { key: '1 – 4', label: 'Zamanlayıcı / Saat / Pomodoro / Kronometre' },
  { key: '?', label: 'Bu kısayol penceresini aç / kapat' },
  { key: 'Esc', label: 'Açık paneli kapat' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Klavye kısayolları"
        onClick={(e) => e.stopPropagation()}
        className="st-fade-up w-full max-w-sm rounded-2xl border p-6 shadow-2xl space-y-4"
        style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <Keyboard className="h-4 w-4" style={{ color: 'var(--st-accent)' }} />
            Klavye Kısayolları
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kısayollar penceresini kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
            style={{ backgroundColor: 'var(--st-surface)', color: 'var(--st-text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--st-border)' }}>
          {SHORTCUTS.map((sc) => (
            <div key={sc.key} className="flex items-center justify-between py-2.5 text-xs" style={{ borderColor: 'var(--st-border)' }}>
              <span style={{ color: 'var(--st-text-secondary)' }}>{sc.label}</span>
              <kbd
                className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium"
                style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
              >
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
