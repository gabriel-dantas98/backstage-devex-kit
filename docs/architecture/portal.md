# DevEx Kit e Backstage

A aplicação escolhe a interface. Os plugins instalados continuam responsáveis pelas rotas, pela identidade e pelas APIs que já atendem o portal. A demo monta uma combinação específica desses plugins para comparar 12 destinos.

## Como o código se organiza

O frontend de desenvolvimento fica em `plugins/theme-customizer/dev/index.tsx`. Ele registra as features em `createApp`, aplica `withOverrides` a Home e Catalog e liga a rota externa de bots com `bindRoutes`. O backend de desenvolvimento fica em `plugins/platform-bots-backend/dev/index.ts`. Ele registra os serviços em `createBackend`. Esses dois hosts são exemplos de composição. Instalar uma biblioteca do kit não inicia outro servidor.

| Pacote em `plugins/`    | Responsabilidade                                                      | Quem consome                                                 |
| ----------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| `ui-kit-react`          | Blocos visuais, ícones e funções de tema sobre `@backstage/ui`.       | UI Kit, Theme Customizer e os outros consumidores de blocos. |
| `ui-kit`                | Registro do plugin, páginas, navegação, login e módulos opcionais.    | O app host registra as features.                             |
| `ui-kit-common`         | Identificadores, tipos de serviços e esquema do plano de relatórios.  | Frontend e backend de UI Kit.                                |
| `ui-kit-backend`        | Autoriza leituras, consulta provedores e valida planos do OpenRouter. | O client do portal chama as rotas de `ui-kit`.               |
| `theme-customizer`      | Edição e persistência do tema, aplicação dos tokens ao iniciar.       | O host registra o plugin uma vez.                            |
| `platform-bots`         | Conversas, atividade e cliente de bots.                               | O host resolve o destino da investigação.                    |
| `platform-bots-common`  | Tipos comuns e ID do plugin de bots.                                  | Os dois lados da conversa.                                   |
| `platform-bots-backend` | Rotas dos bots e estado em memória na demo.                           | `PlatformBotsClient`.                                        |

O padrão de fronteiras segue o [ADR011 do Backstage](https://backstage.io/docs/architecture-decisions/adrs-adr011/) e a separação entre [registro do Qeta](https://github.com/drodil/backstage-plugin-qeta/blob/main/plugins/qeta/src/index.tsx) e [API React do Qeta](https://github.com/drodil/backstage-plugin-qeta/blob/main/plugins/qeta-react/src/index.ts). Qeta é referência arquitetural. Nenhum desses fluxos exige instalar o Qeta.

## De-para das 12 rotas

**Nativo** usa a página do plugin oficial. **Kit** usa uma interface própria ligada às APIs do app. **Parcial** identifica uma diferença funcional que importa para a migração. **Exemplo** indica uma experiência local que requer outro recurso para uso real.

| Destino                                           | Integração | Origem e comportamento                                                                                                                                               | Limite ou cuidado na instalação                                                                                                  |
| ------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Search · `/search`                                | Nativo     | O atalho consulta `catalogApiRef`. Enter abre `@backstage/plugin-search` com resultados de Catalog e TechDocs.                                                       | Sugestões rápidas cobrem só o catálogo. A busca completa aguarda a primeira indexação.                                           |
| Home · `/`                                        | Parcial    | `PortalHome` substitui `page:home`. Consulta componentes e favoritos. `/home` é um alias da demo.                                                                    | O layout fixo substitui os widgets configuráveis. Preserve a Home existente se precisa deles.                                    |
| Catalog · `/catalog`                              | Kit        | `CatalogIndex`, `CatalogHeader` e `CatalogOverview` usam `@backstage/plugin-catalog-react`. O plugin original fornece a rota da entidade, as abas e o inspetor YAML. | O índice aplica seus próprios filtros. Revise filtros adicionais e caminhos personalizados do host.                              |
| My Group · `/catalog/default/group/team-payments` | Parcial    | O link abre a entidade Group de Payments. O Guest faz parte do time no catálogo local.                                                                               | O atalho é fixo na demo. Em produção, mantenha a resolução de grupos pelo host.                                                  |
| APIs · `/api-docs`                                | Parcial    | `CatalogIndex` filtra entidades API e abre a entidade com sua definição real.                                                                                        | Não inclui todos os renderizadores de `@backstage/plugin-api-docs`.                                                              |
| Docs · `/docs`                                    | Nativo     | `@backstage/plugin-techdocs` fornece lista, favoritos, leitor, busca e links para seções. Add-ons controlam texto, imagens e navegação.                              | Três sites MkDocs locais. No host, mantenha seu publisher e processo de geração.                                                 |
| Create · `/create`                                | Exemplo    | `ServiceScaffold` gera arquivos e registra downloads em `sessionStorage`. O editor substitui dois campos.                                                            | Não cria repositórios nem executa tarefas. Use o Scaffolder do host e omita `devexStarterPages`.                                 |
| Explore · `/explore`                              | Parcial    | `Directory` consulta Domain e Group. A lista de ferramentas pertence à demo.                                                                                         | Preserve contribuições do Explore instalado.                                                                                     |
| Tech Radar · `/tech-radar`                        | Exemplo    | O gráfico filtra recomendações por nome, quadrante e anel.                                                                                                           | Os registros vêm de `demo/radar.tsx`. Não consulta o provedor de radar da organização.                                           |
| Visualizer · `/visualizer/tree`                   | Kit        | `coreApis.appTree` fornece extensões e vínculos. O grafo agrupa por entrada. Detailed e Text mostram os IDs das referências de dados.                                | Inspeciona a aplicação atual. Não é um grafo de dependências do catálogo. Não exporta configurações nem valores das referências. |
| Notifications · `/notifications`                  | Nativo     | `@backstage/plugin-notifications` e Signals usam o backend oficial. Há filtros, leitura e preferências.                                                              | O envio de teste existe apenas no host de desenvolvimento. Guest compartilha a mesma caixa.                                      |
| Settings · `/settings`                            | Parcial    | `coreApis.identity`, `appTheme` e `featureFlags` controlam a sessão, a aparência e relatórios. `UserNotificationSettingsCard` vem do plugin nativo.                  | A aba de autenticação descreve Guest. Mantenha as abas e provedores configurados no host.                                        |

## Como os componentes buscam dados

### Catálogo e favoritos

`PortalHome` e `CatalogIndex` → `useApi(catalogApiRef)` → `queryEntities` ou `getEntitiesByRefs` → Catalog backend.

O cliente do Backstage resolve transporte e autenticação. O índice envia filtro, campos e paginação. `useStarredEntities` mantém favoritos. Na entidade, `useEntity` lê o contexto que o catálogo já carregou. Dados de Payments e Edge Gateway são exemplos de `dev/catalog/entities.yaml` servidos pelo catálogo real.

Código em `plugins/ui-kit/src/portal/home.tsx`, `catalog.tsx` e `entity.tsx`.

### TechDocs e Search

`backstage.io/techdocs-ref` → MkDocs → publisher local → TechDocs backend → leitor. Em paralelo os módulos de Catalog e TechDocs alimentam o Search backend.

`yarn docs:build` executa `scripts/build-techdocs.sh` em modo estrito. A configuração `builder: external` separa a geração da leitura. A demo publica em `.tools/techdocs/default/component/<nome>`. A rota do leitor inclui namespace, tipo e nome da entidade. O capítulo e a âncora continuam no endereço ao recarregar.

O índice em memória é reconstruído após o início do backend e atualizado a cada dois minutos. A busca rápida na barra lateral usa `queryEntities` e pode funcionar enquanto a busca completa ainda está indexando.

Código em `plugins/ui-kit/src/portal/demo/search.tsx`, `app-config.yaml` e nos dois hosts de desenvolvimento.

### Serviços conectados

`useRead` → `discoveryApiRef.getBaseUrl('ui-kit')` → `fetchApiRef.fetch` → `GET /services/:id/:provider` → adaptador configurado.

A anotação `devex-kit.io/service-id` vincula a entidade ao serviço. O backend usa `httpAuth.credentials` e a lista de usuários permitidos antes de escolher GitHub, Kubernetes, Argo CD, Prometheus, Loki ou Tempo. O frontend cancela a leitura ao trocar de recurso. O acesso ao serviço depende da configuração. Um erro de integração deve continuar visível. O exemplo local usa uma anotação de demo explícita.

Código em `plugins/ui-kit/src/blocks/showcase/connected.tsx` e `plugins/ui-kit-backend/src/router.ts`.

### Relatórios e AG-UI

`Reports` → `GET /reports/status` → planejador local ou `POST /reports/plan` → `runReport` → Catalog → eventos AG-UI.

Com OpenRouter ativo, o backend verifica a identidade, envia a pergunta ao modelo e valida o plano com o esquema de `ui-kit-common`. A chave permanece no servidor. A execução usa `getEntityFacets` para agrupamentos ou `queryEntities` para totais. Os valores vêm das entidades visíveis ao usuário. `STATE_SNAPSHOT` transporta a visualização. `StorageApi` guarda até seis definições por referência de usuário. Atualizar consulta o catálogo novamente.

Código em `plugins/ui-kit/src/portal/reports.tsx`, `reportAgent.ts` e `plugins/ui-kit-backend/src/reports.ts`.

### Notificações e bots

`NotificationPreferences` → `POST /test-notification` no plugin `devex-demo` → `notificationService.send` → caixa nativa.

O backend deriva o destinatário da credencial. O navegador não escolhe um usuário ou a mensagem. A demonstração só usa a conta autenticada. O estado de leitura pertence ao backend de notificações.

Para investigação, o UI Kit abre a rota ligada a Platform Bots. `PlatformBotsClient` usa Discovery e Fetch para acessar `/bots` e as mensagens. A conversa da demo é mantida em memória e pode ser perdida quando o servidor reinicia.

Código em `plugins/theme-customizer/dev/NotificationPreferences.tsx`, `plugins/platform-bots-backend/dev/testNotifications.ts` e `plugins/platform-bots/src/api/PlatformBotsClient.ts`.

### Login, tema e grafo

`SignInPageBlueprint` → componente de autenticação do host → `onSignInSuccess` → identidade do Backstage.

`createDevexSignInPage` recebe marca, logo, título, descrição, ajuda, rodapé, classe de estilo e um componente de autenticação. Na demo, o componente é `SignInPage` de `@backstage/core-components` com Guest. Ajuda pública precisa funcionar antes da autenticação. O layout não armazena credenciais.

O tema lê e grava preferências por `storageApiRef`. O plugin reaplica os tokens na inicialização. O Visualizer lê `getTree()` e `getDataRefs()` em memória. Nenhum desses dois fluxos precisa consultar o catálogo.

Código em `plugins/ui-kit/src/portal/signIn.tsx`, `plugins/theme-customizer/src/storage.ts` e `plugins/ui-kit/src/portal/demo/visualizer.tsx`.

## Instalação sem perder recursos

1. Registre `uiKitPlugin` no host existente e mantenha os plugins de autenticação, catálogo e permissões. A política permissiva do backend local é exclusiva da demo.
2. Para mudar a navegação, acrescente `devexNavigation`. Ela consome os links resolvidos pelo Backstage e preserva os itens extras. Confira as rotas personalizadas da sua instalação.
3. Para mudar o login, passe o seu componente atual a `createDevexSignInPage`. Escolha um único dono para o slot de login. Teste entrar por link direto, recarregar e sair.
4. Aplique `withOverrides` somente nas páginas que deseja trocar. Registre cada plugin uma única vez. Confira abas, filtros e widgets de terceiros antes de adotar o novo layout.
5. Mantenha `createDevexDemoPages` e `devexStarterPages` fora de um host que já possui esses destinos. Para reverter, retire o módulo opcional ou restaure a extensão original.
6. Valide os fluxos da sua organização com o mesmo usuário nas duas interfaces. O roteiro em `e2e-tests/demo.spec.ts` cobre o host de demonstração. Ele não certifica todos os plugins de terceiros.

A comparação em `/compare` abre janelas separadas. Só o caminho público escolhido é enviado à demo oficial. MUI to BUI foi excluído da comparação.
