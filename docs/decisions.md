# Decisões atuais e continuidade

18/11/2026 · Kage 0.6.5. Histórico distribuído: 0.1.0→0.2.0→0.3.0→0.4.0→0.5.0→0.6.0→0.6.1→0.6.2→0.6.3→0.6.4→0.6.5. Os pacotes anteriores foram preservados; esta pasta contém a continuação atual.

- Nome comercial único Kage por instrução expressa, mesmo onde o PDF cita variantes. Créditos, laranja, textos em pt-BR e placeholders preservados. O PDF original não foi alterado.
- A tentativa anterior no Windows teve helper_sandbox_lock_failed. O checkpoint anterior continuou no Linux. Na retomada atual, a cópia 0.5.0 foi recuperada e ampliada para 0.6.0 no Windows, preservando a pasta anterior. O ZIP e os scripts portáteis permitem retomada sem reconstruir o projeto.
- Express/Mongoose/discord.js e módulos funcionais foram mantidos. Não há migração de framework. Contratos TypeScript/JSDoc e lint foram adicionados sem converter todo o JavaScript.
- Treze templates continuam editáveis. Atualização de versão é aditiva, comparada e reversível no rascunho; não substitui edições silenciosamente. Boas-vindas e eventos usam as telas próprias, com confirmação separada; escolher template não ativa automação.
- Posição de cargo é um efeito separado da criação; o progresso registra o que funcionou. Ícones e gradientes dependem de capacidades reais da guilda. Administrator exige proprietário e frase de risco; nunca é padrão do bot.
- A API não fornece contagem individual comprovada de dois boosts. O preset literal permanece bloqueado; foi implementado benefício identificado de booster ativo + patamar de boosts da guilda, sem duplicar cargo nativo.
- IA só produz sinal de revisão. O provedor exige aprovação no ambiente e na política, allowlist, timeout e contrato estrito. Nenhum serviço/credencial foi inventado. Captcha externo não foi simulado; botão/reação são desafio de participação.
- Todos os novos controles começam desativados. Eventos atrasados e sinais de conta recente não são prova de abuso. Automação não concede cargos sensíveis. Quarentena automática retirada por verificação exige recibo próprio da mesma entrada; mudança posterior observada invalida o recibo.
- Fila queued é recuperável com claim/lease; running incerto não é repetido. Reconciliação humana não chama a API novamente. Rollback só exclui recursos novos, vazios e inalterados com fingerprint; operações antigas sem evidência ficam para revisão manual.
- Backup preserva estrutura/configuração/templates autorizados, sem mensagens ou concessões individuais. Hash detecta alteração acidental, não é assinatura de terceiros. Restauração é por lote e volta configurações pausadas; referência de cargo não resolvida não abre um canal por omissão.
- Configuração e intenção de auditoria são gravadas no mesmo CAS/outbox. Outros efeitos guardam intenção/resultado por operação; não se promete atomicidade distribuída entre Discord e banco.
- Consentimentos são versionados. Exclusão revoga sessões/cancela trabalhos e remove dados próprios, pseudonimizando referências principais necessárias. Não promete apagar cópias baixadas, mensagens Discord, todas as evidências operacionais ou tornar dados anônimos.
- Regras nativas pertencem ao Discord e continuam com Kage offline/pausado; desativá-las exige ação explícita. Logs Kage armazenam metadados minimizados, com HMAC por guilda e retenção.
- Dependências fixadas: sharp, ESLint, TypeScript e linkedom; minimatch 11.0.8 fixado por override após alerta do audit no lint. Regressão passou após a atualização. Build e manifesto incluem código/testes/documentos/PDF, sem .env real, node_modules ou dist redundante.
- 186 testes locais não aprovam produção. A revisão visual automatizada em 320/768/1440px e dois temas foi concluída; permanecem externos: leitor de tela real, configuração e testes Discord/OAuth2/MongoDB, provedor de IA, campos legais/contato/link e revisão responsável. A matriz conserva essas lacunas e as adaptações explícitas acima.

## Checkpoint Windows em 11/11/2026

A cópia 0.5.0 foi recuperada em pasta separada no Windows, preservando a 0.2.0 existente. Instalação, diagnóstico, 159 testes, build, manifesto e migração dry-run passaram; checagem DOM complementar percorreu 18 telas. Não houve alteração do código de execução. A revisão visual ainda está bloqueada pelas ferramentas; Discord/OAuth2/MongoDB e provedor reais não foram usados. Este checkpoint substitui a pendência histórica de execução local no Windows.

## Continuação 0.6.0 no Windows

As edições locais do novo workspace foram preservadas em checkpoint antes de continuar. Por orientação posterior do usuário, assistente e cargos ficam no Construtor de servidores; Segurança e Editor de embeds completos permanecem separados. Mensagens no construtor são somente texto/imagens v1/V2. Política e regras nativas são opt-in no plano, com revisão completa, frase explícita e revalidação por tarefa.

A interface usa a organização administrativa de referência pública Themesberg Figma, com laranja Kage e créditos preservados; não se afirma inspeção do editor Figma ou importação de kit. Novos contratos e testes estão em server-builder.md. A suíte atual tem 180 testes aprovados no Windows; integrações reais e revisão visual continuam pendentes. A documentação Windows anterior fica preservada no histórico do JSON.

## Fechamento 0.6.1 em 18/11/2026

O painel recebeu ajuste visual responsivo e de contraste, revisado em navegador real nas 15 rotas, 320/768/1440px e dois temas, com zero violações axe. Teclado, menu móvel e Escape foram exercitados; leitor de tela real não foi executado. A segurança recebeu ocultação central de credenciais em motivos/transcrições, no-store em autenticação e validação adicional do callback OAuth2. A suíte passou a 181 testes. Staging real continua pendente de credenciais e ambiente próprios, sem segredos no chat.

## Fechamento 0.6.2 em 18/11/2026

A preparação de staging ganhou uma pré-checagem local somente leitura que valida variáveis, OAuth2, bot, permissões e MongoDB sem imprimir segredos. `/ready` passou a separar banco e bot; a demo confirmou o anúncio de rota em região viva e a regra de movimento reduzido. A suíte passou a 186 testes. A variante online depende das credenciais do proprietário e não foi executada; staging real continua sendo o aceite externo.

## Auditoria de segurança 0.6.4 em 18/11/2026

- Roteamento do Express 5 é insensível a caixa; o mapa de escopos não era. Caminhos como `/Security` passavam pela verificação de `view` e chegavam a rotas privilegiadas. `routeScope` e `authorizeDashboard` agora normalizam para minúsculas antes de decidir.
- A correção vale também para planos já criados: o caminho bruto gravado em `dashboardPath` é reavaliado pela mesma função antes de cada tarefa no worker.
- A revisão de XSS confirmou escape em todas as prévias dinâmicas e validação estrita de cor, chave e nome no schema compartilhado.
- Dependências continuam sem vulnerabilidades conhecidas em produção; nenhuma alteração de arquitetura foi necessária.

## Fechamento 0.6.3 em 18/11/2026

O anúncio de rota passou a ser uma função única, deduplicada pela rota e não pelo texto, evitando repetição ao atualizar a mesma tela e cobrindo telas públicas e acessos negados. Os testes verificam anúncio em Documentos, acesso negado, silêncio após atualização e novo anúncio ao trocar de rota negada. A lista de permissões do bot na pré-checagem virou constante única. Nenhum fluxo de negócio mudou e a suíte permanece com 186 testes.

## Persistência de login e entrada no painel em 19/11/2026

- Reproduzida falha em sessão nova com connect-mongo 5.1.0 e kruptein reais: decryptSession já converte JSON em objeto, mas o unserialize padrão tenta JSON.parse novamente. A configuração agora serializa uma vez e preserva o objeto já decifrado, sem desligar a criptografia.
- A recuperação anterior apenas limpava o cookie e não corrigia o roundtrip. O callback bem-sucedido agora retorna a /#overview; falhas retornam ao login com mensagem persistente, sem repetir um código OAuth consumido.
- Entrada sem sessão apresenta somente o login Discord, sem a casca do painel ou guilda fictícia. Conta autenticada em home/login abre diretamente Visão geral. O runtime estático é live e descritores demo antigos são rejeitados; fixtures continuam restritas aos testes.
- Ausência de servidores, sessão expirada e indisponibilidade têm caminhos separados de recuperação. Respostas JSON null válidas continuam representando rascunhos ausentes. O botão Atualizar não anuncia sucesso quando a reinicialização falha; a regressão foi reproduzida em teste antes da correção.
- Evidências locais usam MongoStore/kruptein reais com coleção simulada e Discord simulado: 228 testes aprovados e 16 cenários no Edge headless isolado com fixtures locais. Login desktop/móvel e dashboard foram inspecionados; não equivale a login OAuth real nem aprovação de produção.
- Antes da publicação, o Render ainda servia assets do commit 598c842 e respondia 401 limpando o cookie recém-criado por /auth/login. O usuário autorizou commit/push desta correção; a conferência externa posterior deve confirmar assets novos e leituras de sessão sem descarte do cookie, mantendo OAuth completo como aceite separado.

## Endurecimento pós-publicação em 19/11/2026

- Parsers JSON foram movidos para depois da autenticação e do CSRF, com teto por rota, para que corpos grandes de requisições anônimas sejam recusados com 401 sem leitura.
- Chaves passaram a ser segregadas por HKDF a partir do segredo mestre: token OAuth2 (`oauth-token`), pseudônimo de exclusão (`pseudonym`) e máscara de logs (`log-mask`). Em produção, `SESSION_ENCRYPTION_KEY` é obrigatória e distinta de `SESSION_SECRET`.
- `trust proxy` e `Secure` seguem `PUBLIC_ORIGIN`; o cookie de produção vira `__Host-kage.sid`.
- Auditoria de acesso negado é limitada a um registro por usuário a cada 60 segundos; logout e exclusão revogam o token no Discord; `/health` e `/ready` deixam de expor versão e estado interno; idempotência não grava `/backup` e `/access`.
- O deploy invalida sessões antigas: o usuário entra novamente.

## Publicação 0.6.5 em 18/11/2026

- O login retornava 503 em produção porque o connect-mongo usa kruptein, que exige ao menos duas maiúsculas, duas minúsculas, dois dígitos e dois caracteres especiais no segredo. Segredos base64url falham nessa regra com frequência. A chave do session store passou a ser derivada por SHA-256 em base64url com sufixo fixo, garantindo a complexidade sem reduzir a entropia da configuração.
- Sessões criadas com a chave anterior deixam de ser legíveis; o usuário entra novamente após o deploy. A mudança vale para qualquer instalação, sem exigir regeração manual do segredo.
- A IA de moderação ganhou `AI_PROVIDER_STYLE=openai` para OpenAI, Groq, OpenRouter e Gemini por endpoint compatível, com resposta JSON validada e normalizada. O modo `contract` permanece como padrão e a IA continua somente de revisão, sem sanção automática.
- Para o bot público, `npm run register:global` registra comandos globais e o convite passou a pedir permissões mínimas curadas (sem Administrator), ajustáveis por `INVITE_PERMISSIONS`.
- Validação local: 190 testes, lint, contratos, build e manifesto. Staging real, leitor de tela e revisão legal continuam pendentes.

## Revisão de robustez em 27/11/2026

- Varredura completa: `npm run doctor`, `npm run validate`, `npm run verify-release`, `npm run traceability`, `npm run migrate -- --dry-run` e `npm run build` passaram; 229 testes, zero falhas; `npm audit --omit=dev` sem vulnerabilidades.
- Nenhum erro funcional encontrado. Lint mantém 0 erros e 10 avisos `no-unsanitized/property` já revisados: todo sink `innerHTML` recebe HTML interno construído com escape `esc` e dados validados; nenhuma entrada crua alcança o sink.
- Correção pequena em `public/app.js`: fatiar (`slice`) o texto bruto antes de escapar, evitando cortar entidade HTML no meio em `Ref.` (histórico) e no avatar de iniciais (ranking); `null`/`undefined` viram string vazia.
- **Melhoria extrema de robustez no painel** (`public/app.js`): `render()` virou wrapper com **error boundary** (`try/catch`); corpo movido para `renderPage()`. Qualquer erro ao montar uma seção (dado inconsistente, registro malformado, renderizador que quebra) não derruba o painel nem vaza `error.message`/`undefined`/`null`: mostra fallback seguro `role="alert"` construído por DOM (`document.createElement`, `textContent`, `replaceChildren`, sem `innerHTML`), com volta a `#overview`, e re-sincroniza `shellLabels()`/`navigation()`. Adicionado `unknownSection()` como defesa em profundidade e guarda `moduleInfo[page]` antes de `modulePage()`; rotas desconhecidas já eram convertidas em `#overview` no `hashchange`. Fallback não adiciona aviso `no-unsanitized`. Teste novo `tests/app-render-fallback.test.js` (228→229).
- Lacunas externas seguem abertas e não são alegadas como concluídas: OAuth2 real, migração aplicada em MongoDB real, `npm run staging-check --online`, Discord real, provedor de IA, leitor de tela real, campos legais/contato e publicação.

## Aplicação do Kage_Master_Prompt.pdf (27/11/2026; sistema marca hoje 01/12/2026)

- Fonte do prompt mestre anexada preservada: `docs/Kage_Master_Prompt.pdf` (original intacto) + extração `docs/master-prompt-source.txt`. PDF anexado não pôde ser lido diretamente pelo modelo (sem suporte a PDF); extração feita com `pypdf`. Nenhuma credencial incluída. `Kage_Bot_Dashboard_Briefing_Mestre_v1.1_85_paginas.pdf` (docs/specification-source.txt) permanece fonte funcional; nada foi reconstruído; nada removido.
- **§7 validação de formulários (frente nomeada no prompt)**: `bot-shared/schemas.js#parse` passa a produzir `SCHEMA_INVALID` com mensagem que **identifica campo exato + motivo** (`campo: mensagem`, até 5, campos aninhados `a.b`, `Campo não permitido.`), preservando prefixo `Revise os campos indicados.`, `code`, `status`, `fieldErrors`, sem expor valores nem segredos. Backend `errorEnvelope` já encaminhava `fieldErrors`. Teste `tests/schema-field-errors.test.js` (→230). Suíte verde.
- **§42 organização do repositório**: `SECURITY.md` criado (escopo, reporte privado, `[VERIFICAR]` honesto, `[LINK_SERVIDOR_SVR]` preservado, sem inventar contato; sem `Administrator`; `.env` fora).
- **§43 integração contínua**: `.github/workflows/ci.yml` (lint, formato via lint, tipagem, testes, build, `npm audit`, migração `--dry-run`, `traceability`, `release-manifest`, `verify-release`, `doctor`; falha crítica bloqueia). Detecção de segredos/validação de migração real dependem de integração externa, **não executada aqui**.
- **Verificação final**: `npm run validate` (**230 testes, 0 falhas**; lint 0 erros/10 avisos revisados; typecheck ok), `release-manifest` (164) → `build` → `verify-release ok`, `traceability`, `migrate --dry-run`. CI não executado neste ambiente; Discord/OAuth2/MongoDB/IA reais não usados.
- **Escopo honesto**: o prompt mestre pede evolução completa (redesign total, painel exclusivo do proprietário, diagnóstico inteligente, seletores modernos, onboarding, auditoria de segurança profunda, etc.). Kage já atende grande parte; **não se afirma "tudo implementado"**. O que já existe foi preservado; mudanças acima são **aditivas**. Lacunas restantes registradas em `docs/traceability.json`, `docs/handoff.json`, `docs/master-prompt-source.txt`.

## Validação do painel e modos do bot

O editor mantém a edição local diante de erros e associa cada problema ao campo ou ao caminho do JSON. O painel relê a configuração da guilda após salvar. O comando /kage usa a versão persistida. Campos ausentes em configurações antigas recebem os valores padrão na leitura.

## Integração com a main em 01/12/2026

A validação combina as mensagens em português e o caminho do campo no formulário com o resumo de até cinco erros. Os arquivos de documentação dos dois commits foram preservados e o manifesto foi regenerado.

## Integração da configuração e revisão do procedimento 0.6.5

A base é a main de 1 de dezembro. O runtime consulta a configuração por guilda e compara versões. Uma leitura concorrente mais antiga não pode desfazer a versão aplicada. A confirmação no painel atesta a leitura pelo bot, e as permissões do Discord continuam sujeitas à revalidação em cada efeito. Consultas de configuração existente dispensam upsert.

A1: a atribuição anterior e o hit eram síncronos, portanto não se reproduziu interferência entre callbacks nesse intervalo. A duração agora é argumento da operação. A2/A3: mudanças cosméticas saem da contagem anti-nuke, e a janela de spam acompanha o autor entre canais do mesmo servidor. A4/A5: o roteamento exige escopo conhecido, inclusive para cada efeito de uma operação composta. A16: a busca por credenciais inicia no começo do identificador para evitar repetir a busca a cada caractere. A17: tickets são filtrados antes do limite, e listas individuais de XP e saldo ficam restritas a gestores. A9 e parte de A10 já existiam na main (revogação best-effort e health sem versão). A auditoria de falhas da revogação segue pendente.

## Dependência WebSocket · 03/12/2026

A CI 47176784983 passou nos 245 testes e interrompeu a entrega no npm audit de produção. Atualizamos a resolução transitiva de ws de 8.22.2 para 8.23.0 (MIT), mantendo a família 8 usada pelo discord.js. A instalação limpa da CI confere a integridade do pacote e repete a auditoria.

A matriz Node 22/24 inclui a auditoria das dependências de desenvolvimento. A execução 47178998110 exigiu atualizar cross-spawn de 7.0.6 para 7.1.2, mantendo a licença MIT e a mesma família de versões. A CI executa npm ci com scripts de instalação desativados e valida o build antes da verificação final.

## 03/12/2026 · integração 0.6.6

- A leitura do bot devolve uma cópia da configuração validada por servidor. Uma confirmação de leitura não comprova execução de um efeito no Discord.
- A validação consulta os recursos selecionados novamente. Recurso removido ou inacessível aponta o campo. Falha transitória do serviço permanece distinta.
- A fila limita o paralelismo por cliente e serializa operações de cada servidor no processo. O teste de concorrência não comprova coordenação entre réplicas.
- A rota /owner exige sessão válida, ID pessoal configurado e sessão não revogada. /status exibe apenas sinais operacionais. A falha de revogação OAuth gera aviso sem registrar o token.
- O servidor de demonstração injeta a entrada local apenas no loopback. A execução integrada continua exigindo o backend. A distribuição usa os arquivos do manifesto verificado.

- Sem Message Content, o painel continua permitindo desligar o modo afetado ou salvar mudanças independentes. Ativar ou trocar para outro modo ativo exige a intent. O aviso de confirmação informa o primeiro impedimento do módulo.
