import fs from 'node:fs';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDb } from './db/connection.js';
import { seed } from './db/seed.js';

dotenv.config({ quiet: true }); // reads server/.env if it exists
const config = loadConfig();

const isNewDb = !fs.existsSync(config.dbPath);
const db = openDb(config.dbPath);
if (isNewDb) {
  seed(db);
  console.log('Database created and seeded');
}

const app = createApp({ db, sessionSecret: config.sessionSecret });

app.listen(config.port, (error) => {
  if (error) {
    console.error(`Could not start on port ${config.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Server running on http://localhost:${config.port}`);
});
