import { pipelineHealth } from '../cicd-table/pipelines';
import {
  StatusBadge,
  formatDuration,
  type PipelineRun,
} from '../cicd-table/cicd-table';
import '../tokens/tokens.css';
import './pipelines-widget.css';

export interface PipelinesSummaryProps {
  runs: PipelineRun[];
  limit?: number;
}

/** Body only: the home plugin already wraps widgets in a titled card. */
export const PipelinesSummary = ({
  runs,
  limit = 4,
}: PipelinesSummaryProps) => {
  const health = pipelineHealth(runs);
  return (
    <div className="dx-runs">
      <p data-health={health.color}>{health.text}</p>
      <ul>
        {runs.slice(0, limit).map(run => (
          <li key={run.id}>
            {run.pipeline}
            <span>
              <small>{formatDuration(run.durationSec)}</small>
              <StatusBadge status={run.status} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
