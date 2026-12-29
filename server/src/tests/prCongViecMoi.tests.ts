/**
 * Đợt Công việc mới (N337, N338, N341 — mockup `thiet-ke/v54/cong-viec-vuot-khung.html`): cột mục bên trái, "Mọi việc" chia theo hạn, Đang theo dõi có chi nhánh.
 */
import { existsSync, readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCongViecMoiTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nCông việc mới · cột mục, Mọi việc theo hạn');
  const d: any = await import('../../../shared/domain/index.ts');

  /* ---------------------------------------------------------------- Việc 1 */
  const v = (key: string, due: string | null, urgency = 'normal', them: object = {}) => ({ key, group: 'cause', urgency, due, studentId: 1, ...them });
  const chia = (ds: any[], homNay: string) => d.chiaMucHan(ds, homNay).map((m: any) => `${m.key}:${m.items.map((x: any) => x.key).join('')}`).join(' ');

  check('CVM-1 · chiaMucHan: sáu khoảng hạn, mục rỗng ẩn, số quá hạn chỉ ở mục Quá hạn', () => {
    const ds = [v('h', null), v('g', '2027-01-04'), v('f', '2027-01-03'), v('e', '2026-12-28'), v('d', '2026-12-27'), v('c', '2026-12-22T17:00'), v('b', '2026-12-22', 'today'), v('a', '2026-12-21', 'overdue')];
    assert(chia(ds, '2026-12-22') === 'han-qua:a han-hom-nay:bc han-tuan-nay:d han-tuan-sau:ef han-sau:g han-khong:h', chia(ds, '2026-12-22'));
    const m = d.chiaMucHan(ds, '2026-12-22');
    assert(m.map((x: any) => x.label).join('|') === 'Quá hạn|Hôm nay|Tuần này|Tuần sau|Sau đó|Chưa có hạn', m.map((x: any) => x.label).join('|'));
    assert(m.map((x: any) => x.quaHan).join('') === '100000', 'quá hạn chỉ đếm ở mục Quá hạn');
  });
  check('CVM-2 · chiaMucHan: Chủ nhật không có mục Tuần này; Khẩn hạn muộn đứng trên không Khẩn hạn sớm; hạn đã qua chưa tính quá hạn không mất dòng', () => {
    assert(chia([v('a', '2026-12-27', 'today'), v('b', '2026-12-28')], '2026-12-27') === 'han-hom-nay:a han-tuan-sau:b', chia([v('a', '2026-12-27'), v('b', '2026-12-28')], '2026-12-27'));
    assert(chia([v('a', '2026-12-23'), v('k', '2026-12-26', 'normal', { khan: true })], '2026-12-22') === 'han-tuan-nay:ka', 'Khẩn đứng trên');
    assert(chia([v('a', '2026-12-20')], '2026-12-22') === 'han-hom-nay:a', 'không mất dòng');
  });

  /* ---------------------------------------------------------------- Việc 2 (N337) */
  check('CVM-4 · Mọi việc: đủ dòng của mọi nhóm, tổng số = tổng các nhóm; bài Speaking chấm chéo đứng riêng ở cuối, không đếm', () => {
    const ds = [v('a', '2026-12-21', 'overdue', { group: 'score', kind: 'mock' }), v('b', '2026-12-23', 'normal', { group: 'cause' }), v('c', null, 'normal', { group: 'bo_sung_ho_so' }),
      v(d.KHOA_CHAM_SPEAKING, '2026-12-01', 'overdue', { group: 'score', studentId: null, soBai: 3 })];
    const m = d.chiaMoiViec(ds, '2026-12-22');
    assert(m.map((x: any) => x.key).join() === 'han-qua,han-tuan-nay,han-khong,cham-cheo', m.map((x: any) => x.key).join());
    const nhom = d.TAB_CV.map((k: string) => d.badgeTab(ds.filter((x) => d.tabCuaViec(x) === k)).n).reduce((a: number, b: number) => a + b, 0);
    assert(nhom === 3 && d.badgeTab(ds).n === 3 && m[0].quaHan === 1, `tổng nhóm ${nhom} · Mọi việc ${d.badgeTab(ds).n}`);
  });
  check('CVM-5 · Mọi việc lọc Đã hoàn thành: Tuần này · Tuần trước · Trước đó, mới nhất trước', () => {
    const m = d.chiaTuanXong([{ key: 'd', xong: '2026-12-01' }, { key: 'c', xong: '2026-12-20' }, { key: 'b', xong: '2026-12-21' }, { key: 'a', xong: null }], '2026-12-22');
    assert(m.map((x: any) => `${x.label}:${x.items.map((y: any) => y.key).join('')}`).join(' ') === 'Tuần này:ab Tuần trước:c Trước đó:d', JSON.stringify(m));
  });

  check('CVM-6 · mọi vai (TAB_CV và TAB_ADMIN) mở trang ở Mọi việc; danh sách, số đầu mục, "việc tiếp" cùng một hàm chia', () => {
    const m = readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    assert(d.TAB_ADMIN[0] === 'tat-ca' && d.NHAN_TAB_ADMIN['tat-ca'] === 'Mọi việc' && m.includes("chiChamDiem ? tabCuaAdmin(data?.dong ?? [], demDx) : ['tat-ca', ...TAB_CV]"), 'mục đầu của mọi vai');
    assert(m.includes("tabs.some((x) => x.key === tabUrl) ? tabUrl! : 'tat-ca'"), 'mặc định Mọi việc, kể cả link ?viec=');
    assert((m.match(/chiaTab\(dongCuaTab\(/g) ?? []).length === 2 && m.includes('tabThuTu.flatMap((k) => chenTheoViTri('), 'một hàm chia');
  });

  /* ---------------------------------------------------------------- Việc 3 (N338) */
  check('CVM-3 · cotSau: mở việc thu gọn, bấm thì theo tay, đóng việc về lựa chọn đã nhớ', () => {
    const s = (x: any) => `${+x.thu}${+x.tay}`;
    for (const nho of [false, true]) {
      assert(s(d.cotSau({ thu: nho, tay: false }, 'mo', nho)) === '10', 'mở việc → thu gọn');
      const mo = d.cotSau({ thu: true, tay: false }, 'bam', nho);
      assert(s(mo) === '01', 'bấm Mở rộng lúc đang mở việc');
      assert(s(d.cotSau(mo, 'dong', nho)) === `${+nho}0`, 'đóng việc → lựa chọn đã nhớ');
    }
  });

  check('CVM-7 · cột mục: mục đang chọn có aria-current, đọc được khi thu gọn; "Mọi việc" cùng số đầu trang; không còn hàng nhóm và cặp nút cũ', () => {
    const doc = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    const c = doc('web/src/modules/congViec/CotMuc.tsx'), tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/aria-current=\{x\.key === chon \|\| undefined\}/.test(c) && /aria-expanded=\{!thu\}/.test(c) && /<nav className="cv-cot-muc" aria-label=/.test(c), 'cột đọc được bằng máy đọc màn hình');
    assert(!/BangNhom|CapXem/.test(tab) && !existsSync('web/src/modules/congViec/BangNhom.tsx'), 'bỏ BangNhom, CapXem');
    assert(tab.includes("k === 'tat-ca' ? null : mauMuc(b)") && !/b\?\.tong/.test(tab), 'Mọi việc: `n` (không kể chấm chéo, T18)');
  });

  /* ---------------------------------------------------------------- Việc 5 */
  const { P, conn } = t as any;
  const giaoViec: any = await import('../worklist/giaoViec.ts'), theoDoi: any = await import('../worklist/theoDoiViec.ts'), tuyen: any = await import('../yThuc/tuyen.ts');
  const { xoaNho, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  check('CVM-8 · Đang theo dõi: việc lẻ, tuyến, việc chấm đều có chi nhánh đúng lớp của việc; mã lớp trong tab có id', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const c = conn.prepare(`SELECT id, class_id AS lop FROM assessment_attempts WHERE class_id IS NOT NULL LIMIT 1`).get();
      assert(c, 'seed có lượt thi có lớp');
      let coLe = 0, coTuyen = 0;
      for (const p of [P.mbManager, P.cpManager, P.coreTeacher, P.subjectTeacher]) {
        xoaNho();
        const v = trongBoNho(() => tuyen.voiTuyen(p, { nhom: [...giaoViec.viecTheoDoi(p).nhom, ...theoDoi.nhomTheoDoiViec(p)] }));
        const le = v.nhom.flatMap((g: any) => [...g.mo, ...g.vuaXong]);
        for (const x of [...le, ...v.tuyen]) {
          assert('cn' in x && (x.cn === null || Number.isInteger(x.cn)), `thiếu cn: ${x.loai} ${x.tieuDe}`);
          const lop = x.classCode && conn.prepare('SELECT id, branch_id AS cn FROM classes WHERE code = ?').get(x.classCode);
          if (!lop) continue;
          assert(x.cn === lop.cn, `${x.loai} · ${x.classCode}: cn ${x.cn}, lớp ở ${lop.cn}`);
          assert(v.lop[x.classCode] === lop.id, `mã ${x.classCode} không có id`);
        }
        coLe += le.filter((x: any) => x.cn != null).length; coTuyen += v.tuyen.filter((x: any) => x.cn != null).length;
      }
      assert(coLe > 0 && coTuyen > 0, `seed: việc lẻ ${coLe} · tuyến ${coTuyen}`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
  check('CVM-9 · Đang theo dõi: chia theo mục, trong mục xếp theo hạn (Đợt 42a), một chỗ lọc chi nhánh, việc không gắn chi nhánh luôn hiện', () => {
    const td = readFileSync('web/src/modules/congViec/TabTheoDoi.tsx', 'utf8');
    assert(!td.includes('chiaMucHan') && td.includes('mucCua(d) === k') && td.includes('xepTheoDoi(') && (td.match(/cn == null \|\| d\.cn == null \|\| d\.cn === cn/g) ?? []).length === 1, 'chia mục + lọc chi nhánh một chỗ');
  });

  /* ---------------------------------------------------------------- N349 */
  check('CVM-10 · N349 màu số cạnh mục: chỉ gần hạn → vàng; có quá hạn → đỏ; hạn ngày thứ 4, tạm dừng, dòng theo dõi báo cáo → màu thường', () => {
    const n = '2026-12-22', v = (key: string, due: string, x: any = {}) => ({ key, studentId: 1, group: 'bao_ph', urgency: due < n ? 'overdue' : due === n ? 'today' : 'normal', due, ...x });
    const mau = (...ds: any[]) => d.mauMuc(d.badgeTab(ds, n));
    assert(mau(v('a', '2026-12-22')) === 'vang' && mau(v('a', '2026-12-24')) === 'vang', 'hôm nay và hai ngày tới');
    assert(mau(v('a', '2026-12-25')) === null && mau() === null, 'ngày thứ 4, mục rỗng');
    assert(mau(v('a', '2026-12-23'), v('b', '2026-12-21')) === 'do', 'đỏ thắng vàng');
    assert(mau(v('a', '2026-12-23', { choGvSua: true })) === null, 'tạm dừng');
    assert(mau(v('bc-dot:1', '2026-12-23')) === null, 'Admin theo dõi báo cáo (N234)');
  });
  check('CVM-11 · N349 Chờ duyệt: `demHop.ganHan` = thẻ phải quyết hạn trong 3 ngày, không kể thẻ quá hạn và thẻ chỉ để biết', () => {
    const y = (loai: string, hanDuyet: string | null) => ({ loai, phanLoai: d.LOAI_YC_META[loai].phanLoai, hanDuyet });
    const quyet = Object.keys(d.LOAI_YC_META).find((k) => d.nhomCuaLoai(k) === 'can-quyet')!, biet = Object.keys(d.LOAI_YC_META).find((k) => d.nhomCuaLoai(k) === 'de-biet')!;
    const r = d.demHop([y(quyet, '2026-12-21'), y(quyet, '2026-12-22'), y(quyet, '2026-12-24'), y(quyet, '2026-12-25'), y(quyet, null), y(biet, '2026-12-22')], '2026-12-22');
    assert(r.tong === 5 && r.quaHan === 1 && r.ganHan === 2, JSON.stringify(r));
  });
  check('CVM-12 · N349 chỗ vẽ: Mọi việc và lọc Đã hoàn thành không tô; Hôm nay vàng cả chữ và số; mục khác chỉ số; Chờ duyệt cùng luật; Đang theo dõi chia mục nên màu chỉ ở ngày hạn từng dòng (khung v75)', () => {
    const doc = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    const tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx'), ds = doc('web/src/modules/congViec/DanhSachViec.tsx'), td = doc('web/src/modules/congViec/TabTheoDoi.tsx'), yc = doc('web/src/modules/duyet/DsDuyet.tsx');
    assert(tab.includes("const mau = k === 'tat-ca' ? null : mauMuc(b);") && tab.includes("if (tt === 'da') return { so: xongK };"), 'cột mục');
    assert(ds.includes("gan={mauMuc(d) !== 'vang' ? undefined : m.key === 'han-hom-nay' ? 'ca' : 'so'}") && ds.includes("gan === 'ca' ? 'text-soon'") && ds.includes("gan && i === 1 ? 'text-soon'"), 'đầu mục');
    assert(!td.includes('gan={') && (td.match(/mucHan\(han, hn\)|mucHan\(d\.han, hn\)/g) ?? []).length === 4 && yc.includes('dyc-gan'), 'Đang theo dõi, Chờ duyệt');
    assert(/\.cv-m-so\.vang \{ color: var\(--warn\)/.test(doc('web/src/index.css')), 'màu vàng');
  });

  /* ---------------------------------------------------------------- lỗi bắt được ở lượt bấm thử */
  check('CVM-13 · Admin kiêm TVV: việc nhóm thường có mục riêng trong cột, mọi việc đều thuộc một mục; Admin thường không thêm mục', () => {
    const diem = { group: 'score', key: 'score:1' }, sos = { group: 'sos', key: 'sos:1' };
    const co = d.tabCuaAdmin([diem, sos]);
    assert([diem, sos].every((x) => co.includes(d.tabAdminCua(x))) && co[0] === 'tat-ca' && co.at(-1) === 'van-hanh' && new Set(co).size === co.length, co.join(' '));
    assert(d.tabCuaAdmin([diem]).join() === d.TAB_ADMIN.join(), 'Admin thường');
  });
  check('CVM-14 · Duyệt hai dòng liền nhau: chặn theo từng dòng; "‹ Công việc" ở trang yêu cầu về mục Yêu cầu của tôi', () => {
    assert(readFileSync('web/src/modules/duyet/HopChoDuyet.tsx', 'utf8').includes('if (dangGui.has(y.id)) return;'), 'từng dòng');
    assert(readFileSync('web/src/modules/congViec/CongViecPage.tsx', 'utf8').includes('/cong-viec?nhom=yeu-cau'), 'đúng nguồn');
  });
  /* ---------------------------------------------------------------- danh sách gọn (N352, chủ SP 22/12) */
  check('CVM-15 · tên gọn = tên đệm + tên gọi; Thị / Văn thì họ + tên gọi; chữ không phải tên người giữ nguyên', () => {
    const ca: Record<string, string> = {
      'Trần Nguyễn Thử Mẫu': 'Thử Mẫu', 'Lê Thị Mẫu Thử': 'Mẫu Thử', 'Đoàn Thử Tên': 'Thử Tên', 'Nguyễn Thị Hà': 'Nguyễn Hà', 'Trần Văn Nam': 'Trần Nam', 'Lê Nam': 'Lê Nam',
      'Example Jay Name': 'Example', 'Foo Examplename': 'Foo', 'Chưa có người': 'Chưa có người', '13 HV': '13 HV', 'GV Speaking': 'GV Speaking', 'HV mới · Lê Bảo An': 'HV mới · Lê Bảo An', 'Lê Bảo An 2K9': 'Lê Bảo An 2K9', 'Lê Bảo An (part time)': 'Bảo An', '': '',
    };
    for (const [ten, gon] of Object.entries(ca)) assert(d.tenGon(ten) === gon, `${ten} → ${d.tenGon(ten)}`);
    assert(d.tenGon('Nguyễn Thị Hà'.normalize('NFD')) === 'Nguyễn Hà', 'chữ dấu rời');
  });
  check('CVM-16 · tên chỉ gọn khi khung việc đang mở (N524: mọi bề rộng danh sách, xem Đ55c-6a); tên đủ vẫn ở title', () => {
    const css = readFileSync('web/src/index.css', 'utf8'), ds = readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    assert(/\.co-pn \.cvA-v \.ten-du/.test(css) && /\.co-pn \.cvA-v \.ten-gon \{ display: inline; \}/.test(css) && !/^\s*\.cvA-v \.ten-/m.test(css), 'chỉ trong .co-pn');
    assert(ds.includes('title={(motEm ? tenEm : tenNut) || undefined}') && ds.includes('title={ten || undefined}><TenGon'), 'title');
  });
}
