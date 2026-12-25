/**
 * PHÉP KIỂM CP-HO-SO-HV (PTA 30/11, đề xuất #6 của do-compute.md): hồ sơ HV `/students/:id` dùng lại bản vừa xem 60 s cho cùng em;
 * MỌI lần ghi (POST / PUT / PATCH / DELETE) sau lúc bản bắt đầu tải → bản bị coi cũ, lần sau gọi lại máy chủ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCpHoSoHvTests(t: YThucTestKit) {
  const { checkAsync, assert } = t;
  const api = await import('../../../web/src/lib/api.ts');
  const ua = await import('../../../web/src/lib/useApi.ts');
  console.log('\nCP-HO-SO-HV · hồ sơ HV dùng lại 60 s, ghi thì tải lại');

  const goc = globalThis.fetch;
  let cho: { url: string; method: string; tra: (body: unknown) => void }[] = [];
  globalThis.fetch = ((url: string, init?: RequestInit) => new Promise((res) => {
    cho.push({ url, method: init?.method ?? 'GET', tra: (body) => res({ ok: true, status: 200, text: async () => JSON.stringify(body) } as Response) });
  })) as typeof fetch;
  const tra = (p: string, body: unknown, method = 'GET') => {
    const i = cho.findIndex((c) => c.url === `/api${p}` && c.method === method);
    assert(i >= 0, `không có lời gọi đang chờ ${method} ${p}`);
    cho.splice(i, 1)[0].tra(body);
  };
  const soGoi = (p: string) => cho.filter((c) => c.url === `/api${p}` && c.method === 'GET').length;
  const batDau = () => { api.invalidateAll(); cho = []; };
  const gocNow = Date.now;
  const veSau = (ms: number) => { Date.now = () => gocNow() + ms; };
  const nap = async (p: string) => { const x = ua.taiVaNho(p); tra(p, { p }); await x; };

  try {
    await checkAsync('HO-SO-HV-1 · /students/:id (cả ?cycleId=) còn dùng lại sau 30 s, hết sau 60 s; đường con khác (lich-su-sua) vẫn 10 s', async () => {
      batDau();
      try {
        for (const p of ['/students/5', '/students/5?cycleId=9', '/students/5/y-thuc', '/students/5/lich-su-sua']) await nap(p);
        veSau(30_000);
        ua.taiTruoc('/students/5'); ua.taiTruoc('/students/5?cycleId=9'); ua.taiTruoc('/students/5/y-thuc'); ua.taiTruoc('/students/5/lich-su-sua');
        assert(soGoi('/students/5') === 0 && soGoi('/students/5?cycleId=9') === 0 && soGoi('/students/5/y-thuc') === 0, 'hồ sơ (+ y-thuc) còn mới 30 s phải dùng lại');
        assert(soGoi('/students/5/lich-su-sua') === 1, 'đường con khác quá 10 s phải gọi lại');
        tra('/students/5/lich-su-sua', {});
        veSau(61_000);
        ua.taiTruoc('/students/5');
        assert(soGoi('/students/5') === 1, 'quá 60 s phải gọi lại');
        tra('/students/5', {});
      } finally { Date.now = gocNow; }
    });

    await checkAsync('HO-SO-HV-2 · có ghi (PATCH bất kỳ) SAU lúc bản bắt đầu tải → lần sau gọi lại; ghi TRƯỚC lúc bản bắt đầu thì vẫn dùng lại', async () => {
      batDau();
      try {
        const ghi = api.api.patch('/students/7', { note: 'x' });
        tra('/students/7', {}, 'PATCH');
        await ghi;
        veSau(5);   // bản tải SAU lần ghi
        await nap('/students/5');
        veSau(1000);
        ua.taiTruoc('/students/5');
        assert(soGoi('/students/5') === 0, 'ghi xong rồi mới tải: bản mới, được dùng lại');
        const ghi2 = api.api.post('/cases', {});
        tra('/cases', {}, 'POST');
        await ghi2;
        ua.taiTruoc('/students/5');
        assert(soGoi('/students/5') === 1, 'có ghi sau bản tải: phải gọi lại');
        tra('/students/5', {});
      } finally {
        Date.now = gocNow;
        /* Ghi giả theo giờ thật: `luGhi` của api.ts không để lại mốc tương lai cho tệp chạy sau (prDot28c treo ở KEM-4). */
        const veGioThat = api.api.patch('/students/7', {});
        tra('/students/7', {}, 'PATCH');
        await veGioThat;
      }
    });
  } finally { globalThis.fetch = goc; Date.now = gocNow; }
}
