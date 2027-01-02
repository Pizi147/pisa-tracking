/**
 * PHÉP KIỂM HD-a (Hướng dẫn trên web, đặc tả docs/superpowers/specs/2026-10-15-ov13-sua-loi-tinh-nang-design.md mục 4):
 *   HD-NAV  mỗi đường trong thanh điều hướng (khu vực + tab Test + tab Công việc + Hồ sơ cá nhân + Hướng dẫn) của vai có hướng dẫn đều có mục
 *           "Theo màn" — thêm màn / tab mà quên viết mục → đỏ.
 *   HD-VIEC mỗi vai đúng 5 việc hằng tuần (chủ SP 15/10).
 *   HD-CHI  mỗi "Chỉ cho tôi" trỏ `data-hd` có thật trong mã web (quét nguồn) và mở trang có mục — đổi / xoá phần tử → đỏ;
 *           không trỏ phần tử màn đó không dựng cho vai (bảng CHI_VAI).
 *   HD3-6   HD-DU (mỗi loại dòng việc / PANEL_HD có thẻ; danh sách chờ chỉ ngắn lại) · HD-NHAN theo tệp · HD-CAM (nhãn đã bỏ) · HD-HAN (hạn = mã chèn)
 *           · HD-DAI (≤ 1 câu / dòng, Làm ≤ 3 bước, ≤ 90 chữ / thẻ).
 *   HD-NHO  phiên bản Hướng dẫn đã xem nhớ theo tài khoản (chấm trên "?", HD3-1 "Có gì mới"): PATCH /me/profile { daXemHuongDan: n } → /demo/session; giá trị lạ → 400;
 *           migrate prHd chạy lặp được.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

export async function runPrHdTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY } = t;
  const hd: any = await import('../../../shared/huongDan/index.ts');
  const dh: any = await import('../../../shared/domain/dieuHuong.ts');
  const { navOf } = await import('../platform/nav.ts');
  const { migratePrHd } = await import('../migrate/prHd.ts');
  const { createApp } = await import('../app.ts');
  console.log('\nHD-a · Hướng dẫn trên web · mục theo màn · Chỉ cho tôi · nhớ đã mở (chấm "?")');

  /* Vai có hướng dẫn → tài khoản mẫu để dựng thanh điều hướng thật (`navOf`). Thêm vai thì thêm tài khoản ở đây. */
  const { loadPrincipal } = await import('../permissions.ts');
  const theoVai = (vai: string) => loadPrincipal((conn.prepare(
    'SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? ORDER BY ur.user_id LIMIT 1').get(vai) as any).id);
  const MAU: Record<string, any[]> = {
    gv: [P.coreTeacher, P.subjectTeacher], ql: [P.mbManager], qt: [P.admin],
    tvv: [theoVai('consultant')], cx: [theoVai('cx')], admin: [theoVai('office_admin')], bpxl: [theoVai('scheduler')],
  };
  /* HD-b: thêm Phân tích (tab Tổng quan) và Quản trị (menu Tài khoản) khi vai có. */
  const duongNav = (nav: any): string[] => [
    ...(nav.analysis ? ['/phan-tich'] : []), ...(nav.admin || nav.bangQuyDoi ? ['/quan-tri'] : []),   // HD-V2b: QL vào /quan-tri bằng menu Tài khoản › Đã xoá (App.tsx: admin || bangQuyDoi)
    ...dh.khuVucHienThi(nav).map((k: any) => k.to),
    ...dh.tabTestHienThi(nav).map((k: string) => dh.DUONG_TAB_TEST[k]),
    ...dh.tabCongViecHienThi(nav).map((k: string) => dh.DUONG_TAB_CONG_VIEC[k]),
    '/ho-so-ca-nhan', '/huong-dan',
  ];

  check('HD-NAV · mỗi vai có hướng dẫn đều có tài khoản mẫu; mỗi đường trên thanh điều hướng của vai đó có mục Theo màn', () => {
    const loi: string[] = [];
    assert(Object.keys(hd.HUONG_DAN).length === 7, `đủ 7 vai (BPXL-1: BPXL; N472 bỏ Head tutor) (${Object.keys(hd.HUONG_DAN).join(', ')})`);
    for (const vai of Object.keys(hd.HUONG_DAN)) {
      if (!MAU[vai]) { loi.push(`vai ${vai} chưa có tài khoản mẫu trong phép kiểm`); continue; }
      for (const p of MAU[vai]) {
        for (const d of duongNav(navOf(p))) if (!hd.manCuaDuong(hd.HUONG_DAN[vai], d)) loi.push(`${vai}: ${d} chưa có mục`);
      }
    }
    assert(loi.length === 0, [...new Set(loi)].join(' · '));
  });

  check('HD-NAV · màn khớp theo đường dài nhất: /test/diem-lop ≠ /test/lich, /hoc-vien/lop/3 ≠ /hoc-vien, /nhap-diem/3 có mục, "/" chỉ Tổng quan', () => {
    const gv = hd.HUONG_DAN.gv;
    const id = (d: string) => hd.manCuaDuong(gv, d)?.id ?? null;
    assert(id('/test/diem-lop') !== id('/test/lich'), 'Điểm theo lớp phải có mục riêng');
    assert(id('/hoc-vien/lop/3') !== id('/hoc-vien'), 'hồ sơ lớp phải có mục riêng');
    assert(id('/hoc-vien/3') !== id('/hoc-vien'), 'hồ sơ HV phải có mục riêng');
    assert(!!id('/nhap-diem/3'), 'nhập điểm');
    assert(id('/') !== null && id('/quan-tri') === null, `"/" không được khớp mọi đường (${id('/quan-tri')})`);
  });

  check('HD-VIEC · mỗi vai đúng 5 việc hằng tuần, mỗi việc 2–4 bước; mỗi vai đủ 4 phần', () => {
    for (const [vai, h] of Object.entries(hd.HUONG_DAN).filter(([, x]: any) => !x.lam) as [string, any][]) {
      assert(h.viec.length === 5, `${vai}: ${h.viec.length} việc`);
      for (const m of h.viec) assert(m.buoc.length >= 2, `${vai} ${m.id}: việc hằng tuần cần 2–4 bước (${m.buoc.length})`);
      for (const m of [...h.viec, ...h.man.flatMap((x: any) => x.muc), ...h.luat]) assert(m.buoc.length >= 1 && m.buoc.length <= 4, `${vai} ${m.id}: ${m.buoc.length} bước`);
      assert(h.man.length > 0 && h.luat.length > 0 && h.tu.length > 0, `${vai}: thiếu phần`);
      const ids = hd.moiMuc(h).map((m: any) => m.id);
      assert(new Set(ids).size === ids.length, `${vai}: id mục trùng (do-khung tìm theo id)`);
    }
  });

  check('HD-CHI · mỗi "Chỉ cho tôi" trỏ data-hd có thật trong web/src; trang mở (nếu có) thuộc màn có mục', () => {
    const co = new Set<string>();
    const KHU = dh.KHU_VUC.map((k: any) => k.key) as string[];
    const quet = (thuMuc: string) => {
      for (const f of fs.readdirSync(thuMuc, { withFileTypes: true })) {
        const p = path.join(thuMuc, f.name);
        if (f.isDirectory()) { quet(p); continue; }
        if (!/\.tsx?$/.test(f.name)) continue;
        const src = fs.readFileSync(p, 'utf8');
        /* `data-hd="x"` hoặc biểu thức có chuỗi (`data-hd={k === 'k2' ? 'x' : undefined}`). */
        for (const m of src.matchAll(/data-hd="([\w-]+)"/g)) co.add(m[1]);
        for (const m of src.matchAll(/data-hd=\{([^}`]*)\}/g)) for (const c of m[1].matchAll(/'([\w-]+)'/g)) co.add(c[1]);
        /* Thanh điều hướng: một thuộc tính cho cả 4 khu vực (`nav-${muc.key}`). */
        for (const m of src.matchAll(/data-hd=\{`([\w-]*)\$\{muc\.key\}`\}/g)) for (const k of KHU) co.add(m[1] + k);
      }
    };
    quet(path.join(ROOT, 'web/src'));
    /* (đường, data-hd, vai thấy): "Lớp tôi dạy" ở Công việc chỉ GV (`laGv`, HoTroHocVienTab); Tổng quan QT mặc định Tất cả chi nhánh (bảng Theo chi nhánh). */
    const CHI_VAI: [string, string, string[]][] = [['/cong-viec', 'tq-lop-toi-day', ['gv']], ['/', 'tq-can-xu-ly', ['ql', 'qt', 'cx', 'admin']], ['/', 'tq-lop-chu-y', ['ql', 'qt', 'admin']], ['/', 'tq-gv', ['ql', 'qt']]];
    const loi: string[] = [];
    for (const [vai, h] of Object.entries(hd.HUONG_DAN) as [string, any][]) {
      for (const m of hd.moiMuc(h)) {
        if (!m.chi) continue;
        for (const x of [m.chi.hd].flat()) if (!co.has(x)) loi.push(`${vai} ${m.id}: data-hd="${x}" không có trong web/src`);
        if (m.chi.duong && !hd.manCuaDuong(h, m.chi.duong)) loi.push(`${vai} ${m.id}: trang ${m.chi.duong} không có mục`);
        /* Bấm từ trang /huong-dan: không có `duong` thì chỉ khoanh được phần tử có ở MỌI màn (thanh điều hướng, ô tìm, nút tài khoản, nút "?" — HD-V2). */
        const khapNoi = [m.chi.hd].flat().every((x: string) => x.startsWith('nav-') || x === 'tim-hv' || x === 'tai-khoan' || x === 'nut-hd');
        /* HD-CHI: mục của màn chỉ bấm trong panel ngay trên màn đó (trang Hướng dẫn bỏ "Theo màn") — không cần `duong` (hồ sơ GV `/giao-vien/:id` không có đường tĩnh). */
        if (!m.chi.duong && !khapNoi && !h.man.some((x: any) => x.muc.includes(m))) loi.push(`${vai} ${m.id}: thiếu duong — bấm từ trang Hướng dẫn sẽ "Chưa có việc nào ở đây"`);
        /* Phần tử chỉ dựng cho một số vai: vai khác bấm sẽ "Chưa có việc nào ở đây" (do-khung hd-chi 28/10). */
        for (const [duong, x, vaiCo] of CHI_VAI) if (m.chi.duong === duong && [m.chi.hd].flat().includes(x) && !vaiCo.includes(vai)) loi.push(`${vai} ${m.id}: ${x} ở ${duong} không dựng cho vai này`);
      }
    }
    assert(loi.length === 0, loi.join(' · '));
    for (const [vai, h] of Object.entries(hd.HUONG_DAN).filter(([, x]: any) => !x.lam) as [string, any][]) assert(h.viec.filter((m: any) => m.chi).length >= 3, `${vai}: việc hằng tuần thiếu Chỉ cho tôi`);
  });

  check('HD-TIM · tìm không dấu ("han") ra mục có chữ "hạn"; chữ lạ → rỗng', () => {
    const gv = hd.HUONG_DAN.gv;
    const chu = (k: string) => k;
    assert(hd.locHd(gv, 'han', chu).luat.length > 0, 'tìm "han"');
    assert(hd.timHd(gv, 'han', chu) !== null && hd.timHd(gv, '  ', chu) === null, 'timHd rỗng → null');
    const ten = (h: any) => hd.moiMuc(h).map((m: any) => m.id);
    assert(!ten(hd.locHd(gv, 'han', chu)).includes('nhan-xet'), '"han" không khớp giữa từ ("nhận xét")');
    assert(ten(hd.locHd(gv, 'hạn', chu)).includes('han-xac-nhan') && !ten(hd.locHd(gv, 'hạn', chu)).includes('lop-hoc-vien'), 'gõ có dấu so đúng dấu ("hạn" ≠ "hàng")');
    assert(ten(hd.locHd(gv, 'ket qua pa', chu)).includes('ket-qua-pa'), 'nhiều từ không dấu');
    assert(hd.locHd(gv, 'zzqq', chu).viec.length === 0, 'chữ lạ');
    assert(hd.locHd(gv, '', chu) === gv, 'rỗng = đủ');
  });

  /* ---------------------------------------------------------------- HD-V2 (đặc tả 2026-11-05 mục 5, 9, 10) */
  /* Đường của App.tsx: `<Route path="/test/:tab?" …>` → khớp `/test/lich`. Đường có điều kiện nav phải nằm trong thanh điều hướng của vai (vai vào được). */
  const ROUTE = [...fs.readFileSync(path.join(ROOT, 'web/src/App.tsx'), 'utf8').matchAll(/<Route path="([^"*]+)"/g)].map((m) => m[1]);
  const coRoute = (d: string) => ROUTE.some((r) => new RegExp(`^${r.replace(/\/:\w+\?/g, '(/[^/]+)?').replace(/:\w+/g, '[^/]+')}$`).test(d));
  const CAN_NAV = ['/test', '/cong-viec', '/phan-tich', '/quan-tri'];
  const vaoDuoc = (vai: string, d: string) => !CAN_NAV.some((x) => d === x || d.startsWith(`${x}/`)) || MAU[vai].some((p) => duongNav(navOf(p)).includes(d));
  const vaiMoi = () => Object.entries(hd.HUONG_DAN).filter(([, h]: any) => h.lam) as [string, any][];

  check('HD-LOI · lối chính / lối tắt trỏ màn có thật; "Đi tới", Trước / Sau, Không làm ở đây trỏ đường có trong App.tsx mà vai vào được', () => {
    const loi: string[] = [];
    assert(vaiMoi().some(([v]) => v === 'gv'), 'GV đã chuyển sang HD-V2');
    const xet = (vai: string, ai: string, d?: string) => {
      if (!d) return;
      const p = d.split('?')[0];
      if (!coRoute(p)) loi.push(`${vai} ${ai}: ${d} không có trong App.tsx`);
      else if (!vaoDuoc(vai, p)) loi.push(`${vai} ${ai}: ${d} vai không vào được`);
    };
    for (const [vai, h] of vaiMoi()) {
      for (const v of h.lam) {
        if (v.loiChinh.man && !hd.manTheoId(h, v.loiChinh.man)) loi.push(`${vai} ${v.id}: lối chính màn "${v.loiChinh.man}" không có`);
        for (const m of v.loiTat ?? []) if (!hd.manTheoId(h, m)) loi.push(`${vai} ${v.id}: lối tắt màn "${m}" không có`);
        xet(vai, v.id, v.loiChinh.duong);
        if (v.loiChinh.duong && v.loiChinh.man && !hd.manCuaDuong(h, v.loiChinh.duong.split('?')[0]))
          loi.push(`${vai} ${v.id}: "Đi tới" ${v.loiChinh.duong} không có mục`);
        if (v.buoc.length < 2 || v.buoc.length > 4) loi.push(`${vai} ${v.id}: ${v.buoc.length} bước (2–4)`);
      }
      for (const m of h.man) {
        xet(vai, `${m.id} Trước`, m.dangO?.truoc?.duong); xet(vai, `${m.id} Sau`, m.dangO?.sau?.duong);
        for (const k of m.khongLam ?? []) {
          xet(vai, `${m.id} không làm`, k.den?.duong);
          if (!!k.den === !!k.cua) loi.push(`${vai} ${m.id}: "${k.ten}" cần đúng một trong đích / "việc của …"`);
          /* 10.4: không lặp đích đã có ở Trước / Sau. */
          if (k.den && [m.dangO?.truoc?.duong, m.dangO?.sau?.duong].includes(k.den.duong)) loi.push(`${vai} ${m.id}: "${k.ten}" lặp đích Trước / Sau`);
        }
        if (!m.panel && !m.dangO) loi.push(`${vai} ${m.id}: thiếu "Bạn đang ở"`);
        if (m.panel && m.duong.length) loi.push(`${vai} ${m.id}: mục panel không khớp đường`);
        /* Bước riêng (`muc.viec`) chỉ cho việc có lối ở màn này — không thì mục bị bỏ âm thầm. */
        for (const x of m.muc) if (x.viec) {
          const v = h.lam.find((y: any) => y.id === x.viec);
          if (!v || (v.loiChinh.man !== m.id && !v.loiTat?.includes(m.id))) loi.push(`${vai} ${m.id}: bước riêng của "${x.viec}" mà việc không có lối ở màn này`);
        }
      }
    }
    assert(loi.length === 0, loi.join(' · '));
  });

  check('HD-MOT · mỗi việc đúng một lối chính (lối tắt không chứa màn lối chính, không trùng); id không trùng; mọi màn có "Việc làm ở đây"', () => {
    for (const [vai, h] of vaiMoi()) {
      const ids = h.lam.map((v: any) => v.id);
      assert(new Set(ids).size === ids.length, `${vai}: id việc trùng`);
      for (const v of h.lam) {
        assert(!(v.loiTat ?? []).includes(v.loiChinh.man), `${vai} ${v.id}: lối tắt chứa màn lối chính`);
        assert(new Set(v.loiTat ?? []).size === (v.loiTat ?? []).length, `${vai} ${v.id}: lối tắt trùng`);
      }
      for (const m of h.man) assert(hd.viecOManNay(h, m.id).length > 0, `${vai} ${m.id}: "Việc làm ở đây" rỗng`);
      /* Bảng lối chính đã đối chiếu (ghi chú v14 mục 1 + 3b) — đổi lối chính phải sửa cả bảng. */
      const LOI: Record<string, string> = { 'nhap-diem': 'cong-viec', 'cham-s': 'cong-viec', 'case-xac-nhan': 'cong-viec', 'xem-case': 'ho-so-hv', 'tao-case': 'ho-so-hv',
        'case-hoan-thanh': 'p-case', 'nhap-mt-cu': 'lich-test', 'ghi-mini-test': 'cong-viec', 'doi-chu-case': 'p-case', 'de-xuat-chuyen-lop': 'ho-so-hv' };
      if (vai === 'gv') for (const [id, man] of Object.entries(LOI)) assert(h.lam.find((v: any) => v.id === id)?.loiChinh.man === man, `gv ${id}: lối chính phải là ${man}`);
    }
    const gv = hd.HUONG_DAN.gv;
    const lt = hd.viecOManNay(gv, 'lich-test');
    assert(lt[0]?.viec?.id === 'nhap-diem' && lt[0].tat && lt[0].muc.chi?.hd === 'lich-test-tuan', 'Lịch Test tuần: Nhập điểm đầu, là lối tắt, bước riêng của màn');
    assert(hd.viecOManNay(gv, 'cong-viec').find((d: any) => d.viec?.id === 'nhap-diem')?.tat === false, 'Công việc là lối chính — không ô Lối chính');
  });

  check('HD-TUAN · Tuần của tôi chỉ trỏ việc có thật, mỗi việc một lần; nhóm Tôi muốn… hợp lệ', () => {
    for (const [vai, h] of vaiMoi()) {
      const co = new Set(h.lam.map((v: any) => v.id));
      const ds = h.tuan.flatMap((n: any) => n.viec);
      for (const i of ds) assert(co.has(i), `${vai}: tuần trỏ "${i}" không có`);
      assert(new Set(ds).size === ds.length, `${vai}: việc lặp trong tuần`);
      for (const v of h.lam) assert(['diem', 'case', 'hv', 'lich', 'duyet', 'khac'].includes(v.nhom), `${vai} ${v.id}: nhóm ${v.nhom}`);
    }
  });

  check('HD-CO · GVBM không thấy việc Chỉ GVCN / GV Speaking; GVCN + S thấy đủ; tuần và Màn này bỏ theo', () => {
    const gv = hd.HUONG_DAN.gv;
    const bm = hd.locVai(gv, { gvcn: false, s: false });
    assert(bm.lam.every((v: any) => !v.chiGvcn && !v.chiS), 'GVBM còn việc GVCN / S');
    assert(gv.lam.some((v: any) => v.chiGvcn) && gv.lam.some((v: any) => v.chiS), 'có việc GVCN và S');
    assert(!bm.tuan.flatMap((n: any) => n.viec).includes('nhap-mt-cu'), 'tuần bỏ việc GVCN');
    assert(hd.locVai(gv, { gvcn: true, s: true }).lam.length === gv.lam.length, 'đủ cờ = đủ việc');
    assert(!hd.viecOManNay(bm, 'lich-test').some((d: any) => d.viec?.chiGvcn), 'Màn này cũng bỏ việc GVCN');
  });

  check('HD-TIM2 · từ đồng nghĩa không dấu ("doi lop") ra Đề xuất chuyển lớp + "việc của QL"; "nhập điểm" ra 2 việc Điểm; chữ lạ rỗng', () => {
    const gv = hd.HUONG_DAN.gv;
    const chu = (k: string) => k;
    const a = hd.timHd(gv, 'doi lop', chu, 'lich-test');
    assert(a.viec.some((v: any) => v.id === 'de-xuat-chuyen-lop'), `doi lop: ${a.viec.map((v: any) => v.id)}`);
    assert(a.vaiKhac.some((v: any) => v.cua === 'việc của Head'), 'việc vai khác');
    const b = hd.timHd(gv, 'nhập điểm', chu, 'lich-test');
    assert(['nhap-diem', 'nhap-mt-cu'].every((i) => b.viec.some((v: any) => v.id === i)), `nhập điểm: ${b.viec.map((v: any) => v.id)}`);
    const c = hd.timHd(gv, 'xoá tài khoản', chu);
    assert(c.viec.length === 0 && c.vaiKhac.some((v: any) => v.cua === 'việc của Quản trị'), 'xoá tài khoản → việc của Quản trị');
    const z = hd.timHd(gv, 'zzqq', chu);
    assert(z.viec.length + z.muc.length + z.vaiKhac.length === 0, 'chữ lạ');
  });

  check('HD-VAI-GDCN · GĐCN (branch_director) dùng nội dung Head, không rơi về GV (PTA 17/12)', () => {
    assert(hd.vaiHdCua(['branch_director']) === 'ql', `GĐCN → ${hd.vaiHdCua(['branch_director'])}`);
    assert(hd.vaiHdCua(['branch_director', 'teacher']) === 'ql', 'GĐCN kiêm GV → nội dung Head');
    assert(hd.vaiHdCua(['teacher']) === 'gv' && hd.vaiHdCua([]) === 'gv', 'GV / không vai giữ như cũ');
  });

  check('HD-VAI-B · QL, QT, Admin đã chuyển sang `lam`; lối chính đúng bảng đã đối chiếu (ghi chú v14); QT = QL + Quản trị; tìm "duyệt", "đổi lớp", "xoá tài khoản"', () => {
    const { ql, qt, admin, gv } = hd.HUONG_DAN;
    for (const [vai, h] of [['ql', ql], ['qt', qt], ['admin', admin]] as [string, any][]) assert(h.lam?.length && h.viec.length === 0 && h.tuan?.length, `${vai} chưa chuyển sang HD-V2`);
    const LOI: Record<string, Record<string, string>> = {
      ql: { duyet: 'cong-viec', 'nhap-ho': 'tong-quan', 'case-lam-thay': 'cong-viec', 'xep-lich': 'ke-hoach', 'xem-lich-test': 'lich-test', 'khoi-phuc': 'quan-tri', 'chuyen-lop': 'ho-so-hv', 'xem-case': 'ho-so-hv', 'case-hoan-thanh': 'p-case', 'phan-tich': 'phan-tich' },
      admin: { 'nhap-ho': 'cong-viec', 'xep-lich': 'ke-hoach', 'xem-lich-test': 'lich-test' },
    };
    for (const [vai, bang] of Object.entries(LOI)) for (const [id, man] of Object.entries(bang)) {
      const v = hd.HUONG_DAN[vai].lam.find((x: any) => x.id === id);
      assert(v?.loiChinh.man === man, `${vai} ${id}: lối chính phải là ${man} (${v?.loiChinh.man})`);
    }
    /* QT = QL + Quản trị: đủ việc của QL, thêm việc hệ thống; không chép (cùng đối tượng việc). */
    const idQt = new Set(qt.lam.map((v: any) => v.id));
    for (const v of ql.lam) assert(idQt.has(v.id), `QT thiếu việc QL "${v.id}"`);
    for (const id of ['tai-khoan', 'quyen', 'chuong-trinh', 'xoa-lop', 'xoa-hv']) assert(idQt.has(id) && !ql.lam.some((v: any) => v.id === id), `việc Quản trị "${id}"`);
    /* Đợt 15 (N361, N368): đăng ký nhập đúng mã là vào ngay — không còn việc duyệt. */
    assert(!idQt.has('dang-ky') && !/chờ duyệt<|Không duyệt|<b>Duyệt</.test(JSON.stringify([qt.lam.filter((v: any) => !ql.lam.includes(v) && v.id !== 'nhap-ho'), qt.luat.find((l: any) => l.id === 'qt-luat-dang-ky')])), 'Hướng dẫn QT còn dạy duyệt đăng ký');
    assert(qt.lam.find((v: any) => v.id === 'duyet') === ql.lam.find((v: any) => v.id === 'duyet'), 'QT dùng lại việc của QL, không chép');
    /* Tổng quan QT mặc định "Tất cả chi nhánh": không "Chỉ cho tôi" tới khối chỉ hiện khi chọn một chi nhánh. */
    assert(!qt.lam.find((v: any) => v.id === 'nhap-ho').loiChinh.chi, 'QT: Nhập hộ ở Tổng quan không Chỉ cho tôi');
    /* Admin không có việc của QL / GV; GV không có việc Khôi phục. */
    for (const id of ['duyet', 'khoi-phuc', 'case-lam-thay']) assert(!admin.lam.some((v: any) => v.id === id), `Admin không có "${id}"`);
    assert(!admin.man.some((m: any) => m.panel === 'ngan-case') && !gv.lam.some((v: any) => v.id === 'khoi-phuc'), 'Admin không panel Case; GV không Khôi phục');
    const chu = (k: string) => k;
    assert(hd.timHd(ql, 'duyet', chu).viec.some((v: any) => v.id === 'duyet'), 'QL tìm "duyet"');
    assert(hd.timHd(ql, 'doi lop', chu).viec.some((v: any) => v.id === 'chuyen-lop'), 'QL tìm "doi lop" ra Chuyển lớp');
    const xoa = (h: any) => hd.timHd(h, 'xoa tai khoan', chu);
    assert(xoa(ql).vaiKhac.some((v: any) => v.cua === 'việc của Quản trị'), 'QL: xoá tài khoản là việc của Quản trị');
    assert(xoa(qt).viec.some((v: any) => v.id === 'tai-khoan'), 'QT: xoá tài khoản là việc của mình');
    /* Bước 2–4 mỗi việc, mọi màn của QT có "Việc làm ở đây" (HD-MOT) — QT có thêm màn Quản trị hệ thống đủ ba tab. */
    assert(hd.manTheoId(qt, 'quan-tri').ten === 'Quản trị hệ thống' && hd.manTheoId(ql, 'quan-tri').ten === 'Cấu hình hệ thống', 'màn /quan-tri: QL Cấu hình hệ thống (chỉ xem, QTV2), QT đủ tab');
  });

  check('HD-V2 · tiêu đề phần của trang luôn có h2 trên màn hình (sr-only, in vẫn thấy); ô "Vai: …" của panel là viên gọn `o-chon-vai`', () => {
    assert(/<h2 className="[^"]*sr-only print:not-sr-only/.test(fs.readFileSync(path.join(ROOT, 'web/src/modules/huongDan/HuongDanPage.tsx'), 'utf8')), 'h2 phần phải sr-only (không hidden)');
    assert(/<select className="field o-chon-vai /.test(fs.readFileSync(path.join(ROOT, 'web/src/modules/huongDan/NutHuongDan.tsx'), 'utf8')), 'select Vai phải dùng o-chon-vai');
    assert(/\.o-chon-vai \{[^}]*appearance: none/.test(fs.readFileSync(path.join(ROOT, 'web/src/index.css'), 'utf8')), 'thiếu .o-chon-vai trong index.css');
  });

  await checkAsync('HD-VAI-C · TVV, CX đã chuyển sang `lam`; lối chính khớp mã main (nhóm Công việc TVV, nút đầu Hồ sơ HV); CX (N52) Công việc chỉ xem; gvCu.ts đã xoá; tìm "bao phu huynh", "doi lop"', async () => {
    const { tvv, cx } = hd.HUONG_DAN;
    for (const [vai, h] of [['tvv', tvv], ['cx', cx]] as [string, any][]) assert(h.lam?.length && h.viec.length === 0 && h.tuan?.length, `${vai} chưa chuyển sang HD-V2`);
    assert(!fs.existsSync(path.join(ROOT, 'shared/huongDan/gvCu.ts')), 'gvCu.ts còn');
    /* Nhãn đúng mã main: nhóm Công việc của TVV (`NHOM_VIEC_LABEL`: cột trái chung mọi vai, Đợt 34), nút đầu Hồ sơ HV của TVV / CX (`NHAN_VIEC_QUAN_LY`, không phải ⋯ — `vaiXemHocVien`). */
    const { NHOM_VIEC_LABEL } = await import('../../../shared/domain/tongQuan.ts');
    const { NHAN_VIEC_QUAN_LY } = await import('../../../shared/domain/quanLyHocVien.ts');
    const nhom = Object.values(NHOM_VIEC_LABEL) as string[];
    const nut = Object.values(NHAN_VIEC_QUAN_LY) as string[];
    const LOI: Record<string, Record<string, string>> = {
      tvv: { 'xem-viec': 'cong-viec', 'bao-ph': 'cong-viec', 'chot-ngay-thi': 'hoc-vien', 'thi-that': 'cong-viec', 'buoc-tiep': 'cong-viec', 'bo-sung': 'cong-viec', 'sua-hv': 'ho-so-hv', 'tam-dung': 'ho-so-hv', 'xem-case': 'ho-so-hv', 'xem-thi-thang': 'cong-viec', 'loc-hv': 'hoc-vien' },
      cx: { 'thi-that': 'ho-so-hv', 'sua-hv': 'ho-so-hv', 'tam-dung': 'ho-so-hv', 'xem-so': 'tong-quan', 'loc-hv': 'hoc-vien' },
    };
    for (const [vai, bang] of Object.entries(LOI)) for (const [id, man] of Object.entries(bang)) {
      const v = hd.HUONG_DAN[vai].lam.find((x: any) => x.id === id);
      assert(v?.loiChinh.man === man, `${vai} ${id}: lối chính phải là ${man} (${v?.loiChinh.man})`);
    }
    for (const [vai, h] of [['tvv', tvv], ['cx', cx]] as [string, any][]) for (const v of h.lam) {
      const [dau, cuoi] = v.loiChinh.chu.split(' › ').filter((x: string) => x !== '⋯');
      if (dau === 'Công việc' && cuoi) assert(nhom.includes(cuoi), `${vai} ${v.id}: nhóm Công việc "${cuoi}" không có ở NHOM_VIEC_LABEL`);
      if (dau === 'Hồ sơ HV' && cuoi && !cuoi.includes('&')) assert(nut.includes(cuoi) || cuoi === 'Tình hình học tập - SOS', `${vai} ${v.id}: nút "${cuoi}" không có ở NHAN_VIEC_QUAN_LY`);
    }
    /* N52 (chủ SP 18/11) + N58 / N63 (21/11): CX có màn Công việc (xem / làm thay); lối chính ở đó chỉ ba thẻ giao việc (trả lại, đổi người, đang theo dõi); chọn bước tiếp là việc của QL / TVV. */
    assert(cx.man.some((m: any) => m.id === 'cong-viec') && cx.lam.every((v: any) => ['tra-lai-vi-pham', 'doi-nguoi-han', 'dang-theo-doi', 'giao-viec', 'viec-duoc-giao'].includes(v.id) || (v.loiChinh.man !== 'cong-viec' && !(v.loiTat ?? []).includes('cong-viec'))), 'CX: lối chính ở Công việc chỉ ba thẻ N58 (trả lại, đổi người, đang theo dõi) + hai thẻ việc tay N226 (giao việc, việc được giao)');
    assert(!cx.lam.some((v: any) => v.id === 'buoc-tiep') && cx.vaiKhac.some((v: any) => v.ten === 'Chọn bước tiếp sau thi'), 'CX không chọn Bước tiếp');
    const chu = (k: string) => k;
    assert(hd.timHd(tvv, 'bao phu huynh', chu).viec.some((v: any) => v.id === 'bao-ph'), 'TVV tìm "bao phu huynh"');
    assert(hd.timHd(tvv, 'doi lop', chu).viec.some((v: any) => v.id === 'chuyen-lop'), 'TVV: đổi lớp làm được (N286)');
    assert(hd.timHd(cx, 'ket qua thi that', chu).viec.some((v: any) => v.id === 'thi-that'), 'CX tìm "ket qua thi that"');
    /* Trang /huong-dan dùng chung dữ liệu: mọi vai có màn Hướng dẫn riêng ("Xem vai khác" cho QL / QT đọc được mọi vai). */
    for (const [vai, h] of Object.entries(hd.HUONG_DAN) as [string, any][]) assert(hd.manCuaDuong(h, '/huong-dan')?.id === 'huong-dan', `${vai}: thiếu màn Hướng dẫn`);
  });

  /* ---------------------------------------------------------------- HD-V3 (đề bài 2026-11-13-huong-dan-v3 mục "Cách làm") */
  /*
   * Màn / panel còn chờ session B (QL + Admin; QT = QL + Quản trị nên theo QL) và C (TVV + CX + Head tutor). Không tính `qt` (chủ SP 13/11). Mỗi dòng "vai đường" hoặc
   * "vai panel:x" là một chỗ CHƯA có mục — B / C viết mục thì XOÁ dòng (dòng thừa cũng đỏ: không để phép kiểm xanh giả). GV không có dòng chờ.
   */
  /* HD-V3-B (QL + Admin) và HD-V3-C (TVV + CX, Head tutor) xong: không còn dòng chờ. QT dùng lại `man` của QL (qt.ts) nên đủ theo QL. */
  const CHO_B: string[] = [];
  const CHO_C: string[] = [];
  const CHO = new Set([...CHO_B, ...CHO_C]);
  const soCho = (loi: string[], ten: string) => {
    const thieu = loi.filter((x) => !CHO.has(x));
    const thua = [...CHO].filter((x) => x.includes(ten) && !loi.includes(x));
    assert(!thieu.length, `chưa có mục: ${thieu.join(' · ')}`);
    assert(!thua.length, `đã có mục — xoá khỏi CHO_B / CHO_C: ${thua.join(' · ')}`);
  };

  /*
   * HD-ROUTE: mỗi <Route> của App.tsx (trừ /quan-tri, /dev, /tutor) mà vai vào được khớp một màn CỦA ĐÚNG ĐƯỜNG đó — không tính khớp nhờ tiền tố
   * của màn khác (`/hoc-vien/` không che `/hoc-vien/luu-tru`; `/cong-viec` không che `/cong-viec/van-hanh`). Tab Test / Công việc lấy từ thanh
   * điều hướng thật (`tabTestHienThi`, `tabCongViecHienThi`). Đường có điều kiện `nav.x ?` đọc thẳng từ App.tsx; đường không điều kiện khai ở VAO.
   */
  const APP = fs.readFileSync(path.join(ROOT, 'web/src/App.tsx'), 'utf8');
  const ROUTE_V3 = [...APP.matchAll(/<Route path="([^"]+)"\s+element=\{([^\n]*)/g)]
    .map((m) => ({ path: m[1], gate: /^(nav\.\w+(?: \|\| nav\.\w+)*) \?/.exec(m[2])?.[1].split(' || ').map((x) => x.slice(4)) ?? null }))
    .filter((r) => r.path !== '*' && !['/quan-tri', '/dev', '/tutor'].some((x) => r.path === x || r.path.startsWith(`${x}/`)));
  const VAO: Record<string, (n: any, p: any) => boolean> = {
    '/': () => true, '/ho-so-ca-nhan': () => true, '/huong-dan': () => true,
    '/hoc-vien': (n) => n.students, '/hoc-vien/lop/:classId': (n) => n.students, '/hoc-vien/:id': (n) => n.students,
    '/hoc-vien/luu-tru': (n) => n.students,                 // ô tìm thanh trên: "Tìm trong HV lưu trữ ›" (Header.tsx) — mọi vai xem HV
    /* Link Case trong thông báo / Công việc: không phải màn — chuyển sang hồ sơ HV (màn ho-so-hv) hoặc mở riêng panel Case (mục panel, HD-PANEL). */
    '/hoc-thuat/case/:id': () => false,
    '/mock-test/:id': (n) => n.test || n.students, '/luot-test/:id': (n) => n.test || n.students,   // ô điểm hồ sơ HV mở hồ sơ lượt
    '/giao-vien/:id': (n, p) => p.roleKeys.includes('teacher') || (n.analysis && !n.chiTestSos),   // menu Tài khoản (GV) · ô tìm GV (`timGv` = analysis, trừ BPXL `chiTestSos`)
  };
  const duongCua = (r: { path: string }, nav: any): string[] => {
    if (r.path === '/test/:tab?') return ['/test', ...dh.tabTestHienThi(nav).map((k: string) => dh.DUONG_TAB_TEST[k])];
    if (r.path === '/cong-viec/:tab?') return [...new Set(['/cong-viec', ...dh.tabCongViecHienThi(nav).map((k: string) => dh.DUONG_TAB_CONG_VIEC[k].split('?')[0])])];
    return [r.path.replace(/\/:\w+\?/g, '').replace(/:\w+/g, '1')];
  };
  const coManDung = (h: any, r: { path: string }, d: string) => {
    const man = hd.manCuaDuong(h, d);
    if (!man) return false;
    if (man.duong.includes(d)) return true;
    const tinh = r.path.split('/:')[0];
    if (r.path.includes('/:') && !r.path.endsWith('?') && man.duong.some((x: string) => x.replace(/\/$/, '') === tinh))
      return !(ROUTE_V3.some((y) => y.path === tinh) && hd.manCuaDuong(h, tinh) === man);   // trang con có tham số không mượn màn của trang cha
    return false;
  };

  check('HD-ROUTE · mỗi đường App.tsx vai vào được (trừ /quan-tri, /dev, /tutor) và mỗi tab Test / Công việc của vai có màn riêng; đường mới phải khai ở VAO', () => {
    assert(ROUTE_V3.length >= 15, `đọc được ${ROUTE_V3.length} đường từ App.tsx`);
    const chuaKhai = ROUTE_V3.filter((r) => !r.gate && !VAO[r.path]).map((r) => r.path);
    assert(!chuaKhai.length, `đường mới không điều kiện nav — khai vai vào được ở VAO: ${chuaKhai.join(', ')}`);
    const loi: string[] = [];
    /* Chủ SP 13/11 (PTA): vai Quản trị hệ thống giữ nội dung hiện có, không viết thêm → bỏ qua `qt` ở phép phủ mới (phép HD cũ của QT vẫn chạy). */
    for (const vai of Object.keys(hd.HUONG_DAN).filter((v) => v !== 'qt')) for (const p of MAU[vai]) {
      const nav: any = navOf(p);
      for (const r of ROUTE_V3) {
        if (!(r.gate ? r.gate.some((k) => nav[k]) : VAO[r.path](nav, p))) continue;
        for (const d of duongCua(r, nav)) if (!coManDung(hd.HUONG_DAN[vai], r, d)) loi.push(`${vai} ${d}`);
      }
    }
    soCho([...new Set(loi)], ' /');
  });

  /*
   * HD-PANEL: panel LÀM VIỆC có mục riêng (`KhungPanel hd=…`, `PANEL_HD`). VAI_PANEL = vai mở được panel đó (quyền máy chủ + nút web — lý do mỗi
   * dòng); mọi vai đó phải có mục (hoặc nằm ở CHO_B / CHO_C). Mỗi giá trị phải có `hd="…"` thật trong web/src và ngược lại.
   */
  const VAI_PANEL: Record<string, string[]> = {
    'ngan-case': ['gv', 'ql', 'tvv', 'cx'],                       // Case trong hồ sơ HV: TVV / CX xem (`laTvvCx`, NganCase)
    'nhap-diem': ['gv', 'ql', 'admin'],                           // `score.edit` theo phân công · QL nhập hộ · Admin nhóm Chấm điểm
    'ket-qua-pa': ['gv', 'ql'],                                   // `kiemQuyenPa`: người giữ kết quả hoặc `sos.edit` (cases.ts)
    'phoi-hop-sos': ['gv', 'ql', 'tvv'],                          // GVCN xác nhận (`requireManageDiscipline`), QL làm thẳng; TVV ghi KQ Meeting (`phoi_hop_tvv`)
    'vi-pham': ['gv', 'ql'],                                      // VIOLATION_RECORD: mọi GV có phân công lớp · anyScope
    'xu-ly-vi-pham': ['gv', 'ql'],                                // DISCIPLINE_MANAGE: GVCN lớp đang học · anyScope
    'ban-giao': ['gv', 'ql'],                                     // GVBM môn mình, GVCN gom + xác nhận; QL xác nhận thay
    'bao-cao-ph': ['gv', 'ql'],                                   // `quyenBc`: viết = GV đúng phần (GVCN phần Chung) · QL viết hộ (panel đọc không có hd)
    'chuyen-lop': ['gv', 'ql', 'tvv'],                             // GVCN Đề xuất chuyển lớp; QL, TVV (N286) chuyển (một em, nhiều em)
    'xuat-excel': ['gv', 'ql', 'admin'],                          // `xuatMt` (phamViXuatMt): GVCN lớp mình · QL chi nhánh · Admin
    'lo-trinh': ['ql', 'tvv'],                                    // Lộ trình mới sau thi: TVV của em, QL (PanelBuocTiep: GVCN chỉ đọc)
    'duyet': ['ql'],                                              // REQUEST_APPROVE: hộp Chờ bạn duyệt, ô Tổng quan
    'sua-thong-tin': ['gv', 'ql', 'admin', 'tvv', 'cx'],          // ⋯ › Sửa thông tin (GVCN, TVV, CX, Admin, QL) · GVBM Đề xuất sửa thông tin…
    'sua-ca-lop': ['gv', 'ql', 'tvv', 'cx'],                      // Hồ sơ lớp ⋯ › Sửa thông tin học viên (`coTheSuaCaLop` = student.edit)
    'sau-thi': ['gv', 'ql', 'tvv', 'cx'],                         // Kết quả thi thật (GVCN, CX ghi), Sau thi / Bước tiếp (TVV, QL)
    'chot-ngay-thi': ['ql'],                                      // N108: còn mở từ việc mốc "Nhập dự kiến thi" (QL); TVV chốt ở Lịch thi
    'xep-lich-mt': ['ql', 'admin'],                               // Xếp lịch Mock Test / Xếp lịch Test (testPlan)
    'them-hv': ['gv', 'ql', 'tvv', 'cx'],                         // + Học viên (student.add: GVCN lớp mình) — chỗ duy nhất còn Dán Excel
    'xuat-ds': ['gv', 'ql', 'admin', 'tvv', 'cx'],                // Học viên & Lớp › Xuất Excel (mọi vai xem HV)
    'bao-ph': ['ql', 'tvv'],                                      // việc TVV Trao đổi với PH về vi phạm; QL làm thay
    'xet-lai': ['ql'],                                            // Xét lại lộ trình (QL chi nhánh lớp em đang học)
  };
  check('HD-PANEL · mỗi PANEL_HD có hd="…" trong web/src, có vai mở; mọi vai mở được panel có mục riêng của panel đó', () => {
    const dung = new Set<string>();
    const quet = (thuMuc: string) => {
      for (const f of fs.readdirSync(thuMuc, { withFileTypes: true })) {
        const p = path.join(thuMuc, f.name);
        if (f.isDirectory()) { quet(p); continue; }
        if (!/\.tsx$/.test(f.name)) continue;
        const src = fs.readFileSync(p, 'utf8');
        if (src.includes('<KhungPanel')) for (const m of src.matchAll(/(?<![\w-])hd="([\w-]+)"/g)) dung.add(m[1]);
      }
    };
    quet(path.join(ROOT, 'web/src'));
    const ds: string[] = [...hd.PANEL_HD];
    assert(ds.length >= 2 && new Set(ds).size === ds.length, `PANEL_HD: ${ds}`);
    for (const x of dung) assert(ds.includes(x), `KhungPanel hd="${x}" không có trong PANEL_HD`);
    const loi: string[] = [];
    for (const p of ds) {
      assert(dung.has(p), `PANEL_HD "${p}" không có KhungPanel hd="${p}" nào trong web/src`);
      assert(VAI_PANEL[p]?.length, `"${p}" chưa khai vai mở được ở VAI_PANEL`);
      for (const vai of VAI_PANEL[p]) if (!hd.manCuaPanel(hd.HUONG_DAN[vai], p)) loi.push(`${vai} panel:${p}`);
    }
    soCho(loi, ' panel:');
    for (const x of CHO) assert(CHO_B.includes(x) ? /^(ql|admin) / .test(x) : /^(tvv|cx|ht) /.test(x), `"${x}" sai danh sách (B: ql admin · C: tvv cx ht)`);
  });

  /*
   * HD-NHAN: chữ đậm `<b>…</b>` trong bước / Chỉ cho tôi là NHÃN NÚT — phải có trong chuỗi của web/src + shared + server/src (trừ huongDan, tests), bỏ "…", " ›" cuối.
   * Vai đã đối chiếu: B / C thêm vai của mình vào NHAN_VAI. MAU_CHU = chữ mẫu không phải nhãn (mã tuần, phím, số hạn).
   */
  const NHAN_VAI = ['gv', 'ql', 'qt', 'admin', 'tvv', 'cx', 'bpxl'];
  const MAU_CHU = new Set(['-', '?', '/', 'Ctrl K', 'Enter', 'Esc', '‹ W3 SEP ›', 'W2 OCT', '10', '8', '⋯']);   // HD3-6 (15 mục 8.2): bỏ '2 tuần', '5 ngày', '3 ngày', 'Thứ Ba', 'Thứ Tư' — hạn là mã chèn
  check('HD-NHAN · chữ đậm trong hướng dẫn (vai đã đối chiếu) là nhãn có thật trong nguồn web', () => {
    let nguon = '';
    const doc = (thuMuc: string) => {
      for (const f of fs.readdirSync(thuMuc, { withFileTypes: true })) {
        const p = path.join(thuMuc, f.name);
        if (f.isDirectory()) { if (f.name !== 'huongDan' && f.name !== 'tests') doc(p); continue; }
        /* Chỉ chuỗi + chữ JSX (không chú thích): nhãn nằm trong t('…') hoặc giữa thẻ. */
        if (/\.tsx?$/.test(f.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`|>([^<>{}]+)</g)) nguon += `${m[0]}\n`;
      }
    };
    doc(path.join(ROOT, 'web/src')); doc(path.join(ROOT, 'shared')); doc(path.join(ROOT, 'server/src'));   // tên dòng việc do máy chủ dựng (mywork.ts)
    const loi: string[] = [];
    for (const vai of NHAN_VAI) {
      const h = hd.HUONG_DAN[vai];
      const chu = [...hd.moiMuc(h).flatMap((m: any) => [...m.buoc, m.chi?.chu]), ...(h.lam ?? []).flatMap((v: any) => [v.loiChinh.chi?.chu, v.khiCo, v.xong, v.han, v.sai, ...(v.khongDuoc ?? []), v.sau]),
        ...(h.tinhHuong ?? []).flatMap((x: any) => [...(x.may ?? []), x.ban, ...(x.ai ?? [])])].filter(Boolean).join('\n');
      for (const m of chu.matchAll(/<b>([^<]+)<\/b>/g)) {
        const x = m[1].trim();
        if (MAU_CHU.has(x)) continue;
        const goc = x.replace(/…$/, '').replace(/ ›$/, '').replace(/^⋯ › /, '').trim();
        const phan = goc.split(/ · | › /).map((s) => s.trim()).filter((s) => s && !MAU_CHU.has(s) && !/^n \S+$/.test(s));   // "· n bài" = số
        for (const s of phan) if (!nguon.includes(s)) loi.push(`${vai}: "${s}"`);
      }
    }
    assert(!loi.length, `nhãn không có trong web: ${[...new Set(loi)].join(' · ')}`);
  });

  /* ================================================================ HD3-6 — phép kiểm Hướng dẫn V3 (đặc tả 15 mục 4.11, 6, 8.1, 8.2) */
  const { NHOM_VIEC_MAY } = await import('../worklist/mywork.ts');
  const VAI_THE = Object.keys(hd.HUONG_DAN).filter((v) => v !== 'qt');   // Quản trị: giữ nội dung cũ (15 mục 2 "Không làm")
  const moiThe = () => VAI_THE.flatMap((vai) => (hd.HUONG_DAN[vai].lam ?? []).map((v: any) => ({ vai, v })));
  /** Thẻ đã viết theo khuôn V3 (có ít nhất một dòng ngoài Làm) — HD-HAN / HD-DAI áp cho thẻ này; thẻ cũ (chỉ bước) chờ HD3-2 … HD3-5. */
  const laTheV3 = (v: any) => !!(v.khiCo || v.xong || v.han || v.sai || v.khongDuoc?.length || v.sau);
  const dongThe = (v: any): string[] => [v.khiCo, ...v.buoc, v.xong, v.han, v.sai, ...(v.khongDuoc ?? []), v.sau].filter(Boolean);
  const dongTh = (x: any): string[] => [...(x.may ?? []), x.ban, ...(x.ai ?? [])].filter(Boolean);
  const moiTinhHuong = () => VAI_THE.flatMap((vai) => (hd.HUONG_DAN[vai].tinhHuong ?? []).map((x: any) => ({ vai, x })));

  /*
   * HD-DU: mọi loại dòng việc máy chủ dựng (`NHOM_VIEC_MAY` + việc chung Chấm Speaking) có thẻ (`viecWeb`) ở một vai; mọi PANEL_HD có thẻ (`the` của mục
   * panel). Chưa có thẻ → nằm ở danh sách CHỜ (nội dung HD3-2 … HD3-5); có thẻ rồi mà còn trong danh sách → đỏ (bỏ khỏi danh sách) — danh sách chỉ ngắn lại.
   */
  const CHO_DU_VIEC = new Set<string>([]);   // HD3-2 GV · HD3-3 TVV · HD3-5 Admin · HD3-4 QL đã có thẻ — loại việc mới phải có thẻ ngay
  /* `ngan-case`: một panel cho nhiều loại việc — "?" lấy thẻ theo dòng việc đang mở; Case mở từ hồ sơ (không dòng việc) chưa có thẻ riêng. */
  const CHO_DU_PANEL = new Set<string>([]);
  check('HD-DU · mỗi loại dòng việc máy chủ và mỗi PANEL_HD có thẻ Hướng dẫn (hoặc đang trong danh sách chờ nội dung — chỉ ngắn lại)', () => {
    /* PR-70 (N278 ②): `yt_thuc_hien` không còn sinh việc (Head duyệt = xong) — khoá nhóm còn trong GROUP_META tới PR dọn tên loại cũ, không cần thẻ. */
    const MA = new Set<string>([...NHOM_VIEC_MAY, ...hd.MA_VIEC_TACH].filter((k) => k !== 'yt_thuc_hien'));
    const loi: string[] = [];
    const coThe = new Set<string>();
    for (const { vai, v } of moiThe()) for (const k of v.viecWeb ?? []) { if (MA.has(k)) coThe.add(k); else loi.push(`${vai}/${v.id}: viecWeb "${k}" không phải loại việc của máy chủ`); }
    for (const k of MA) {
      if (!coThe.has(k) && !CHO_DU_VIEC.has(k)) loi.push(`loại việc "${k}" chưa có thẻ (viecWeb)`);
      if (coThe.has(k) && CHO_DU_VIEC.has(k)) loi.push(`"${k}" đã có thẻ — bỏ khỏi CHO_DU_VIEC`);
    }
    for (const k of CHO_DU_VIEC) if (!MA.has(k)) loi.push(`CHO_DU_VIEC "${k}" không còn là loại việc — bỏ`);
    for (const p of hd.PANEL_HD) {
      let co = false;
      for (const vai of VAI_THE) {
        const m = hd.manCuaPanel(hd.HUONG_DAN[vai], p);
        if (!m?.the) continue;
        if (hd.HUONG_DAN[vai].lam?.some((v: any) => v.id === m.the)) co = true; else loi.push(`${vai}/${m.id}: the "${m.the}" không có trong lam`);
      }
      if (!co && !CHO_DU_PANEL.has(p)) loi.push(`panel "${p}" chưa có thẻ (the)`);
      if (co && CHO_DU_PANEL.has(p)) loi.push(`panel "${p}" đã có thẻ — bỏ khỏi CHO_DU_PANEL`);
    }
    assert(!loi.length, loi.join(' · '));
  });

  /** Nguồn chữ (chuỗi + chữ JSX) của một tệp / thư mục. */
  const chuNguon = (rel: string): string => {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) return '';
    if (fs.statSync(p).isDirectory()) return fs.readdirSync(p).map((f) => chuNguon(path.join(rel, f))).join('');
    if (!/\.tsx?$/.test(p)) return '';
    return [...fs.readFileSync(p, 'utf8').matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`|>([^<>{}]+)</g)].map((m) => `${m[0]}\n`).join('');
  };
  /** Chữ đậm của một câu → các nhãn cần có trên web (bỏ "…", " ›", tách " · " / " › "; chữ mẫu ở MAU_CHU). */
  const nhanDam = (chu: string) => [...chu.matchAll(/<b>([^<]+)<\/b>/g)].flatMap((m) => {
    const x = m[1].trim();
    if (MAU_CHU.has(x)) return [];
    return x.replace(/…$/, '').replace(/ ›$/, '').replace(/^⋯ › /, '').trim().split(/ · | › /).map((s) => s.trim()).filter((s) => s && !MAU_CHU.has(s) && !/^n \S+$/.test(s));
  });
  check('HD-NHAN theo tệp · thẻ khai `tep` chỉ dùng nhãn có trong tệp của màn đó (+ web/src/ui, shared/domain, mywork.ts); tệp khai phải có thật', () => {
    const chung = chuNguon('web/src/ui') + chuNguon('shared/domain') + chuNguon('server/src/worklist/mywork.ts');
    const loi: string[] = [];
    let coTep = false;
    for (const { vai, v } of moiThe()) {
      if (!v.tep?.length) continue;
      coTep = true;
      for (const f of v.tep) if (!fs.existsSync(path.join(ROOT, f))) loi.push(`${vai}/${v.id}: tệp "${f}" không có`);
      const nguon = chung + v.tep.map(chuNguon).join('');
      for (const s of dongThe(v).flatMap(nhanDam)) if (!nguon.includes(s)) loi.push(`${vai}/${v.id}: "${s}"`);
    }
    assert(coTep, 'phải có ít nhất một thẻ khai tep');
    assert(!loi.length, `nhãn không có trong tệp của màn: ${[...new Set(loi)].join(' · ')}`);
  });

  /*
   * HD-CAM: nhãn đã bỏ trên web không được là chữ đậm trong Hướng dẫn. Bật từng nhãn khi GD tương ứng đã merge (15 mục 8.1; GD-19 đã merge → bật
   * "Đánh dấu đã đọc", "Xem vi phạm mới"). CHO_CAM = chỗ còn sót ("vai: nhãn") chờ PR nội dung của vai đó — hết sót mà còn trong danh sách → đỏ.
   */
  const CAM = ['Speaking chấm chéo', '+ Ghi', 'Hộp duyệt', 'Đánh dấu đã đọc', 'Xem vi phạm mới'];
  const CHO_CAM = new Set<string>([]);
  check('HD-CAM · không chữ đậm nào là nhãn đã bỏ trên web ("Speaking chấm chéo", "+ Ghi", "Hộp duyệt", "Đánh dấu đã đọc", "Xem vi phạm mới")', () => {
    const thay = new Set<string>();
    for (const vai of VAI_THE) {
      const h = hd.HUONG_DAN[vai];
      const chu = [...hd.moiMuc(h).flatMap((m: any) => [...m.buoc, m.chi?.chu]), ...(h.lam ?? []).flatMap((v: any) => [...dongThe(v), v.loiChinh.chi?.chu]),
        ...(h.tinhHuong ?? []).flatMap(dongTh)].filter(Boolean).join('\n');
      for (const m of chu.matchAll(/<b>([^<]+)<\/b>/g)) for (const c of CAM) if (m[1].replace(/…$/, '').replace(/ ›$/, '').trim() === c) thay.add(`${vai}: ${c}`);   // đúng chữ: "+ Ghi chú" vẫn là nhãn thật
    }
    const sai = [...thay].filter((x) => !CHO_CAM.has(x));
    const het = [...CHO_CAM].filter((x) => !thay.has(x));
    assert(!sai.length && !het.length, [sai.length ? `nhãn đã bỏ: ${sai.join(' · ')}` : '', het.length ? `đã sửa — bỏ khỏi CHO_CAM: ${het.join(' · ')}` : ''].join(' '));
  });

  /*
   * HD-D34 (Đợt 34, chủ SP 25/12): tên nút cũ không còn ở MỌI vai (kể cả Quản trị): chữ đậm, và đường dẫn ở lối chính / lối tắt. Nhãn mới thì bản Anh phải in
   * đậm đúng tên nút tiếng Anh trên web. "Xác nhận xử lý" vẫn là mục thật ở ⋯ dòng HV nên không cấm; tên thẻ "Sửa hạn, bỏ việc…" là tên việc, không phải nút.
   */
  const CU_D34 = ['Ghi KQ', 'Sửa hạn', 'Lưu hạn', 'Thao tác phụ', 'Thao tác trang', '+ Lớp mới', 'Xác nhận đã nhận', 'XOÁ', 'Lưu không xử lý', 'GV chấm quá hạn', 'Bài quá hạn'];
  const MOI_D34 = ['Chưa hoàn thành', 'Kết quả / ghi chú', 'Bỏ việc…', 'Báo cáo tháng/tuần', '+ Lớp', '+ MT', 'Lưu xử lý', 'Chỉ ghi nhận', 'Người quá hạn', 'Điểm chưa đủ', 'Lớp cần chú ý', 'Nhận lớp', 'Bỏ nhận', 'Chưa ai nhận'];
  await checkAsync('HD-D34 · không còn tên nút cũ ở mọi vai; bản Anh gọi đúng tên nút mới', async () => {
    const { BANG_EN } = await import('../../../shared/i18n/tuDien.ts');
    const en = BANG_EN as Record<string, unknown>;
    const chuoi: string[] = [];
    const gom = (x: unknown): void => { if (typeof x === 'string') chuoi.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(gom); };
    gom(hd.HUONG_DAN);
    const dam = (s: string) => [...s.matchAll(/<b>([^<]+)<\/b>/g)].flatMap((m) => m[1].split(' › ')).map((x) => x.trim());
    const loi: string[] = [];
    for (const s of new Set(chuoi)) {
      const nhan = dam(s);
      /* đường dẫn "A › B": từng khúc cũng là tên trên màn */
      const khuc = s.includes('<b>') ? nhan : s.split(/ › | · /).map((x) => x.trim());
      for (const c of CU_D34) if (nhan.includes(c) || (s.includes(' › ') && khuc.includes(c))) loi.push(`cũ "${c}": ${s.slice(0, 70)}`);
      const anh = en[s];
      for (const n of MOI_D34) if (nhan.includes(n)) {
        assert(typeof en[n] === 'string', `"${n}" chưa có bản Anh`);
        if (typeof anh !== 'string' || !dam(anh).includes(en[n] as string)) loi.push(`EN "${n}" → "${en[n]}": ${String(anh).slice(0, 90)}`);
      }
    }
    assert(!loi.length, loi.join(' · '));
  });

  /* HD-HAN: dòng Hạn của thẻ không gõ tay số ngày / tuần / thứ — chỉ mã chèn `{han:…}` (15 mục 4.4); mọi mã chèn ở mọi dòng phải đọc được. */
  const SO_TAY = /\d+\s*(ngày|tuần)|(thứ|Thứ)\s+(Hai|Ba|Tư|Năm|Sáu|Bảy)(?!\p{L})|Chủ nhật|hai tuần|ba ngày|năm ngày/u;
  check('HD-HAN · dòng Hạn của thẻ không có số ngày / thứ gõ tay (dùng mã chèn {han:…}); mọi mã chèn có trong Hạn mặc định', () => {
    const loi: string[] = [];
    for (const { vai, v } of moiThe()) {
      if (v.han && SO_TAY.test(v.han.replace(/\{hang?:[\w.]+\}/g, ''))) loi.push(`${vai}/${v.id}: Hạn gõ tay "${v.han}"`);
      for (const d of dongThe(v)) if (/\{hang?:/.test(hd.chenHan(d))) loi.push(`${vai}/${v.id}: mã chèn sai "${d}"`);
    }
    for (const { vai, x } of moiTinhHuong()) for (const d of dongTh(x)) if (/\{hang?:/.test(hd.chenHan(d))) loi.push(`${vai}/${x.id}: mã chèn sai "${d}"`);
    /* PTA Overhaul rà #1756: mục "Luật và hạn" cũng không gõ tay số ngày (Thứ Ba của kỳ Kết quả PA là hằng trong mã, không phải cấu hình — cho qua). */
    for (const vai of VAI_THE) for (const m of hd.HUONG_DAN[vai].luat) for (const b of m.buoc) {
      if (/\d+\s*ngày/u.test(b.replace(/\{hang?:[\w.]+\}/g, ''))) loi.push(`${vai}/luat ${m.id}: số ngày gõ tay "${b.slice(0, 80)}"`);
      if (/\{hang?:/.test(hd.chenHan(b))) loi.push(`${vai}/luat ${m.id}: mã chèn sai`);
    }
    assert(SO_TAY.test('Hết thứ Tư tuần sau') && SO_TAY.test('5 ngày') && !SO_TAY.test('Hết {han:cham_test}'.replace(/\{han:[\w.]+\}/g, '')), 'mẫu SO_TAY');
    assert(!loi.length, loi.join(' · '));
  });

  /*
   * HD-DAI: thẻ V3 và thẻ trường hợp — mỗi dòng ≤ 1 câu, Làm ≤ 3 bước, cả thẻ ≤ 90 chữ (PTA 15/11: mục tiêu ~80, chặn 90). Đếm "tiếng": tách dấu cách sau
   * khi bỏ thẻ <b>/<k> và chèn hạn; "-", "›", "→" không tính.
   */
  const TRAN_CHU = 90;
  const sach = (s: string) => hd.chenHan(s).replace(/<\/?[bk]>/g, '');
  const demChu = (s: string) => sach(s).split(/\s+/).filter((w: string) => /[\p{L}\p{N}]/u.test(w)).length;
  const soCau = (s: string) => (sach(s).replace(/…/g, '').match(/[.!?](?=\s|$)/g) ?? []).length;
  check(`HD-DAI · thẻ việc V3 + thẻ trường hợp: mỗi dòng ≤ 1 câu, Làm ≤ 3 bước, cả thẻ ≤ ${TRAN_CHU} chữ`, () => {
    const loi: string[] = [];
    const xet = (ten: string, dong: string[]) => {
      for (const d of dong) if (soCau(d) > 1) loi.push(`${ten}: dòng nhiều câu "${d}"`);
      const n = dong.reduce((a, d) => a + demChu(d), 0);
      if (n > TRAN_CHU) loi.push(`${ten}: ${n} chữ`);
    };
    for (const { vai, v } of moiThe()) {
      if (!laTheV3(v)) continue;
      if (v.buoc.length > 3) loi.push(`${vai}/${v.id}: Làm ${v.buoc.length} bước`);
      xet(`${vai}/${v.id}`, dongThe(v));
    }
    for (const { vai, x } of moiTinhHuong()) xet(`${vai}/${x.id}`, dongTh(x));
    assert(soCau('Một câu. Hai câu.') === 2 && demChu('Bấm <b>Lưu · bài tiếp ›</b>.') === 4, 'bộ đếm');
    assert(moiThe().some(({ v }) => laTheV3(v)), 'phải có ít nhất một thẻ V3 để phép này có nghĩa');
    assert(!loi.length, loi.join(' · '));
  });

  await checkAsync('HD-CO · /demo/session có laGvcn / coS theo phân công còn hiệu lực (0 câu thêm — cùng principal)', async () => {
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    try {
      const phien = async (userId: number) => {
        const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
        const cookie = (s.headers.get('set-cookie') ?? '').split(';')[0];
        return (await (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { headers: { cookie } })).json()) as any;
      };
      const cn = await phien(P.coreTeacher.userId);
      assert(cn.laGvcn === true, `GVCN mẫu: laGvcn ${cn.laGvcn}`);
      const bm = await phien(P.subjectTeacher.userId);
      const coCore = P.subjectTeacher.assignments.some((a: any) => a.isCore && (!a.effectiveTo || a.effectiveTo >= TODAY) && a.effectiveFrom <= TODAY);
      assert(bm.laGvcn === coCore, `GVBM mẫu: laGvcn ${bm.laGvcn}`);
      assert(typeof bm.coS === 'boolean' && typeof cn.coS === 'boolean', 'coS là boolean');
    } finally { may.close(); }
  });

  /* ---------------------------------------------------------------- HD3-1 khung */
  await checkAsync('HD3-1 · mã chèn hạn = chữ của bản Hạn mặc định đang hiệu lực; mã sai giữ nguyên; dòng việc → thẻ theo người giữ', async () => {
    /* Không đặt lại nguồn Hạn mặc định ở đây (phép QTV2 dùng nguồn chung): so với chữ dựng từ `hanTai` đang hiệu lực. */
    const han: any = await import('../../../shared/domain/hanMacDinh.ts');
    const thu = ['', '', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy', 'Chủ nhật'];
    const ct = han.hanTai('cham_test');
    assert(ct.tuanLech !== 1 || hd.chenHan('Hết {han:cham_test}.') === `Hết ${thu[ct.thu]} tuần sau.`, hd.chenHan('Hết {han:cham_test}.'));
    assert(hd.chenHan('{han:xac_nhan_case.ngayGap}') === `${han.hanTai('xac_nhan_case').ngayGap} ngày`, hd.chenHan('{han:xac_nhan_case.ngayGap}'));
    assert(hd.chenHan('{han:ghi_kq_pa}') === `${han.hanTai('ghi_kq_pa').kyTuan} tuần`, hd.chenHan('{han:ghi_kq_pa}'));
    assert(hd.chenHan('{han:khong_co} {han:cham_test.ngay}') === '{han:khong_co} {han:cham_test.ngay}', 'mã / trường lạ giữ nguyên cho HD-HAN bắt');
    assert(hd.chenHan('{hang:tinh_hinh} · {hang:khong_co}') === `${han.HAN_HANG.tinh_hinh} ngày · {hang:khong_co}`, 'mã chèn hằng ngoài cấu hình (15 mục 8.2)');
    /* Đợt 90 (N625): số ngày ở thẻ Phối hợp SOS = hạn việc Chọn bước tính thật (việc sinh sau mốc). */
    const sosMd: any = await import('../../../shared/domain/sos.ts'), { daysBetween }: any = await import('../../../shared/domain/display.ts');
    const the = hd.HUONG_DAN.gv.lam.find((v: any) => v.id === 'phoi-hop-sos'), soNgay = daysBetween('2027-01-04', sosMd.hanPhoiHop('chon_buoc_sos', '2027-01-04T03:00:00.000Z'));
    assert(soNgay === 2 && hd.chenHan(the.han).startsWith(`Chọn bước: ${soNgay} ngày sau chốt,`), `thẻ Phối hợp SOS: ${hd.chenHan(the.han)} · hạn thật ${soNgay} ngày`);
    const cua = hd.theCuaViec('gv', 'score', true);
    assert(cua?.the.id === 'nhap-diem' && cua.vai === 'gv', 'GV mở Nhập điểm → thẻ Nhập điểm của GV');
    assert(hd.theCuaViec('ql', 'score', false)?.vai === 'gv', 'QL mở việc Nhập điểm của GV → thẻ gốc của GV (dải làm thay)');
    assert(hd.maViec({ group: 'score', key: 'score:cham-speaking|cc' }) === 'cham_speaking', 'việc chung Chấm Speaking có loại riêng');
  });

  /* ---------------------------------------------------------------- HD-NHO */
  const GV = P.subjectTeacher.userId as number;
  const cot = () => (conn.prepare('SELECT da_xem_huong_dan FROM users WHERE id = ?').get(GV) as any).da_xem_huong_dan;
  check('HD-NHO · migrate prHd chạy lặp được (lần hai không làm gì)', () => {
    const a: string[] = [];
    migratePrHd(conn, a);
    migratePrHd(conn, a);
    assert(a.length === 0, `cột đã có từ schema, không được thêm lại: ${a.join(' · ')}`);
    assert(cot() === null, 'tài khoản demo chưa mở hướng dẫn');
  });

  await checkAsync('HD-NHO · HD3-1: PATCH /me/profile { daXemHuongDan: số phiên bản } nhớ theo tài khoản, không lùi; true cũ = 1; /demo/session trả số; giá trị khác → 400', async () => {
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    try {
      const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: GV }) });
      const cookie = (s.headers.get('set-cookie') ?? '').split(';')[0];
      const goi = (url: string, init: RequestInit = {}) => fetch(`http://127.0.0.1:${cong}/api${url}`, { ...init, headers: { 'content-type': 'application/json', cookie } });
      const phien = async () => ((await (await goi('/demo/session')).json()) as any).daXemHuongDan;
      const vua = async (v: unknown) => goi('/me/profile', { method: 'PATCH', body: JSON.stringify({ daXemHuongDan: v }) });
      assert(await phien() === 0, 'chưa mở → 0');
      for (const sai of ['co', 0, 1.5, 1000, false]) { const r = await vua(sai); assert(r.status === 400, `${JSON.stringify(sai)} phải 400 (${r.status})`); }
      assert((await vua(true)).ok && cot() === 1, `true cũ → 1 (${cot()})`);
      assert((await vua(hd.PHIEN_BAN_HD)).ok && cot() === hd.PHIEN_BAN_HD, `phiên bản hiện tại (${cot()})`);
      assert((await vua(1)).ok && cot() === hd.PHIEN_BAN_HD, `không lùi phiên bản (${cot()})`);
      assert(await phien() === hd.PHIEN_BAN_HD, 'phiên trả số phiên bản');
    } finally {
      may.close();
      conn.prepare('UPDATE users SET da_xem_huong_dan = NULL WHERE id = ?').run(GV);
    }
  });
}
