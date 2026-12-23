/** Constants and tolerant normalization for the plugin's row config. */

export const DEFAULTS = {
  apiUrl: 'http://127.0.0.1:9077',
  port: 9999,
  host: '127.0.0.1',
};

export function normalizeConfig(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const warnings = [];
  let apiUrl = DEFAULTS.apiUrl;

  if (source.apiUrl !== undefined && source.apiUrl !== null && source.apiUrl !== '') {
    const candidate = typeof source.apiUrl === 'string' ? source.apiUrl.trim() : '';
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') apiUrl = candidate;
      else warnings.push(`apiUrl must use http or https; using default ${DEFAULTS.apiUrl}`);
    } catch {
      warnings.push(`apiUrl is not a valid URL; using default ${DEFAULTS.apiUrl}`);
    }
  }

  let port = DEFAULTS.port;
  if (source.port !== undefined && source.port !== null && source.port !== '') {
    const parsed = Number(source.port);
    if (Number.isInteger(parsed) && parsed >= 1024 && parsed <= 65535) port = parsed;
    else warnings.push(`port must be an integer in 1024..65535; using default ${DEFAULTS.port}`);
  }

  // Host is intentionally not configurable. The console must stay loopback-only.
  return { settings: { apiUrl, port, host: DEFAULTS.host }, warnings };
}

/** Remove userinfo before a URL reaches the log file. */
export function redactUrl(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password) {
      url.username = 'redacted';
      url.password = '';
    }
    return url.toString().replace(/\/$/, '');
  } catch {
    return String(value);
  }
}
