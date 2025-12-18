
import { initDatabase, getAllChannels } from './bot/database';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await initDatabase();
  const channels = getAllChannels();
  console.log('TOTAL_CHANNELS:', channels.length);
  channels.forEach((c, i) => {
    console.log(`CHANNEL_${i}: group=${c.group_id} channel=${c.channel_id} name=${c.channel_name}`);
  });
}

run().catch(console.error);
