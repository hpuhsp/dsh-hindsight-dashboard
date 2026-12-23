/** Single-instance Control Plane launcher: one process-wide queue, own children only. */

import { spawn, execFile } from 'node:child_process';
import path from 'node:path';
import { apiUrlMatches, redactUrl } from './config.js';
import { resolveConsole, resolveNode } from './paths.js';
import { delay, portOpen, probeConsole, waitForReady } from './probe.js';

const RUNTIME_KEY = Symbol.for('dsh-hindsight-dashboard.runtime');
const READY_TIMEOUT_MS = 30000;
const READY_INTERVAL_MS = 500;
const EXTERNAL_RETRY_MS = 2000;

// Pass only what the Node/Next.js process needs to start. In particular, DSH
// credentials and unrelated API keys must not leak into a dependency's env.
const CHILD_ENV_KEYS = new Set([
  'path', 'pathext', 'comspec', 'systemroot', 'systemdrive', 'windir',
  'temp', 'tmp', 'tmpdir', 'userprofile', 'home', 'homedrive', 'homepath',
  'appdata', 'localappdata', 'programdata', 'programfiles', 'programfiles(x86)',
  'commonprogramfiles', 'commonprogramfiles(x86)', 'number_of_processors',
  'processor_architecture', 'processor_identifier', 'os', 'computername',
  'username', 'userdomain', 'logonserver', 'sessionname', 'lang', 'lc_all', 'tz',
]);

function setEnv(env, name, value) {
  const lower = name.toLowerCase();
  for (const key of Object.keys(env)) {
    if (key.toLowerCase() === lower) delete env[key];
  }
  env[name] = value;
}

function buildChildEnv(nodeExe) {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    // HINDSIGHT_CP_* is the official console's own configuration surface (e.g. an API key).
    if (CHILD_ENV_KEYS.has(lower) || lower.startsWith('hindsight_cp_')) env[key] = value;
  }
  if (path.isAbsolute(nodeExe)) {
    const nodeDir = path.dirname(nodeExe);
    const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') ?? 'PATH';
    setEnv(env, pathKey, [nodeDir, env[pathKey] ?? ''].filter(Boolean).join(path.delimiter));
  }
  return env;
}

function runtime() {
  const g = globalThis;
  if (!g[RUNTIME_KEY]) {
    g[RUNTIME_KEY] = {
      queue: Promise.resolve(),
      child: null,
      childInfo: null,
      refs: 0,
      state: 'idle',
      lastError: '',
    };
  }
  return g[RUNTIME_KEY];
}

function enqueue(task) {
  const rt = runtime();
  const result = rt.queue.then(task, task);
  rt.queue = result.then(() => undefined, () => undefined);
  return result;
}

export function getLauncherState() {
  return runtime().state;
}

export function createLauncher(settings, logger) {
  const log = message => logger.log(message);
  const url = `http://127.0.0.1:${settings.port}`;

  async function stopChild(child) {
    const rt = runtime();
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const pid = child.pid;
    rt.state = 'stopping';
    log(`stopping control plane pid=${pid}`);

    if (process.platform === 'win32') {
      await new Promise(resolve => {
        try {
          execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true, timeout: 5000 }, error => {
            if (error) {
              log(`taskkill failed for pid=${pid}: ${error.message}; fallback child.kill()`);
              try { child.kill(); } catch { /* already gone */ }
            }
            resolve();
          });
        } catch (error) {
          log(`taskkill could not run for pid=${pid}: ${error.message}; fallback child.kill()`);
          try { child.kill(); } catch { /* already gone */ }
          resolve();
        }
      });
    } else {
      try { child.kill('SIGTERM'); } catch { /* already gone */ }
      const timer = setTimeout(() => {
        try { if (child.exitCode === null) child.kill('SIGKILL'); } catch { /* already gone */ }
      }, 3000);
      timer.unref?.();
      await Promise.race([
        new Promise(resolve => child.once('exit', resolve)),
        delay(3500),
      ]);
    }
  }

  function makeLease(child) {
    let released = false;
    return async () => {
      if (released) return;
      released = true;
      return enqueue(async () => {
        const rt = runtime();
        if (rt.child !== child) return;
        rt.refs = Math.max(0, rt.refs - 1);
        if (rt.refs > 0) return;
        await stopChild(child);
        if (rt.child === child) {
          rt.child = null;
          rt.childInfo = null;
          rt.refs = 0;
          rt.state = 'stopped';
          log(`control plane stopped pid=${child.pid}`);
        }
      });
    };
  }

  async function acquire() {
    return enqueue(async () => {
      const rt = runtime();
      const sameSettings = rt.childInfo
        && rt.childInfo.port === settings.port
        && rt.childInfo.apiUrl === settings.apiUrl;

      if (rt.child && rt.child.exitCode === null) {
        if (sameSettings) {
          rt.refs += 1;
          log(`reusing own control plane pid=${rt.child.pid} refs=${rt.refs}`);
          return makeLease(rt.child);
        }
        log(`settings changed; stopping own control plane pid=${rt.child.pid}`);
        await stopChild(rt.child);
        rt.child = null;
        rt.childInfo = null;
        rt.refs = 0;
        rt.state = 'stopped';
      } else if (rt.child) {
        rt.child = null;
        rt.childInfo = null;
        rt.refs = 0;
      }

      if (await portOpen(settings.port)) {
        let existing = await probeConsole(settings.port);
        if (!existing.ok) {
          await delay(EXTERNAL_RETRY_MS);
          existing = await portOpen(settings.port) ? await probeConsole(settings.port) : { ok: false };
        }
        if (existing.ok) {
          if (apiUrlMatches(existing.apiUrl, settings.apiUrl)) {
            rt.state = 'external';
            log(`reusing external Hindsight Control Plane on 127.0.0.1:${settings.port} for api=${redactUrl(settings.apiUrl)}`);
            return async () => {};
          }
          rt.state = 'api-mismatch';
          log(`port 127.0.0.1:${settings.port} is a Hindsight Control Plane for ${redactUrl(existing.apiUrl ?? '(unknown API)')}, but this plugin is configured for ${redactUrl(settings.apiUrl)}; not reusing it`);
          return async () => {};
        }
        if (await portOpen(settings.port)) {
          rt.state = 'port-busy';
          log(`port 127.0.0.1:${settings.port} is busy and is not a Hindsight Control Plane; not starting or killing it`);
          return async () => {};
        }
      }

      let resolved;
      try {
        resolved = resolveConsole();
      } catch (error) {
        rt.state = 'failed';
        rt.lastError = error.message;
        log(`cannot resolve control plane package: ${error.message}`);
        return async () => {};
      }

      let nodeExe;
      try {
        nodeExe = resolveNode();
      } catch (error) {
        rt.state = 'failed';
        rt.lastError = error.message;
        log(`cannot resolve node executable: ${error.message}`);
        return async () => {};
      }

      const childEnv = buildChildEnv(nodeExe);
      // Pass the API address through env instead of argv so it is not exposed in the
      // process command line. Official cli.js documents this variable.
      setEnv(childEnv, 'HINDSIGHT_CP_DATAPLANE_API_URL', settings.apiUrl);

      let child;
      try {
        child = spawn(nodeExe, [
          resolved.cliPath,
          '--port', String(settings.port),
          '--hostname', settings.host,
        ], {
          cwd: resolved.pkgDir,
          env: childEnv,
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
          shell: false,
        });
      } catch (error) {
        rt.state = 'failed';
        rt.lastError = error.message;
        log(`spawn failed: ${error.message}`);
        return async () => {};
      }

      rt.child = child;
      rt.childInfo = { pid: child.pid, port: settings.port, apiUrl: settings.apiUrl };
      rt.refs = 1;
      rt.state = 'spawning';
      rt.lastError = '';
      log(`spawned control plane pid=${child.pid ?? '?'} node=${nodeExe} cli=${resolved.cliPath} version=${resolved.version} api=${redactUrl(settings.apiUrl)} port=${settings.port} host=${settings.host}`);

      let stderrTail = '';
      child.stdout?.on('data', chunk => { logger.logBlock('[cp:out]', chunk.toString()); });
      child.stderr?.on('data', chunk => {
        const text = chunk.toString();
        stderrTail = (stderrTail + text).slice(-8192);
        logger.logBlock('[cp:err]', text);
      });
      child.on('error', error => {
        log(`control plane pid=${child.pid ?? '?'} process error: ${error.message}`);
        if (rt.child === child) {
          rt.child = null;
          rt.childInfo = null;
          rt.refs = 0;
          rt.state = 'failed';
          rt.lastError = error.message;
        }
      });
      child.on('exit', (code, signal) => {
        log(`control plane pid=${child.pid ?? '?'} exited code=${code} signal=${signal}`);
        if (stderrTail.trim()) logger.logBlock('[cp:err:tail]', stderrTail.trim());
        if (rt.child === child) {
          const stopping = rt.state === 'stopping';
          rt.child = null;
          rt.childInfo = null;
          rt.refs = 0;
          rt.state = stopping ? 'stopped' : 'failed';
          if (stopping) log(`control plane stopped pid=${child.pid ?? '?'}`);
        }
      });

      (async () => {
        try {
          const outcome = await waitForReady(
            child,
            settings.port,
            () => rt.child === child && rt.state === 'spawning',
            { intervalMs: READY_INTERVAL_MS, timeoutMs: READY_TIMEOUT_MS },
          );
          if (rt.child === child && rt.state === 'spawning') {
            if (outcome === 'ready') {
              rt.state = 'ready';
              log(`control plane ready on 127.0.0.1:${settings.port}`);
            } else if (outcome === 'timeout') {
              rt.state = 'slow';
              log(`control plane not ready within ${READY_TIMEOUT_MS}ms; leaving pid=${child.pid ?? '?'} running`);
            }
          }
        } catch (error) {
          log(`readiness check error: ${error.message}`);
        }
      })();

      return makeLease(child);
    });
  }

  return {
    url,
    start: () => acquire(),
    state: getLauncherState,
  };
}
