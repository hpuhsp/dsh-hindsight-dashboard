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
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block' },
      },
        h('path', { d: 'M6.5 8.5 L17.5 7.5 M6.5 8.5 L5.5 16.5 M17.5 7.5 L18.5 16.5 M5.5 16.5 L18.5 16.5 M17.5 7.5 L11.5 12.5 M11.5 12.5 L5.5 16.5 M11.5 12.5 L18.5 16.5' }),
        h('circle', { cx: 6.5, cy: 8.5, r: 2.1, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 17.5, cy: 7.5, r: 2.1, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 5.5, cy: 16.5, r: 2.1, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 18.5, cy: 16.5, r: 2.1, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 11.5, cy: 12.5, r: 1.8, fill: 'currentColor', stroke: 'none' }));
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
