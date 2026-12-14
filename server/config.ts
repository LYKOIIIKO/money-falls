export const DEFAULT_PORT = 3_000;
export const DEFAULT_DATABASE_PATH = '.data/money-falls.sqlite';

export function getServerConfig(): { port: number; databasePath: string } {
  return {
    port: Number(process.env.PORT ?? DEFAULT_PORT),
    databasePath: process.env.MONEY_FALLS_DB ?? DEFAULT_DATABASE_PATH,
  };
}
