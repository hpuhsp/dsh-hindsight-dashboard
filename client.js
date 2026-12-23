window.__ModuleLoader__.load({
  id: 'dsh-hindsight-dashboard',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'hindsightDashboard';
    const URL_PATH = '/hindsight-dashboard/url';
    const FALLBACK_URL = 'http://127.0.0.1:9999';
    const TABS_KEY = 'dsh-hindsight-dashboard.browser-tabs.v1';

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
      zh: { button: 'Hindsight 控制面板', short: 'Hindsight' },
      en: { button: 'Hindsight dashboard', short: 'Hindsight' },
      ja: { button: 'Hindsight ダッシュボード', short: 'Hindsight' },
      es: { button: 'Panel de Hindsight', short: 'Hindsight' },
      fr: { button: 'Tableau de bord Hindsight', short: 'Hindsight' },
      de: { button: 'Hindsight-Dashboard', short: 'Hindsight' },
      ru: { button: 'Панель Hindsight', short: 'Hindsight' },
      pt: { button: 'Painel do Hindsight', short: 'Hindsight' },
    };

    function Icon(props) {
      const size = props.size || 18;
      return h('svg', {
        width: size,
        height: size,
        // The same eye-and-memory-nodes mark as icon.svg, cropped to the glyph.
        viewBox: '4 8.5 28 19',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
        h('path', {
          d: 'M5.6 18c2.5-4.9 7-7.6 12.4-7.6s9.9 2.7 12.4 7.6c-2.5 4.9-7 7.6-12.4 7.6S8.1 22.9 5.6 18Z',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('g', { stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round', fill: 'none' },
          h('path', { d: 'M18 18l-3.7-1.8M18 18l3.9-1.2M18 18l-1.6 3.2' })),
        h('circle', { cx: 18, cy: 18, r: 1.8, fill: 'currentColor' }),
        h('circle', { cx: 14.3, cy: 16.2, r: 1.35, fill: 'currentColor' }),
        h('circle', { cx: 21.9, cy: 16.8, r: 1.35, fill: 'currentColor' }),
        h('circle', { cx: 16.4, cy: 21.2, r: 1.35, fill: 'currentColor' }));
    }

    function makeButton(ctx, t, getUrl, trackedTabs, rememberTab) {
      return function HindsightDashboardButton({ wide }) {
        const open = () => {
          const target = getUrl();
          try {
            const right = ctx.sidebarRight;
            const sessionId = right.mounted.getSnapshot();
            const before = right.openTabs.getSnapshot();
            const beforeIds = new Set(before.filter(tab => tab.kind === 'browser').map(tab => tab.tabId));
            let existing;

            if (sessionId && trackedTabs[sessionId]) {
              existing = before.find(tab => tab.sessionId === sessionId
                && tab.tabId === trackedTabs[sessionId]
                && tab.kind === 'browser');
              if (!existing) delete trackedTabs[sessionId];
            }

            // Replacing our own tab closes it in the same step as the fresh open:
            // one tab per session, reloaded in place, never a growing stack of tabs.
            right.openTab('browser', {
              params: { url: target },
              ...(existing ? { replaceTab: existing.tabId } : {}),
            });

            if (sessionId) {
              const active = right.active();
              if (active && active.kind === 'browser' && active.id && !beforeIds.has(active.id)) {
                rememberTab(sessionId, active.id);
                return;
              }

              // The layout store normally commits synchronously; if not, observe the
              // inventory briefly to learn the id of the tab we just opened.
              let attempts = 0;
              const capture = () => {
                const fresh = ctx.sidebarRight.openTabs.getSnapshot().find(tab => tab.sessionId === sessionId
                  && tab.kind === 'browser'
                  && !beforeIds.has(tab.tabId));
                if (fresh) {
                  rememberTab(sessionId, fresh.tabId);
                } else if (++attempts < 20) {
                  setTimeout(capture, 50);
                }
              };
              setTimeout(capture, 0);
            }
          } catch {
            // Browser disabled (Web profile or its row is off) or no right-sidebar session.
            try { window.open(target, '_blank', 'noopener,noreferrer'); } catch { /* popup blocked */ }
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
              width: 22,
              height: 22,
              flex: '0 0 auto',
              color: 'var(--dsw-alias-label-secondary)',
            },
          }, h(Icon, { size: 22 })),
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

        // Fetch once at apply time so the click handler stays synchronous for the
        // window.open fallback (popup blockers reject opens after an await).
        let url = FALLBACK_URL;
        fetch(URL_PATH, { cache: 'no-store', credentials: 'same-origin' })
          .then(response => (response.ok ? response.json() : null))
          .then(body => {
            if (body && typeof body.url === 'string' && /^https?:\/\//i.test(body.url)) url = body.url;
          })
          .catch(() => {});

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'hindsight-dashboard',
          order: 20,
          label: () => t('button'),
        }, makeButton(ctx, t, () => url, trackedTabs, rememberTab)));
      },
    };
  },
});
