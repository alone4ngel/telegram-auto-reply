
import { initDatabase, getAllChannels } from './bot/database';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await initDatabase();
  const channels = getAllChannels();
  console.log('CHANNELS_DUMP:', JSON.stringify(channels, null, 2));
}

run().catch(console.error);
