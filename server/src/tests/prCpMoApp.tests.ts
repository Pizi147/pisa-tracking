/**
 * PHÉP KIỂM CP-MO-APP (PTA 30/11, giảm compute — đề xuất #10 của do-compute.md): mở app gọn.
 * `/demo/session` MỘT lời gọi dù `reload` chạy hai lần liền (StrictMode / sự kiện online) · `/yeu-cau/dem` dùng lại bản 5 phút (như `/my-work`),
 * ghi liên quan thì tải lại · khung App không tải trước Tổng quan lần nữa chỉ vì đối tượng `session` đổi (cùng URL).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');

export async function runPrCpMoAppTests(t: YThucTestKit) {
  const { check, checkAsync, assert } = t;
  const api = await import('../../../web/src/lib/api.ts');
  const ua = await import('../../../web/src/lib/useApi.ts');
  console.log('\nCP-MO-APP · mở app gọn (phiên 1 lời gọi, Chờ duyệt 5 phút, Tổng quan không tải lặp)');

  const goc = globalThis.fetch;
  let cho: { url: string; tra: (body: unknown) => void }[] = [];
  globalThis.fetch = ((url: string) => new Promise((res) => {
    cho.push({ url, tra: (body) => res({ ok: true, status: 200, text: async () => JSON.stringify(body) } as Response) });
  })) as typeof fetch;
  const tra = (p: string, body: unknown) => {
    const i = cho.findIndex((c) => c.url === `/api${p}`);
    assert(i >= 0, `không có lời gọi đang chờ ${p}`);
    cho.splice(i, 1)[0].tra(body);
  };
  const soGoi = (p: string) => cho.filter((c) => c.url === `/api${p}`).length;
  const batDau = () => { api.invalidateAll(); cho = []; };
  const gocNow = Date.now;
  const veSau = (ms: number) => { Date.now = () => gocNow() + ms; };

  try {
    await checkAsync('MO-APP-1 · hai lần tải phiên cùng lúc (`getChung`) → MỘT lời gọi /demo/session, cả hai nhận cùng bản', async () => {
      batDau();
      const a = ua.getChung<{ v: number }>('/demo/session');
      const b = ua.getChung<{ v: number }>('/demo/session');
      assert(soGoi('/demo/session') === 1, `gọi ${soGoi('/demo/session')} lần`);
      tra('/demo/session', { v: 1 });
      assert((await a).v === 1 && (await b).v === 1, 'hai bên phải nhận cùng bản');
      ua.getChung('/demo/session').catch(() => {});   // xong rồi thì lần sau gọi mới (không phải cache)
      assert(soGoi('/demo/session') === 1, 'sau khi xong, lần tải sau phải gọi máy chủ');
      tra('/demo/session', { v: 2 });
    });

    await checkAsync('MO-APP-2 · /yeu-cau/dem: bản 60 s trước còn dùng (0 lời gọi), kể cả ?branchId; đường khác vẫn quá 10 s thì gọi lại', async () => {
      batDau();
      try {
        for (const p of ['/yeu-cau/dem', '/yeu-cau/dem?branchId=2', '/cache/mo-app']) {
          const x = ua.taiVaNho(p);
          tra(p, { cho: 1 });
          await x;
        }
        veSau(60_000);
        ua.taiTruoc('/yeu-cau/dem');
        ua.taiTruoc('/yeu-cau/dem?branchId=2');
        ua.taiTruoc('/cache/mo-app');
        assert(soGoi('/yeu-cau/dem') === 0 && soGoi('/yeu-cau/dem?branchId=2') === 0, 'đếm Chờ duyệt dưới 5 phút phải dùng lại');
        assert(soGoi('/cache/mo-app') === 1, 'đường thường quá 10 s phải gọi lại');
        tra('/cache/mo-app', {});
        veSau(5 * 60_000 + 1000);
        ua.taiTruoc('/yeu-cau/dem');
        assert(soGoi('/yeu-cau/dem') === 1, 'quá 5 phút phải gọi lại');
        tra('/yeu-cau/dem', {});
      } finally { Date.now = gocNow; }
    });

    await checkAsync('MO-APP-3 · ghi liên quan (invalidate /yeu-cau) → lần sau gọi lại ngay, không đợi 5 phút', async () => {
      batDau();
      const x = ua.taiVaNho('/yeu-cau/dem');
      tra('/yeu-cau/dem', { cho: 3 });
      await x;
      api.invalidate('/yeu-cau');
      ua.taiTruoc('/yeu-cau/dem');
      assert(soGoi('/yeu-cau/dem') === 1, 'sau ghi phải tải lại');
      tra('/yeu-cau/dem', { cho: 2 });
    });

    await checkAsync('KHOI-LANH · 6 GET cùng lúc → 4 gọi ngay, 2 chờ lượt; một GET xong thì GET kế đi; POST không xếp hàng', async () => {
      batDau();
      await new Promise((r) => setTimeout(r, 0));   // lời gọi của phép kiểm trước còn đang xong dở → trả lượt trước khi đếm lại
      api.datTranGet(4);
      try {
        const gets = [1, 2, 3, 4, 5, 6].map((i) => api.api.get(`/lanh/${i}`));
        assert(cho.length === 4, `phải gọi ngay 4, thấy ${cho.length}`);
        const p = api.api.post('/lanh/ghi', {});
        assert(soGoi('/lanh/ghi') === 1, 'POST phải gửi ngay, không chờ GET');
        tra('/lanh/1', {});
        await gets[0];
        await new Promise((r) => setTimeout(r, 0));
        assert(soGoi('/lanh/5') === 1 && soGoi('/lanh/6') === 0, `GET thứ 5 phải đi khi GET 1 xong, GET 6 còn chờ: ${cho.map((c) => c.url).join(' ')}`);
        for (const i of [2, 3, 4, 5]) tra(`/lanh/${i}`, {});
        await Promise.all(gets.slice(1, 5));
        await new Promise((r) => setTimeout(r, 0));
        tra('/lanh/6', {}); tra('/lanh/ghi', {});
        await Promise.all([gets[5], p]);
      } finally { api.datTranGet(Infinity); }
    });
  } finally { globalThis.fetch = goc; Date.now = gocNow; }

  check('MO-APP-4 · nối đúng chỗ: phiên tải qua getChung; khung App tải trước Tổng quan theo CHUỖI URL (không theo đối tượng session)', () => {
    assert(/getChung<Session>\(phienRef\.current\?\.authenticated \? '\/demo\/session' : DUONG_PHIEN_KEM\)/.test(doc('web/src/lib/session.tsx')), 'reload phải dùng getChung');
    const app = doc('web/src/App.tsx');
    assert(/\[location\.pathname, gocTq, duongViec\]/.test(app), 'deps của taiTruocKem phải là [pathname, gocTq, duongViec]');
  });
}
