import { defineConfig } from 'vite';

// 92 章：ビルドごとの しるし。dist/version.json にも書いて、遊んでいる途中に 新しい版が出たら わかるようにする
const BUILD_ID = String(Date.now());

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  plugins: [{ name: 'poi-version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID }) }); } }],
  test: { environment: 'node' },
} as any);
