import dotenv from 'dotenv';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

dotenv.config({ quiet: true }); // reads server/.env if it exists
const config = loadConfig();

const app = createApp({ sessionSecret: config.sessionSecret });

app.listen(config.port, (error) => {
  if (error) {
    console.error(`Could not start on port ${config.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Server running on http://localhost:${config.port}`);
});
