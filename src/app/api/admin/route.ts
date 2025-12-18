import { NextRequest, NextResponse } from 'next/server';
import { validateInitData } from '@/lib/auth';
import * as db from '@/lib/db';

export async function POST(req: NextRequest) {
  const initData = req.headers.get('x-telegram-init-data');
  if (!initData) {
    return NextResponse.json({ error: 'No init data' }, { status: 401 });
  }

  const auth = validateInitData(initData);
  if (!auth || !auth.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action, data } = body;

    switch (action) {
case 'get_all':
          const channels = await db.getAllChannels();
          const replies = await db.getAutoReplies();
          const content = await db.getContent();
          const buttons = await db.getButtons();
          const stats = await db.getStats();
          const buttonClickStats = await db.getButtonClickStats();
          return NextResponse.json({ channels, replies, content, buttons, stats, buttonClickStats });

      case 'update_reply':
        await db.updateAutoReply(data.groupId, data.replyText);
        return NextResponse.json({ success: true });

      case 'update_content':
        await db.updateContent(data.text);
        return NextResponse.json({ success: true });

        case 'update_button':
          await db.updateButton(data.id, data.text, data.url);
          return NextResponse.json({ success: true });

        case 'update_media':
          await db.updateMedia(data.fileId, data.type);
          return NextResponse.json({ success: true });

        case 'remove_channel':
          await db.removeChannel(data.groupId);
          return NextResponse.json({ success: true });

        case 'update_discussion':
          await db.updateDiscussionGroup(data.channelId, data.discussionGroupId);
          return NextResponse.json({ success: true });

        case 'add_channel':
          await db.addChannel(data.groupId, data.channelId, data.channelName);
          return NextResponse.json({ success: true });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
