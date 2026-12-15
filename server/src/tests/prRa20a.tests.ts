/**
 * PHÉP KIỂM PR-20a (rà toàn web 16/12 — `02-ke-hoach-sua.md` PR-20a): Công việc — danh sách, tab, số.
 *  RA20a-1 K2-04 / C3 · H1: số tab bỏ bài Speaking chấm chéo (= tổng các mục = `demDongViec`), `tong` giữ tab khi chỉ có chấm chéo; chip "Lớp của tôi" có Hồ sơ
 *  RA20a-2 K2-14 / H3: việc vừa làm trừ tại máy (`boVuaLam` → `demDongViec`) — badge menu, Nhắc việc, ô Việc của tôi một số, không GET lại `/my-work`
 *  RA20a-3 B3-08 · B3-10: Bàn giao — tên môn ghép ", " (không vỡ theo " · "); bàn giao đã xong có tên phân biệt (môn / đổi GV)
 *  RA20a-4 web: K3-26 một dấu " · " · K2-11 tên em ở dòng gộp một em, không "Quá hạn" lặp · K2-19 một nhãn "Xong" · K3-25 so phạm vi mặc định theo vai ·
 *          K3-23 ẩn ô Chờ duyệt số 0 · A11 Head / GĐCN "Chọn người" (máy chủ: `prV34Nguoi` N141-1/2/6)
 */
export async function runPrRa20aTests(t: any) {
  const { check, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/tongQuan.ts');
  const { KHOA_CHAM_SPEAKING, laViecChamCheo } = await import('../../../shared/domain/gopViec.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  console.log('\nPR-20a · Công việc: danh sách, tab, số');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');

  check('RA20a-1 · K2-04: badgeTab.n bỏ chấm chéo (= demDongViec.n), `tong` gồm chấm chéo; chip Lớp của tôi có Hồ sơ', () => {
    const ds = [
      { key: 'a', studentId: 1, urgency: 'overdue' }, { key: 'b', studentId: 2, urgency: 'normal' },
      { key: KHOA_CHAM_SPEAKING, studentId: null, urgency: 'overdue' },
    ];
    const b = d.badgeTab(ds);
    const cheo = ds.filter((x) => laViecChamCheo({ key: x.key }));
    assert(cheo.length === 1, 'mẫu phải có một dòng chấm chéo: ' + JSON.stringify(cheo));
    assert(b.n === 2 && b.n === d.demDongViec(ds).n && b.tong === 3 && b.quaHan === 1, JSON.stringify(b));
    const chiCheo = d.badgeTab([ds[2]]);
    assert(chiCheo.n === 0 && chiCheo.tong === 1, 'chỉ chấm chéo: n 0, tong 1 (tab vẫn hiện): ' + JSON.stringify(chiCheo));
    assert(/\(x\.badge!\.tong \?\? x\.badge!\.n\) > 0/.test(doc('web/src/modules/congViec/HoTroHocVienTab.tsx')), 'tab giữ theo `tong`');
    assert(/\['ho-so', t\('Hồ sơ'\)\]/.test(doc('web/src/modules/congViec/LopCuaToi.tsx')), 'chip Hồ sơ');
  });

  check('RA20a-2 · K2-14: boVuaLam bỏ dòng / việc con vừa làm; số sau trừ = demDongViec của danh sách còn lại; web nối daLam → badge', () => {
    const dong = [
      { key: 'x', studentId: 1, urgency: 'overdue', mine: true },
      { key: 'g', studentId: null, urgency: 'overdue', mine: true, con: [{ key: 'g1', studentId: 1, urgency: 'overdue', mine: true }, { key: 'g2', studentId: 2, urgency: 'overdue', mine: true }] },
      { key: 'y', studentId: 3, urgency: 'normal', mine: true },
    ];
    assert(d.boVuaLam(dong, new Set()) === dong, 'không việc vừa làm: giữ nguyên mảng (không tính lại)');
    const sau = d.boVuaLam(dong, new Set(['x', 'g1']));
    assert(sau.length === 2 && sau[0].key === 'g' && sau[0].con.length === 1 && sau[0].con[0].key === 'g2', JSON.stringify(sau));
    assert(d.boVuaLam(dong, new Set(['g1', 'g2'])).every((r: any) => r.key !== 'g'), 'hết việc con → bỏ dòng');
    assert(d.demDongViec(sau).quaHan < d.demDongViec(dong).quaHan, 'số quá hạn giảm');
    const app = doc('web/src/App.tsx'), lib = doc('web/src/lib/viecCuaToi.ts'), tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/useViecSauLam\(viecGv/.test(app) && /<ViecCuaToiCtx\.Provider value=\{sauLam\.summary\}>/.test(app) && /<NhacViec dong=\{sauLam\.dong/.test(app), 'App: badge · ô Việc của tôi · Nhắc việc đọc bản đã trừ');
    assert(/boVuaLam\(ban\.dong, an\)/.test(lib) && /demDongViec\(/.test(lib), 'cùng hàm demDongViec như máy chủ demSo');
    assert(/danhDauVuaLam\(it\.key, true\)/.test(tab) && /danhDauVuaLam\(k, false\)/.test(tab), 'daLam đánh dấu · Hoàn tác gỡ');
  });

  check('RA20a-3 · B3-08 · B3-10: Bàn giao — tên môn ghép ", " (đang chờ); đã xong ghi môn / đổi GV', () => {
    xoaNho();
    const ds: any[] = (myWork(P.admin, {} as any) as any).dong ?? [];
    const bg = ds.flatMap((x: any) => (x.con?.length ? [x, ...x.con] : [x])).filter((x: any) => x.key?.startsWith('ban_giao_mon:'));
    assert(bg.every((x: any) => !/^Bàn giao môn [^·]+ · [A-Z]\d? ·/.test(x.tieuDe)), 'môn không còn tách " · ": ' + JSON.stringify(bg.map((x: any) => x.tieuDe)));
    const dx = doc('server/src/phanTich/viecDaXong.ts');
    assert(/`Bàn giao môn \$\{skillShort\(r\.mon\)\}`/.test(dx) && /'Bàn giao đổi GV'/.test(dx), 'viecDaXong: tên bàn giao đã xong phân biệt');
    const ds2 = doc('web/src/modules/congViec/DanhSachViec.tsx');
    assert(/B3-10/.test(ds2) && /if \(boNgucCanh\) return \[lead, tenBg\]\.filter\(Boolean\)/.test(ds2), 'dòng bàn giao đã xong giữ tên việc');
    assert(/B3-08/.test(ds2) && /x\.includes\(' → '\)/.test(ds2), 'dòng bàn giao đang chờ giữ tên em → lớp đích');
    void conn;
  });

  check('RA20a-4 · web: một dấu " · " (K3-26) · tên em dòng gộp một em, không "Quá hạn" lặp (K2-11) · một nhãn Xong (K2-19) · mặc định theo vai (K3-25) · Chờ duyệt ẩn ô 0 (K3-23) · Chọn người (A11)', () => {
    const ds = doc('web/src/modules/congViec/DanhSachViec.tsx');
    assert(!/\$\{tuanTin\} - /.test(ds) && /\$\{tuanTin\} · \$\{phan\[0\]\}/.test(ds) && !/' - '/.test(ds), 'K3-26: không còn " - " sau tuần');
    assert(/const tenEm = gop && emCon === 1 \? it\.con!\[0\]\.studentName : it\.studentName/.test(ds) && /motEm \? tenEm : tenNut/.test(ds), 'K2-11: tên em');
    assert(/x\.toLowerCase\(\) !== t\('quá hạn'\)\.toLowerCase\(\)/.test(ds), 'K2-11: bỏ mẩu Quá hạn');
    assert(!/sr-only">\{t\('Đã hoàn thành'\)\}/.test(ds) && (ds.match(/sr-only">\{t\('Xong'\)\}/g) ?? []).length === 2, 'K2-19: một nhãn Xong');
    const tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/const nguoiMacDinh = laCx \|\| laGdcn \|\| laLeadBpxl \? macDinhCx : 'toi'/.test(tab) && /coPhamVi && nguoi !== nguoiMacDinh/.test(tab)
      && /nguoi === 'tat-ca' && nguoiMacDinh !== 'tat-ca'/.test(tab), 'K3-25: so mặc định theo vai');
    assert(/coVai\('system_admin'\) \|\| coVai\('manager'\) \|\| coVai\('branch_director'\) \? t\('Chọn người'\)/.test(tab), 'A11: Head / GĐCN "Chọn người"');
    assert(/c\.key === 'tat-ca' \|\| phan === c\.key \|\| dem\?\.\[c\.key\] !== 0/.test(doc('web/src/modules/duyet/HopChoDuyet.tsx')), 'K3-23: ẩn ô số 0 trừ ô đang chọn');
  });
}
