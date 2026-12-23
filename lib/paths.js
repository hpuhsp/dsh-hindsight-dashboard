/** Resolve the installed console package, its CLI, the DSH Node runtime, and log paths. */

import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const require = createRequire(import.meta.url);

export const LOG_DIR = path.join(os.homedir(), '.hindsight', 'control-plane');
export const LOG_FILE = path.join(LOG_DIR, 'control-plane.log');

export function resolveConsole() {
  const pkgPath = require.resolve('@vectorize-io/hindsight-control-plane/package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const pkgDir = path.dirname(pkgPath);
  const binField = pkg.bin;
  const binRel = typeof binField === 'string' ? binField : binField && binField['hindsight-control-plane'];
  if (!binRel) throw new Error('@vectorize-io/hindsight-control-plane has no hindsight-control-plane bin');
  const cliPath = path.resolve(pkgDir, binRel);
  if (!existsSync(cliPath)) throw new Error(`control plane CLI not found at ${cliPath}`);
  return { pkgPath, pkgDir, cliPath, version: pkg.version };
}

export function resolveNode() {
  const exec = process.execPath || '';
  if (/^node(?:\.exe)?$/i.test(path.basename(exec))) return exec;

  const roots = [];
  if (process.env.DSH_NODE_EXECUTABLE) roots.push(path.dirname(process.env.DSH_NODE_EXECUTABLE));
  if (exec) roots.push(path.dirname(exec));
  for (const root of roots) {
    for (const name of ['node.exe', 'node']) {
      const candidate = path.join(root, 'resources', 'runtime', 'primary-runtime', 'dependencies', 'node', 'bin', name);
      if (existsSync(candidate)) return candidate;
    }
  }
  return 'node';
}
