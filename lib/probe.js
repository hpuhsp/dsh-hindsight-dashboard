/** Loopback port probing and Control Plane identity checks. */

import { connect } from 'node:net';

export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function portOpen(port, host = '127.0.0.1', timeoutMs = 500) {
  return new Promise(resolve => {
    const socket = connect({ port, host });
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

export async function probeConsole(port, timeoutMs = 2000) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/`, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return false;
    const html = await response.text();
    return html.slice(0, 1_000_000).includes('Hindsight Control Plane');
  } catch {
    return false;
  }
}

/**
 * Wait until the launched console answers with its identity.
 * Returns 'ready' | 'exited' | 'cancelled' | 'timeout'.
 */
export async function waitForReady(child, port, isActive, options = {}) {
  const intervalMs = options.intervalMs ?? 500;
  const timeoutMs = options.timeoutMs ?? 30000;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) return 'exited';
    if (!isActive()) return 'cancelled';
    if (await probeConsole(port)) return isActive() ? 'ready' : 'cancelled';
    if (!isActive()) return 'cancelled';
    await delay(intervalMs);
  }
  return 'timeout';
}
