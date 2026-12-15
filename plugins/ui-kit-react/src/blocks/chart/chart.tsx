import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Text } from '@backstage/ui';
import './chart.css';

export type ChartKind = 'line' | 'bar' | 'area' | 'pie';

export interface ChartSeries {
  key: string;
  label: string;
}

export interface ChartPoint {
  label: string;
  values: Record<string, number>;
}

export interface ChartProps {
  kind: ChartKind;
  title?: string;
  summary: string;
  series: ChartSeries[];
  points: ChartPoint[];
}

const FILLS = [
  'var(--bui-fg-announcement)',
  'var(--bui-fg-positive)',
  'var(--bui-fg-warning)',
  'var(--bui-fg-negative)',
];

const tick = { fill: 'var(--bui-fg-secondary)', fontSize: 12 };

export const Chart = ({ kind, title, summary, series, points }: ChartProps) => {
  const rows = points.map(point => ({ label: point.label, ...point.values }));
  const pie = points.map(point => ({
    name: point.label,
    value: point.values[series[0]?.key ?? ''] ?? 0,
  }));
  const seriesMarks = series.map((item, index) => ({
    ...item,
    fill: FILLS[index % FILLS.length] ?? FILLS[0],
  }));
  let plot: ReactNode;
  switch (kind) {
    case 'pie':
      plot = (
        <PieChart>
          <Pie data={pie} dataKey="value" nameKey="name" outerRadius={70}>
            {pie.map((slice, index) => (
              <Cell
                key={slice.name}
                fill={FILLS[index % FILLS.length] ?? FILLS[0]}
              />
            ))}
          </Pie>
          <Legend />
          <Tooltip />
        </PieChart>
      );
      break;
    case 'line':
      plot = (
        <LineChart data={rows}>
          <CartesianGrid stroke="var(--bui-border-1)" />
          <XAxis dataKey="label" tick={tick} />
          <YAxis tick={tick} />
          <Tooltip />
          <Legend />
          {seriesMarks.map(item => (
            <Line
              key={item.key}
              dataKey={item.key}
              name={item.label}
              stroke={item.fill}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      );
      break;
    case 'area':
      plot = (
        <AreaChart data={rows}>
          <CartesianGrid stroke="var(--bui-border-1)" />
          <XAxis dataKey="label" tick={tick} />
          <YAxis tick={tick} />
          <Tooltip />
          <Legend />
          {seriesMarks.map(item => (
            <Area
              key={item.key}
              dataKey={item.key}
              name={item.label}
              stroke={item.fill}
              fill={item.fill}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      );
      break;
    case 'bar':
      plot = (
        <BarChart data={rows}>
          <CartesianGrid stroke="var(--bui-border-1)" />
          <XAxis dataKey="label" tick={tick} />
          <YAxis tick={tick} />
          <Tooltip />
          <Legend />
          {seriesMarks.map(item => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              fill={item.fill}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      );
      break;
    default: {
      const exhaustive: never = kind;
      plot = exhaustive;
    }
  }
  return (
    <figure className="dk-chart">
      {title ? (
        <figcaption>
          <Text as="span" variant="body-small" weight="bold">
            {title}
          </Text>
        </figcaption>
      ) : (
        <figcaption className="dk-sr">{summary}</figcaption>
      )}
      <Text as="p" variant="body-small" color="secondary">
        {summary}
      </Text>
      <div
        className="dk-chart-plot"
        ref={node => {
          if (node) node.inert = true;
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {plot}
        </ResponsiveContainer>
      </div>
      <div
        className="dk-table-scroll"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="region"
        aria-label={title ?? 'Chart data'}
      >
        <table>
          <caption className="dk-sr">{summary}</caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              {series.map(item => (
                <th key={item.key} scope="col">
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map(point => (
              <tr key={point.label}>
                <th scope="row">{point.label}</th>
                {series.map(item => (
                  <td key={item.key}>{point.values[item.key] ?? ''}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
};
