// proxy ghi rows_read / thời gian từng câu; GET /dem trả và đặt lại
import http from 'node:http';
const dich = Number(process.argv[2]); const tre = Number(process.argv[3] ?? 0);
let ds = []; let luot = 0;
const agent = new http.Agent({ keepAlive: true });
http.createServer((q, r) => {
  const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => {
    if (q.url === '/dem') { r.end(JSON.stringify({ luot, ds })); ds = []; luot = 0; return; }
    const than = Buffer.concat(b); luot++;
    const t0 = performance.now();
    const h = { ...q.headers }; delete h['accept-encoding'];
    const p = http.request({ port: dich, host: '127.0.0.1', method: q.method, path: q.url, headers: h, agent }, (x) => {
      const o = []; x.on('data', (d) => o.push(d)); x.on('end', () => {
        const ra = Buffer.concat(o);
        const xong = () => { r.writeHead(x.statusCode, x.headers); r.end(ra); };
        try {
          if (q.url.endsWith('/pipeline')) {
            const rq = JSON.parse(than).requests, rs = JSON.parse(ra).results;
            rq.forEach((c, i) => {
              const k = rs[i]?.response?.result;
              if (c.type === 'execute' && k) ds.push({ sql: c.stmt.sql, args: c.stmt.args, doc: k.rows_read, tra: k.rows.length, ms: k.query_duration_ms, luot });
              else if (c.type === 'execute') ds.push({ sql: c.stmt.sql, loi: JSON.stringify(rs[i]).slice(0, 300) });
              else if (c.type === 'batch' && k) c.batch.steps.forEach((s, j) => { const w = k.step_results[j]; if (w) ds.push({ sql: s.stmt.sql, doc: w.rows_read, tra: w.rows.length, ms: w.query_duration_ms, luot }); });
            });
          } else if (q.url.endsWith('/cursor')) ds.push({ sql: 'CURSOR ' + (JSON.parse(than).batch?.steps ?? []).map((s) => s.stmt.sql).join(' ;; '), doc: 0, tra: 0, ms: 0, luot });
        } catch (e) { ds.push({ sql: 'PROXY ' + e.message, doc: 0, tra: 0, ms: 0 }); }
        tre ? setTimeout(xong, Math.max(0, tre - (performance.now() - t0) * 0)) : xong();
      });
    });
    p.on('error', (e) => { r.statusCode = 502; r.end(String(e)); });
    p.end(than);
  });
}).listen(0, '127.0.0.1', function () { console.log('CONG ' + this.address().port); });
process.on('disconnect', () => process.exit(0));
