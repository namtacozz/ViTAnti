import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arch = process.argv[2] || 'x64';
if (arch !== 'x64' && arch !== 'arm64') {
  throw new Error('Usage: pnpm run make:nsis <x64|arm64> [packaged-app]');
}

const packaged = path.resolve(
  projectRoot,
  process.argv[3] || path.join('out', `ViTAnti-win32-${arch}`),
);
const resources = path.join(packaged, 'resources');
assert(existsSync(path.join(resources, 'app.asar')), 'Forge packaged app is required first');
assert(existsSync(path.join(packaged, 'vitanti.exe')), 'Packaged executable vitanti.exe is missing');

writeFileSync(
  path.join(resources, 'app-update.yml'),
  YAML.stringify({
    provider: 'github',
    owner: 'namtacozz',
    repo: 'ViTAnti',
    updaterCacheDirName: 'vitanti-updater',
  }),
);

const output = path.resolve(projectRoot, process.env.AGM_NSIS_OUTPUT || `out/make/nsis/${arch}`);
const builderCli = path.join(
  projectRoot,
  'node_modules',
  'electron-builder',
  'out',
  'cli',
  'cli.js',
);

const run = spawnSync(
  process.execPath,
  [
    builderCli,
    '--win',
    'nsis',
    `--${arch}`,
    '--prepackaged',
    packaged,
    '--config',
    'electron-builder.config.cjs',
    '--publish',
    'never',
  ],
  {
    cwd: projectRoot,
    env: { ...process.env, AGM_NSIS_ARCH: arch },
    stdio: 'inherit',
    windowsHide: true,
  },
);

if (run.error) {
  throw run.error;
}
if (run.status !== 0) {
  throw new Error(`electron-builder failed with status ${run.status}`);
}

const version = JSON.parse(readFileSync(path.join(projectRoot, 'package.json'), 'utf8')).version;
const exeName = `ViTAnti-Setup-${version}-win32-${arch}.exe`;
const exe = path.join(output, exeName);
assert(existsSync(exe), `NSIS installer is missing: ${exe}`);

console.log(`Built NSIS installer: ${exe}`);
