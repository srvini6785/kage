import {ChannelType, PermissionFlagsBits as P} from 'discord.js';

// Uses the same guild resources already fetched for the authorized dashboard view.
export function moduleDiagnostics(ctx, channels, roles, messageContent) {
  const {modules, tickets, automod, logChannelId} = ctx.config.settings;
  const issues = {};
  function report(module, reason, message) {
    if (modules[module] !== 'disabled') (issues[module] ||= []).push({reason, message});
  }
  if (!messageContent) {
    const message = 'Habilite Message Content no portal do Discord e ENABLE_MESSAGE_CONTENT no Kage. Reinicie o bot.';
    report('automod', 'intent', message);
    report('levels', 'intent', message);
  }
  if (!ctx.me.permissions.has(P.ManageChannels)) {
    report('setup', 'permission', 'Conceda Gerenciar canais ao Kage para criar a estrutura.');
    report('tickets', 'permission', 'Conceda Gerenciar canais ao Kage para abrir atendimentos.');
  }
  if (!ctx.me.permissions.has(P.ViewAuditLog)) {
    report('antinuke', 'permission', 'Conceda Ver registro de auditoria ao Kage para receber eventos administrativos.');
  }
  if (automod.deleteSpam && modules.automod === 'enforce' && !ctx.me.permissions.has(P.ManageMessages)) {
    report('automod', 'permission', 'Confira Gerenciar mensagens nos canais em que o Kage deve remover spam.');
  }
  if (modules.tickets === 'enforce') {
    const role = roles.get(tickets.supportRoleId);
    if (!role || role.managed || role.id === ctx.guild.id) {
      report('tickets', 'config', 'Selecione um cargo de atendimento existente nas configurações de Tickets.');
    }
    if (tickets.categoryId) {
      const category = channels.get(tickets.categoryId);
      if (category?.type !== ChannelType.GuildCategory) {
        report('tickets', 'config', 'A categoria de tickets está indisponível. Selecione outra ou remova a seleção.');
      } else if (!ctx.me.permissionsIn(category).has([P.ManageChannels, P.ViewChannel])) {
        report('tickets', 'permission', 'Permita Ver canal e Gerenciar canais ao Kage na categoria de tickets.');
      }
    }
  }
  if (logChannelId) {
    const channel = channels.get(logChannelId);
    if (!channel?.isTextBased() || !ctx.me.permissionsIn(channel).has([P.ViewChannel,P.SendMessages]) ||
        channel.permissionsFor(ctx.guild.roles.everyone)?.has(P.ViewChannel)) {
      report('antinuke', 'config', 'O alerta por mensagem exige um canal privado em que o Kage possa ver e enviar mensagens.');
    }
  }
  return issues;
}
