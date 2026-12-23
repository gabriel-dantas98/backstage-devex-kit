import {
  ApiBlueprint,
  createFrontendModule,
} from "@backstage/frontend-plugin-api";
import {
  pipelinesApiRef,
  type PipelineStatus,
} from "@devex-kit/backstage-plugin-ui-kit-react";

interface GithubRun {
  id: number;
  name: string;
  head_branch: string;
  head_sha: string;
  html_url: string;
  status: string;
  conclusion: string | null;
  run_started_at: string;
  updated_at: string;
  actor: { login: string };
}
const statusOf = (run: GithubRun): PipelineStatus => {
  if (run.status === "in_progress") return "running";
  if (run.status !== "completed") return "queued";
  if (run.conclusion === "success") return "success";
  return run.conclusion === "cancelled" || run.conclusion === "skipped"
    ? "canceled"
    : "failed";
};
export const ciModule = createFrontendModule({
  pluginId: "ui-kit",
  extensions: [
    ApiBlueprint.make({
      name: "pipelines",
      params: (defineParams) =>
        defineParams({
          api: pipelinesApiRef,
          deps: {},
          factory: () => ({
            async listRuns({ signal }) {
              const response = await fetch(
                "https://api.github.com/repos/gabriel-dantas98/backstage-devex-kit/actions/runs?per_page=30",
                { signal }
              );
              if (!response.ok) throw new Error("Pipeline request failed");
              const { workflow_runs: runs }: { workflow_runs: GithubRun[] } =
                await response.json();
              return {
                runs: runs.map((run) => ({
                  id: String(run.id),
                  pipeline: run.name,
                  branch: run.head_branch,
                  commit: run.head_sha.slice(0, 7),
                  actor: run.actor.login,
                  status: statusOf(run),
                  durationSec: Math.round(
                    (Date.parse(run.updated_at) -
                      Date.parse(run.run_started_at)) /
                      1000
                  ),
                  startedAt: run.run_started_at,
                  url: run.html_url,
                })),
              };
            },
          }),
        }),
    }),
  ],
});
