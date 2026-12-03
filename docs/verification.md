# Verificação do Kage 0.6.6

[Execução de integração em 03/12/2026](https://github.com/srvini6785/kage/actions/runs/47180144800) · Windows, Node 22 e 24 · código 0a95cf7 antes de atualizar a versão e o pacote.

- 256 testes passaram. Doctor, check, typecheck, geração do manifesto, build, verify-release, migração com --dry-run e rastreabilidade passaram. ESLint registrou 11 avisos de innerHTML e zero erros. A auditoria npm reportou zero vulnerabilidades nessa execução.
- Chrome no Node 24 abriu a demonstração e verificou elementos da visão geral em 320 px, construtor em 768 px e editor em 1440 px. A verificação não mede sobreposição, contraste ou experiência com leitor de tela.
- A matriz do briefing de 85 páginas mantém 141 seções, das quais 47 parciais. O novo PDF e o Markdown ampliam esse escopo. Faltam, entre outros pontos, validação externa, revisão visual completa, histórico e restauração avançados de modelos e partes da infraestrutura e da automação.
- Sem registro de comandos ou alterações em guildas reais. Login OAuth2, MongoDB real, permissões e efeitos no Discord aguardam o [roteiro de homologação](guia-proprietario.md). Consulte o Actions da revisão baixada para o resultado do empacotamento.

[A suíte ampliada](https://github.com/srvini6785/kage/actions/runs/47180862166) passou em 258 testes no Node 22 e detectou depois, na verificação do manifesto, um hash antigo de public/styles.css. O manifesto foi atualizado com o conteúdo versionado do CSS, sem alterar a folha de estilo.

O teste tests/settings-flow.test.js conecta o serviço de gravação à leitura do bot, à política do módulo e ao indicador da interface com modelos de banco simulados. A CI confere o manifesto do checkout antes de regenerar o manifesto da distribuição. O Git usa LF nos arquivos de texto para manter os hashes iguais no Windows.

## Histórico da versão 0.6.5

18/11/2026 · Windows (win32) · Node.js 24.15.0 · base 0.6.4 preservada.

| Verificação | Resultado |
| --- | --- |
| npm run validate | Sintaxe, lint, contratos TypeScript/JSDoc e 190 testes aprovados; zero falhas |
| Testes adicionados | 31 sobre os 159 da base: 22 do construtor/interface/segurança, 5 da pré-checagem de staging, 1 da chave de sessão, 2 do adaptador de IA e 1 do convite público |
| npm run doctor | Dependências presentes, versão correta e zero problemas |
| npm run staging-check | Execução offline sem .env reportou as sete variáveis obrigatórias ausentes e o guilda opcional, sem imprimir valores |
| npm run traceability | 141 IDs/páginas e todos os caminhos conferidos; 79 implementados localmente, 15 verificados localmente, 47 parciais |
| npm run release-manifest / verify-release | Integridade conferida na fonte e em dist |
| npm run build | Aplicação Node preparada em dist no Windows |
| Migração | Dry-run aditivo de 28 coleções; não aplicada (evidência de 11/11, código de migração inalterado) |
| HTTP demo | 7 recursos atuais retornaram 200, incluindo HTML 0.6.5 e arquivos novos |
| Preservação | Checkpoint antes das edições, nenhum arquivo anterior removido, PDF original inalterado |

## Regressão de login em 19/11/2026

A falha `"[object Object]" is not valid JSON` foi reproduzida em sessão nova com connect-mongo/kruptein reais e coleção local simulada, sem Atlas. A dupla desserialização foi removida mantendo a cifra. Testes de sessão cobrem login, callback, leituras subsequentes e logout; testes de API/interface cobrem estado autenticado, entrada por home, sessão expirada, falhas HTTP/rede, lista vazia e recuperação.

A validação final em Windows/Node.js 24.15.0 aprovou sintaxe, contratos e 228 testes, sem falhas. O lint terminou com zero erros e dez avisos no-unsanitized já existentes; não foi declarada ausência de todos os riscos de XSS. Doctor sem problemas e rastreabilidade com 141 seções e caminhos válidos, mantendo 79 implementados localmente, 15 verificados localmente e 47 parciais.

O navegador integrado não completou a navegação nesta retomada. A verificação foi concluída em Microsoft Edge headless com perfil temporário isolado: 16 cenários passaram, incluindo home/login autenticados → Visão geral, construtor com resposta null para rascunho ausente, Configurações, Tickets, 503, repetição de falha sem anúncio falso de sucesso, retry, 401 com novo login, lista vazia, recuperação dos servidores, menu móvel, login anônimo móvel/desktop e recarga autenticada. A troca de cenário no teste exige recarga completa, não apenas mudança de hash. Não houve erro de JavaScript; o menu móvel fechou ao trocar de rota e não houve rolagem horizontal em 390 × 844. Capturas de login, construtor e configurações foram inspecionadas em desktop/móvel. Respostas de API/Discord e dados de MongoDB foram simulados; OAuth real e aceite do proprietário continuam pendentes.

A entrada agora mostra somente Entrar no Kage, sem painel fictício; runtime demo antigo é rejeitado. Antes da publicação, os hashes dos assets no Render correspondiam ao commit 598c842, não à correção local. /auth/login retornou 302 com cookie novo; a consulta seguinte a /api/bootstrap retornou 401 AUTH_REQUIRED e limpou esse cookie, reproduzindo a falha externa sem usar a conta do proprietário ou imprimir valores secretos.

Manifesto regenerado antes do build, com 158 arquivos; build aprovado e integridade conferida na fonte e em dist, sem arquivos ausentes ou hashes divergentes. Commit e push desta correção foram autorizados pelo proprietário. A aceitação externa requer assets novos e leituras repetidas da sessão sem descarte do cookie no Render; isso não substitui OAuth completo com a conta do proprietário. Nenhuma migração ou comando Discord foi executado nesta rodada.

## Revisão visual e acessibilidade

15 rotas foram abertas em navegador real em 320, 768 e 1440px, nos temas escuro e claro. Não houve rolagem horizontal da página em nenhuma combinação; o único excesso interno é o ponto de presença de um avatar de 30px, que não desloca o layout. O axe-core não apontou violações nas 15 rotas nos dois temas. O contraste amostrado ficou entre 5,74:1 e 10,31:1, acima do mínimo AA para texto normal. Menu móvel, Escape e retorno de foco foram exercitados; a 0.6.2 adiciona anúncio de rota em região viva e regras de movimento reduzido verificadas na demo, mas leitor de tela real não foi executado nesta sessão. A 0.6.3 centraliza o anúncio em uma função deduplicada por rota e cobre em teste as telas públicas, o acesso negado, o silêncio ao atualizar a mesma rota e o novo anúncio ao mudar de rota negada.

## Segurança aplicada nesta etapa

Motivos, transcrições e exportações passam por ocultação central de tokens, webhooks e URIs de conexão. Respostas de /api e /auth usam no-store. O callback OAuth2 valida state, formato do code, access_token e expiração limitada. SESSION_ENCRYPTION_KEY, quando definida, precisa de pelo menos 32 caracteres. A pré-checagem de staging valida esses requisitos, consulta Discord/MongoDB em modo somente leitura e nunca imprime valores secretos. A 0.6.5 deriva a chave do session store para um valor que sempre atende à complexidade do kruptein, eliminando o 503 de login causado por segredos base64url sem caracteres especiais suficientes. O adaptador de IA ganhou o estilo compatível com OpenAI mantendo HTTPS, allowlist, timeout, teto de resposta e recomendação limitada a allow/review. A suíte cobre esses caminhos; não substitui teste com provedor real.

## Cobertura do construtor e interface

server-builder.test.js valida composição e defaults, v1/V2 restritos, legado avançado preservado, limites nativos agregados, autorização por módulo, canal planejado/reutilizado/conflitante, permissões de imagens/assets, configuração completa na revisão e recibos de publicação. O worker não envia em canal alternativo se a criação falhar e revalida o escopo de mensagens imediatamente antes do envio.

builder-ui.test.js cobre labels/IDs, cópia sem truncar nem modificar o original, destinos indisponíveis, rascunhos nativos distintos, falha de carregamento sem retry automático e consulta delegada sem configuração privada. app-navigation.test.js carrega os módulos reais em linkedom, percorre rotas e aliases, páginas públicas e delegadas e testa fechamento do menu, Escape e anúncio de rota. staging.test.js cobre configuração válida, variáveis ausentes, HTTPS, callback divergente, placeholders, booleanos, IA incompleta e ausência de segredos no relatório.

## Pré-checagem de staging

`npm run staging-check` é somente leitura e não grava no Discord nem no MongoDB. Sem `--online`, confere formato e coerência das variáveis; `--online` autentica o bot, lê o aplicativo e a guilda, verifica permissões operacionais e faz ping/listagem de coleções; `--http` consulta `/health` e `/ready` de uma instância em execução. Nenhum token, segredo, URI ou ID é impresso. A execução real depende das credenciais do proprietário e ainda não foi feita.

## Limites da evidência

Testes HTTP exercitam Express/sessão/CSRF/Origin/escopo/idempotência. Banco e SDK Discord usam fixtures. Não equivalem a MongoDB real ou efeitos REST/Gateway. A revisão axe e o teclado não medem leitor de tela, pintura em todas as fontes nem contraste com zoom extremo. A 0.5.0 teve validação Linux e Windows; o código atual foi executado nesta sessão Windows. Dependências não mudaram; npm ci e audit completos não foram repetidos nesta etapa. A pré-checagem foi exercitada offline; as variantes `--online` e `--http` dependem das credenciais e da instância do proprietário.

Não foram usados segredos reais, registrados comandos globais, aplicadas migrações ou executados efeitos em guildas. A instância pública no Render foi provisionada pelo proprietário; login, OAuth2 real, MongoDB de staging, provedor de IA, carga/concorrência, revisão legal e aceite manual continuam dependendo de configuração e evidência externas. A matriz não declara conformidade integral do PDF nem aprovação de produção. Roteiro: staging-checklist.md. Relatório: release-checks.json e windows-verification.json.

## Validação do painel e modos do bot

Passaram 76 testes locais de estrutura, construtor, moderação, navegação, rascunhos e importação, incluindo os 13 exemplos portáteis. A integração de configurações usou armazenamento em memória. O lint registrou dez avisos de innerHTML e zero erros. A execução integral foi interrompida por uma tentativa de telemetria externa. Discord e MongoDB de produção ficaram fora da verificação.

## Integração com a main em 01/12/2026

Passaram os 236 testes locais, doctor, check, typecheck, traceability e migração em modo dry-run. O lint registrou zero erros e dez avisos de innerHTML. Discord e MongoDB reais ficaram fora desta execução.

## Integração do painel, dezembro de 2026

As regressões em tests/config-runtime.test.js, tests/event-windows.test.js, tests/route-boundaries.test.js e tests/component-fields.test.js exercitam cenários locais. A confirmação da versão representa a leitura e validação da configuração pelo runtime da guilda. O envio de mensagens, o OAuth2 real, as permissões por canal e os efeitos de moderação ainda precisam de validação em staging. Consulte a execução de CI do commit para o resultado da suíte e do build.
