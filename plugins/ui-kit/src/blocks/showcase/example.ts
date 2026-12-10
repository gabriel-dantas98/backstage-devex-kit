/** English sample used by the dev showcase. The bots mock has its own copy. */
export const showcaseSpec = {
  type: 'ui' as const,
  version: 1 as const,
  root: {
    type: 'card',
    title: 'Deploy / FinOps',
    children: [
      {
        type: 'grid',
        columns: 3,
        children: [
          { type: 'stat', label: 'Build', value: '1842', hint: 'payments-api' },
          {
            type: 'stat',
            label: 'Cost',
            value: '+18%',
            hint: 'week',
            tone: 'warning',
          },
          { type: 'stat', label: 'Rollout', value: '72%', tone: 'info' },
        ],
      },
      {
        type: 'chart',
        kind: 'bar',
        title: 'Daily cost',
        summary: 'payments-api cost this week, peak on Thursday.',
        series: [{ key: 'usd', label: 'USD' }],
        points: [
          { label: 'Mon', values: { usd: 120 } },
          { label: 'Tue', values: { usd: 132 } },
          { label: 'Wed', values: { usd: 128 } },
          { label: 'Thu', values: { usd: 180 } },
          { label: 'Fri', values: { usd: 140 } },
        ],
      },
      {
        type: 'table',
        caption: 'Services in the promote',
        columns: ['Service', 'Status', 'Owner'],
        rows: [
          ['payments-api', 'ready', 'team-payments'],
          ['checkout', 'waiting', 'team-checkout'],
        ],
      },
    ],
  },
};

export const showcaseCard = {
  type: 'ui' as const,
  version: 1 as const,
  root: {
    type: 'card',
    title: 'Confirm promote',
    children: [
      {
        type: 'alert',
        tone: 'warning',
        title: 'Window',
        message: 'Production only on Friday, after 16:00.',
      },
      {
        type: 'stack',
        direction: 'horizontal',
        children: [
          { type: 'badge', label: 'friday', tone: 'info' },
          {
            type: 'entityLink',
            ref: 'component:default/payments-api',
            label: 'payments-api',
          },
        ],
      },
      { type: 'progress', label: 'Checks', value: 2, max: 3 },
      {
        type: 'button',
        label: 'Ask the owner',
        action: {
          type: 'deploy.request_approval',
          payload: { build: '1842' },
        },
      },
    ],
  },
};
