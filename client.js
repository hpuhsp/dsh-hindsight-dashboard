window.__ModuleLoader__.load({
  id: 'dsh-hindsight-dashboard',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'hindsightDashboard';
    const URL_PATH = '/hindsight-dashboard/url';
    const FALLBACK_URL = 'http://127.0.0.1:9999';

    const DICTS = {
      zh: { button: 'Hindsight 控制面板' },
      en: { button: 'Hindsight dashboard' },
      ja: { button: 'Hindsight ダッシュボード' },
      es: { button: 'Panel de Hindsight' },
      fr: { button: 'Tableau de bord Hindsight' },
      de: { button: 'Hindsight-Dashboard' },
      ru: { button: 'Панель Hindsight' },
      pt: { button: 'Painel do Hindsight' },
    };

    function Icon(props) {
      const size = props.size || 18;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 36 36',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
        h('g', { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
          h('path', { d: 'M26.65 14.85A9.2 9.2 0 1 1 21.15 9.35', strokeWidth: 2.8 }),
          h('path', { d: 'M19.2 7.9 22.4 9.4 21.0 12.7', strokeWidth: 2.8 }),
          h('path', { d: 'M18 13.2 14.7 21.2 22.2 20.1Z', strokeWidth: 1.7 })),
        h('circle', { cx: 18, cy: 13.2, r: 1.9, fill: 'currentColor' }),
        h('circle', { cx: 14.7, cy: 21.2, r: 1.9, fill: 'currentColor' }),
        h('circle', { cx: 22.2, cy: 20.1, r: 1.9, fill: 'currentColor' }));
    }

    function makeButton(ctx, t, getUrl) {
      return function HindsightDashboardButton() {
        const open = () => {
          const target = getUrl();
          try {
            ctx.sidebarRight.openTab('browser', { params: { url: target } });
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
            justifyContent: 'center',
            width: 32,
            height: 32,
            padding: 0,
            border: 0,
            borderRadius: 8,
            background: 'transparent',
            color: 'var(--dsw-alias-label-secondary)',
            cursor: 'pointer',
            flex: '0 0 auto',
          },
        }, h(Icon, { size: 18 }));
      };
    }

    return {
      inject: ['slots', 'sidebarRight', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS), 'hindsight-dashboard: locale');
        const t = ctx.locale.bind(NS);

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
        }, makeButton(ctx, t, () => url)));
      },
    };
  },
});
