// Файл кастомных текстов оповещений.
// Редактируйте значения справа, если хотите изменить сообщения бота без изменения логики.

export const notificationMessages = {
  tariffActivated: '🎉 Поздравляем! Для аккаунта **{userTag}** активирован тариф **{tierLabel}** на сервере **{guildName}**.',
  tariffExpired: '⚠️ Тариф **{tierLabel}** для аккаунта **{userTag}** завершился на сервере **{guildName}**.',
  tariffUpgraded: '🚀 Тариф повышен: **{oldTier}** → **{newTier}** для сервера **{guildName}**.',
  tariffTransferred: '🔁 Тариф **{tierLabel}** перенесён с сервера **{fromGuild}** на сервер **{toGuild}**.',
  tariffCanceled: '🧾 Тариф **{tierLabel}** был отменён для сервера **{guildName}**.',
  monitorBoostPurchased: '💎 Для сервера **{guildName}** куплен буст мониторинга x{boostCount}.',
  giveawayCreated: '🎁 Розыгрыш запущен: **{prize}**. Участвуйте по кнопке ниже!',
  giveawayEnded: '🏁 Розыгрыш завершён. Победитель: {winnerMention}. Приз: **{prize}**.'
};

export function formatNotification(template, variables = {}) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(variables[key] ?? `{${key}}`));
}
