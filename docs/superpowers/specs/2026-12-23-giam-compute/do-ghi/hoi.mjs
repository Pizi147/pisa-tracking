import { spawn } from 'node:child_process'; import path from 'node:path'; import D from 'libsql';
const gia = spawn(process.execPath, [path.resolve('node_modules/.do19/311f1fcff/dist-server/server/src/tests/hranaGiaDem.js'), path.resolve(process.argv[2]), '4'], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
const url = await new Promise((ok) => gia.stdout.on('data', (d) => { const m = /CONG (\d+)/.exec(d); if (m) ok(`http://127.0.0.1:${m[1]}`); }));
const c = new D(url, { authToken: 'gia' }); const dem = async () => { const d = await (await fetch(url + '/dem')).json(); return `${d.luot} lượt`; };
c.exec('BEGIN'); await dem(); let n = 0; const t = performance.now(); for (let i = 0; i < 1000; i++) if (c.inTransaction) n++;
const ms = performance.now() - t; console.log('hỏi inTransaction 1000 lần trong giao dịch:', n, 'đúng ·', await dem(), '·', ms.toFixed(2), 'ms');
c.exec('ROLLBACK'); gia.kill(); process.exit(0);
