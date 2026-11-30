# Rutte — Sua secretária digital

Projeto **pessoal** (não é da Usee Brasil: não usar os vaults/Constituição da Usee aqui).
App web de produtividade: afazeres (Pessoal × Empresa), calendário, Roda da Vida com vídeos, Academia
(plano, registro de cargas, PRs, gerador de treino com holograma, hologramas de execução). Sem backend:
tudo roda no navegador e salva em `localStorage`.

Idioma: interface, textos e mensagens de commit em **português do Brasil**.

## Comandos

```bash
npm run dev            # http://localhost:5173
npm run build          # tsc -b + build de produção (dist/)
npm run build:html     # HTML único em dist-single/index.html (abre via file://, usa HashRouter)
npm run build:celular  # pacote ./celular: HTML único + manifesto PWA + ícones + sw.js
npm run logo           # regenera logo/ícones a partir de assets/rutte-original.png
```

Não há testes automatizados nem lint configurado além de `oxlint`. **Sempre rode `npm run build`** (checagem de
tipos estrita) antes de considerar uma mudança pronta. No Windows, o Node fica em `C:\Program Files\nodejs`
(pode não estar no PATH do shell: prefixe o PATH se `node` não for encontrado).

## Stack

React 19 + Vite 8 + TypeScript (strict) · Tailwind **v3** (config em `tailwind.config.js`, não v4) ·
componentes estilo shadcn escritos à mão sobre Radix (`src/components/ui`) · Zustand (estado de UI) ·
TanStack Query (dados) · react-hook-form + zod 4 · date-fns (pt-BR) · sonner (toasts) · lucide-react (ícones).
Alias `@/` → `src/`.

## Arquitetura

- `src/services/api.ts` — **Mock API** assíncrona sobre `localStorage` (chave `secretaria:db:v1`). Toda leitura/escrita
  passa por aqui; trocar por backend real = reimplementar este arquivo mantendo as assinaturas.
- `src/services/seed.ts` — dados de exemplo + `migrate()`. Ao mudar o formato do banco, **incremente `DB_VERSION`**
  e escreva a migração (nunca apague dados do usuário).
- `src/hooks/use-data.ts` — hooks do React Query (mutations otimistas + toasts). `useScopedTasks` aplica o filtro
  global Pessoal/Empresa.
- `src/store/ui.ts` — Zustand persistido (`secretaria:ui`): tema, escopo, filtros, drawer. Campos novos de filtro
  precisam entrar em `EMPTY_FILTERS` (o `merge` completa estados antigos).
- `src/types/index.ts` — contratos (`Task`, `GymData`, `WheelAssessment`…).
- `src/lib/` — regras puras: datas/prioridade (`task-utils`), filtros, áreas da vida e dicas (`life-areas`),
  vídeos (`videos`), academia (`gym`: PR, 1RM de Epley, séries mensais), gerador de treino (`workout-generator`),
  boas práticas (`training-habits`), IMC (`body`), animações dos exercícios (`exercise-motion` + `exercise-guide`).
- `src/pages/` — Dashboard `/`, Afazeres `/tasks`, Calendário `/calendar`, Roda da Vida `/life`, Academia `/gym`.
- `src/components/tasks/task-drawer.tsx` — drawer global de criação/edição (montado no layout).

## Convenções importantes

- **Paleta da marca** (tokens em `tailwind.config.js` / `src/index.css`): navy `#111727`, wine `#7F1D1C`,
  vermelho `#B91B1C`, cinza `#E5E7EB`, branco. `primary`/`neon` são variáveis CSS: no contexto **Empresa**
  (`html[data-scope=BUSINESS]`) o acento vira azul de mesmo tom. **Alertas** (urgente/atrasada) usam `brand`
  (sempre vermelho). Botões de destaque usam a classe `btn-neon`.
- Fontes: Plus Jakarta Sans (texto) e Fraunces (títulos `h1` e `.font-brand`).
- Acessibilidade: badges sempre com **ícone + texto** (nunca só cor); `aria-label` em botões só com ícone.
- **Nunca use `window.confirm/alert/prompt`** — use `askConfirm()` de `src/components/ui/confirm.tsx`
  (leitores de HTML no iPhone bloqueiam os diálogos nativos).
- Mobile-first: testar em 360–390 px sem rolagem horizontal; campos têm 16 px no celular (evita zoom no iOS);
  respeitar `env(safe-area-inset-*)`.
- Links internos com `<Link>` do React Router (o build HTML único usa `HashRouter`; não use `href="/rota"`).
- Assets da interface via `import` (ex.: `src/assets/rutte-logo.png`), não por caminho `/public`, para funcionarem
  no HTML único.
- Vídeos do YouTube em `src/lib/videos.ts`: só IDs **verificados** via oEmbed
  (`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json` → 200), em português,
  preferindo animados/ilustrados.
- Novo exercício na biblioteca: adicionar metadados em `workout-generator.ts` (`META`), guia/animação em
  `exercise-guide.ts` (senão cai no genérico do grupo muscular).

## Personalização

Na primeira visita (sem `user` no banco) abre `src/components/onboarding/onboarding.tsx`: nome, momento de vida,
até 3 objetivos, horário em que rende mais, maior dificuldade, módulos e plano inicial. As regras ficam em
`src/lib/onboarding.ts` (objetivos → áreas da vida, afazeres iniciais, objetivo de treino; momento → categorias;
dificuldade → dica do dia). `useModules()` esconde Academia, Roda da Vida e o seletor Pessoal/Empresa conforme a
escolha. Reabre pelo menu “Personalizar a Rutte” (mantém os dados). Ao adicionar um objetivo novo, cadastre-o em
`GOALS` com áreas e afazeres iniciais.

## Foco (Pomodoro) e visual

- Timer em `src/store/focus.ts` (Zustand persistido `rutte:focus`): guarda `endsAt` (horário de término), então segue
  certo ao trocar de página, recarregar ou com a aba em segundo plano. `FocusEngine` (no layout) detecta o fim da fase,
  registra o pomodoro (`focusSessions` no banco + histórico do afazer), toca o aviso e atualiza o título da aba;
  `FocusPill` mostra o mini-cronômetro fora da página `/focus`.
- Sons para concentrar (opcional, desligado por padrão): `src/lib/ambient.ts` gera chuva, mar, floresta, lareira, ruído branco/marrom e
  ondas alfa (binaural) com Web Audio, sem arquivos. Ajustes `ambient`, `ambientVol`, `ambientBreaks` no `FocusSettings` (o persist faz merge
  com `DEFAULT_SETTINGS`). O `FocusEngine` toca enquanto o foco roda (e nas pausas, se marcado) e para ao pausar; com o timer parado, escolher
  um som toca uma amostra de 6 s (`previewAmbient`).
- Caixas leves: regra global em `src/index.css` para `.bg-card.border` (borda fina + sombra discreta); cantos em neon
  só com a classe opcional `.hud` (timer do Foco). Brilhos (`btn-neon`, `shadow-neon`) são sutis — manter assim,
  com especificidade zero (`:where`) para não sobrescrever destaques.
- Navegação: menu lateral em grupos “Organizar” e “Evoluir” + menu de Configurações (nome da pessoa); no celular,
  barra inferior com 4 atalhos (`primary` em `NAV`) + “Mais” (gaveta com o resto e as configurações).

## Biblioteca

`/library`: abas Livros e Vídeos por tema (`TOPICS` em `src/lib/library.ts`; vídeos entram no tema pela área da
Roda da Vida). Livros em `src/lib/books.ts` — só edições brasileiras com capa real do Google Livros (conferir
`https://books.google.com/books/content?id=ID&printsec=frontcover&img=1&zoom=1` → imagem > 2 KB). Onde comprar =
links de busca (Amazon por ISBN, Estante Virtual, Google Livros). Estante pessoal em `bookShelf` no banco. Cada
vídeo tem descrição curta em `VIDEO_DESC` ou no campo `desc` (`src/lib/videos.ts`).

## Avaliações

`ratings` no banco: chave `tipo:id` (`book:googleId`, `free:url`, `video:youtubeId`, `prayer:id`, `meditation:id`)
→ `{ stars 1–5, note?, at }`. Componente `StarRating`/`StarsBadge` em `components/ui/star-rating.tsx`;
hooks `useRatings`/`useSetRating`. Filtro “Mais bem avaliados” na Biblioteca e “Minhas favoritas” nas orações.

## Local dos compromissos (Google Maps)

`Task.location` (endereço, nome, placeId, lat/lng). `src/lib/maps.ts`: chave da pessoa (localStorage `rutte:maps-key`
ou `VITE_GOOGLE_MAPS_API_KEY` no `.env` — nunca no código), carregador oficial e links de rota. Com chave,
`location-field.tsx` usa `PlaceAutocompleteElement` (evento `gmp-select` → `placePrediction.toPlace()` →
`fetchFields`) e mini-mapa com `AdvancedMarkerElement`; sem chave, campo de texto comum. “Como chegar” (Google Maps
por modo + Waze) são links e funcionam sem chave. A chave é cadastrada em Configurações → Google Maps.

## Gratidão

`/gratitude`: diário (o que tenho / já tive / ainda terei; um registro por dia em `gratitude`), respiração guiada
(`components/gratitude/breathing.tsx`), meditação do dia (roteiros guiados em `src/lib/meditations.ts`, rodízio
pelo dia do ano com `meditationOfDay`/`dailyPick`; vídeo do dia), oração e reflexão do dia, orações por tema tradicionais de domínio público e reflexões (`src/lib/gratitude.ts`), vídeos
verificados em `src/lib/gratitude-videos.ts` e “Relembrar”. Livros gratuitos (`src/lib/free-books.ts`, com `category` clássico/técnica e `needsSignup`) e plataformas legais
para ler best-sellers (`src/lib/reading-platforms.ts`): só domínio
público ou publicações oficiais gratuitas — nunca PDFs piratas.

## Dados de exemplo

Seed com datas relativas a "hoje" (tarefas atrasadas/hoje/futuras, ~3 meses de treinos). "Restaurar exemplos"
substitui **todos** os dados; o usuário pode exportar/importar backup JSON pelo menu.

## Meus PDFs

`src/lib/local-files.ts` (IndexedDB `rutte-files`): a pessoa anexa o próprio PDF a um livro (`MyPdf` no card).
O arquivo fica só no navegador dela — nunca no código, no repositório (`*.pdf` no .gitignore), no backup ou no build.
Não incluir PDFs de livros protegidos em `free-books.ts`.

## Podcasts e audiolivros

Aba Podcasts na Biblioteca (`src/lib/podcasts.ts`, IDs conferidos em `https://open.spotify.com/oembed?url=https://open.spotify.com/show/ID`;
o `title` do oEmbed de um show é o do último episódio — usar o nome do programa). `src/lib/spotify.ts`: `openSpotify` tenta o app
(`spotify:show:ID`) e cai para open.spotify.com; “Ouvir aqui” usa o embed. Cada livro tem links de audiolivro (Spotify, Audible,
Google Play, Ubook — buscas).

## Holograma 3D dos exercícios

`components/gym/exercise-hologram-3d.tsx` (three.js, carregado sob demanda no modal "Como fazer") + `src/lib/exercise-3d.ts`
(esqueleto 3D com IK de dois segmentos e vetor de polo; dicas de profundidade em `Motion.d3`: afastamento de mãos/pés,
`armPole`/`legPole`, `slerpHands`; coreografias só do 3D em `OVERRIDE_3D`, ex.: crucifixo deitado). Usa as mesmas poses de
`exercise-motion.ts` — o plano 2D vira X/Y e cada lado do corpo ganha profundidade Z (`DEPTH`). Material holográfico em shader
(fresnel + linhas de varredura, blending aditivo), cor de `--neon`, OrbitControls (arrastar para girar, sem zoom), auto-rotação.
Miniaturas continuam em 2D (limite de contextos WebGL). Sem WebGL, cai para o 2D. Liberar tudo no unmount.

## Relacionamento amoroso

Na área `relacionamentos` da Roda da Vida, `LoveTips` pergunta a situação (`relationship: casal | solteiro` no banco).
Casal: `LIFE_TIPS.relacionamentos`. Solteiro: etapas `SINGLE_STEPS` (começar, onde conhecer, ações, cuidados) com `SINGLE_TIPS`;
`how` de cada dica vira o “o que fazer” do afazer.

## Rutte IA

`/assistant` (`src/pages/assistant.tsx`, `src/lib/ai.ts`, `src/store/chat.ts` persist `rutte:chat`): conversa com a API da Anthropic direto do
navegador (header `anthropic-dangerous-direct-browser-access`), streaming SSE e ferramentas `criar_afazer`, `concluir_afazer`,
`adiar_afazer` (loop de até 5 rodadas). Chave da pessoa em localStorage `rutte:ai-key` (nunca no código), modelo em `rutte:ai-model`.
`buildContext` resume afazeres, perfil, Roda da Vida, academia, foco e gratidão a cada envio. Personalidades em `PERSONAS`.
Pesquisa na web: ferramenta oficial `web_search_20250305` (liga/desliga em `rutte:ai-web`); blocos `server_tool_use` /
`web_search_tool_result` e citações vão inteiros dentro da rodada e são removidos ao guardar o histórico (`compact`). Fontes
aparecem sob a resposta. Relatórios: `src/lib/reports.ts` (`buildReport` por tema/período, calculado no aparelho) +
`components/assistant/report-card.tsx`; a IA chama `gerar_relatorio`; o menu “Relatórios” gera sem usar a IA.
Gemini (plano grátis): `src/lib/ai-gemini.ts` (`chatGemini`, mesma interface de `chat`); chave em `rutte:gemini-key`, modelo em
`rutte:gemini-model`, provedor ativo em `rutte:ai-provider` (`getProvider`/`hasActiveKey`). Converte o histórico (formato Anthropic) para
`contents` do Gemini; dentro da rodada guarda as partes cruas (assinaturas de pensamento). Pesquisa: função `pesquisar_web` resolvida
numa chamada separada com `google_search` (fontes de `groundingMetadata`); não entra no histórico como ferramenta.
Imagens: ferramenta `criar_imagem` (`src/lib/ai-image.ts`). Infográfico = SVG desenhado pela IA de texto (`geminiText` / Claude),
sanitizado e mostrado como <img> data URL; foto/ilustração tenta `gemini-2.5-flash-image` e cai para infográfico. O persist do chat
guarda só as 6 últimas imagens grandes.

## Notas

`/notes` (`src/pages/notes.tsx`, `components/notes/note-card.tsx`, `src/lib/notes.ts`): blocos (`notebooks`) com caixas (`notes`) no banco —
texto ou lista marcável, 8 cores, fixar, duplicar, mover de bloco, virar afazer, excluir com desfazer. Salva sozinho (debounce 450 ms).
Arrastar pela alça usa pointer events (mouse e toque; só troca dentro do mesmo grupo fixadas/outras). Busca em todos os blocos.
Na grade a caixa é prévia (`mode="preview"`); clicar ou criar abre `mode="editor"` ampliado num Dialog (foco por `data-autofocus`);
ao fechar volta ao tamanho normal e caixa nova vazia é descartada (`noteIsEmpty`).
Estilo bloco de notas do iPhone: abaixo do texto/lista, `NoteBox.blocks` (texto, imagem, desenho) com a barra Texto · Imagem · Foto · Desenho
(`components/notes/note-blocks.tsx`); colar/arrastar imagem também adiciona. No celular a nota abre em tela cheia e rola. Imagens: reduzidas
(lado ≤ 1600 px, WebP/JPEG) e guardadas só no aparelho, IndexedDB `rutte-note-images` (`lib/note-images.ts`; a nota guarda a chave;
fora do banco/sync/backup; órfãs apagadas ao abrir as Notas — `usedImageKeys`). Desenho (`note-drawing.tsx`): traços vetoriais no banco
(folha de 1000 de largura, `h` = altura), caneta/marca-texto/borracha (`destination-out`)/mão para rolar, 6 cores ("auto" = cor do texto do
tema), desfazer/refazer, folha lisa/linhas/quadriculado (fundo em CSS, fora do canvas). Com caneta (pointerType pen) o toque da palma é ignorado.
Texto com formatação (`components/notes/rich-text.tsx`): contentEditable que guarda `html` (limpo por `cleanNoteHtml`: só b/i/u/s/br/div/h2/h3/ul/ol/li)
e `text` simples (busca/prévia/afazer); nota antiga sem `html` abre via `textToNoteHtml`. Barra fixa no editor (`RichToolbar`, execCommand)
+ fonte da nota (`NoteBox.font`, `lib/note-fonts.ts`; Google Fonts extras só carregam ao abrir as Notas). Não usar textarea com
height='auto' sem guardar a rolagem (`scrollParent` em note-card) — fazia a tela pular para cima ao digitar.

## Hábitos (rota /habits)

`src/pages/habits.tsx`, `src/lib/habits.ts`: `Database.habits` (título, área da Roda da Vida, dias da semana, `log` com as datas feitas).
Sequência (`currentStreak`) conta só os dias em que o hábito vale; hoje em aberto não quebra. Também melhor sequência e % em 30 dias.
Cartão com check grande (otimista, `useToggleHabit`) e os últimos 7 dias clicáveis. "Dia completo" comemora. Ideias (`HABIT_IDEAS`) para
as 3 áreas mais fracas da última Roda da Vida.
**Tico, o sobrinho da Rutte** (mascote, `components/habits/tico.tsx`, SVG animado com classes `tico-*` em index.css): menino de
camiseta vermelha e óculos redondos iguais aos da tia (acena com o braço quando feliz). Fase pela sequência geral (`overallStreak`: dias com
ao menos 1 hábito feito; folga não conta nem quebra; 1 dia vazio por semana salvo pela proteção, só se segurar a sequência): bebê de chupeta → pequeno (1) → mochila (3) →
cachecol que a tia tricotou (7) → boné (14) → medalha (30) → Super Tico de capa (100); evoluir comemora (`rutte:tico-stage`). Humor (`ticoMood`): ok/feliz/dia completo (dança)/preocupado
(20h)/triste (sequência caiu)/dormindo (folga); frases citam a "tia Rutte". `habit-widgets.tsx`: TicoHero, HabitCalendar (mês com dias
perfeitos/parciais/protegidos), HabitBadges (selos) e TicoCard (Início). Lembrete das 20h (`useTicoReminder`, com alertas ligados).

## Indicações (convide um amigo)

`src/lib/referral.ts` + `components/settings/invite-card.tsx` (Configurações → Plano, e "Convidar amigos" no menu da conta). Link
`https://rutte.vercel.app/?convite=<8 primeiros caracteres do id>`; `captureInvite()` (main.tsx) guarda o código e `claimInvite()` registra
depois do login (auth-gate, após o perfil). Banco: `supabase/indicacoes.sql` (coluna `profiles.referred_by`, RPCs
`rutte_register_referral` — só contas novas de até 7 dias, uma vez — e `rutte_my_referrals`). O "mês de Pro" é crédito para quando a
cobrança começar (conta os amigos aprovados). Sem o SQL rodado, o cartão mostra só o link (sem contador).

## Sonhos e metas (rota /finance)

`/finance` (`src/pages/finance.tsx`, `src/lib/finance.ts`; só no contexto Pessoal). Feito para ser **simples**: contas sem juros nem
inflação, só R$ por mês e R$ de uma vez. `Database.dreams` (valor, prazo, `deposits` com retiradas negativas, `ways`, `stepsDone`
"metodo:indice") e `Database.finance` (entra e sai por mês; `rate` fica 0).
Página: "Seu mês" (entra/sai/sobra e se os sonhos cabem) + cartões dos sonhos (clicar abre o painel). Painel sem abas, numerado:
1. Quanto já tenho (guardar/tirar) · 2. De onde vai sair o dinheiro (`WAYS`: sobra, cortes, renda extra, promoção, negócio = por mês;
vender, 13º = uma vez; `wayPlan` → frase "Dá certo!" ou "Faltam R$ X por mês", mudar prazo, lembrete mensal FREQ=MONTHLY; cada forma tem
"Como fazer" com os passos de `METHODS`) · 3. Histórico. Sem emojis: ícones lucide (`DREAM_ICONS`, `dreamIcon` converte emoji antigo).
`waysOf` converte o `plan` do simulador antigo. Salvar o plano manda só id/título/valor/prazo/ways (não sobrescreve depósitos).
Conteúdo educativo: não recomendar investimento específico.

## Login e nuvem (Supabase) + tutorial

`src/lib/supabase.ts`: usa `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` ou, sem elas, o projeto padrão (URL + chave publishable no
código, para o Vercel funcionar sem variáveis). O build `--mode single` (arquivo do celular) ignora o padrão e roda sem login.
`components/auth/auth-gate.tsx` (AuthGate dentro do Router): login/criar conta/esqueci a senha/Google opcional → `startSync(uid)`.
Por padrão é **só login** (`cloudData` falso): `startSync` escolhe o espaço local da conta e para por aí; os dados ficam
no aparelho. Com `VITE_SUPABASE_SYNC=1`, `services/sync.ts` guarda o banco inteiro da conta como JSON em `rutte_data` (RLS por `auth.uid()`, SQL em `supabase/schema.sql`); o app
segue usando o armazenamento local por conta (`setStorageNamespace`) e cada `persist()` agenda um upsert (1,2 s); offline marca
"dirty" e envia ao voltar. **Local-first**: com dados locais e conta já ligada, abre na hora e reconcilia com a nuvem em segundo plano
(`reconcile`, `setRemoteListener` → invalida as queries). Offline: sessão lida do cache `rutte:auth` e perfil do cache `rutte:profile:<uid>`.
Rotas carregadas sob demanda (`lazyPage` de `lib/lazy-page.ts` em App.tsx, Suspense + `PageErrorBoundary` no app-layout).
Chunk antigo que sumiu após deploy (celular com versão velha): `lazyPage`/`vite:preloadError`/boundary recarregam com `?v=…`
(no máx. 1x a cada 30 s; o sw.js busca da rede sem prazo quando a navegação tem `?v`); `api.ts` sem latência artificial. `sw.js` (rutte-v5):
cache-first para /assets e fontes, network-first com 2,5 s e queda para o cache. Conta nova começa com `createEmpty()` (sem afazeres). A personalização não cria afazeres.
Administração: `supabase/admin.sql` (tabela `profiles` com RLS, `is_admin()`, gatilho que cria o perfil e faz o e-mail do dono
admin, RPCs `rutte_touch(p_name)` — último acesso + nome —, `admin_delete_user` e `admin_set_password` (pgcrypto `extensions.crypt`)).
Criar conta pelo admin: `createAccount` usa um cliente Supabase temporário sem sessão (signUp; confirmação por e-mail desligada). `services/profiles.ts`; AuthGate chama
`touchProfile` após `startSync`: `approved` falso (cadastro pelo site, parte 9 do admin.sql) → tela "Cadastro em análise" até o admin aceitar em
"Pedidos de acesso" (recusar = apagar a conta; contas criadas pelo admin já nascem aprovadas), `blocked` → tela de bloqueio, `name_locked` → `api.applyAdminName`, `role` → `useAuth().isAdmin`.
Página `pages/admin.tsx` (rota `/admin`, só admin; item no menu da conta). Nunca usar a chave service_role no app.
Tutorial: `components/tour/tour.tsx` (`welcomeSteps`, alvos `data-tour`), aparece até `user.tutorialDoneAt`; menu “Ver tutorial de novo”.
Publicação: `PUBLICAR.md` e `vercel.json`.

## Grandes nomes

Aba "Grandes nomes" na Biblioteca (`components/library/mentors-tab.tsx`, dados em `src/lib/mentors.ts`): pessoas por área
(`MENTOR_AREAS`), cada uma com os podcasts dela (ids de `podcasts.ts` — só cite ids que existam lá) e livros/vídeos achados por
`match` (autor/canal) e uma `bio` curta. Layout igual ao dos livros: uma seção por área principal (`areas[0]`), cartões horizontais com retrato
(3:4, selo Top), bio, áreas, nota (`ratingKey('mentor', id)`), "Ouvir no Spotify" e "Ver perfil" (Dialog). Ao filtrar uma área entram todos que atuam nela. Filtro por nome; `top` aparece primeiro.
Fotos (`lib/mentor-photos.ts`): uma consulta à API da Wikipédia pt (`wiki`, `pilicense=free`, ignora desambiguação) + arquivos
avulsos do Commons (`commons`), cache 30 dias em localStorage; sem foto livre → `photo` (avatar do canal oficial no YouTube, nome/inscritos
conferidos; descartar avatares padrão de letra); sem nada → capa do podcast. `<img referrerPolicy="no-referrer">` (yt3 bloqueia alguns).
Cartões com destaque na cor primária (degradê + faixa à esquerda; neon só no escuro). Só ponha `wiki`/`commons` conferidos
(há homônimos: Leandro Vieira carnavalesco, Paulo Vieira humorista).

## Microanimações

`src/lib/fx.ts`: `celebrate()` (confete DOM + Web Animations, sai do último toque) e `markFresh/isFresh` (brilho do item recém-criado).
CSS em `index.css` (camada utilities): `.stagger` (cascata dos filhos), `.strike/.strike-on` (risco animado), check-pop e `scale` ao
tocar em botões; keyframes `page-in`, `item-in`, `pop-in`, `fresh-glow` no tailwind.config. Preferência `useUI.motion` (auto/on/off) vira `html[data-motion]`: "on" ignora `prefers-reduced-motion`, "off" desliga tudo.
Não usar `.stagger` em listas reordenáveis por arrastar (Notas): reinserir o nó reinicia a animação.

## Google Agenda e alertas no aparelho

`lib/google-calendar.ts`: Google Identity Services (modelo de token, escopo `calendar.events`) direto no navegador; token
~1 h em localStorage, renovação silenciosa (`prompt: 'none'`). Client ID público em `VITE_GOOGLE_CLIENT_ID` ou salvo no
aparelho pelo admin (menu → Google Agenda → Configuração). `listEvents` / `addTaskToGoogle`. Hooks em `hooks/use-google.ts`.
Calendário mostra eventos do Google (azul `sky-600`) e botão Conectar; afazer tem "Google Agenda" no rodapé (`send-to-google.tsx`).
`lib/alerts.ts` + `hooks/use-alerts.ts` (montado no AppLayout): a cada 30 s avisa X min antes de afazeres com horário e de
eventos do Google, e manda o resumo da manhã; não repete (`rutte:alerts-sent`). Notificação via service worker
(`public/sw.js` trata `notificationclick`). Limite: sem servidor de push, não avisa com o app totalmente fechado.
Alertas sonoros/visuais: `fireAlert` (toast destacado + `playChime` Web Audio + vibração com a tela aberta; notificação do
sistema fora dela). Push com o app fechado: `lib/push.ts` (VAPID público no código; privado só nos segredos da função),
`supabase/push.sql` (push_subscriptions, reminders, RPCs `save_push_subscription`/`sync_reminders`, pg_cron a cada minuto)
e `supabase/functions/send-reminders` (Deno + web-push, sem verificação de JWT). `useAlertsRunner` sincroniza 7 dias de
alertas quando o push está ligado; o SW (`push`) repassa para a tela se ela estiver aberta (sem duplicar, pela `tag`).
Páginas públicas sem login: `/sobre` (apresentação, `pages/landing.tsx`), `/privacidade`, `/termos` (`pages/public-pages.tsx`), fora do AuthGate no App.tsx.
Apresentação: o AuthGate mostra `LandingPage` a quem não entrou (visitante novo); quem já entrou antes (`rutte:last-email`) ou chega com `?entrar`/`?criar` vai direto ao formulário. Login com painel da marca ao lado em telas grandes (`AuthAside`) e botão "Conhecer a Rutte".
Recursos em teste só para o dono: `useLabs()` (`lib/labs.ts`) + `labs: true` no item do menu (a aba Sprints foi testada e removida em 30/11/2026).
Planos (base de SaaS, sem cobrança): `src/lib/plans.ts` (`PLANS` Grátis/Pro/Empresa, preços definidos pelo dono: Pro R$ 19,90/mês ou R$ 199/ano, Empresa R$ 39,90/mês ou R$ 399/ano (`yearly`, `yearlyNote`); `currentPlan()` = Beta com tudo liberado; `planAllows()` para limitar no futuro). Aparece na apresentação (#planos) e em Configurações → Plano (`components/settings/plan-tab.tsx`, uso da conta); selo "Beta" no menu da conta.
Aba Configurações (`pages/settings.tsx`, rota `/settings?tab=geral|alertas|google|ia|maps|dados`, grupo "Ajustes" no menu):
os painéis de alertas, Google Agenda, Rutte IA, Google Maps e backup usam `PanelFrame` (`layout/panel-frame.tsx`) — o mesmo
componente vira janela (Dialog) ou seção da página com `inline`. Use `PTitle`/`PDesc` no lugar de DialogTitle/Description.
O menu da conta leva às abas; Restaurar exemplos e Apagar meus dados ficam na aba Dados.
