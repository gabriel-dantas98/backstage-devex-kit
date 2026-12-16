# Experiment — finding a failed GitHub Actions step in Backstage

**Documentation only.** We tested a catalog tab in an isolated prototype. The kit ships its existing sample pipelines page. Running `yarn dev` or adding a catalog annotation alone will not enable the tab shown here.

[Watch the 21-second recording with Portuguese captions](media/github-actions.mp4) · [Mobile view](media/github-actions-mobile.png)

![Prototype showing the latest 100 public runs for backstage-devex-kit, with 90 successful and 10 failed](media/github-actions.png)

## Developer task

A developer sees that CI failed and needs to identify the failing step without leaving the component page. In the recording, filtering for **Failed** and searching for **CI #44** leads to two jobs. The lint, build and unit test job passed. The registry job failed while installing and typechecking the widget in an isolated Backstage consumer. The history also offered a direct link to the latest failure.

## What the prototype reused

| Responsibility                                                      | Source                                                                                                                                                                |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog entity, route and tab visibility                            | Backstage and the [community GitHub Actions plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/github-actions/plugins/github-actions) v1.7.1 |
| Workflow requests, run details, jobs and steps                      | Community plugin client and detail router                                                                                                                             |
| Search, filters, sorting, pagination and responsive layout          | The kit's [CicdTable](../plugins/ui-kit-react/src/blocks/cicd-table/cicd-table.tsx)                                                                                   |
| Status mapping, history, failure shortcut, refresh and error states | Prototype-specific work                                                                                                                                               |

The prototype read the following metadata from the existing component descriptor.

```yaml
metadata:
  annotations:
    github.com/project-slug: gabriel-dantas98/backstage-devex-kit
```

For a second trial, we changed only this annotation in the browser's copy of a catalog response to point at `backstage/backstage`. The GitHub requests used live public data in both trials. The second trial tested repository selection without changing the stored catalog.

## Results from one run

| Measure                                  | Observation                                                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| First live list and job details          | About 3 min 35 s from inspecting the plugin in a prepared workspace                                                         |
| Full experiment                          | About 16 min including verification, screenshots and video                                                                  |
| Implementation effort                    | 432 added lines of TypeScript, TSX and CSS, excluding tests, one direct development dependency and no new backend endpoints |
| First repository                         | Loaded 100 of 156 runs in one list request                                                                                  |
| Second repository                        | Loaded 100 of 40,000 runs in one list request. Searching made no additional requests                                        |
| Prototype checks                         | 238 unit tests and 28 browser tests passed across the repository                                                            |
| AI tokens used, including delegated work | **Unavailable**. The run retained no per-experiment usage counters for input, cached input or output                        |
| AI cost                                  | **Unavailable**. The missing token counts prevent a reliable cost comparison                                                |

Search and pagination covered only the latest 100 runs. Opening details made additional requests. The prototype used anonymous public access. Private repositories, enterprise authentication and access to job logs require separate validation. The time measurements describe this run only.

The second repository needed no additional UI work once the adapter existed. A different CI provider would still need its own API integration, authentication and status mapping.

## Recording the next experiment

Record the baseline revision, task, model, start and finish times, first working result, verification scope and token usage for each trial. Separate initial implementation from adding a second service. Include retries and delegated work once. Label partial coverage and leave unavailable counts blank. Lines of code and elapsed time cannot recover model usage.

For a run captured with `codex exec --json`, extract the reported usage from each completed turn locally. Keep prompts, tool output and raw session logs out of the repository.

```sh
jq -c 'select(.type == "turn.completed") | .usage' experiment.jsonl
```

Record input, cached input, output and total tokens. For Codex usage counters, cached input is part of input. Add input and output once for the total. Check that every turn and agent is accounted for before publishing an aggregate. Record the model and applicable rates separately if reporting costs.

## Preparing recordings for Git

Export once from the original capture and keep intermediate files outside the repository. For these silent screen recordings, H.264 with variable frame timing preserved the pauses while skipping repeated frames. Place the MP4 index at the start for playback during download. Compare duration, resolution, small labels and captions with the original before staging the final file. Replacing a published video adds a new Git object, so optimize before the first commit whenever possible.
