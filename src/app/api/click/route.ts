import { NextRequest, NextResponse } from 'next/server';
import { recordButtonClick } from '@/lib/db';

export async function GET(req: NextRequest) {
  console.log('🔵 Click API called');
  const { searchParams } = new URL(req.url);
  const buttonId = searchParams.get('id');
  const targetUrl = searchParams.get('url');

  console.log(`🔵 Params: buttonId=${buttonId}, targetUrl=${targetUrl}`);

  if (!buttonId || !targetUrl) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
  }

  try {
    console.log(`🔵 Recording click for button ${buttonId}...`);
    await recordButtonClick(parseInt(buttonId));
    console.log(`✅ Click recorded successfully for button ${buttonId}`);
  } catch (error) {
    console.error('❌ Error recording button click:', error);
  }

  return NextResponse.redirect(targetUrl, { status: 302 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { buttonId } = body;

    if (!buttonId) {
      return NextResponse.json({ error: 'Missing buttonId' }, { status: 400 });
    }

    await recordButtonClick(parseInt(buttonId));
    console.log(`✅ Recorded click for button ${buttonId} (POST)`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error recording button click:', error);
    return NextResponse.json({ error: 'Failed to record click' }, { status: 500 });
  }
}
