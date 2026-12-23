// PISA_TAM=<thư mục tạm có kk.sqlite> node chay.mjs — API 4310 + web 5310 trên bản chép; bỏ mọi biến nối ra ngoài. Tắt bằng TaskStop.
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const cwd = fileURLToPath(new URL('../../../../../', import.meta.url)), db = `${process.env.PISA_TAM ?? ''}/kk.sqlite`;
if (!process.env.PISA_TAM) throw new Error('thiếu PISA_TAM');
const env = { ...process.env, PISA_DB: db, VAO_NHANH: '1', PORT: '4310', WEB_PORT: '5310' };
for (const k of Object.keys(env)) if (/^(TURSO|LIBSQL|VERCEL)/i.test(k)) delete env[k];
const web = () => spawn(process.execPath, ['D:/Github/Pisa-tracking/node_modules/vite/bin/vite.js', '--port', '5310', '--strictPort'], { cwd, env, stdio: 'inherit' });
const con = [spawn(process.execPath, ['dist-server/server/src/index.js'], { cwd, env, stdio: 'inherit' }), web()];
const tat = (c) => { con.forEach((x) => x.kill()); process.exit(c ?? 0); };
con[0].on('exit', tat); const canh = () => con[1].on('exit', () => { con[1] = web(); canh(); }); canh();
process.on('SIGTERM', () => tat()); process.on('SIGINT', () => tat());
