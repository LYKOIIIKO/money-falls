import { createGuestRecordApp } from './app';
import { resolve } from 'node:path';
import { getServerConfig } from './config';

const config = getServerConfig();
const app = createGuestRecordApp({ databasePath: config.databasePath, staticRoot: resolve('dist') });

await app.listen({ host: '127.0.0.1', port: config.port });
console.log(`Money Falls server: http://127.0.0.1:${config.port}`);
