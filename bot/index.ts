import 'dotenv/config';
import { Telegraf, Context, Markup } from 'telegraf';
import { Message } from 'telegraf/types';
import { 
  initDatabase, 
  getChannel, 
  getChannelByChannelId,
  setChannel, 
  setDiscussionGroup,
  getDiscussionGroup,
  isAdmin, 
  getContent, 
  getButtons, 
  incrementMessageCount 
} from './database';
import { showAdminPanel, handleAdminCallback, handleAdminMessage } from './admin';

const BOT_TOKEN = process.env.BOT_TOKEN;

if (!BOT_TOKEN) {
  console.error('❌ BOT_TOKEN не найден в переменных окружения');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

type SetupSession = {
  groupId: number;
  awaitingChannelConfirmation?: boolean;
  tempChannelId?: number;
  tempChannelName?: string;
};

const setupSessions = new Map<number, SetupSession>();

  bot.command('start', async (ctx) => {
    const userId = ctx.from?.id;
    const chatType = ctx.chat?.type;
  
    if (chatType !== 'private') return;
  
      if (userId && isAdmin(userId)) {
        const WEBAPP_URL = process.env.WEBAPP_URL || 'https://music-core-admin.vercel.app';
        
        // Устанавливаем кнопку меню для админа
        await ctx.setChatMenuButton({
          type: 'web_app',
          text: 'app',
          web_app: { url: WEBAPP_URL }
        });

        const emojiIds = [
        '5323396300199203370',
        '5323275177826485438',
        '5323516237160941985',
        '5323611284787202224',
        '5323791076413181578'
      ];
      const emojiRow = emojiIds.map(id => `<tg-emoji emoji-id="${id}">⚠️</tg-emoji>`).join('');
      const message = `${emojiRow}\nПривет! это админ-бот команды music core. Он доступен только для Админов проекта`;

      const keyboard = Markup.keyboard([
        ['🔧 Админ-панель']
      ]).resize();
      
      await ctx.reply(message, { 
        parse_mode: 'HTML',
        ...keyboard 
      });
    } else {
      await ctx.reply('👋 Привет! Этот бот предназначен для автоматических ответов в каналах.');
    }
  });

bot.hears('🔧 Админ-панель', async (ctx) => {
  const userId = ctx.from?.id;
  if (userId && isAdmin(userId)) {
    await showAdminPanel(ctx);
  }
});

bot.on('message', async (ctx) => {
    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    const chatType = ctx.chat?.type;
    const message = ctx.message as any;

    console.log('📩 Получено сообщение:', {
      chatType,
      chatId,
      userId,
      senderChat: message.sender_chat,
      forwardFromChat: message.forward_from_chat,
      isAutomaticForward: message.is_automatic_forward
    });

    if (!chatId) return;

    // Обработка команд и сообщений в ЛС админа
    if (chatType === 'private' && userId && isAdmin(userId)) {
      await handleAdminMessage(ctx);
      return;
    }

    // Обработка сообщений в группах
    if (chatType === 'group' || chatType === 'supergroup') {
      // 1. Проверка на пересланное сообщение из канала (для настройки)
      if (userId && isAdmin(userId) && message.forward_from_chat?.type === 'channel') {
        const session = setupSessions.get(userId);
        if (session && session.groupId === chatId) {
          const forwardFromChat = message.forward_from_chat;
          const channelId = forwardFromChat.id;
          const channelName = forwardFromChat.title || 'Неизвестный канал';

          session.tempChannelId = channelId;
          session.tempChannelName = channelName;
          session.awaitingChannelConfirmation = true;
          setupSessions.set(userId, session);

          const keyboard = Markup.inlineKeyboard([
            [
              Markup.button.callback('✅ Да, привязать', 'setup_confirm'),
              Markup.button.callback('❌ Отмена', 'setup_cancel')
            ]
          ]);

          await ctx.reply(`
📺 Обнаружен канал: ${channelName}
🆔 ID канала: ${channelId}

Привязываем к этому каналу?
          `, keyboard);
          return;
        }
      }

      // 2. Проверка на сообщение от канала (авто-форвард или пост от имени канала)
      const senderChat = message.sender_chat || message.forward_from_chat;
      console.log('🔍 Проверка канала:', { senderChat, chatId });
      
      if (senderChat && senderChat.type === 'channel') {
        const channel = getChannel(chatId) as any;
        console.log('📺 Найден канал в БД:', channel);
        console.log('🔗 Сравнение ID:', { channelIdInDb: channel?.channel_id, senderChatId: senderChat.id });
        
        // Если ID канала совпадает с привязанным к этой группе
        if (channel && channel.channel_id === senderChat.id) {
          console.log('✅ Совпадение! Отправляем автоответ...');
          await sendAutoReply(ctx, message);
        } else {
          console.log('❌ ID не совпадают или канал не найден');
        }
      }
    }
  });

  bot.on('callback_query', async (ctx) => {
  if (!ctx.callbackQuery || !('data' in ctx.callbackQuery)) return;
  
  const userId = ctx.from?.id;
  if (!userId) return;

  const action = ctx.callbackQuery.data;

  if (action.startsWith('admin_')) {
    if (!isAdmin(userId)) return;
    await handleAdminCallback(ctx);
    return;
  }

  if (action === 'setup_confirm') {
    const session = setupSessions.get(userId);
    if (!session || !session.awaitingChannelConfirmation) {
      await ctx.answerCbQuery('❌ Сессия настройки истекла');
      return;
    }

    if (session.tempChannelId && session.tempChannelName) {
      setChannel(session.tempChannelId, session.tempChannelName, session.groupId);
      await ctx.answerCbQuery('✅ Канал успешно привязан!');
      await ctx.editMessageText(`
✅ Канал "${session.tempChannelName}" успешно привязан к этой группе!

Теперь бот будет автоматически отвечать на сообщения из этого канала.
      `);
      setupSessions.delete(userId);
    }
    return;
  }

  if (action === 'setup_cancel') {
    await ctx.answerCbQuery('Настройка отменена');
    await ctx.editMessageText('❌ Настройка отменена');
    setupSessions.delete(userId);
    return;
  }
});

async function sendAutoReply(ctx: Context, message: Message) {
  try {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const content = getContent() as any;
    const messageText = content?.message_text || 'Сообщение от бота';
    const buttons = getButtons() as any[];
    const WEBAPP_URL = process.env.WEBAPP_URL || 'https://music-core-admin.vercel.app';

    const redirectButtons = buttons.map(btn => {
      const redirectUrl = `${WEBAPP_URL}/api/click?id=${btn.id}&url=${encodeURIComponent(btn.button_url)}`;
      return Markup.button.url(btn.button_text, redirectUrl);
    });

    const keyboard = Markup.inlineKeyboard([
      [
        redirectButtons[0] || Markup.button.url('Кнопка 1', 'https://example.com'),
        redirectButtons[1] || Markup.button.url('Кнопка 2', 'https://example.com')
      ]
    ]);

    if (content?.media_file_id) {
      if (content.media_type === 'animation') {
        await ctx.replyWithAnimation(content.media_file_id, {
          caption: messageText,
          parse_mode: 'Markdown',
          reply_parameters: { message_id: message.message_id },
          ...keyboard
        });
      } else {
        await ctx.replyWithPhoto(content.media_file_id, {
          caption: messageText,
          parse_mode: 'Markdown',
          reply_parameters: { message_id: message.message_id },
          ...keyboard
        });
      }
    } else {
      await ctx.reply(messageText, {
        parse_mode: 'Markdown',
        reply_parameters: { message_id: message.message_id },
        ...keyboard
      });
    }

    incrementMessageCount();
  } catch (error) {
    console.error('❌ Ошибка при отправке автоответа:', error);
  }
}

async function main() {
  console.log('🔄 Инициализация базы данных...');
  await initDatabase();
  console.log('✅ База данных инициализирована');
  
  console.log('🚀 Запуск бота...');
  
  await bot.telegram.setMyCommands([]);
  
  bot.launch().then(() => {
    console.log('✅ Бот успешно запущен!');
    console.log(`🤖 Имя бота: @${bot.botInfo?.username}`);
  });
  console.log('📡 Long polling активирован');
}

main().catch((error) => {
  console.error('❌ Ошибка запуска бота:', error);
  process.exit(1);
});

process.once('SIGINT', () => {
  console.log('\n⏹️ Остановка бота...');
  bot.stop('SIGINT');
});

process.once('SIGTERM', () => {
  console.log('\n⏹️ Остановка бота...');
  bot.stop('SIGTERM');
});

export default bot;
