const required = ['DISCORD_TOKEN', 'DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'DISCORD_REDIRECT_URI', 'MONGO_URI', 'SESSION_SECRET', 'PUBLIC_ORIGIN'];
const booleans = ['ENABLE_MESSAGE_CONTENT', 'ENABLE_GUILD_MEMBERS', 'ENABLE_REACTIONS', 'ENABLE_NATIVE_AUTOMOD_EVENTS', 'ENABLE_MESSAGE_EVENTS', 'EMBEDDED_PREVIEW', 'AI_PROVIDER_APPROVED', 'AI_PROVIDER_JSON_MODE'];
const configValues = [...required, ...booleans, 'DISCORD_GUILD_ID', 'SESSION_ENCRYPTION_KEY', 'AI_PROVIDER_URL', 'AI_PROVIDER_ALLOWED_HOSTS', 'AI_PROVIDER_TOKEN', 'PORT', 'NODE_ENV'];
const placeholder = /^(?:<|\[|coloque|troque|altere|exemplo|changeme|change_me|seu[_-]|sua[_-]|todo[_-])/i;
const text = value => typeof value === 'string' ? value.trim() : '';
const present = value => text(value).length > 0;
const add = (checks, id, level, message) => checks.push({ id, level, message });
const url = value => {
  try { return new URL(value); } catch { return null; }
};
const id = value => /^\d{17,20}$/.test(value);

export function auditEnvironment(env = {}) {
  const checks = [];
  for (const key of required) if (!present(env[key])) add(checks, 'env.' + key, 'fail', 'Defina ' + key + ' no ambiente local.');
  const publicUrl = present(env.PUBLIC_ORIGIN) ? url(env.PUBLIC_ORIGIN) : null;
  if (present(env.PUBLIC_ORIGIN) && !publicUrl) add(checks, 'origin.format', 'fail', 'PUBLIC_ORIGIN precisa ser uma URL absoluta válida.');
  if (publicUrl) {
    if (!['http:', 'https:'].includes(publicUrl.protocol) || env.PUBLIC_ORIGIN !== publicUrl.origin) add(checks, 'origin.shape', 'fail', 'Defina PUBLIC_ORIGIN como a origem HTTP(S) do painel, sem caminho, credenciais ou barra final.');
    if (env.NODE_ENV === 'production' && publicUrl.protocol !== 'https:') add(checks, 'origin.https', 'fail', 'PUBLIC_ORIGIN precisa usar HTTPS em produção.');
  }
  if (present(env.DISCORD_CLIENT_ID) && !id(env.DISCORD_CLIENT_ID)) add(checks, 'discord.clientId', 'fail', 'DISCORD_CLIENT_ID deve ter de 17 a 20 dígitos.');
  if (present(env.DISCORD_TOKEN) && text(env.DISCORD_TOKEN).length < 20) add(checks, 'discord.token', 'warn', 'DISCORD_TOKEN parece curto para um token de bot.');
  if (present(env.DISCORD_CLIENT_SECRET) && text(env.DISCORD_CLIENT_SECRET).length < 10) add(checks, 'discord.clientSecret', 'warn', 'DISCORD_CLIENT_SECRET parece curto para um segredo de aplicação.');
  if (present(env.DISCORD_GUILD_ID) && !id(env.DISCORD_GUILD_ID)) add(checks, 'discord.guildId', 'fail', 'DISCORD_GUILD_ID deve ter de 17 a 20 dígitos.');
  if (present(env.KAGE_OWNER_USER_ID) && !id(env.KAGE_OWNER_USER_ID)) add(checks, 'owner.id', 'fail', 'KAGE_OWNER_USER_ID deve ser o ID pessoal do proprietário, com 17 a 20 dígitos.');
  if (present(env.INVITE_PERMISSIONS)) {
    if (!/^\d{1,20}$/.test(env.INVITE_PERMISSIONS)) add(checks, 'invite.bits', 'fail', 'INVITE_PERMISSIONS deve ser um inteiro decimal ou ficar vazio para usar o convite padrão.');
    else if ((BigInt(env.INVITE_PERMISSIONS) & 8n) !== 0n) add(checks, 'invite.administrator', 'fail', 'Retire Administrator de INVITE_PERMISSIONS e escolha permissões por módulo.');
  }
  if (!present(env.DISCORD_GUILD_ID)) add(checks, 'discord.guildId.missing', 'warn', 'DISCORD_GUILD_ID é recomendado para staging e para o registro de comandos.');
  if (present(env.DISCORD_REDIRECT_URI)) {
    const redirect = url(env.DISCORD_REDIRECT_URI);
    if (!redirect) add(checks, 'oauth.redirect.format', 'fail', 'DISCORD_REDIRECT_URI precisa ser uma URL absoluta válida.');
    else {
      if (redirect.pathname !== '/auth/callback' || redirect.username || redirect.password || redirect.search || redirect.hash) add(checks, 'oauth.redirect.path', 'fail', 'Cadastre DISCORD_REDIRECT_URI com o caminho exato /auth/callback e sem parâmetros.');
      if (env.NODE_ENV === 'production' && redirect.protocol !== 'https:') add(checks, 'oauth.redirect.https', 'fail', 'DISCORD_REDIRECT_URI precisa usar HTTPS em produção.');
      if (publicUrl && redirect.origin !== publicUrl.origin) add(checks, 'oauth.redirect.origin', 'fail', 'Use a mesma origem de PUBLIC_ORIGIN no callback para que o navegador envie a sessão OAuth.');
    }
  }
  if (present(env.MONGO_URI)) {
    const uri = text(env.MONGO_URI);
    if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) add(checks, 'mongo.scheme', 'fail', 'MONGO_URI precisa começar com mongodb:// ou mongodb+srv://.');
    else {
      const name = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/i.exec(uri);
      if (!name || !text(name[1])) add(checks, 'mongo.database', 'warn', 'MONGO_URI não declara um nome de banco explícito.');
    }
  }
  if (present(env.SESSION_SECRET)) {
    const secret = text(env.SESSION_SECRET);
    if (secret.length < 32) add(checks, 'session.length', 'fail', 'SESSION_SECRET precisa ter pelo menos 32 caracteres.');
    else if (new Set(secret).size < 8) add(checks, 'session.variety', 'warn', 'SESSION_SECRET tem pouca variedade de caracteres.');
    if (env.NODE_ENV === 'production' && !present(env.SESSION_ENCRYPTION_KEY)) add(checks, 'session.reuse', 'fail', 'SESSION_ENCRYPTION_KEY é obrigatória e deve ser diferente de SESSION_SECRET em produção.');
    else if (present(env.SESSION_ENCRYPTION_KEY) && secret === text(env.SESSION_ENCRYPTION_KEY)) add(checks, 'session.reuse', 'fail', 'SESSION_ENCRYPTION_KEY deve ser diferente de SESSION_SECRET.');
  }
  if (present(env.SESSION_ENCRYPTION_KEY) && text(env.SESSION_ENCRYPTION_KEY).length < 32) add(checks, 'encryption.length', 'fail', 'SESSION_ENCRYPTION_KEY precisa ter pelo menos 32 caracteres.');
  if (present(env.PORT) && (!/^\d+$/.test(text(env.PORT)) || Number(env.PORT) < 1 || Number(env.PORT) > 65535)) add(checks, 'port.range', 'fail', 'PORT precisa ser um número entre 1 e 65535.');
  if (present(env.NODE_ENV) && !['development', 'production', 'test'].includes(env.NODE_ENV)) add(checks, 'node.env', 'warn', 'NODE_ENV deve ser development, production ou test.');
  for (const key of ['SESSION_PREVIOUS_SECRET','SESSION_PREVIOUS_ENCRYPTION_KEY','SESSION_STORE_KEY']) {
    if (present(env[key]) && text(env[key]).length < 32) add(checks,'session.rotation.'+key,'fail',key+' deve ter pelo menos 32 caracteres.');
  }
  for (const key of booleans) if (present(env[key]) && !['true', 'false'].includes(env[key])) add(checks, 'boolean.' + key, 'fail', key + ' aceita somente true ou false.');
  if (env.EMBEDDED_PREVIEW === 'true' && publicUrl && publicUrl.protocol !== 'https:') add(checks, 'preview.https', 'fail', 'EMBEDDED_PREVIEW exige PUBLIC_ORIGIN em HTTPS.');
  if (env.AI_PROVIDER_APPROVED === 'true') {
    if (!present(env.AI_PROVIDER_URL)) add(checks, 'ai.url', 'fail', 'AI_PROVIDER_URL é obrigatório quando o provedor está aprovado.');
    else {
      const provider = url(env.AI_PROVIDER_URL);
      if (!provider || provider.protocol !== 'https:') add(checks, 'ai.https', 'fail', 'AI_PROVIDER_URL precisa ser HTTPS.');
      if (provider && (provider.username || provider.password || !String(env.AI_PROVIDER_ALLOWED_HOSTS || '').split(',').map(host => host.trim()).includes(provider.hostname))) add(checks, 'ai.destination', 'fail', 'Inclua o host exato da URL em AI_PROVIDER_ALLOWED_HOSTS e retire credenciais da URL.');
    }
    if (!present(env.AI_PROVIDER_ALLOWED_HOSTS)) add(checks, 'ai.hosts', 'fail', 'AI_PROVIDER_ALLOWED_HOSTS é obrigatório quando o provedor está aprovado.');
    if (!present(env.AI_PROVIDER_TOKEN)) add(checks, 'ai.token', 'fail', 'AI_PROVIDER_TOKEN é obrigatório quando o provedor está aprovado.');
    if (present(env.AI_PROVIDER_STYLE) && !['contract', 'openai'].includes(env.AI_PROVIDER_STYLE)) add(checks, 'ai.style', 'fail', 'AI_PROVIDER_STYLE deve ser contract ou openai.');
    if (present(env.AI_PROVIDER_REASONING_EFFORT) && !['low', 'medium', 'high'].includes(env.AI_PROVIDER_REASONING_EFFORT)) add(checks, 'ai.reasoning', 'fail', 'AI_PROVIDER_REASONING_EFFORT aceita low, medium ou high.');
    const tokens = Number(env.AI_PROVIDER_MAX_TOKENS || 300);
    if (!Number.isInteger(tokens) || tokens < 64 || tokens > 2048) add(checks, 'ai.tokens', 'fail', 'Use um inteiro de 64 a 2048 em AI_PROVIDER_MAX_TOKENS.');
  } else if (present(env.AI_PROVIDER_URL)) add(checks, 'ai.disabled', 'warn', 'Há URL de IA configurada, mas AI_PROVIDER_APPROVED não está como true.');
  for (const key of configValues) if (present(env[key]) && placeholder.test(text(env[key]))) add(checks, 'placeholder.' + key, 'warn', key + ' parece conter um valor de exemplo; substitua no computador local.');
  if (!checks.length) add(checks, 'config', 'pass', 'Configuração obrigatória completa.');
  return { product: 'Kage', ok: !checks.some(check => check.level === 'fail'), checks };
}

export const stagingRequirements = { required, booleans };
