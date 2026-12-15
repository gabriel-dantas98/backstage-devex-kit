import { Card, CardBody, Text } from '@backstage/ui';
import './stat.css';

export type StatTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface StatProps {
  label: string;
  value: string;
  hint?: string;
  tone?: StatTone;
}

export const Stat = ({ label, value, hint, tone = 'neutral' }: StatProps) => (
  <Card className="dk-stat" data-tone={tone}>
    <CardBody>
      <Text as="p" variant="body-x-small" color="secondary">
        {label}
      </Text>
      <Text as="p" variant="title-small" weight="bold">
        {value}
      </Text>
      {hint ? (
        <Text as="p" variant="body-x-small" color="secondary">
          {hint}
        </Text>
      ) : null}
    </CardBody>
  </Card>
);
