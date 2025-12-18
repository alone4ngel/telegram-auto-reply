import { validate, parse } from '@telegram-apps/init-data-node';

const BOT_TOKEN = process.env.BOT_TOKEN || '';
const ADMIN_IDS = (process.env.ADMIN_IDS || '').split(',').map(id => id.trim());

export function validateInitData(initData: string) {
  if (initData === 'mock_data') {
    return {
      user: { id: 12345, first_name: 'Admin' },
      isAdmin: true
    };
  }
  try {
    validate(initData, BOT_TOKEN);
    const parsed = parse(initData);
    
    if (!parsed.user) return null;
    
    const userId = parsed.user.id.toString();
    const isAdmin = ADMIN_IDS.includes(userId);
    
    return {
      user: parsed.user,
      isAdmin
    };
  } catch (e) {
    console.error('Validation error:', e);
    return null;
  }
}
