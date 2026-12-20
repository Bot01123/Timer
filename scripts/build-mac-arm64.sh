#!/usr/bin/env bash
set -euo pipefail

echo "Timer — MacBook Air M1 (ARM64) yerel uygulama derlemesi basliyor..."

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Hata: Bu betik macOS (MacBook Air M1/M2/M3/M4) uzerinde calistirilmalidir."
  exit 1
fi

# 1. Web derlemesini olustur
echo "1/4 Web arayuzu derleniyor..."
npm install --legacy-peer-deps
npm run build

# 2. Apple Silicon ikonunu (.icns) PNG dosyasindan olustur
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

# 3. Electron ve electron-builder paketlerini gecici olarak kurmadan npx ile calistir
echo "3/4 Yerel ARM64 paketleyici hazirlaniyor..."
npm install --no-save --legacy-peer-deps electron electron-builder

# 4. Apple Silicon (arm64) .dmg paketini olustur
echo "4/4 Timer (arm64) .dmg uretiliyor..."
npx electron-builder --mac --arm64 --config electron-builder.json

echo ""
echo "Tamamlandi! Kurulum dosyasi 'release/' klasorunde hazir:"
ls -lh release/*.dmg 2>/dev/null || ls -lh release/
