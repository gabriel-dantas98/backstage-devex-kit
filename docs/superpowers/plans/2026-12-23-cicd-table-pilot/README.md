# Piloto da tabela de CI/CD: plano de implementação

> **Para agentes:** use superpowers:executing-plans ou superpowers:subagent-driven-development e siga as tarefas em ordem. Cada patch desta pasta contém o código completo da tarefa.

**Objetivo:** a tabela de CI/CD usa o design system do kit, recebe os dados do time de plataforma e instala sem `@backstage/ui`. Ela vira o modelo para os outros blocos.

**Arquitetura:** `--devex-*` passa a ser a fonte da verdade, e o Theme Customizer repassa esses valores para os `--bui-*` das páginas do Backstage. Quatro componentes base com HTML nativo substituem os do Backstage UI. Uma Utility API, `pipelinesApiRef`, alimenta a página, a Home e o widget.

**Tecnologias:** React 18, CSS com `@layer`, Backstage new frontend system, registry shadcn, Jest e Playwright.

## Decisões para revisar

| Decisão                                                       | Por quê                                                                                                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| O roxo (`#5741bd`, `#c0b5ff` no escuro) é a cor padrão do kit | É o que o portal já mostra sem tema salvo. O preset "default" do Theme Customizer ainda é azul; alinhar os dois fica para depois.                |
| Os tokens valem para a página toda                            | Sem tema salvo, os outros blocos passam a usar o mesmo roxo e os mesmos cantos (8 e 12 px). Hoje cada um tem um valor um pouco diferente.        |
| `runs` vira obrigatório                                       | Dado demo só aparece quando alguém pede, com o rótulo "Demo data". Quebra o contrato atual, o que hoje não custa nada porque nada foi publicado. |
| Uma falha mostra erro e "Try again"                           | A tela nunca troca uma falha por dado de exemplo.                                                                                                |
| React Aria fica fora deste piloto                             | Tabela, busca, select nativo e botões não precisam dele. Entra quando migrarmos dialog, menu ou combobox.                                        |
| Os componentes base ainda não são exportados pelo pacote      | Eles vão junto com o bloco no registry. Viram API pública depois que um segundo bloco confirmar o formato.                                       |

## Restrições

- Node `^24.15.0 || ^26.13.0` e Yarn 4.18.1.
- Blocos do registry usam só imports relativos. `ui-kit-react` não importa a implementação de outro plugin.
- Sem `npm publish`, `yarn release` ou `yarn test:watch`.
- Não editar `AGENTS.md`, `CLAUDE.md` nem `.cursor/rules/` à mão.
- Trabalhar em uma branch, nunca direto na `main`.

## Contrato

```ts
interface PipelinesApi {
  /** Recent runs the signed-in user may read, newest first. */
  listRuns(options: { signal: AbortSignal }): Promise<{
    runs: PipelineRun[];
    demo?: boolean;
  }>;
}

interface CicdTableProps {
  runs: PipelineRun[];
  demo?: boolean;
  state?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
  pageSize?: number;
  onInvestigate?: (run: PipelineRun) => void;
}
```

O time troca a fonte registrando um módulo com a extensão `api:ui-kit/pipelines`. Busca, filtros, ordenação e paginação rodam no navegador sobre os runs devolvidos. Histórico longo com paginação no servidor fica fora do piloto.

## Preparação

```bash
export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH"
git switch -c cicd-table-pilot
P=docs/superpowers/plans/2026-12-23-cicd-table-pilot
```

Em cada tarefa, aplique primeiro os testes e veja a falha. Depois aplique o resto do patch. Use `--maxWorkers=3`: com a máquina cheia, os testes estouram o limite de 5 s sem haver defeito.

### Tarefa 1: tokens e ponte de tema

**Arquivos:** cria `blocks/tokens/tokens.css` e `tokens.test.ts`; altera `theme/apply-theme.ts` e seu teste (em `plugins/ui-kit-react/src`).

**Entrega:** `--devex-{surface,surface-raised,text,text-muted,border,accent,accent-hover,accent-fg,focus,danger,success,info,warning,control-radius,panel-radius,font-mono}`.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/1-tokens.patch`
- [ ] Rode `yarn test plugins/ui-kit-react/src/blocks/tokens plugins/ui-kit-react/src/theme --maxWorkers=3`. Esperado: falha, `tokens.css` não existe e `--devex-surface` não é gerado.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/1-tokens.patch`
- [ ] Repita o teste. Esperado: passa, incluindo contraste nos modos claro e escuro.
- [ ] Commit: `git add plugins && git commit -m "feat(ui-kit-react): define devex tokens and bridge them to Backstage UI"`

### Tarefa 2: componentes base

**Arquivos:** cria `Button`, `SearchInput`, `SortableTable` e `Pagination` em `plugins/ui-kit-react/src/blocks/primitives/`.

**Usa:** os tokens da tarefa 1. **Entrega:** `ButtonProps`, `SearchInputProps`, `SortableTableProps<T>`, `TableColumn<T>`, `TableSort` e `PaginationProps`.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/2-primitives.patch`
- [ ] Rode `yarn test plugins/ui-kit-react/src/blocks/primitives --maxWorkers=3`. Esperado: falha, `./button` não existe.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/2-primitives.patch`
- [ ] Repita o teste. Esperado: 4 testes passam, com ordenação pelo teclado e `aria-sort`.
- [ ] Commit: `git add plugins && git commit -m "feat(ui-kit-react): add token-based table primitives"`

### Tarefa 3: tabela, resumo e registry

**Arquivos:** altera `cicd-table`, `status-filters`, `pipelines-widget`, as telas que os usam, `registry.json` e `scripts/architecture/registry.test.mjs`.

**Usa:** tarefas 1 e 2. **Entrega:** `CicdTableProps` e `PipelinesSummaryProps` com `runs` obrigatório, e `pipelines-source.ts`, que quem copia do registry edita para ligar os próprios dados.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/3-table.patch`
- [ ] Rode `yarn test plugins/ui-kit-react/src/blocks/cicd-table --maxWorkers=3` e `yarn architecture:test`. Esperado: falham os estados de loading e erro, o link inseguro e os itens que ainda usam `@backstage/ui`.
- [ ] Aplique o código: `git apply --exclude='*.test.*' $P/3-table.patch`
- [ ] Rode `yarn tsc`, `yarn architecture:test` e `yarn test plugins/ui-kit --maxWorkers=3`. Esperado: passam.
- [ ] Commit: `git add plugins registry.json scripts && git commit -m "feat(ui-kit-react): move the pipelines blocks to devex tokens"`

### Tarefa 4: dados do time de plataforma

**Arquivos:** cria `plugins/ui-kit-react/src/api/pipelines.ts` e `plugins/ui-kit/src/extensions/pipelinesApi.ts`; altera a página, a Home, os `package.json` e o `yarn.lock`.

**Usa:** `CicdTableProps` da tarefa 3. **Entrega:** `pipelinesApiRef`, `PipelinesApi`, `PipelineRunsResult`, `PipelineRunsState` e `usePipelineRuns()`.

- [ ] Aplique os testes: `git apply --include='*.test.*' $P/4-api.patch`
- [ ] Rode `yarn test plugins/ui-kit/src/pipelines --maxWorkers=3`. Esperado: falha, `pipelinesApiRef` não existe.
- [ ] Aplique o código e instale: `git apply --exclude='*.test.*' $P/4-api.patch && yarn install --immutable`
- [ ] Rode `yarn tsc` e repita o teste. Esperado: 3 testes passam (demo rotulado, dados do host, erro com nova tentativa).
- [ ] Commit: `git add plugins yarn.lock && git commit -m "feat(ui-kit): let hosts supply pipeline runs"`

### Tarefa 5: documentação e verificação final

**Arquivos:** READMEs de `ui-kit` e `ui-kit-react`, `docs/registry.md`, o mapa de verificação em `.apm/` e um changeset.

- [ ] Aplique: `git apply $P/5-docs.patch`
- [ ] Rode `apm install && apm compile` e `./scripts/architecture/verify-agents.sh`.
- [ ] Rode `yarn architecture`, `yarn lint:all`, `yarn tsc`, `yarn build`, `yarn test:all --maxWorkers=3`, `yarn registry:build` e `yarn registry:verify`. Esperado: 247 testes passam e o app isolado recebe 50 arquivos.
- [ ] Libere as portas 3000 e 7007 e rode `CI=true yarn test:e2e`. Esperado: 23 testes integrados e 7 de bots passam.
- [ ] Confira no navegador `/ui-kit/pipelines`, `/` e `/ui-kit/showcase`, nos modos claro e escuro, no desktop e em 390 px.
- [ ] Commit: `git add .apm .changeset docs plugins && git commit -m "docs(ui-kit): explain how to connect a CI provider"`

## O que já foi testado

O código foi montado e executado em uma cópia descartável do commit `575587e`: tipos, os 247 testes unitários, os 23 E2E integrados, os testes de arquitetura, o build de `ui-kit` e `ui-kit-react` e o `registry:verify` passaram. Os cinco patches aplicam em sequência nesse commit.

Ainda não foram executados com estas mudanças: o build dos outros pacotes, os 7 E2E de bots e os comandos do APM. Os PRs #30, #31 e #32 podem conflitar, principalmente em `yarn.lock`; decida o destino deles antes de começar.

## Fora do piloto

Backend de CI pronto (GitHub Actions, Argo ou Tekton), migração dos outros blocos, home em formato de feed e correções do fluxo de incidente.
