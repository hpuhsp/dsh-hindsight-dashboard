/**
 * Host half of dsh-hindsight-dashboard.
 *
 * Starts the pinned official Hindsight Control Plane as a managed child and exposes one
 * read-only URL route for the browser half. There is no settings POST and no process
 * discovery/killing outside the child this plugin started.
 */

import { normalizeConfig, redactUrl } from './lib/config.js';
import { createLogger } from './lib/log.js';
import { createLauncher, getLauncherState } from './lib/launcher.js';

export const inject = ['webServer'];

export function apply(ctx, config = {}) {
  const logger = createLogger();
  const { settings, warnings } = normalizeConfig(config);
  for (const warning of warnings) logger.log(`config warning: ${warning}`);
  logger.log(`activating: apiUrl=${redactUrl(settings.apiUrl)} port=${settings.port} host=${settings.host}`);

  const launcher = createLauncher(settings, logger);

  ctx.effect(async () => {
    try {
      return await launcher.start();
    } catch (error) {
      logger.log(`launcher failed: ${error?.stack || error}`);
      return () => {};
    }
  }, 'hindsight-dashboard: launcher');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/hindsight-dashboard/url',
    auth: 'required',
    handler: (request, response) => {
      if (request.method !== 'GET') {
        response.writeHead(405, { allow: 'GET' });
        response.end();
        return;
      }
      response.writeHead(200, {
        'content-type': 'application/json',
        'cache-control': 'no-store',
      });
      response.end(JSON.stringify({ url: launcher.url, state: getLauncherState() }));
    },
  }), 'hindsight-dashboard: url route');
}
