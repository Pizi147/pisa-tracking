/**
 * PHÉP KIỂM S5 PR 2 (L44) — thông báo đẩy: đăng ký chỉ dịch vụ đẩy của trình duyệt (chặn SSRF), một người một tin, chỉ dòng của chính mình, trần 10 trình duyệt,
 * máy chủ chưa có khoá → không làm gì (0 câu). Phần gửi thật (mạng) không kiểm ở đây.
 */
export async function runPrDayTinTests(t: any) {
  const { check, checkAsync, assert, conn, P } = t;
  const day: any = await import('../platform/dayTin.ts');
  const { cauHinhDay } = await import('../moiTruong.ts');
  const { soCauSql, xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nS5 PR 2 · Thông báo đẩy');
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const K = { p256dh: 'BPk' + 'a'.repeat(84), auth: 'abcDEF_-123' };
  const dk = (endpoint: string, keys: any = K) => day.docDangKy({ endpoint, keys });

  check('DAY-1 · docDangKy: chỉ https dịch vụ đẩy (FCM, Mozilla, Windows, Apple); http / IP / localhost / cổng / user:pass / khoá lạ → null', () => {
    for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x',
      'https://web.push.apple.com/QX'])
      assert(dk(ok)?.endpoint === ok, ok);
    for (const sai of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://localhost/x', 'https://fcm.googleapis.com:8443/x', 'https://a:b@fcm.googleapis.com/x',
      'https://fcm.googleapis.com.evil.com/x', 'https://evil.com/fcm.googleapis.com', 'file:///etc/passwd', 'https://' + 'a'.repeat(1000) + '.push.apple.com/'])
      assert(dk(sai) === null, sai);
    assert(dk('https://fcm.googleapis.com/x', { p256dh: 'có dấu', auth: 'x' }) === null && dk('https://fcm.googleapis.com/x', { p256dh: K.p256dh }) === null && day.docDangKy(null) === null, 'khoá lạ');
  });

  check('DAY-2 · gopTheoNguoi: một người một tin ("+n thông báo khác", mở trang đầu); trùng dedupKey tính một', () => {
    const r = day.gopTheoNguoi([{ userId: 1, title: 'A', url: '/a', dedupKey: 'k1' }, { userId: 1, title: 'B', url: '/b', dedupKey: 'k2' }, { userId: 1, title: 'A', url: '/a', dedupKey: 'k1' },
      { userId: 2, title: 'C', url: '/c', dedupKey: 'k3' }]);
    assert(r.length === 2 && r[0].title === 'A' && r[0].body === '+1 thông báo khác' && r[0].url === '/' && r[1].body === '' && r[1].url === '/c', JSON.stringify(r));
  });

  check('DAY-3 · dangKyDay / huyDay: cùng endpoint đổi tài khoản → chuyển người; huỷ chỉ dòng của chính mình; trần 10 trình duyệt / người (cũ nhất ra)', () => thu(() => {
    const a = P.admin.userId, b = P.mbManager.userId, luc = '2026-12-09T00:00:00Z';
    const e = 'https://fcm.googleapis.com/fcm/send/day3';
    day.dangKyDay(a, { endpoint: e, ...K }, luc);
    day.dangKyDay(b, { endpoint: e, ...K }, luc);
    assert(conn.prepare('SELECT user_id u FROM push_dang_ky WHERE endpoint = ?').all(e).map((r: any) => r.u).join() === String(b), 'đổi người');
    assert(day.huyDay(a, e) === 0 && day.huyDay(b, e) === 1, 'huỷ dòng người khác');
    for (let i = 0; i < 12; i++) day.dangKyDay(a, { endpoint: `${e}/${i}`, ...K }, luc);
    const con = conn.prepare('SELECT endpoint FROM push_dang_ky WHERE user_id = ? ORDER BY id').all(a).map((r: any) => r.endpoint);
    assert(con.length === 10 && con[0] === `${e}/2`, JSON.stringify(con));
  }));

  await checkAsync('DAY-4 · chưa cấu hình VAPID (phép kiểm, máy dev): choDay / guiDay không làm gì, 0 câu SQL', async () => {
    assert(!cauHinhDay().bat, 'môi trường kiểm có khoá VAPID');
    const truoc = soCauSql();
    day.choDay([{ userId: 1, title: 'x', url: '/', dedupKey: 'x' }]);
    await day.guiDay([{ userId: 1, title: 'x', url: '/', dedupKey: 'x' }]);
    assert(soCauSql() === truoc, 'có câu SQL');
    assert(cauHinhDay({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', VAPID_SUBJECT: 'mailto:x@y.z' } as any).bat && !cauHinhDay({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', VAPID_SUBJECT: 'x' } as any).bat, 'cauHinhDay');
  });
  /* PR-TB2 (N209 mục 4.4 · 4.5): nhóm tin — `bo` không ghi, `biet` chỉ chuông, `viec` chuông + đẩy; ngày chuyển một lần. */
  const au: any = await import('../platform/audit.ts');
  const mg: any = await import('../migrate/prChuongTinBo.ts');
  check('TB2-1 · notify / notifyLo: nhóm bo không ghi dòng; viec / biet ghi; lô lẫn nhóm chỉ ghi phần không bo', () => thu(() => {
    const u = P.admin.userId, dem = (k: string) => (conn.prepare('SELECT COUNT(*) n FROM notifications WHERE dedup_key LIKE ?').get(k) as any).n;
    au.notify({ nhom: 'bo', userId: u, kind: 'thu', title: 'x', dedupKey: 'tb2-bo' });
    au.notify({ nhom: 'biet', userId: u, kind: 'thu', title: 'x', dedupKey: 'tb2-biet' });
    au.notifyLo([{ nhom: 'bo', userId: u, kind: 'thu', title: 'x', dedupKey: 'tb2-lo-1' }, { nhom: 'viec', userId: u, kind: 'thu', title: 'x', dedupKey: 'tb2-lo-2' },
      { nhom: 'biet', userId: u, kind: 'thu', title: 'x', dedupKey: 'tb2-lo-3' }]);
    assert(dem('tb2-bo') === 0 && dem('tb2-biet') === 1 && dem('tb2-lo-1') === 0 && dem('tb2-lo-%') === 2, 'nhóm bo vẫn ghi / viec, biet mất');
  }));
  check('TB2-2 · tinDayViec: chỉ tin nhóm viec được đẩy', () => {
    const r = au.tinDayViec([{ nhom: 'viec', userId: 1, kind: 'thu', title: 'A', dedupKey: 'a' }, { nhom: 'biet', userId: 1, kind: 'thu', title: 'B', dedupKey: 'b' },
      { nhom: 'bo', userId: 2, kind: 'thu', title: 'C', dedupKey: 'c' }]);
    assert(r.length === 1 && r[0].title === 'A', JSON.stringify(r));
  });
  check('TB2-3 · ngày chuyển: một lần đánh dấu đã đọc mọi tin chưa đọc + khoá demo_config; chạy lại không đụng tin mới', () => thu(() => {
    const u = P.admin.userId;
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_TB2);
    au.notify({ nhom: 'biet', userId: u, kind: 'thu', title: 'cũ', dedupKey: 'tb2-cu' });
    const t: string[] = [];
    mg.migratePrTb2NgayChuyen(conn, t);
    const doc = (k: string) => (conn.prepare('SELECT read_at r FROM notifications WHERE dedup_key = ?').get(k) as any).r;
    assert(doc('tb2-cu') && t.length === 1 && conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(mg.KHOA_TB2), 'lần đầu không đánh dấu');
    au.notify({ nhom: 'biet', userId: u, kind: 'thu', title: 'mới', dedupKey: 'tb2-moi' });
    mg.migratePrTb2NgayChuyen(conn, t);
    assert(doc('tb2-moi') == null && t.length === 1, 'chạy lại đánh dấu cả tin mới');
  }));
}
