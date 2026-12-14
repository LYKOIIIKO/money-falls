import { createGuestRecordApp } from './app';
import { resolve } from 'node:path';

const port = Number(process.env.PORT ?? 3000);
const app = createGuestRecordApp({ staticRoot: resolve('dist') });

await app.listen({ host: '127.0.0.1', port });
console.log(`Money Falls server: http://127.0.0.1:${port}`);
