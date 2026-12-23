window.__ModuleLoader__.load({
  id: 'dsh-hindsight-dashboard',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'hindsightDashboard';
    const URL_PATH = '/hindsight-dashboard/url';
    const FALLBACK_URL = 'http://127.0.0.1:9999';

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
        // Crop the glyph to its own bounds; the tile artwork in icon.svg includes padding.
        viewBox: '6 6 24 24',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
        h('g', { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
          h('path', { d: 'M26.65 14.85A9.2 9.2 0 1 1 21.15 9.35', strokeWidth: 2.8 }),
          h('path', { d: 'M19.2 7.9 22.4 9.4 21.0 12.7', strokeWidth: 2.8 }),
          h('path', { d: 'M18 13.2 14.7 21.2 22.2 20.1Z', strokeWidth: 1.7 })),
        h('circle', { cx: 18, cy: 13.2, r: 1.9, fill: 'currentColor' }),
        h('circle', { cx: 14.7, cy: 21.2, r: 1.9, fill: props.accent || 'currentColor' }),
        h('circle', { cx: 22.2, cy: 20.1, r: 1.9, fill: 'currentColor' }));
    }

    function makeButton(ctx, t, getUrl) {
      return function HindsightDashboardButton({ wide }) {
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
            gap: 7,
            minWidth: 32,
            height: 32,
            padding: wide ? '0 8px 0 2px' : 0,
            border: 0,
            borderRadius: 8,
            background: 'transparent',
            color: 'var(--dsw-alias-label-primary)',
            cursor: 'pointer',
            flex: '0 0 auto',
            whiteSpace: 'nowrap',
            font: 'inherit',
          },
        },
          h('span', {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              flex: '0 0 auto',
              borderRadius: 8,
              background: 'linear-gradient(135deg, #1E2A78 0%, #2B5FE3 52%, #24B8C7 100%)',
              color: '#FFFFFF',
            },
          }, h(Icon, { size: 24, accent: '#FFD28B' })),
          wide ? h('span', {
            style: {
              fontSize: 13,
              fontWeight: 500,
              lineHeight: 1,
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
