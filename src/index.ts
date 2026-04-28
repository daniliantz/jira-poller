import { loadConfig } from './config.js';
import { runPoller } from './poller.js';

runPoller({
  config: loadConfig(),
  runOnce: process.argv.includes('--once')
}).catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
});
