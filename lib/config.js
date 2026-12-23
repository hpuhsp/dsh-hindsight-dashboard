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
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        warnings.push(`apiUrl must use http or https; using default ${DEFAULTS.apiUrl}`);
      } else if (parsed.username || parsed.password) {
        warnings.push(`apiUrl must not contain credentials; using default ${DEFAULTS.apiUrl}`);
      } else {
        apiUrl = candidate;
      }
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

/** Canonical form used to compare the configured API with the one a console reports. */
export function normalizeApiUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    let host = url.hostname.toLowerCase();
    if (host === 'localhost' || host === '::1' || host === '[::1]') host = '127.0.0.1';
    const port = url.port || (url.protocol === 'https:' ? '443' : '80');
    const pathname = url.pathname.replace(/\/+$/, '');
    return `${url.protocol}//${host}:${port}${pathname}${url.search}`;
  } catch {
    return '';
  }
}

export function apiUrlMatches(actual, expected) {
  const normalized = normalizeApiUrl(actual);
  return Boolean(normalized) && normalized === normalizeApiUrl(expected);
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
