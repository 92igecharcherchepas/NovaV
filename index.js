import {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
  EmbedBuilder
} from "discord.js";

import config from "./config.json" with { type: "json" };
import { GiveawaysManager } from "discord-giveaways";

/* ───────────── CLIENT ───────────── */

const bot = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.User,
    Partials.GuildMember,
    Partials.Reaction,
    Partials.ThreadMember,
    Partials.GuildScheduledEvent
  ]
});

/* ───────────── COLLECTIONS ───────────── */

bot.commands = new Collection();
bot.slashCommands = new Collection();
bot.setMaxListeners(70);

/* ───────────── LOGIN ───────────── */

bot.login(config.token)
  .then(() => {
    console.log(`[INFO] > ${bot.user.tag} est connecté`);
    console.log(`[Invite] https://discord.com/oauth2/authorize?client_id=${bot.user.id}&permissions=8&scope=bot`);
    console.log(`[Support] https://discord.gg/XDWQzTPBM8`);
  })
  .catch(() => {
    console.log('\x1b[31m[!] Token invalide ou intents manquants\x1b[0m');
  });

/* ───────────── GIVEAWAYS ───────────── */

bot.giveawaysManager = new GiveawaysManager(bot, {
  storage: "./giveaways.json",
  updateCountdownEvery: 5000,
  default: {
    botsCanWin: false,
    embedColor: config.color,
    reaction: "🎉"
  }
});

bot.giveawaysManager.on("giveawayEnded", async (giveaway, winners) => {
  const channel = await bot.channels.fetch(giveaway.channelId);
  const message = await channel.messages.fetch(giveaway.messageId);

  setTimeout(async () => {
    const reaction = message.reactions.cache.get("🎉");
    let participantsCount = 0;

    if (reaction) {
      const users = await reaction.users.fetch();
      participantsCount = users.filter(u => !u.bot).size;
    }

    const embed = new EmbedBuilder()
      .setTitle(giveaway.prize)
      .setDescription(
        `Fin: <t:${Math.floor(giveaway.endAt / 1000)}:R>\n` +
        `Organisé par: ${giveaway.hostedBy?.id || giveaway.hostedBy}\n` +
        `Participants: ${participantsCount}\n` +
        `Gagnant(s): ${winners.map(w => `<@${w.id}>`).join(", ") || "Aucun"}`
      )
      .setColor(config.color);

    await message.edit({ embeds: [embed], components: [] });
  }, 1000);
});

/* ───────────── HANDLERS ───────────── */

(await import("./Handler/Commands.js")).default(bot);
(await import("./Handler/slashCommands.js")).default(bot);
(await import("./Handler/Events.js")).default(bot);

const anticrashHandler = (await import("./Handler/anticrash.js")).default;
anticrashHandler(bot);
