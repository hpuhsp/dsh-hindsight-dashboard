/** Small append-only logger. Logging failures never break the launcher. */

import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { LOG_DIR, LOG_FILE } from './paths.js';

const MAX_BYTES = 5 * 1024 * 1024;

export function createLogger() {
  let writeFailed = false;
  try {
    mkdirSync(LOG_DIR, { recursive: true, mode: 0o700 });
    if (existsSync(LOG_FILE) && statSync(LOG_FILE).size > MAX_BYTES) {
      const rotated = `${LOG_FILE}.1`;
      if (existsSync(rotated)) unlinkSync(rotated);
      renameSync(LOG_FILE, rotated);
    }
  } catch {
    // A logging setup error must not prevent the plugin from loading.
  }

  function append(line) {
    try {
      appendFileSync(LOG_FILE, `${line}\n`, 'utf8');
    } catch (error) {
      if (!writeFailed) {
        writeFailed = true;
        console.error(`[hindsight-dashboard] log write failed: ${error?.message ?? error}`);
      }
    }
  }

  function stamp() {
    return new Date().toISOString();
  }

  function log(message) {
    for (const line of String(message).split(/\r?\n/)) {
      append(`[${stamp()}] [hindsight-dashboard] ${line}`);
    }
  }

  function logBlock(prefix, text) {
    for (const line of String(text).split(/\r?\n/)) {
      if (line.length) append(`[${stamp()}] [hindsight-dashboard] ${prefix} ${line}`);
    }
  }

  return { log, logBlock, file: LOG_FILE };
}
