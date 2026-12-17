import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedIfEmpty } from './seedData.js';

async function main() {
  await connectDB();
  await seedIfEmpty();
  await disconnectDB();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
