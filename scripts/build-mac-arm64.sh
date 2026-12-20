#!/usr/bin/env bash
set -euo pipefail

export npm_config_legacy_peer_deps=true

ARCH_MODE="${1:-arm64}"

case "$ARCH_MODE" in
  arm64)
    ARCH_FLAGS=(--arm64)
    LABEL="Apple Silicon (ARM64)"
    ;;
  x64|intel)
    ARCH_FLAGS=(--x64)
    LABEL="Intel (x64)"
    ;;
  both|all)
    ARCH_FLAGS=(--arm64 --x64)
    LABEL="Apple Silicon (ARM64) + Intel (x64)"
    ;;
  universal)
    ARCH_FLAGS=(--universal)
    LABEL="Universal (Apple Silicon + Intel)"
    ;;
  *)
    echo "Hata: Gecersiz mimari '$ARCH_MODE'. Kullanim: arm64 | x64 | both | universal"
    exit 1
    ;;
esac

echo "Timer — macOS [$LABEL] yerel uygulama derlemesi basliyor..."

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Hata: Bu betik macOS uzerinde calistirilmalidir."
  exit 1
fi

# 1. Web derlemesini olustur
echo "1/4 Web arayuzu derleniyor..."
npm install --legacy-peer-deps
npm run build

# 2. Uygulama ikonunu (.icns) PNG dosyasindan olustur
echo "2/4 macOS uygulama ikonu (.icns) uretiliyor..."
mkdir -p build/icon.iconset
sips -z 16 16     public/pwa-512x512.png --out build/icon.iconset/icon_16x16.png >/dev/null
sips -z 32 32     public/pwa-512x512.png --out build/icon.iconset/icon_16x16@2x.png >/dev/null
sips -z 32 32     public/pwa-512x512.png --out build/icon.iconset/icon_32x32.png >/dev/null
sips -z 64 64     public/pwa-512x512.png --out build/icon.iconset/icon_32x32@2x.png >/dev/null
sips -z 128 128   public/pwa-512x512.png --out build/icon.iconset/icon_128x128.png >/dev/null
sips -z 256 256   public/pwa-512x512.png --out build/icon.iconset/icon_128x128@2x.png >/dev/null
sips -z 256 256   public/pwa-512x512.png --out build/icon.iconset/icon_256x256.png >/dev/null
sips -z 512 512   public/pwa-512x512.png --out build/icon.iconset/icon_256x256@2x.png >/dev/null
cp public/pwa-512x512.png build/icon.iconset/icon_512x512.png
cp public/pwa-512x512.png build/icon.iconset/icon_512x512@2x.png
iconutil -c icns build/icon.iconset -o build/icon.icns
rm -rf build/icon.iconset

# 3. Electron ve electron-builder paketlerini gecici olarak kur
echo "3/4 macOS paketleyici hazirlaniyor..."
npm install --no-save --legacy-peer-deps electron electron-builder

# 4. Secilen mimari(ler) icin .dmg paketini olustur
echo "4/4 Timer [$LABEL] .dmg uretiliyor..."
npx electron-builder --mac "${ARCH_FLAGS[@]}" --config electron-builder.json

echo ""
echo "Tamamlandi! Kurulum dosyalari 'release/' klasorunde hazir:"
ls -lh release/*.dmg 2>/dev/null || ls -lh release/
