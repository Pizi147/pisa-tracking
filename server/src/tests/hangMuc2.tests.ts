/**
 * PHÉP KIỂM N427 (chủ SP 24/12, khung `thiet-ke/v69/hang-muc.html`): hạng mục công việc hai tầng, thêm tay ở Quản trị.
 *  · HM-1 … HM-4: việc tay nằm đúng mục nhỏ; tổng số việc ở tab, Tổng quan, hồ sơ GV, chuông không đổi; Lưu trữ không có hai tiêu đề "Khác" giống nhau.
 *  · HM-5, HM-6: hộp chọn hai cột — lưu đúng `hang_muc` + `group_id`, máy chủ từ chối mục sai.
 *  · HM-7 … HM-10: Quản trị › Hạng mục — quyền, thứ tự, nhật ký, số việc giao tay.
 */
import { napDanhSach, chuCua } from './prDot25d.tests.ts';

/** Bảng Luật của `ke-hoach.md`: mục nhỏ có sẵn, đúng thứ tự ("+" = chỗ của mục tự thêm). */
const LUAT: Record<string, string> = {
  'van-hanh': 'Báo cáo PH · Học viên / Phụ huynh · Giáo trình · Giáo viên · Tutor · + · Khác',
  'y-thuc': 'Vi phạm · Phối hợp SOS · Trao đổi với PH · + · Khác',
  'ho-so': 'Chuyển lớp · Lộ trình · Xét kỳ vọng sau lên FT · Thi thật · Bổ sung hồ sơ · Phân công · + · Khác',
  'cham-diem': 'Mock Test · Progress / Final · Checkpoint · + · Khác',
  'case-hoc-thuat': 'Mô tả Case · Phương án · Kết quả PA · + · Khác',
};
/** Khoá Khác của từng hạng mục lớn — `hang_muc` của mục tự thêm (Vận hành: NULL). */
const KHAC: Record<string, string | null> = { 'van-hanh': null, 'y-thuc': 'khac-yt', 'ho-so': 'khac-hs', 'cham-diem': 'khac-cham', 'case-hoc-thuat': 'khac-case' };

export async function runHangMuc2Tests(t: any) {
  const { checkAsync, assert, conn, TODAY, P, addDays } = t;
  console.log('\nN427 · hạng mục công việc hai tầng');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const mg: any = await import('../worklist/mgmttasks.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { viecTayXongCuaToi } = await import('../worklist/giaoViec.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number, CP = mot(`SELECT id FROM branches WHERE code = 'CP'`).id as number;
  const qt = P.admin, ql = P.mbManager, gvcn = P.coreTeacher;
  let so = 0;
  const tao = (p: any, o: Record<string, unknown> = {}) => mg.createMgmtTask(p, { title: `Việc hạng mục ${++so}`, branchId: MB, assigneeUserId: gvcn.userId, due: addDays(TODAY, 5), ...o });
  const viec = (p: any, id: number) => { xoaNho(); return ((myWork(p) as any).items as any[]).find((x) => x.key === `mgmt:${id}`); };
  /** Thêm một mục nhỏ rồi trả dòng của nó. */
  const them = (p: any, lon: string, ten: string, branchId: number | null = null) => mg.taoNhom(p, { ten, branchId, hangMuc: KHAC[lon] }).rows.find((g: any) => g.ten === ten && g.branchId === branchId && d.lonCuaHangMuc(g.hangMuc) === lon);
  const nhomKhoa = (khoa: string) => mot('SELECT id, ten FROM task_groups WHERE khoa = ?', khoa);

  await checkAsync('HM-1 · mỗi hạng mục lớn đúng danh sách mục nhỏ, đúng thứ tự; mục tự thêm (chung + riêng chi nhánh) đứng trước Khác; danh sách việc xếp cùng thứ tự', () => thu(() => {
    nhu(Object.keys(LUAT).length, d.NHOM_VIEC.length, 'đủ năm hạng mục lớn');
    for (const lon of Object.keys(LUAT)) {
      them(qt, lon, `Chung ${lon}`); them(qt, lon, `Riêng ${lon}`, MB);
      const muc = d.mucNhoCua(lon, mg.listNhom(qt).rows), mong = LUAT[lon].replace('+', `Chung ${lon} · Riêng ${lon}`).split(' · ');
      nhu(muc.map((m: any) => m.ten), mong, lon);
      /* Mỗi mục một việc, đưa vào ngược thứ tự → `chiaMucTab` ra lại đúng thứ tự, đúng tên. */
      const dong = muc.map((m: any, i: number) => ({ key: `mgmt:${i}`, group: m.nhom || m.hangMuc !== 'bc-ph' ? 'mgmt' : 'bao_cao_ph', urgency: 'normal', due: TODAY, studentId: null, hangMuc: m.hangMuc, nhomViec: m.nhom })).reverse();
      nhu(d.chiaMucTab(dong).map((m: any) => m.label), mong, `${lon}: danh sách việc`);
      assert(dong.every((x: any) => d.tabCuaViec(x) === lon), `${lon}: có dòng rơi sang tab khác`);
    }
    for (const k of ['giao', 'khac', 'cham-cheo', 'nhan-case']) assert(!d.laHangMucCv(k), `${k} không phải hạng mục chọn được`);
    for (const k of ['khac-yt', 'khac-hs', 'khac-cham', 'khac-case']) assert(d.laHangMucCv(k), `${k} chọn được`);
  }));

  await checkAsync('HM-2 · việc tay: không hạng mục → Vận hành › Khác; nhóm Giáo trình → Giáo trình; mục tự thêm của Ý thức → tab Ý thức; mục đã ẩn giữ việc cũ; dòng chỉ ghi tên mục khi chia theo hạn', () => thu(async () => {
    const noi = (id: number) => { const x = viec(gvcn, id), [m] = d.chiaMucTab([x]); return `${d.tabCuaViec(x)} › ${m.label}`; };
    const gt = nhomKhoa('curriculum');
    nhu(noi(tao(ql).id), 'van-hanh › Khác', 'không hạng mục');
    const vGt = tao(ql, { groupId: gt.id }).id;
    nhu(noi(vGt), 'van-hanh › Giáo trình', 'nhóm khởi đầu');
    const kt = them(qt, 'y-thuc', 'Khen thưởng');
    const vKt = tao(ql, { hangMuc: 'khac-yt', groupId: kt.id }).id;
    nhu(noi(vKt), 'y-thuc › Khen thưởng', 'mục tự thêm của Ý thức');
    nhu(noi(tao(ql, { hangMuc: 'khac-yt' }).id), 'y-thuc › Khác', 'Khác của Ý thức');
    mg.suaNhom(qt, kt.id, { an: true });
    nhu(noi(vKt), 'y-thuc › Khen thưởng', 'mục đã ẩn: việc cũ vẫn ở mục đó');
    /* Dòng `task_groups` cũ gắn thẳng vào mục nhỏ (N226) = mục tự thêm của hạng mục lớn chứa mục đó. */
    const cu = mg.taoNhom(qt, { ten: 'Nhắc trang phục', hangMuc: 'vi-pham' }).rows.find((g: any) => g.ten === 'Nhắc trang phục');
    nhu(noi(tao(ql, { hangMuc: 'vi-pham', groupId: cu.id }).id), 'y-thuc › Nhắc trang phục', 'nhóm cũ của mục Vi phạm');
    assert(d.mucNhoCua('y-thuc', mg.listNhom(qt).rows).some((m: any) => m.ten === 'Nhắc trang phục'), 'nhóm cũ có trong danh sách mục của Ý thức');

    const ve = await napDanhSach(), x = viec(gvcn, vGt);
    const chu = (muc: any[]) => chuCua(ve({ muc, dem: new Map(muc.map((m: any) => [m.key, { n: m.items.length, quaHan: 0, ganHan: 0 }])), soHien: 10, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong: () => false, theoDoi: () => false }));
    const dem = (s: string) => s.split('Giáo trình').length - 1;
    nhu(dem(chu(d.chiaMucTab([x]))), 1, 'chia theo loại: tên mục chỉ ở đầu mục');
    nhu(dem(chu(d.chiaMucHan([x], TODAY))), 1, 'chia theo hạn: tên mục ở dòng');
  }));

  await checkAsync('HM-3 · tổng dòng các mục = số ở tab = Tổng quan = hồ sơ GV = chuông, trước và sau khi chuyển việc sang mục tự thêm; Tổng quan đếm việc tay một ô theo hạng mục lớn', () => thu(() => {
    const so4 = () => {
      xoaNho();
      const dong = (myWork(gvcn) as any).dong as any[], cua = d.dongCuaToi(dong);
      const chuong = new Map(d.gomViecTheoTab(dong, TODAY).map((g: any) => [g.tab, g.n])), hoSo = new Map(d.demViecTheoNhom(cua).map((g: any) => [g.nhom, g.n]));
      const theoTab: Record<string, number> = {};
      for (const tab of d.TAB_CV) {
        const ds = cua.filter((x: any) => d.tabCuaViec(x) === tab), n = d.demDongViec(ds).n;
        const muc = d.chiaMucTab(ds).reduce((s: number, m: any) => s + d.demDongViec(m.items).n, 0);
        nhu([muc, chuong.get(tab) ?? 0, hoSo.get(tab)], [n, n, n], `tab ${tab} [mục, chuông, hồ sơ GV]`);
        theoTab[tab] = n;
      }
      const tq = d.nhomTheoGv(d.donViDem(cua).filter((x: any) => !d.laViecChamCheo(x) && !d.laDuyetHanVh(x)));
      const tong = d.demDongViec(cua).n;
      nhu([Object.values(theoTab).reduce((a, b) => a + b, 0), tq.reduce((s: number, g: any) => s + g.loai.reduce((k: number, [, n]: any) => k + n, 0), 0)], [tong, tong], '[Σ tab, Σ Tổng quan] = tổng');
      return { theoTab, tq };
    };
    const ids = [tao(ql).id, tao(ql).id], yt = [tao(ql, { hangMuc: 'khac-yt' }).id, tao(ql, { hangMuc: 'khac-yt' }).id];
    const truoc = so4();
    mg.editMgmtTask(ql, ids[0], { groupId: them(qt, 'van-hanh', 'Tủ sách').id });
    mg.editMgmtTask(ql, yt[0], { hangMuc: 'khac-yt', groupId: them(qt, 'y-thuc', 'Khen thưởng').id });
    const sau = so4();
    nhu(sau.theoTab, truoc.theoTab, 'số theo tab trước / sau');
    nhu(sau.tq.map((g: any) => g.loai), truoc.tq.map((g: any) => g.loai), 'số theo loại ở Tổng quan trước / sau');
    nhu([d.loaiTq(viec(gvcn, ids[0])), d.loaiTq(viec(gvcn, ids[1])), d.nhanLoaiTq(d.loaiTq(viec(gvcn, yt[0])))], ['van-hanh', 'van-hanh', 'Ý thức & phối hợp'], 'ô Tổng quan mang tên hạng mục lớn');
  }));

  await checkAsync('HM-4 · Lưu trữ có việc ở hai mục Khác → hai tiêu đề khác nhau; một hạng mục lớn thì chỉ "Khác"', () => thu(() => {
    const a = tao(ql).id, b = tao(ql, { hangMuc: 'khac-yt' }).id;
    for (const id of [a, b]) mg.updateMgmtTask(gvcn, id, { progress: 'done' });
    const ds = viecTayXongCuaToi(gvcn.userId, addDays(TODAY, -1), TODAY).filter((x) => [`mgmt:${a}`, `mgmt:${b}`].includes(x.key));
    nhu(d.gopLuuTru(ds).map((m: any) => m.label), ['Ý thức & phối hợp · Khác', 'Vận hành · Khác'], 'Lưu trữ');
    nhu(d.chiaMucTab(ds.filter((x) => x.key === `mgmt:${a}`)).map((m: any) => m.label), ['Khác'], 'một hạng mục lớn');
  }));

  /** Chỗ của một việc đọc lại từ panel: "hạng mục lớn · mục nhỏ" + cột đã lưu. */
  const cho = (id: number) => { const v = mg.mgmtTaskDetail(ql, id), r = mot('SELECT hang_muc, group_id FROM tasks WHERE id = ?', id); return { ten: d.tenNoi(v.hangMuc, v.groupName), luu: [r.hang_muc, r.group_id] }; };
  const lsNoi = (id: number) => (mg.mgmtTaskDetail(ql, id).lichSu as any[]).filter((l) => ['noi', 'hang_muc', 'group_id'].includes(l.truong)).map((l) => (l.noi ?? []).map((x: any) => d.tenNoi(x.hangMuc, x.nhom)).join(' → '));

  await checkAsync('HM-5 · tạo và sửa việc ở mục có sẵn, mục tự thêm, Khác của cả năm hạng mục lớn: lưu đúng hang_muc + group_id, đọc lại đúng chữ; mỗi lần lưu một dòng lịch sử "A → B"', () => thu(() => {
    const sua = tao(ql).id, mongLs: string[] = [];
    let truoc = 'Vận hành · Khác';
    for (const lon of Object.keys(LUAT)) {
      them(qt, lon, `Chung ${lon}`);
      const muc = d.mucNhoCua(lon, mg.listNhom(ql).rows);
      for (const m of [muc[0], muc.find((x: any) => x.ten === `Chung ${lon}`), muc[muc.length - 1]]) {
        const mong = { ten: `${d.nhanTabCv(lon)} · ${m.ten}`, luu: [m.hangMuc, m.nhom?.id ?? null] }, gui = { hangMuc: m.hangMuc, groupId: m.nhom?.id ?? null };
        nhu(cho(tao(ql, gui).id), mong, `tạo ở ${mong.ten}`);
        mg.editMgmtTask(ql, sua, gui);
        nhu(cho(sua), mong, `sửa sang ${mong.ten}`);
        mongLs.push(`${truoc} → ${mong.ten}`); truoc = mong.ten;
      }
    }
    nhu(lsNoi(sua), mongLs, 'lịch sử');
  }));

  await checkAsync('HM-6 · mục của hạng mục khác, mục đã ẩn, mục của chi nhánh khác, khoá lạ → máy chủ từ chối, câu dùng chữ "hạng mục", việc không đổi', () => thu(() => {
    const kt = them(qt, 'y-thuc', 'Khen thưởng'), an = them(qt, 'y-thuc', 'Đã ẩn'), cn = them(qt, 'y-thuc', 'Của Cẩm Phả', CP);
    mg.suaNhom(qt, an.id, { an: true });
    const id = tao(ql).id, soViec = mot('SELECT COUNT(*) n FROM tasks').n;
    for (const [ten, gui] of [['hạng mục khác', { hangMuc: 'khac-hs', groupId: kt.id }], ['gửi thiếu hạng mục', { groupId: kt.id }], ['đã ẩn', { hangMuc: 'khac-yt', groupId: an.id }],
      ['chi nhánh khác', { hangMuc: 'khac-yt', groupId: cn.id }], ['không có', { hangMuc: 'khac-yt', groupId: 999999 }], ['khoá lạ', { hangMuc: 'giao' }]] as [string, Record<string, unknown>][]) {
      for (const f of [() => tao(ql, gui), () => mg.editMgmtTask(ql, id, gui)]) {
        let e: any = null;
        try { f(); } catch (x) { e = x; }
        assert(e?.status === 400 && /hạng mục/i.test(e.message) && !/nhóm|loại việc/i.test(e.message), `${ten}: ${e?.status} ${e?.message}`);
      }
    }
    nhu([cho(id).ten, mot('SELECT COUNT(*) n FROM tasks').n], ['Vận hành · Khác', soViec], 'việc không đổi, không sinh việc');
  }));

  const { chayTrongRequest, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const nk: any = await import('../platform/nhatKyQuanTri.ts');
  const loi = (f: () => unknown): string => { try { f(); return '200'; } catch (x: any) { return `${x.status} ${x.message}`; } };
  /** Tên mục tự thêm đang hiện của một hạng mục lớn, đúng thứ tự Quản trị thấy. */
  const tuThem = (lon: string) => d.mucNhoCua(lon, mg.listNhom(qt).rows).filter((m: any) => m.nhom && !m.nhom.an && !m.nhom.khoa).map((m: any) => m.ten);

  await checkAsync('HM-7 · Quản trị thêm, đổi tên, ẩn, hiện, xếp mục ở cả năm hạng mục lớn; Head và GV gọi thẳng đường ghi cho mục dùng chung → 403; tên trống, tên trùng trong cùng hạng mục lớn → 400', () => thu(() => {
    for (const lon of Object.keys(LUAT)) {
      const a = them(qt, lon, 'Tủ sách'), b = them(qt, lon, 'Sự kiện');
      mg.suaNhom(qt, a.id, { ten: 'Tủ truyện' }); mg.suaNhom(qt, b.id, { doi: -1 });
      nhu(tuThem(lon), ['Sự kiện', 'Tủ truyện'], `${lon}: đổi tên + ▲`);
      mg.suaNhom(qt, b.id, { an: true }); nhu(tuThem(lon), ['Tủ truyện'], `${lon}: ẩn`);
      mg.suaNhom(qt, b.id, { an: false }); nhu(tuThem(lon), ['Sự kiện', 'Tủ truyện'], `${lon}: hiện lại đúng chỗ cũ`);
      for (const p of [ql, gvcn]) for (const [ten, f] of Object.entries({
        thêm: () => mg.taoNhom(p, { ten: 'Lạ', branchId: null, hangMuc: KHAC[lon] }), 'đổi tên': () => mg.suaNhom(p, a.id, { ten: 'Lạ' }),
        ẩn: () => mg.suaNhom(p, a.id, { an: true }), xếp: () => mg.suaNhom(p, a.id, { doi: -1 }) })) assert(loi(f).startsWith('403'), `${lon} · ${p === ql ? 'Head' : 'GV'} ${ten}: ${loi(f)}`);
      nhu(tuThem(lon), ['Sự kiện', 'Tủ truyện'], `${lon}: bị từ chối thì không đổi`);
      /* Trùng tên: không phân biệt hoa thường (cả chữ có dấu), kể cả mục có sẵn và "Khác". */
      const coSan = LUAT[lon].split(' · ')[0];
      for (const ten of ['TỦ TRUYỆN', coSan.toUpperCase(), 'khác']) {
        assert(/^400 .*cùng tên/.test(loi(() => them(qt, lon, ten))), `${lon}: thêm "${ten}" ${loi(() => them(qt, lon, ten))}`);
        assert(/^400 .*cùng tên/.test(loi(() => mg.suaNhom(qt, b.id, { ten }))), `${lon}: đổi tên thành "${ten}"`);
      }
      assert(/^400 .*phải có tên/.test(loi(() => them(qt, lon, '  '))), `${lon}: tên trống`);
      /* Người khác vừa đổi tên (`tenCu` = tên lúc mở ô sửa) → 409, không đè. */
      assert(loi(() => mg.suaNhom(qt, a.id, { ten: 'Tủ mới', tenCu: 'Tủ sách' })).startsWith('409'), `${lon}: tên cũ đã khác`);
      nhu(tuThem(lon), ['Sự kiện', 'Tủ truyện'], `${lon}: 409 thì không đổi`);
      mg.suaNhom(qt, a.id, { ten: 'Tủ mới', tenCu: 'Tủ truyện' }); nhu(tuThem(lon), ['Sự kiện', 'Tủ mới'], `${lon}: đúng tên cũ thì đổi`);
    }
    /* Mục riêng: hai chi nhánh được cùng tên; dòng cũ gắn vào mục nhỏ (N226) cũng tính là cùng hạng mục lớn. */
    them(qt, 'van-hanh', 'Kho', MB); assert(loi(() => them(qt, 'van-hanh', 'Kho', CP)) === '200', 'hai chi nhánh cùng tên');
    mg.taoNhom(qt, { ten: 'Nhắc trang phục', hangMuc: 'vi-pham' });
    assert(loi(() => them(qt, 'y-thuc', 'nhắc trang phục')).startsWith('400'), 'trùng với dòng cũ của mục Vi phạm');
  }));

  await checkAsync('HM-8 · ▲▼ chỉ đổi chỗ trong cùng hạng mục lớn và cùng phạm vi; bỏ qua mục đã ẩn; mục tự thêm luôn đứng sau bốn mục khởi đầu', () => thu(() => {
    const id: Record<string, number> = {};
    for (const [ten, lon, cn] of [['MB 1', 'van-hanh', MB], ['Chung 1', 'van-hanh', null], ['CP 1', 'van-hanh', CP], ['Ý 1', 'y-thuc', null], ['MB 2', 'van-hanh', MB], ['Chung ẩn', 'van-hanh', null], ['Chung 2', 'van-hanh', null], ['Ý 3', 'y-thuc', null]] as [string, string, number | null][]) id[ten] = them(qt, lon, ten, cn).id;
    id['Ý cũ'] = mg.taoNhom(qt, { ten: 'Ý cũ', hangMuc: 'vi-pham' }).rows.find((g: any) => g.ten === 'Ý cũ').id;
    const xep = (ten: string, doi: 1 | -1, lon: string, mong: string[]) => { mg.suaNhom(qt, id[ten], { doi }); nhu(tuThem(lon), mong, `${ten} ${doi < 0 ? '▲' : '▼'}`); };
    mg.suaNhom(qt, id['Chung ẩn'], { an: true });
    xep('MB 2', -1, 'van-hanh', ['MB 2', 'Chung 1', 'CP 1', 'MB 1', 'Chung 2']);
    xep('MB 2', -1, 'van-hanh', ['MB 2', 'Chung 1', 'CP 1', 'MB 1', 'Chung 2']);
    xep('CP 1', 1, 'van-hanh', ['MB 2', 'Chung 1', 'CP 1', 'MB 1', 'Chung 2']);
    xep('Chung 2', -1, 'van-hanh', ['MB 2', 'Chung 2', 'CP 1', 'MB 1', 'Chung 1']);
    xep('Chung 2', 1, 'van-hanh', ['MB 2', 'Chung 1', 'CP 1', 'MB 1', 'Chung 2']);
    xep('Ý cũ', -1, 'y-thuc', ['Ý 1', 'Ý cũ', 'Ý 3']);
    xep('Ý 1', -1, 'y-thuc', ['Ý 1', 'Ý cũ', 'Ý 3']);
    const dau = () => d.mucNhoCua('van-hanh', mg.listNhom(qt).rows).filter((m: any) => m.nhom?.khoa).map((m: any) => m.ten);
    const goc = dau();
    xep('Chung 1', -1, 'van-hanh', ['MB 2', 'Chung 1', 'CP 1', 'MB 1', 'Chung 2']); nhu(dau(), goc, 'mục tự thêm không vượt mục khởi đầu');
    mg.suaNhom(qt, nhomKhoa('tutor').id, { doi: 1 }); nhu(dau(), goc, 'mục khởi đầu cuối không xuống dưới mục tự thêm');
    mg.suaNhom(qt, nhomKhoa('tutor').id, { doi: -1 }); nhu(dau(), [goc[0], goc[1], goc[3], goc[2]], 'bốn mục khởi đầu đổi chỗ với nhau được');
  }));

  await checkAsync('HM-9 · Nhật ký mục `hang-muc`: đủ bốn loại dòng (thêm vào đâu, đổi tên từ đâu, ẩn, hiện); mục khác không lẫn; Head xem được, GV 403', () => thu(() => {
    const a = them(qt, 'y-thuc', 'Khen'), xem = (p: any, muc?: string) => nk.nhatKyQuanTri(p, { muc, gioiHan: 8 }).dong as any[];
    mg.suaNhom(qt, a.id, { ten: 'Khen thưởng' }); mg.suaNhom(qt, a.id, { an: true }); mg.suaNhom(qt, a.id, { an: false }); them(qt, 'van-hanh', 'Tủ sách', MB);
    const gon = (ds: any[]) => ds.map((x) => [x.viec, x.doiTuong, ...x.truong.map((y: any) => [y.ten, y.cu, y.moi])]);
    const mong = [['task_group.create', 'Tủ sách', ['Vào', null, 'Vận hành']], ['task_group.show', 'Khen thưởng'], ['task_group.hide', 'Khen thưởng'],
      ['task_group.rename', 'Khen thưởng', ['Tên', 'Khen', 'Khen thưởng']], ['task_group.create', 'Khen', ['Vào', null, 'Ý thức & phối hợp']]];
    nhu(gon(xem(qt, 'hang-muc')).slice(0, 5), mong, 'Quản trị'); nhu(gon(xem(ql, 'hang-muc')).slice(0, 5), mong, 'Head');
    nhu(xem(qt).slice(0, 5).map((x) => x.muc), Array(5).fill('hang-muc'), 'nhật ký chung ghi đúng tên mục');
    for (const m of nk.MUC_NHAT_KY) assert(xem(qt, m).every((x) => x.viec.startsWith('task_group.') === (m === 'hang-muc')), `mục ${m} lẫn dòng`);
    assert(loi(() => xem(gvcn, 'hang-muc')).startsWith('403'), 'GV');
  }));

  await checkAsync('HM-10 · `?dem=1`: thêm đúng một câu SQL; số việc từng mục khớp danh sách việc giao tay đang mở (không tính việc xong, việc con, việc tự giao của người khác); người không quản lý không có số', () => thu(() => {
    const kt = them(qt, 'y-thuc', 'Khen thưởng'), an = them(qt, 'van-hanh', 'Đã ẩn');
    const gui = [{}, {}, { groupId: nhomKhoa('curriculum').id }, { hangMuc: 'khac-yt', groupId: kt.id }, { hangMuc: 'khac-yt' }, { hangMuc: 'vi-pham' }, { groupId: an.id }, { branchId: CP, hangMuc: 'khac-hs', assigneeUserId: null }];
    const ids = gui.map((g) => tao(qt, g).id);
    mg.suaNhom(qt, an.id, { an: true });
    conn.prepare("UPDATE tasks SET progress = 'done' WHERE id = ?").run(ids[1]);
    tao(ql, { parentTaskId: ids[0] }); tao(gvcn, { hangMuc: 'khac-yt' });
    const cau = (f: () => unknown): number => chayTrongRequest('GET', () => { const a = soCauSql(); f(); return soCauSql() - a; });
    for (const [ai, p] of [['Quản trị', qt], ['Head', ql]] as [string, any][]) {
      const mong: Record<string, number> = {};
      for (const r of mg.listMgmtTasks(p, {}).rows.filter((x: any) => !['done', 'stopped'].includes(x.progress))) {
        const k = r.groupId ? `nhom:${r.groupId}` : r.hangMuc ? d.chuanHangMuc(r.hangMuc) : 'khac';
        mong[k] = (mong[k] ?? 0) + 1;
      }
      const dem = mg.listNhom(p, null, true).dem, xep = (o: any) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1));
      nhu(xep(dem), xep(mong), ai);
      nhu([dem[`nhom:${kt.id}`], dem[`nhom:${an.id}`], dem['vi-pham'] >= 1, dem['khac-hs'] ?? 0], [1, 1, true, p === qt ? 1 : 0], `${ai}: từng mục`);
      nhu(cau(() => mg.listNhom(p, null, true)) - cau(() => mg.listNhom(p)), 1, `${ai}: số câu thêm`);
      assert(!('dem' in mg.listNhom(p)), `${ai}: không xin thì không đếm`);
    }
    assert(!('dem' in mg.listNhom(gvcn, null, true)) && cau(() => mg.listNhom(gvcn, null, true)) === cau(() => mg.listNhom(gvcn)), 'GV: không đếm');
  }));
}
