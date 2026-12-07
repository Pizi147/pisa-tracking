/**
 * PHÉP KIỂM N142 (chủ SP 06/12 + 07/12, mockup v34 mục 5, 8) — `GET /my-work/da-xong`: Đã hoàn thành 30 ngày (thay "Vừa xong 7 ngày") · tìm tên / mã HV / lớp /
 * tên việc · lọc lớp · số khớp theo nhóm · Xem thêm keyset 20 dòng · Lưu trữ › Công việc (`cu=1`, cũ hơn 30 ngày, Từ – Đến) · người xem như `/my-work?nguoi=`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrV34DaXongTests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn, P, TODAY } = t;
  const domain: any = await import('../../../shared/domain/index.ts');
  const { nhomCuaViec } = await import('../../../shared/domain/tongQuan.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const { createApp } = await import('../app.ts');
  console.log('\nN142 · Đã hoàn thành 30 ngày + Lưu trữ › Công việc (`/my-work/da-xong`)');

  const moc = domain.addDaysIso(TODAY, -vx.DA_XONG_NGAY);
  /* Người có nhiều việc xong nhất trong 30 ngày (seed) — dùng cho các phép kiểm lọc / trang. */
  const theoVai = (Object.entries(P) as [string, any][]).map(([ten, p]) => ({ ten, p, d: vx.daXongCua(p, {}) }));
  const nhieu = theoVai.sort((a, b) => Object.values(b.d.dem as Record<string, number>).reduce((s, n) => s + n, 0)
    - Object.values(a.d.dem as Record<string, number>).reduce((s, n) => s + n, 0))[0];
  const tong = (d: any) => Object.values(d.dem as Record<string, number>).reduce((s, n) => s + n, 0);
  const het = (p: any, o: any = {}) => {
    const out: any[] = [];
    let sau: string | undefined;
    for (let i = 0; i < 200; i++) {
      const d = vx.daXongCua(p, { ...o, sau });
      out.push(...d.ds);
      if (!d.tiep) return out;
      sau = d.tiep;
    }
    throw new Error('Xem thêm không dừng');
  };

  check('N142-1 · 30 ngày: chỉ việc của tôi, ngày xong trong [hôm nay − 30, hôm nay], chứa trọn "Vừa xong 7 ngày"', () => {
    for (const { ten, p } of theoVai) {
      const ds = het(p);
      assert(ds.every((v) => v.ownerId === p.userId && v.xong >= moc && v.xong <= TODAY), `${ten}: ngoài 30 ngày / việc người khác`);
      const k = new Set(ds.map((v) => v.key + v.xong));
      const thieu = (vx.vuaXongCuaToi(p) as any[]).filter((v) => !k.has(v.key + v.xong));
      assert(!thieu.length, `${ten}: thiếu việc 7 ngày ${thieu.map((v) => v.key).join(', ')}`);
    }
    assert(tong(nhieu.d) > 0, 'seed: không vai nào có việc xong trong 30 ngày');
    console.log(`    ${nhieu.ten}: ${tong(nhieu.d)} việc · ${JSON.stringify(nhieu.d.dem)}`);
  });

  check(`N142-2 · Xem thêm keyset ${vx.DA_XONG_LUOT} / lượt: đủ, không trùng, mới → cũ; dem = số khớp theo nhóm; nhom chỉ cắt danh sách`, () => {
    const ds = het(nhieu.p);
    assert(ds.length === tong(nhieu.d), `gom các lượt ${ds.length} ≠ tổng đếm ${tong(nhieu.d)}`);
    assert(new Set(ds.map((v) => `${v.xong}|${v.key}`)).size === ds.length, 'trùng dòng giữa các lượt');
    assert(ds.every((v, i) => !i || `${ds[i - 1].xong}|${ds[i - 1].key}` > `${v.xong}|${v.key}`), 'chưa xếp mới trước');
    assert(nhieu.d.ds.length === Math.min(vx.DA_XONG_LUOT, ds.length), 'lượt đầu sai cỡ');
    for (const [n, so] of Object.entries(nhieu.d.dem as Record<string, number>)) {
      const d = het(nhieu.p, { nhom: n });
      assert(d.length === so && d.every((v) => nhomCuaViec(v) === n), `nhóm ${n}: ${d.length} ≠ ${so}`);
      assert(JSON.stringify(vx.daXongCua(nhieu.p, { nhom: n }).dem) === JSON.stringify(nhieu.d.dem), 'dem đổi theo nhom');
    }
  });

  check('N142-3 · Tìm (không dấu, tên HV · mã HV · lớp · tên việc) + lọc lớp; không khớp → rỗng', () => {
    const ds = het(nhieu.p);
    const mau = ds.find((v) => v.studentId && v.studentName && v.classId);
    assert(mau, 'seed: không có việc có HV + lớp');
    const ho = String(mau.studentName).split(' ').pop()!;
    const khongDau = ho.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase();
    const q = het(nhieu.p, { q: khongDau });
    const tat = new Set(ds.map((v) => v.key + v.xong));
    assert(q.some((v) => v.key === mau.key) && q.length <= ds.length && q.every((v) => tat.has(v.key + v.xong)), 'tìm tên không dấu');
    const ma = (conn.prepare('SELECT student_code AS m FROM students WHERE id = ?').get(mau.studentId) as any).m as string;
    assert(het(nhieu.p, { q: ma }).every((v) => v.studentId === mau.studentId || String(v.tieuDe + v.classCode).toLowerCase().includes(ma.toLowerCase())) && het(nhieu.p, { q: ma }).some((v) => v.key === mau.key), 'tìm mã HV');
    const lop = het(nhieu.p, { lop: mau.classId });
    assert(lop.length && lop.every((v) => v.classId === mau.classId), 'lọc lớp');
    const d = vx.daXongCua(nhieu.p, { q: 'khong-co-viec-nao-zzz' });
    assert(!d.ds.length && !tong(d) && d.tiep === null, 'không khớp phải rỗng');
  });

  check('N142-4 · Lưu trữ (`cu`): chỉ việc xong TRƯỚC mốc 30 ngày, Từ – Đến kẹp trong đó; ngày sai / Từ > Đến → 400', () => {
    for (const { ten, p } of theoVai.slice(0, 6)) {
      const d = vx.daXongCua(p, { cu: true });
      assert(d.den < moc && het(p, { cu: true }).every((v) => v.xong < moc), `${ten}: Lưu trữ lẫn việc 30 ngày`);
    }
    const tu = domain.addDaysIso(TODAY, -60); const den = domain.addDaysIso(TODAY, -40);
    const k = vx.daXongCua(nhieu.p, { cu: true, tu, den });
    assert(k.tu === tu && k.den === den && het(nhieu.p, { cu: true, tu, den }).every((v) => v.xong >= tu && v.xong <= den), 'Từ – Đến');
    assert(vx.daXongCua(nhieu.p, { cu: true, den: TODAY }).den < moc, 'Đến không vượt mốc 30 ngày');
    const loi = (o: any) => { try { vx.daXongCua(nhieu.p, o); return 0; } catch (e: any) { return e.status; } };
    assert(loi({ cu: true, tu: '07/12/2026' }) === 400 && loi({ cu: true, tu: den, den: tu }) === 400, 'ngày sai phải 400');
  });

  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const goi = async (url: string, cookie: string) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie } });
    let json: any = null;
    try { json = await res.json(); } catch { /* không thân */ }
    return { status: res.status, json };
  };
  const vao = async (userId: number) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }),
    });
    return (res.headers.get('set-cookie') ?? '').split(';')[0];
  };
  try {
    await checkAsync('N142-5 · HTTP: của tôi 200 (= hàm) · `nguoi` theo quyền `/my-work?nguoi=` (GV xem GV khác 403) · ngày sai 400', async () => {
      const cTa = await vao(nhieu.p.userId);
      const r = await goi('/my-work/da-xong', cTa);
      assert(r.status === 200 && JSON.stringify(r.json.dem) === JSON.stringify(nhieu.d.dem), `${r.status} ${JSON.stringify(r.json).slice(0, 200)}`);
      const cGv = await vao(P.lrTeacher.userId);
      const khac = (Object.values(P) as any[]).find((p) => p.userId !== P.lrTeacher.userId)!;
      assert((await goi(`/my-work/da-xong?nguoi=${khac.userId}`, cGv)).status === 403, 'GV xem người khác phải 403');
      assert((await goi('/my-work/da-xong?cu=1&tu=abc', cTa)).status === 400, 'ngày sai phải 400');
      const cQt = await vao(P.admin.userId);
      const q = await goi(`/my-work/da-xong?nguoi=${nhieu.p.userId}`, cQt);
      assert(q.status === 200 && JSON.stringify(q.json.dem) === JSON.stringify(nhieu.d.dem), `QT xem ${nhieu.ten}: ${q.status} ${q.json?.error}`);
    });
  } finally {
    may.close();
  }
}
