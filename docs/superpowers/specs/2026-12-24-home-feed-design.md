# Home como feed

Status: aprovada em 24/12/2026, com ajustes feitos durante os testes do [plano](../plans/2026-12-24-home-feed/README.md). Depende do PR 38 (`pipelinesApiRef` e tokens `--devex-*`).

## Objetivo

Quem abre o portal vê, em uma tela, o que precisa fazer, o que mudou nos serviços que acompanha e o que afeta toda a engenharia. O time de plataforma, que monta o portal, conecta novas fontes sem alterar a home.

A primeira versão está pronta quando:

- uma pessoa de `team-payments` vê uma falha de `payments-api` em "Needs you", com o motivo e uma ação;
- um host adiciona uma fonte com uma única extensão, sem editar `ui-kit`;
- a falha ou a lentidão de uma fonte não esconde as outras;
- quem não tem time nem estrelas ainda encontra algo útil.

## Fora desta versão

- Histórico, lido/não lido, dispensar item e notificação.
- Atualização automática. O feed carrega ao abrir e no botão de tentar de novo.
- Revisões de PR e deploys. Os adaptadores atuais leem um serviço configurado, não o que está atribuído a uma pessoa.
- "Serviços novos no catálogo". O catálogo não informa quando uma entidade foi criada, então isso exige histórico no backend.
- Item de registry para o feed. Ele entra quando houver um consumidor fora do plugin.

## Tela

Os textos da interface ficam em inglês, como no resto do portal. De cima para baixo:

1. **Busca e "Create component"**, como hoje.
2. **Faixa "Your services"**: componentes do time da pessoa ou com estrela, até 6, os que têm item em "Needs you" primeiro, com link para o catálogo.
3. **Feed**, logo abaixo da faixa, com três seções. As ferramentas atuais ficam ao lado dos dois; em 390 px, depois do feed:

| Seção                    | O que entra                                                              |
| ------------------------ | ------------------------------------------------------------------------ |
| Needs you                | Item dirigido à pessoa, ou item que pede ação em um serviço do time dela |
| Changed in your services | Os demais itens de serviços do time ou com estrela                       |
| Across engineering       | Itens para todos                                                         |

A lista alfabética de componentes sai da home e continua em `/catalog`. O painel "Pipeline activity" sai porque vira fonte do feed. `?reports=1` continua funcionando.

Cada item mostra título, motivo, fonte, horário (quando existe) e uma ação. O motivo é texto, nunca só cor ou ícone. Cada seção mostra 5 itens e um botão "Show more".

## Contratos

Ficam em `ui-kit-react`, a biblioteca compartilhada, porque plugins de terceiros precisam deles sem depender de `ui-kit`.

```ts
export type FeedAudience =
  | { type: 'user'; reason: string }
  | { type: 'entity'; entityRef: string }
  | { type: 'everyone' };

export interface FeedItem {
  /** Único dentro da fonte. */
  id: string;
  title: string;
  audience: FeedAudience;
  /** Pede ação do time dono. Só tem efeito em audience "entity". */
  needsAction?: boolean;
  tone?: 'neutral' | 'info' | 'warning' | 'danger' | 'success';
  /** ISO 8601. Omitir quando a fonte não sabe quando aconteceu. */
  occurredAt?: string;
  action: { label: string; href: string };
}

export interface FeedContext {
  signal: AbortSignal;
  apis: ApiHolder;
  ownedEntityRefs: readonly string[];
  starredEntityRefs: readonly string[];
}

export interface FeedSource {
  id: string;
  title: string;
  load(context: FeedContext): Promise<{ items: FeedItem[]; demo?: boolean }>;
}
```

- `FeedSourceBlueprint` registra uma fonte como extensão. Ela se conecta à entrada `sources` da extensão `api:ui-kit/feed`, que expõe a lista por `feedApiRef`.
- A fonte recebe as APIs em `load`, e não na criação, porque extensões ligadas a uma API são criadas antes de as APIs existirem.
- Duas fontes com o mesmo `id` são erro de configuração: a primeira vale e um alerta aparece na tela.
- `PipelineRun` ganha `entityRef?: string`. Sem esse campo, o run não aparece em itens de serviço.

Nenhuma mudança quebra hosts atuais: os campos novos são opcionais.

## Regras do feed

Uma função pura recebe itens, donos e estrelas, e devolve as três seções:

1. `user` vai para "Needs you", com o motivo informado pela fonte.
2. `entity` de serviço do time vai para "Needs you" se `needsAction`; senão, para "Changed in your services". Motivo: "Your team owns payments-api".
3. `entity` só com estrela vai para "Changed in your services", mesmo com `needsAction`. Motivo: "You starred payments-api".
4. `everyone` vai para "Across engineering". Motivo: "For all of engineering".
5. `entity` sem relação com a pessoa é descartado.

Refs são comparadas em minúsculas e na forma completa. Dentro da seção, o mais recente vem primeiro e os itens sem data vêm por último. A chave é `fonte + id`. Um `href` pode ser um caminho do portal ou uma URL aceita por `sanitizeHref`; se for inválido, o item aparece sem ação.

O agrupamento é da fonte, que conhece o próprio domínio. A home não tenta juntar itens de fontes diferentes.

## Quem é a pessoa

- Times: `ownershipEntityRefs` de `identityApi.getBackstageIdentity()`.
- Serviços do time: componentes do catálogo com `relations.ownedBy` em um desses refs. Limite de 100, com aviso na tela se houver mais.
- Estrelas: `useStarredEntities`, só componentes.

Se a consulta de donos falhar, a tela diz que não conseguiu carregar os serviços e oferece nova tentativa. Itens para todos, itens da pessoa e itens com estrela continuam.

## Fontes da primeira versão

**Pipelines** (`feed-source:ui-kit/pipelines`), lê `pipelinesApiRef`:

- Agrupa por serviço, pipeline e branch e olha o run mais recente que passou ou falhou. Runs cancelados são ignorados.
- Se ele falhou, cria um item com o número de falhas seguidas: "build-and-test failed 3 times on main". Se já passou, não cria nada. Sucesso não é novidade.
- `needsAction` só vale para as branches configuradas (`main` e `master` por padrão). Falha em outra branch vai para "Changed in your services".
- Cria um único item para todos com o total de pipelines falhando nessas branches, se houver algum. Ele conta também os runs sem `entityRef`.
- A ação abre `/ui-kit/pipelines`. O botão "Investigate" continua nessa página.

**Catálogo** (`feed-source:ui-kit/catalog`):

- Componentes do time marcados como órfãos ou com erro de processamento viram itens com `needsAction`, sem data.

**Avisos** (`feed-source:ui-kit/announcements`):

- Lidos da configuração da extensão, com título, link, data e validade opcional. Avisos vencidos ou futuros não aparecem.
- Sem avisos, a fonte não cria nada. Essa configuração é visível no navegador, então não pode conter segredo.

```yaml
app:
  extensions:
    - feed-source:ui-kit/announcements:
        config:
          items:
            - title: Node 22 leaves internal support in January
              href: https://example.com/node-24
              publishedAt: '2026-12-23T12:00:00Z'
              expiresAt: '2027-01-31T00:00:00Z'
```

## Carregamento, erro e vazio

- As fontes carregam em paralelo e cada uma aparece quando termina.
- Cada fonte tem 10 segundos. Depois disso, conta como erro e o `signal` é cancelado.
- Uma linha lista as fontes que falharam, com "Try again" só para elas. O detalhe do erro não vai para a tela.
- "Demo data" aparece ao lado do item quando a fonte é de exemplo. Um erro nunca vira dado de exemplo.
- "You're all caught up" só aparece quando todas as fontes responderam. Se alguma falhou, a tela diz que o feed está incompleto.
- Sem time e sem estrelas, a faixa convida a marcar serviços em `/catalog`, e "Across engineering" continua.

## Permissões

As fontes rodam no navegador com a sessão da pessoa, e cada API continua responsável por devolver só o que ela pode ler. O feed não guarda nem envia dados.

## Organização do código

| Lugar                           | Conteúdo                                                    |
| ------------------------------- | ----------------------------------------------------------- |
| `ui-kit-react/src/api/feed.ts`  | Tipos, `feedApiRef`, `FeedSourceBlueprint`                  |
| `ui-kit-react/src/blocks/feed/` | Função de seções e lista visual, sem buscar dados           |
| `ui-kit/src/feed/`              | API do feed, as três fontes, leitura dos serviços da pessoa |
| `ui-kit/src/portal/home.tsx`    | Só a composição da página                                   |

O ambiente de desenvolvimento usa `auth.providers.guest.ownershipEntityRefs` com `team-payments`, um aviso de exemplo registrado como extensão do app de dev e runs de exemplo com `entityRef`.

## Testes e evidências

- **Unidade:** cada regra de seção; agrupamento de falhas, recuperação e branch; validade dos avisos; comparação de refs.
- **Componente:** fonte lenta, com erro, com tempo esgotado e nova tentativa; tudo vazio; pessoa sem time; link inválido.
- **Extensão:** um plugin de teste adiciona uma fonte e o item aparece na home. É o primeiro teste a escrever, porque valida a ligação entre extensões.
- **E2E:** falha de `payments-api` em "Needs you" até a página de pipelines; estrela muda a faixa; axe em claro e escuro; 390 px. Os testes atuais que usam a lista da home passam a usar `/catalog`.
- **PR:** antes e depois da home em claro e escuro, no desktop e em 390 px, e um GIF com uma fonte falhando e voltando.

## Depois

Um backend que guarda eventos pode entrar como mais uma `FeedSource`. Ele traria serviços novos, deploys de toda a engenharia e lido/não lido, sem mudar a home nem os contratos acima.
