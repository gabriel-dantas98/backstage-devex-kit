export { uiKitPlugin as default } from './plugin';
// Compatibility for applications importing the original UI Kit entry point.
export {
  CicdTable,
  PipelinesSummary,
  type CicdTableProps,
  type PipelineRun,
  type PipelineStatus,
} from '@devex-kit/backstage-plugin-ui-kit-react';
