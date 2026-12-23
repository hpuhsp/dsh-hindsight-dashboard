window.__ModuleLoader__.load({
  id: 'dsh-hindsight-dashboard',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'hindsightDashboard';
    const URL_PATH = '/hindsight-dashboard/url';
    const TABS_KEY = 'dsh-hindsight-dashboard.browser-tabs.v1';
    const UNAVAILABLE_STATES = new Set(['port-busy', 'api-mismatch', 'failed', 'stopped', 'stopping']);

    function loadTrackedTabs() {
      try {
        const raw = window.localStorage.getItem(TABS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }

    function saveTrackedTabs(tabs) {
      try {
        window.localStorage.setItem(TABS_KEY, JSON.stringify(tabs));
      } catch {
        // Persistence is a convenience; the in-memory map still prevents duplicates this page load.
      }
    }

    const DICTS = {
      zh: { button: 'Hindsight 控制面板', short: 'Hindsight', externalConfirm: '内置右侧栏 Browser 无法打开 Hindsight 控制面板。\n是否改用系统默认浏览器打开？', resolving: '正在获取 Hindsight 控制面板地址，请稍后再试。', unavailable: 'Hindsight 控制面板当前不可用：端口被其他程序或不匹配的控制面板占用，或启动失败。请查看 ~/.hindsight/control-plane/control-plane.log 后重试。' },
      en: { button: 'Hindsight dashboard', short: 'Hindsight', externalConfirm: 'The built-in right-sidebar browser could not open the Hindsight dashboard.\nOpen it in your default system browser instead?', resolving: 'Still getting the Hindsight dashboard address. Please try again in a moment.', unavailable: 'The Hindsight dashboard is unavailable: its port is occupied by another program or a mismatched control plane, or startup failed. Check ~/.hindsight/control-plane/control-plane.log and try again.' },
      ja: { button: 'Hindsight ダッシュボード', short: 'Hindsight', externalConfirm: '内蔵の右サイドバー Browser で Hindsight ダッシュボードを開けませんでした。\nシステムの既定のブラウザで開きますか？' },
      es: { button: 'Panel de Hindsight', short: 'Hindsight', externalConfirm: 'El navegador integrado de la barra lateral no pudo abrir el panel de Hindsight.\n¿Abrirlo en el navegador predeterminado del sistema?' },
      fr: { button: 'Tableau de bord Hindsight', short: 'Hindsight', externalConfirm: 'Le navigateur intégré de la barre latérale n’a pas pu ouvrir le tableau de bord Hindsight.\nL’ouvrir dans le navigateur par défaut du système ?' },
      de: { button: 'Hindsight-Dashboard', short: 'Hindsight', externalConfirm: 'Der integrierte Seitenleisten-Browser konnte das Hindsight-Dashboard nicht öffnen.\nStattdessen im Standardbrowser öffnen?' },
      ru: { button: 'Панель Hindsight', short: 'Hindsight', externalConfirm: 'Встроенный браузер боковой панели не смог открыть панель Hindsight.\nОткрыть в системном браузере по умолчанию?' },
      pt: { button: 'Painel do Hindsight', short: 'Hindsight', externalConfirm: 'O navegador integrado da barra lateral não conseguiu abrir o painel do Hindsight.\nAbrir no navegador padrão do sistema?' },
    };
    for (const code of Object.keys(DICTS)) {
      if (code === 'zh' || code === 'en') continue;
      DICTS[code].resolving ??= DICTS.en.resolving;
      DICTS[code].unavailable ??= DICTS.en.unavailable;
    }

    const SIDEBAR_MARK = 'data:image/png;base64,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';

    function Icon(props) {
      const width = props.size || 24;
      const height = Math.round(width * 273 / 368);
      const mask = 'url(' + SIDEBAR_MARK + ')';
      return h('span', {
        'aria-hidden': true,
        style: {
          display: 'inline-block',
          width,
          height,
          flex: '0 0 auto',
          backgroundColor: 'currentColor',
          WebkitMaskImage: mask,
          maskImage: mask,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
        },
      });
    }
    function makeButton(ctx, t, getEndpoint, trackedTabs, rememberTab) {
      return function HindsightDashboardButton({ wide }) {
        const open = () => {
          const endpoint = getEndpoint();
          const target = endpoint.url;
          if (!target) {
            try { window.alert(t('resolving')); } catch { /* alert unavailable */ }
            return;
          }
          if (UNAVAILABLE_STATES.has(endpoint.state)) {
            try { window.alert(t('unavailable')); } catch { /* alert unavailable */ }
            return;
          }
          const right = ctx.sidebarRight;
          let sessionId;
          let before = [];
          let beforeIds = new Set();
          let existingId;

          // De-dup bookkeeping is optional. A missing/changed sidebarRight helper
          // must never prevent the built-in browser from opening.
          try {
            sessionId = right.mounted?.getSnapshot?.();
            const snapshot = right.openTabs?.getSnapshot?.();
            before = Array.isArray(snapshot) ? snapshot : [];
            beforeIds = new Set(before.filter(tab => tab.kind === 'browser').map(tab => tab.tabId ?? tab.id).filter(Boolean));
            if (sessionId && trackedTabs[sessionId]) {
              const existing = before.find(tab => tab.sessionId === sessionId
                && (tab.tabId ?? tab.id) === trackedTabs[sessionId]
                && tab.kind === 'browser');
              if (existing) existingId = existing.tabId ?? existing.id;
              else delete trackedTabs[sessionId];
            }
          } catch {
            before = [];
            beforeIds = new Set();
            existingId = undefined;
          }

          try {
            try {
              // Replacing our own tab closes it in the same step as the fresh open:
              // one tab per session, reloaded in place, never a growing stack of tabs.
              right.openTab('browser', {
                params: { url: target },
                ...(existingId ? { replaceTab: existingId } : {}),
              });
            } catch (error) {
              if (!existingId) throw error;
              // The old tab may have disappeared between the check and the replacement.
              right.openTab('browser', { params: { url: target } });
            }
          } catch (error) {
            console.warn('[hindsight-dashboard] built-in browser unavailable', error);
            let confirmed = false;
            try { confirmed = window.confirm(t('externalConfirm')); } catch { confirmed = false; }
            if (confirmed) {
              try { window.open(target, '_blank', 'noopener,noreferrer'); } catch { /* popup blocked */ }
            }
            return;
          }

          // The built-in tab is open. Tracking stays best-effort and can never
          // trigger an external-browser fallback.
          try {
            if (sessionId) {
              const active = right.active?.();
              const activeId = active && (active.id ?? active.tabId);
              if (active && active.kind === 'browser' && activeId && !beforeIds.has(activeId)) {
                rememberTab(sessionId, activeId);
                return;
              }

              // The layout store normally commits synchronously; if not, observe the
              // inventory briefly to learn the id of the tab we just opened.
              let attempts = 0;
              const capture = () => {
                try {
                  const snapshot = ctx.sidebarRight.openTabs?.getSnapshot?.();
                  const fresh = Array.isArray(snapshot) ? snapshot.find(tab => tab.sessionId === sessionId
                    && tab.kind === 'browser'
                    && !beforeIds.has(tab.tabId)) : undefined;
                  if (fresh) {
                    rememberTab(sessionId, fresh.tabId);
                  } else if (++attempts < 20) {
                    setTimeout(capture, 50);
                  }
                } catch {
                  // Tracking is optional.
                }
              };
              setTimeout(capture, 0);
            }
          } catch {
            // Tracking is optional.
          }
        };

        return h('button', {
          type: 'button',
          title: t('button'),
          'aria-label': t('button'),
          onClick: open,
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: wide ? 'flex-start' : 'center',
            gap: 6,
            minWidth: wide ? 0 : 36,
            width: wide ? undefined : 36,
            height: wide ? 32 : 36,
            padding: wide ? '5px 12px' : 0,
            border: 0,
            borderRadius: 'var(--dsw-radius-md, 8px)',
            background: 'transparent',
            color: 'var(--dsw-alias-label-primary)',
            cursor: 'pointer',
            flex: '0 0 auto',
            whiteSpace: 'nowrap',
            font: 'inherit',
            lineHeight: '22px',
            textAlign: 'left',
          },
        },
          h('span', {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 24,
              height: 22,
              flex: '0 0 auto',
              color: 'var(--dsw-alias-label-secondary)',
            },
          }, h(Icon, { size: 24 })),
          wide ? h('span', {
            style: {
              fontSize: 14,
              fontWeight: 400,
              lineHeight: '22px',
              color: 'var(--dsw-alias-label-primary)',
            },
          }, t('short')) : null);
      };
    }

    return {
      inject: ['slots', 'sidebarRight', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS), 'hindsight-dashboard: locale');
        const t = ctx.locale.bind(NS);
        const trackedTabs = loadTrackedTabs();
        const rememberTab = (sessionId, tabId) => {
          trackedTabs[sessionId] = tabId;
          saveTrackedTabs(trackedTabs);
        };

        // Keep the endpoint status fresh without awaiting in the click handler, so the
        // window.open fallback stays inside the user gesture (popup blockers reject
        // opens after an await). Failures stay unknown/unavailable instead of guessing
        // a different port.
        let endpoint = { url: null, state: 'unknown' };
        const refreshEndpoint = () => {
          fetch(URL_PATH, { cache: 'no-store', credentials: 'same-origin' })
            .then(response => (response.ok ? response.json() : null))
            .then(body => {
              if (!body || typeof body.url !== 'string' || !/^https?:\/\//i.test(body.url)) return;
              endpoint = { url: body.url, state: typeof body.state === 'string' ? body.state : 'unknown' };
            })
            .catch(() => {});
        };
        refreshEndpoint();
        ctx.effect(() => {
          const timer = setInterval(refreshEndpoint, 2000);
          timer?.unref?.();
          return () => clearInterval(timer);
        }, 'hindsight-dashboard: endpoint status');

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'hindsight-dashboard',
          order: 20,
          label: () => t('button'),
        }, makeButton(ctx, t, () => endpoint, trackedTabs, rememberTab)));
      },
    };
  },
});
