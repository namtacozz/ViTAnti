import { defineConfig, loadEnv, normalizePath, type Plugin } from 'vite';
import fs from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import path from 'path';
import { codeInspectorPlugin } from 'code-inspector-plugin';

const REACT_SCAN_ENABLED_ENV = 'ANTIGRAVITY_ENABLE_REACT_SCAN';
const REACT_SCAN_ENTRY = '/src/modules/app-shell/diagnostics/react-scan.ts';

function getDevelopmentWatchIgnores(root: string): string[] {
  const directories = new Set([
    'out',
    'dist',
    'build',
    'artifacts',
    'coverage',
    'playwright-report',
    'test-results',
  ]);
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (
      entry.isDirectory() &&
      (entry.name.startsWith('.') || fs.existsSync(path.join(root, entry.name, '.git')))
    ) {
      directories.add(entry.name);
    }
  }
  return [...directories].flatMap((directory) => {
    const absolute = normalizePath(path.join(root, directory));
    return [absolute, `${absolute}/**`];
  });
}

/**
 * React Scan has to be an independently injected development entry. Importing
 * it from the renderer would make the diagnostic available to every build
 * before a runtime condition could exclude the production bundle.
 */
function createReactScanPlugin(): Plugin {
  return {
    name: 'antigravity-react-scan',
    transformIndexHtml: {
      order: 'pre',
      handler: () => [
        {
          tag: 'script',
          attrs: {
            type: 'module',
            src: REACT_SCAN_ENTRY,
          },
          injectTo: 'body-prepend',
        },
      ],
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const shouldEnableReactScan =
    mode === 'development' &&
    (process.env[REACT_SCAN_ENABLED_ENV] ?? env[REACT_SCAN_ENABLED_ENV]) === '1';

  return {
    // Keep the development listener reachable when IPv6 loopback is unavailable.
    server: {
      host: '127.0.0.1',
      ...(mode === 'development'
        ? { watch: { ignored: getDevelopmentWatchIgnores(process.cwd()) } }
        : {}),
    },
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
      }),
      tailwindcss(),
      ...(mode === 'production' ? [] : [codeInspectorPlugin({ bundler: 'vite' })]),
      ...(shouldEnableReactScan ? [createReactScanPlugin()] : []),
      react({
        babel: {
          plugins: ['babel-plugin-react-compiler'],
        },
      }),
    ],
    optimizeDeps: {
      entries: ['index.html'],
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(mode),
    },
    resolve: {
      preserveSymlinks: true,
      alias: {
        '@': path.resolve(process.cwd(), './src'),
      },
    },
  };
});
