import { Context, Markup } from 'telegraf';
import { Message } from 'telegraf/types';
import { 
  getContent, 
  setContent, 
  getButtons, 
  setButton, 
  getChannel, 
  getMessageCount, 
  setChannel, 
  removeChannel,
  getAutoReply,
  setAutoReply,
  setDiscussionGroup,
  getDiscussionGroup,
  getChannelByChannelId
} from './database';

type SessionData = {
  awaitingMedia?: boolean;
  awaitingText?: boolean;
  awaitingButton?: number;
  awaitingButtonText?: boolean;
  awaitingButtonUrl?: boolean;
  tempButtonText?: string;
  awaitingChannelId?: boolean;
  awaitingAutoReplyText?: boolean;
  awaitingDiscussionGroup?: boolean;
  awaitingChannelForGroup?: boolean;
  tempGroupId?: number;
};

const userSessions = new Map<number, SessionData>();

export function showAdminPanel(ctx: Context) {
  const WEBAPP_URL = process.env.WEBAPP_URL || 'https://music-core-admin.vercel.app';
  
  const keyboard = Markup.inlineKeyboard([
    [Markup.button.webApp('🚀 Open App', WEBAPP_URL)],
    [Markup.button.callback('📺 Привязать канал', 'admin_link_channel')],
    [Markup.button.callback('💬 Привязать группу комментариев', 'admin_link_discussion')],
    [Markup.button.callback('🖼️ Изменить изображение', 'admin_change_media')],
    [Markup.button.callback('📝 Изменить текст', 'admin_change_text')],
    [Markup.button.callback('🔘 Настроить кнопки', 'admin_change_buttons')],
    [Markup.button.callback('👁️ Предпросмотр', 'admin_preview')],
    [Markup.button.callback('📊 Статус', 'admin_status')]
  ]);

  return ctx.reply('🔧 Админ-панель\n\nВыберите действие:', keyboard);
}

export async function handleAdminCallback(ctx: Context) {
  if (!ctx.callbackQuery || !('data' in ctx.callbackQuery)) return;
  
  const action = ctx.callbackQuery.data;
  const userId = ctx.from?.id;

  if (!userId) return;

  await ctx.answerCbQuery();

  switch (action) {
      case 'admin_link_channel':
        userSessions.set(userId, { awaitingChannelId: true });
        await ctx.reply(
          '📺 Привязка канала\n\n' +
          '1. Добавьте бота в канал как администратора\n' +
          '2. Перешлите сюда любое сообщение из канала\n\n' +
          'Или отправьте ID канала (например: -1001234567890)'
        );
        break;

case 'admin_link_discussion':
          userSessions.set(userId, { awaitingDiscussionGroup: true });
          await ctx.reply(
            '💬 Привязка группы комментариев\n\n' +
            '1. Добавьте бота в группу обсуждения (комментариев) канала\n' +
            '2. Дайте боту права администратора\n' +
            '3. Перешлите сюда любое сообщение из этой группы\n\n' +
            'Или отправьте ID группы (например: -1001234567890)'
          );
          break;


    case 'admin_change_media':
      userSessions.set(userId, { awaitingMedia: true });
      await ctx.reply('📷 Пожалуйста, отправьте новое изображение или GIF');
      break;

    case 'admin_change_text':
      userSessions.set(userId, { awaitingText: true });
      await ctx.reply('✏️ Введите новый текст для сообщений бота.\n\nПоддерживается Markdown-разметка.');
      break;

    case 'admin_change_buttons':
      const buttons = getButtons() as any[];
      const keyboard = Markup.inlineKeyboard([
        [Markup.button.callback(`Кнопка 1: ${buttons[0]?.button_text || 'Не настроена'}`, 'admin_button_1')],
        [Markup.button.callback(`Кнопка 2: ${buttons[1]?.button_text || 'Не настроена'}`, 'admin_button_2')],
        [Markup.button.callback('◀️ Назад', 'admin_back')]
      ]);
      await ctx.editMessageText('🔘 Настройка кнопок\n\nВыберите кнопку для редактирования:', keyboard);
      break;

    case 'admin_button_1':
    case 'admin_button_2':
      const buttonNum = action === 'admin_button_1' ? 1 : 2;
      userSessions.set(userId, { awaitingButton: buttonNum, awaitingButtonText: true });
      await ctx.reply(`✏️ Введите текст для кнопки ${buttonNum} (до 20 символов):`);
      break;

    case 'admin_preview':
      await showPreview(ctx);
      break;

    case 'admin_status':
      await showStatus(ctx);
      break;

    case 'admin_back':
      await showAdminPanel(ctx);
      break;
  }
}

export async function handleAdminMessage(ctx: Context) {
  const userId = ctx.from?.id;
  if (!userId) return;

  const session = userSessions.get(userId);
  if (!session) return;

  if (session.awaitingChannelId) {
    const message = ctx.message as any;
    
    if (message.forward_from_chat) {
      const chat = message.forward_from_chat;
      if (chat.type === 'channel') {
        try {
          const chatMember = await ctx.telegram.getChatMember(chat.id, ctx.botInfo.id);
          if (chatMember.status === 'administrator' || chatMember.status === 'creator') {
            setChannel(chat.id, chat.title || 'Канал', userId);
            await ctx.reply(`✅ Канал "${chat.title}" успешно привязан!\n\nID: ${chat.id}`);
          } else {
            await ctx.reply('❌ Бот должен быть администратором канала');
          }
        } catch (e) {
          await ctx.reply('❌ Не удалось проверить права бота в канале. Убедитесь, что бот добавлен как администратор.');
        }
        userSessions.delete(userId);
        return;
      }
    }
    
    const text = 'text' in message ? message.text : '';
    if (text && /^-?\d+$/.test(text)) {
      const channelId = parseInt(text);
      try {
        const chat = await ctx.telegram.getChat(channelId);
        if (chat.type === 'channel') {
          const chatMember = await ctx.telegram.getChatMember(channelId, ctx.botInfo.id);
          if (chatMember.status === 'administrator' || chatMember.status === 'creator') {
            setChannel(channelId, (chat as any).title || 'Канал', userId);
            await ctx.reply(`✅ Канал "${(chat as any).title}" успешно привязан!\n\nID: ${channelId}`);
          } else {
            await ctx.reply('❌ Бот должен быть администратором канала');
          }
        } else {
          await ctx.reply('❌ Указанный ID не является каналом');
        }
      } catch (e) {
        await ctx.reply('❌ Канал не найден или бот не имеет к нему доступа');
      }
      userSessions.delete(userId);
      return;
    }
    
    await ctx.reply('❌ Перешлите сообщение из канала или отправьте ID канала');
    return;
  }

    if (session.awaitingChannelForGroup && session.tempGroupId) {
      const text = 'text' in ctx.message ? (ctx.message as any).text : '';
      if (text && /^-?\d+$/.test(text)) {
        const channelId = parseInt(text);
        setDiscussionGroup(channelId, session.tempGroupId);
        await ctx.reply(`✅ Группа привязана к каналу!\n\nID канала: ${channelId}\nID группы: ${session.tempGroupId}`);
      } else {
        await ctx.reply('❌ Отправьте корректный ID канала');
      }
      userSessions.delete(userId);
      return;
    }

    if (session.awaitingDiscussionGroup) {
      const message = ctx.message as any;
      
      if (message.forward_from_chat) {
        const chat = message.forward_from_chat;
        if (chat.type === 'supergroup' || chat.type === 'group') {
          try {
            const chatMember = await ctx.telegram.getChatMember(chat.id, ctx.botInfo.id);
            if (chatMember.status !== 'administrator' && chatMember.status !== 'creator') {
              await ctx.reply('❌ Бот должен быть администратором группы');
              userSessions.delete(userId);
              return;
            }
            
            const linkedChat = await ctx.telegram.getChat(chat.id) as any;
            const channelId = linkedChat.linked_chat_id;
            
            if (channelId) {
              setDiscussionGroup(channelId, chat.id);
              await ctx.reply(`✅ Группа "${chat.title}" привязана к каналу!\n\nID канала: ${channelId}\nID группы: ${chat.id}\n\nТеперь бот будет отправлять сообщения в комментарии.`);
            } else {
              const { getAllChannels } = await import('./database');
              const channels = getAllChannels() as any[];
              if (channels.length > 0) {
                setDiscussionGroup(channels[0].channel_id, chat.id);
                await ctx.reply(`✅ Группа "${chat.title}" привязана к каналу "${channels[0].channel_name}"!\n\nID группы: ${chat.id}`);
              } else {
                await ctx.reply(`❗ Группа "${chat.title}" сохранена, но канал не найден.\n\nID группы: ${chat.id}\n\nОтправьте ID канала, к которому привязать эту группу:`);
                userSessions.set(userId, { awaitingChannelForGroup: true, tempGroupId: chat.id });
                return;
              }
            }
          } catch (e) {
            console.error('Error linking discussion group:', e);
            await ctx.reply('❌ Не удалось получить информацию о группе. Убедитесь, что бот добавлен как администратор.');
          }
          userSessions.delete(userId);
          return;
        }
      }
      
      const text = 'text' in message ? message.text : '';
      if (text && /^-?\d+$/.test(text)) {
        const groupId = parseInt(text);
        try {
          const chatMember = await ctx.telegram.getChatMember(groupId, ctx.botInfo.id);
          if (chatMember.status !== 'administrator' && chatMember.status !== 'creator') {
            await ctx.reply('❌ Бот должен быть администратором группы');
            userSessions.delete(userId);
            return;
          }
          
          const chat = await ctx.telegram.getChat(groupId) as any;
          if (chat.type === 'supergroup' || chat.type === 'group') {
            const channelId = chat.linked_chat_id;
            if (channelId) {
              setDiscussionGroup(channelId, groupId);
              await ctx.reply(`✅ Группа "${chat.title}" привязана!\n\nID канала: ${channelId}\nID группы: ${groupId}`);
            } else {
              const { getAllChannels } = await import('./database');
              const channels = getAllChannels() as any[];
              if (channels.length > 0) {
                setDiscussionGroup(channels[0].channel_id, groupId);
                await ctx.reply(`✅ Группа "${chat.title}" привязана к каналу "${channels[0].channel_name}"!`);
              } else {
                await ctx.reply('❗ Канал не привязан. Отправьте ID канала:');
                userSessions.set(userId, { awaitingChannelForGroup: true, tempGroupId: groupId });
                return;
              }
            }
          } else {
            await ctx.reply('❌ Указанный ID не является группой');
          }
        } catch (e) {
          console.error('Error:', e);
          await ctx.reply('❌ Группа не найдена или бот не имеет к ней доступа. Убедитесь, что бот добавлен как администратор.');
        }
        userSessions.delete(userId);
        return;
      }
      
      await ctx.reply('❌ Перешлите сообщение из группы или отправьте ID группы');
      return;
    }

  if (session.awaitingMedia) {
    const message = ctx.message as Message.PhotoMessage | Message.AnimationMessage;
    
      if ('photo' in message && message.photo) {
        const photo = message.photo[message.photo.length - 1];
        const content = getContent() as any;
        setContent(content?.message_text || 'Сообщение от бота', photo.file_id, 'photo');
        await ctx.reply('✅ Изображение успешно обновлено!');
        userSessions.delete(userId);
      } else if ('animation' in message && message.animation) {
        const content = getContent() as any;
        setContent(content?.message_text || 'Сообщение от бота', message.animation.file_id, 'animation');
        await ctx.reply('✅ GIF успешно обновлен!');
        userSessions.delete(userId);
    } else {
      await ctx.reply('❌ Пожалуйста, отправьте изображение или GIF');
    }
    return;
  }

    if (session.awaitingText) {
      const text = 'text' in ctx.message ? ctx.message.text : '';
      if (text && text.length <= 2000) {
        const content = getContent() as any;
        setContent(text, content?.media_file_id, content?.media_type);
        await ctx.reply('✅ Текст успешно обновлен!');
        userSessions.delete(userId);
      } else {
        await ctx.reply('❌ Текст должен быть до 2000 символов');
      }
      return;
    }

  if (session.awaitingButtonText && session.awaitingButton) {
    const text = 'text' in ctx.message ? ctx.message.text : '';
    if (text && text.length <= 20) {
      session.tempButtonText = text;
      session.awaitingButtonText = false;
      session.awaitingButtonUrl = true;
      userSessions.set(userId, session);
      await ctx.reply('🔗 Теперь введите URL-ссылку для кнопки (должна начинаться с http:// или https://):');
    } else {
      await ctx.reply('❌ Текст кнопки должен быть до 20 символов');
    }
    return;
  }

    if (session.awaitingButtonUrl && session.awaitingButton && session.tempButtonText) {
      const url = 'text' in ctx.message ? ctx.message.text : '';
      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        setButton(session.awaitingButton, session.tempButtonText, url);
        await ctx.reply(`✅ Кнопка ${session.awaitingButton} успешно обновлена!`);
        userSessions.delete(userId);
      } else {
        await ctx.reply('❌ URL должен начинаться с http:// или https://');
      }
      return;
    }
}

async function showPreview(ctx: Context) {
  const content = getContent() as any;
  const buttons = getButtons() as any[];
  const WEBAPP_URL = process.env.WEBAPP_URL || 'https://music-core-admin.vercel.app';

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.url(buttons[0]?.button_text || 'Кнопка 1', buttons[0]?.button_url || 'https://example.com'),
      Markup.button.url(buttons[1]?.button_text || 'Кнопка 2', buttons[1]?.button_url || 'https://example.com')
    ],
    [Markup.button.webApp('app', WEBAPP_URL)]
  ]);

  if (content?.media_file_id) {
    if (content.media_type === 'animation') {
      await ctx.replyWithAnimation(content.media_file_id, {
        caption: content.message_text || 'Сообщение от бота',
        parse_mode: 'Markdown',
        ...keyboard
      });
    } else {
      await ctx.replyWithPhoto(content.media_file_id, {
        caption: content.message_text || 'Сообщение от бота',
        parse_mode: 'Markdown',
        ...keyboard
      });
    }
  } else {
    await ctx.reply(content?.message_text || 'Сообщение от бота', {
      parse_mode: 'Markdown',
      ...keyboard
    });
  }
}

async function showStatus(ctx: Context) {
    const content = getContent() as any;
    const messageCount = getMessageCount();
    const buttons = getButtons() as any[];
    
    let channelInfo = 'Не привязан';
    let discussionInfo = 'Не привязана';
    
    const { getAllChannels } = await import('./database');
    const allChannels = getAllChannels() as any[];
    
    if (allChannels.length > 0) {
      const ch = allChannels[0];
      channelInfo = `${ch.channel_name || 'Неизвестно'} (ID: ${ch.channel_id})`;
      if (ch.discussion_group_id) {
        discussionInfo = `ID: ${ch.discussion_group_id}`;
      }
    }

    const statusText = `
📊 Статус бота

📺 Канал: ${channelInfo}
💬 Группа комментариев: ${discussionInfo}
✅ Статус: Активен
📨 Отправлено сообщений: ${messageCount}
🖼️ Медиа: ${content?.media_file_id ? (content.media_type === 'animation' ? 'GIF' : 'Фото') : 'Не установлено'}
📝 Текст: ${content?.message_text ? 'Установлен' : 'По умолчанию'}
🔘 Кнопка 1: ${buttons[0]?.button_text || 'Не настроена'}
🔘 Кнопка 2: ${buttons[1]?.button_text || 'Не настроена'}
`;

    await ctx.reply(statusText);
  }
