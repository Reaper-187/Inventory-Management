import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.test'), override: true });

if (!process.env.DATABASE_URL?.includes('test')) {
  throw new Error('e2e-Tests dürfen nur gegen eine Test-Datenbank laufen');
}
