# Segurança do Kage

Kage trata frontend, payloads do Discord, webhooks, JSON importado, variáveis e serviços externos como **dados não confiáveis** e aplica validação centralizada (`bot-shared/`, `backend/guards.js`, `bot-shared/schemas.js`, `parse`), controle de acesso por servidor/escopo (`backend/access.js`, `backend/guards.js`), rate limiting, security headers/helmet, CSP para transcrição, `redactSecrets`, sessões seguras (`SESSION_SECRET`, `SESSION_ENCRYPTION_KEY`, `__Host-` cookie, OAuth2 `state`, revogação/epochs) e logs sem credenciais.

## Requisitos

- Node.js 22.13+ (série 22) ou 24+.
- `.env` local, **fora do pacote**, nunca commitado. Sem `Administrator` para o bot.
- Segredos via variáveis de ambiente; ver `.env.example` (sem valores reais) e `docs/` (guia de segurança / variáveis).

## Versões suportadas

Continuação `0.6.5`. Correções de segurança são aplicadas à versão atual; não há backport garantido para `0.1.0`/versões antigas.

## Como reportar vulnerabilidade

- **Não** abra issue pública com detalhes nem inclua segredos/logs sensíveis.
- Contate o proprietário do repositório por canal privado. Contato oficial/link de suporte: **[VERIFICAR]** (não inventado). `[LINK_SERVIDOR_SVR]` placeholder preservado.
- Informe impacto, reprodução mínima, versão e superfície; não teste contra produção de terceiros.

## Resposta

Investigar causa → corrigir → teste de regressão → documentar. Nenhuma credencial em frontend, repositório, logs, manifesto ou documentação pública. Não declaramos invulnerabilidade; riscos residuais e pendências externas (OAuth2/MongoDB/Discord reais, leitor de tela, legal) ficam registrados em `docs/handoff.json`, `docs/decisions.md` e `docs/traceability.json`.
