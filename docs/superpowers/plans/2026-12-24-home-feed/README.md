# Home como feed: plano de implementação

> **Para agentes:** use superpowers:executing-plans ou superpowers:subagent-driven-development e siga as tarefas em ordem. Cada patch desta pasta contém o código completo da tarefa.

**Objetivo:** a Developer home mostra o que a pessoa precisa fazer, o que mudou nos serviços dela e o que afeta toda a engenharia. O time de plataforma conecta novas fontes sem alterar a home.

**Arquitetura:** cada fonte é uma extensão ligada à entrada `sources` de `api:ui-kit/feed`. `useFeed` carrega as fontes em paralelo, `feedSections` distribui os itens em três seções e `FeedList` mostra o resultado. As duas últimas ficam em `ui-kit-react` e não buscam dados.

**Tecnologias:** React 18, Backstage new frontend system, Zod 4, CSS com tokens `--devex-*`, Jest e Playwright.

**Especificação:** [2026-12-24-home-feed-design.md](../../specs/2026-12-24-home-feed-design.md)

## O que mudou na especificação ao testar

| Mudança                                                           | Por quê                                                                                                                                          |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| O feed fica abaixo de "Your services", com as ferramentas ao lado | Com as ferramentas antes do feed, "Needs you" descia no celular e sobrava um vazio no desktop.                                                   |
| Links aceitam caminhos do portal                                  | `sanitizeHref` só aceita URLs completas e bloquearia `/ui-kit/pipelines`. `feedHref` aceita os dois e recusa `//host` e variações.               |
| Fonte repetida gera um alerta na tela, não no console             | O lint do projeto proíbe `console`, e erros ocultos da Error API não aparecem em lugar nenhum.                                                   |
| O aviso de exemplo vem de uma extensão do app de dev              | No `app-config.yaml`, ele geraria um alerta de extensão inexistente no app só de bots. A extensão também mostra como um host adiciona uma fonte. |
| Runs cancelados são ignorados                                     | Eles não provam falha nem recuperação.                                                                                                           |

## Restrições

- Node `^24.15.0 || ^26.13.0` e Yarn 4.18.1.
- `ui-kit-react` não registra plugins nem importa a implementação de outro plugin.
- Sem comentários que desligam o ESLint, sem `npm publish`, `yarn release` ou `yarn test:watch`.
- Não editar `AGENTS.md`, `CLAUDE.md` nem `.cursor/rules/` à mão.
- Textos da interface em inglês.
- Todo PR precisa da seção Evidências, com a mídia fora da branch.

## Contratos

```ts
interface FeedSource {
  id: string;
  title: string;
  load(context: {
    signal: AbortSignal;
    apis: ApiHolder;
    ownedEntityRefs: readonly string[];
    starredEntityRefs: readonly string[];
  }): Promise<{ items: FeedItem[]; demo?: boolean }>;
}

FeedSourceBlueprint.make({ name: string, params: { source: FeedSource } });

function feedSections(
  entries: readonly FeedEntry[],
  viewer: {
    ownedEntityRefs: readonly string[];
    starredEntityRefs: readonly string[];
  },
): { needsYou: FeedRow[]; yourServices: FeedRow[]; engineering: FeedRow[] };
```

`FeedItem` segue a especificação. `PipelineRun` ganha `entityRef?: string`.

## Preparação

O PR 38 precisa estar na `main`.

```bash
export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH"
git switch main && git pull && git switch -c home-feed
yarn install --immutable
P=docs/superpowers/plans/2026-12-24-home-feed
```

Em cada tarefa, aplique primeiro os testes e veja a falha. Depois aplique o resto do patch.

### Tarefa 1: contratos e regras

**Arquivos:** cria `api/feed.ts`, `blocks/feed/sections.ts` e `sections.test.ts`; altera `blocks/cicd-table/pipelines.ts` e `index.ts` (em `plugins/ui-kit-react/src`).

**Entrega:** `feedApiRef`, `FeedSourceBlueprint`, `feedSections`, `normalizeEntityRef` e os tipos do feed.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/1-contracts.patch`
- [ ] Rode `yarn test plugins/ui-kit-react/src/blocks/feed`. Esperado: falha, `./sections` não existe.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/1-contracts.patch`
- [ ] Repita o teste e rode `yarn tsc`. Esperado: 20 testes passam.
- [ ] Commit: `git add plugins && git commit -m "feat(ui-kit-react): define home feed sources and rules"`

### Tarefa 2: lista visual

**Arquivos:** cria `feed-list.tsx`, `feed-list.css` e `feed-list.test.tsx` em `plugins/ui-kit-react/src/blocks/feed`; altera `index.ts`.

**Usa:** `FeedSections` e `FeedRow` da tarefa 1. **Entrega:** `FeedList` e `FeedListProps` (`sections`, `loading`, `failed`, `incomplete`, `onRetry`).

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/2-list.patch`
- [ ] Rode `yarn test plugins/ui-kit-react/src/blocks/feed`. Esperado: falha, `./feed-list` não existe.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/2-list.patch`
- [ ] Repita o teste e rode `yarn tsc`. Esperado: 24 testes passam.
- [ ] Commit: `git add plugins && git commit -m "feat(ui-kit-react): add the feed list"`

### Tarefa 3: API do feed e três fontes

**Arquivos:** cria `extensions.ts`, `pipelines.ts`, `catalog.ts`, `announcements.ts`, `paths.ts` e `items.test.ts` em `plugins/ui-kit/src/feed`; altera `plugin.tsx`.

**Usa:** `FeedSourceBlueprint` e `feedApiRef` da tarefa 1. **Entrega:** `feedExtensions`, `componentPath(entity)`, `api:ui-kit/feed` e `feed-source:ui-kit/{pipelines,catalog,announcements}`.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/3-sources.patch`
- [ ] Rode `yarn test plugins/ui-kit/src/feed`. Esperado: falha, `./announcements` não existe.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/3-sources.patch`
- [ ] Repita o teste e rode `yarn tsc`. Esperado: 7 testes passam.
- [ ] Commit: `git add plugins && git commit -m "feat(ui-kit): feed pipelines, catalog problems and announcements"`

### Tarefa 4: a home

**Arquivos:** cria `feed/useServices.ts`, `feed/useFeed.ts`, `feed/home.test.tsx` e `portal/services.tsx`; altera `portal/home.tsx`, `portal/home.css` e `extensions/pipelinesApi.ts` (em `plugins/ui-kit/src`), o app de dev, `app-config.yaml` e três arquivos de `e2e-tests/`.

**Usa:** tudo das tarefas 1 a 3. **Entrega:** a home nova, com o convidado de dev no `team-payments`.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/4-home.patch`
- [ ] Rode `yarn test plugins/ui-kit/src/feed`. Esperado: falha, `./useFeed` não existe.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/4-home.patch`
- [ ] Repita o teste e rode `yarn tsc`. Esperado: 16 testes passam, incluindo a fonte registrada por outro plugin.
- [ ] Libere as portas 3000 e 7007 e rode `CI=true yarn playwright test portal ui-kit home-reports theme-customizer`. Esperado: passa.
- [ ] Commit: `git add plugins app-config.yaml e2e-tests && git commit -m "feat(ui-kit): turn the developer home into a feed"`

### Tarefa 5: documentação, verificação e PR

**Arquivos:** `README.md`, `plugins/ui-kit/README.md`, `.apm/`, um changeset e `docs/media/home.png`.

- [ ] Aplique: `git apply $P/5-docs.patch`
- [ ] Rode `apm install && apm compile` e `./scripts/architecture/verify-agents.sh`. Se `apm install` criar `.claude/rules/`, remova a pasta e as entradas dela no lockfile: ela não faz parte do repositório.
- [ ] Refaça `docs/media/home.png` com a home nova, no tamanho da imagem atual.
- [ ] Rode `yarn architecture`, `yarn lint:all`, `yarn prettier:check`, `yarn tsc`, `yarn build`, `yarn test:all`, `yarn registry:build` e `yarn registry:verify`. Esperado: 287 testes unitários passam.
- [ ] Rode `CI=true yarn test:e2e`. Esperado: 23 testes integrados e 7 de bots passam.
- [ ] Commit: `git add .apm .changeset .cursor AGENTS.md apm.lock.yaml README.md docs plugins && git commit -m "docs(ui-kit): explain how to add a feed source"`
- [ ] Grave as evidências: antes e depois em claro e escuro, no desktop e em 390 px, e um GIF de uma fonte falhando e voltando com "Try again". Publique na tag `evidence/home-feed-<sha curto>`.
- [ ] Abra o PR com a seção Evidências e o que não foi verificado.

## O que já foi testado

O código foi montado sobre o commit `36e6ec0`, o último do PR 38, e removido depois. Passaram os tipos, o lint, a arquitetura, os 287 testes unitários, os 23 E2E integrados e os 7 de bots. Os E2E usaram o Google Chrome instalado, porque o navegador do Playwright não estava na máquina. Os patches foram reaplicados em ordem: cada tarefa falhou só com os testes, passou com o código, e o resultado final ficou idêntico ao testado.

Ainda não foram executados com estas mudanças: `yarn build`, `yarn registry:verify` e os comandos do APM. Nenhuma fonte foi testada com um provedor real de CI.
