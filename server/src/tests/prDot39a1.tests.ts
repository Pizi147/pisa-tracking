/**
 * Đợt 39a-1 (N495 ⑫, khung v75): cây Công việc bốn hạng mục — việc chấm, Phối hợp SOS, Tình hình học tập, Xét kỳ vọng nằm trong Học thuật.
 * Khoá cũ (việc tay đã lưu, link đã gửi) vẫn đọc được; quyền không đổi. Mỗi ca có ghi dữ liệu chạy trong giao dịch cuộn lại; hàm web chạy thật (esbuild).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot39a1Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const moViec: any = await import('../worklist/moViec.ts');
  const hoSo: any = await import('../giaoVien/hoSo.ts');
  const tq: any = await import('../worklist/tongQuan.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 39a-1 — cây bốn hạng mục');
  const goc = fileURLToPath(new URL('../../../../', import.meta.url));
  const web = (tep: string) => readFileSync(`${goc}web/src/modules/${tep}`, 'utf8');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const viecCua = (p: any, o: object = {}) => { xoaNho(); return mywork.myWork(p, o) as { items: any[]; dong: any[] }; };
  const QL = P.mbManager, GVCN = P.coreTeacher, HT = 'case-hoc-thuat';
  const MB = conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get().id as number, LOP = classId('MB FT 101') as number;
  let so = 0;
  const taiKhoan = (role: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d39a1.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d39a1', fullName: `Thử D39a1 ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number);
  const tao = (hangMuc: string | null, them: object = {}) => mg.createMgmtTask(QL, { title: `Việc tay D39a1 ${++so}`, branchId: MB, hangMuc, assigneeUserId: GVCN.userId, due: addDays(TODAY, 2), ...them });
  const dongTay = (id: number) => viecCua(GVCN).items.find((x) => x.key === `mgmt:${id}`);

  /** Nhóm của từng loại việc TRƯỚC đợt này (chép từ bảng cũ) — mốc để biết chỗ nào phải giữ nguyên. */
  const NHOM_TRUOC: Record<string, string> = {
    score: 'cham-diem', cause: HT, ghi_nhan_xet: HT, xem_nx_s: HT, nhan_case: HT, no_plan: HT, xac_nhan_pa: HT, ghi_ket_qua_pa: HT, mini_test: HT,
    yt_xu_ly: 'y-thuc', yt_thuc_hien: 'y-thuc', khai_bac: 'y-thuc', yt_tra_lai: 'y-thuc', phoi_hop_sos: 'y-thuc', meeting_xep_lich: 'y-thuc', meeting_ket_qua: 'y-thuc',
    bao_ph_yt: 'y-thuc', phoi_hop: 'y-thuc', phoi_hop_tvv: 'y-thuc', yt_hoi_tinh_hinh: 'y-thuc', ban_giao: 'ho-so', nhan_tin: 'ho-so', chot_len_ft: 'ho-so', ky_vong_dau_ra: 'ho-so',
    thi_that: 'ho-so', buoc_tiep: 'ho-so', missing_data: 'ho-so', bo_sung_ho_so: 'ho-so', no_owner: 'ho-so', bao_cao_ph: 'van-hanh', bc_ph_qua_han: 'van-hanh', bc_ph_dot: 'van-hanh', mgmt: 'van-hanh',
  };
  const LOAI = Object.keys(NHOM_TRUOC), viecGia = (group: string, o: object = {}) => ({ group, key: `${group}:1`, ...o });

  // ---------------------------------------------------------------- 1. Cây
  check('D39a1-1 cây · bốn hạng mục đúng tên; Học thuật 10 mục (N500 đã bỏ mục MT cũ), Chấm Test đứng đầu; mỗi hạng mục một "Khác"', () => {
    assert(d.NHOM_VIEC.map((k: string) => `${k}=${d.NHOM_VIEC_LABEL[k]}`).join(' | ') === `${HT}=Học thuật | y-thuc=Ý thức & PH | ho-so=Hồ sơ & lộ trình | van-hanh=Vận hành`, JSON.stringify(d.NHOM_VIEC_LABEL));
    const HOC = ['cham-test', 'cham-cheo', 'nhan-case', 'mo-ta', 'pa', 'kq-pa', 'phoi-hop', 'tinh-hinh', 'ky-vong', 'khac-case'];
    const TEN = ['Chấm Test', 'Speaking chung', 'Nhận Case', 'Mô tả Case', 'Phương án', 'Kết quả PA', 'Phối hợp SOS', 'Tình hình học tập', 'Xét kỳ vọng sau lên FT', 'Khác'];
    assert(d.MUC_CV.filter(([, , n]: any) => n === HT).map(([k]: any) => k).join() === HOC.join(), `mục Học thuật: ${d.MUC_CV.filter(([, , n]: any) => n === HT).map(([k]: any) => k)}`);
    assert(HOC.map(d.nhanMucCv).join() === TEN.join(), `tên mục: ${HOC.map(d.nhanMucCv)}`);
    assert(d.MUC_CV.filter(([, , n]: any) => n === 'y-thuc').map(([k]: any) => k).join() === 'vi-pham,bao-ph,khac-yt', 'mục Ý thức & PH');
    for (const n of d.NHOM_VIEC) assert(d.MUC_CV.filter(([k, , x]: any) => x === n && /^khac(-|$)/.test(k)).length === 1, `${n} phải có đúng một "Khác"`);
  });

  check('D39a1-1 cây · mỗi loại việc ra đúng một mục có trong cây; họp của lần xử lý vi phạm vẫn ở Vi phạm', () => {
    const co = new Set(d.MUC_CV.map(([k]: any) => k));
    for (const g of LOAI) assert(co.has(d.mucCuaViec(viecGia(g))) && d.NHOM_VIEC.includes(d.tabCuaViec(viecGia(g))), `${g} → ${d.mucCuaViec(viecGia(g))}`);
    for (const kind of ['mock', 'mt0', 'progress', 'final', 'checkpoint']) assert(d.mucCuaViec(viecGia('score', { kind })) === 'cham-test', `score ${kind} → ${d.mucCuaViec(viecGia('score', { kind }))}`);
    assert(d.mucCuaViec(viecGia('yt_hoi_tinh_hinh')) === 'tinh-hinh' && d.mucCuaViec(viecGia('phoi_hop_sos')) === 'phoi-hop', 'SOS, tình hình');
    assert(d.tabCuaViec(viecGia('meeting_ket_qua', { xuLyId: 5 })) === 'y-thuc' && d.tabCuaViec(viecGia('meeting_ket_qua')) === HT, 'họp vi phạm ở Ý thức, họp SOS ở Học thuật');
  });

  check('D39a1-1 cây · /my-work của GVCN, Head: tổng các hạng mục = Mọi việc, không dòng nào ngoài cây; Học thuật có cả việc chấm', thu(() => {
    for (const [p, o] of [[GVCN, {}], [QL, { nguoi: 'tat-ca' }]] as [any, object][]) {
      const { dong } = viecCua(p, o), n = (ds: any[]) => d.donViDem(ds).length;
      const theo = d.NHOM_VIEC.map((k: string) => n(dong.filter((x) => d.tabCuaViec(x) === k)));
      assert(theo.length === 4 && theo.reduce((a: number, b: number) => a + b, 0) === n(dong), `${p.fullName}: ${theo} ≠ ${n(dong)}`);
      const cham = dong.filter((x) => x.group === 'score');
      assert(cham.length > 0 && cham.every((x) => d.tabCuaViec(x) === HT), `${p.fullName}: việc chấm không ở Học thuật`);
    }
  }));

  // ---------------------------------------------------------------- 2. Khoá việc tay đã lưu
  check('D39a1-2 khoá cũ · việc tay đã lưu về đúng mục mới, vẫn sửa và lưu được; Quản trị đếm đủ; việc mới ở Khác lưu khac-case', thu(() => {
    for (const [cu, moi] of [['mock', 'cham-test'], ['pf', 'cham-test'], ['cp', 'cham-test'], ['khac-cham', 'khac-case'], ['phoi-hop', 'phoi-hop'], ['tinh-hinh', 'tinh-hinh'], ['ky-vong', 'ky-vong']]) {
      const v = tao(null);
      conn.prepare('UPDATE tasks SET hang_muc = ? WHERE id = ?').run(cu, v.id);
      const x = dongTay(v.id);
      assert(x && d.mucCuaViec(x) === moi && d.tabCuaViec(x) === HT, `${cu} → ${x && d.mucCuaViec(x)} · ${x && d.tabCuaViec(x)}`);
      assert(d.laHangMucCv(cu) && mg.editMgmtTask(QL, v.id, { note: `Sửa việc ${cu}` }).hangMuc === moi, `${cu}: sửa việc`);
      assert(mg.editMgmtTask(QL, v.id, { hangMuc: cu }).hangMuc === moi, `${cu}: web cũ gửi lại khoá cũ`);
    }
    const dem0 = mg.listNhom(QL, null, true).dem;
    for (const cu of ['pf', 'khac-cham']) conn.prepare('UPDATE tasks SET hang_muc = ? WHERE id = ?').run(cu, tao(null).id);
    xoaNho();
    const dem = mg.listNhom(QL, null, true).dem;
    assert(dem['cham-test'] === (dem0['cham-test'] ?? 0) + 1 && dem['khac-case'] === (dem0['khac-case'] ?? 0) + 1, `Quản trị: ${JSON.stringify([dem0, dem])}`);
    assert(d.khacCua(HT) === 'khac-case' && tao('khac-case').hangMuc === 'khac-case' && tao('cham-test').hangMuc === 'cham-test', 'việc mới ở Học thuật');
  }));

  check('D39a1-2 khoá cũ · mục tự thêm gắn khac-cham hiện dưới Học thuật, việc của nó cũng vậy', thu(() => {
    const id = Number(conn.prepare(`INSERT INTO task_groups (ten, thu_tu, an, branch_id, hang_muc, tao_luc) VALUES ('Chấm thử D39a1', 90, 0, NULL, 'khac-cham', ?)`).run(`${TODAY}T01:00:00.000Z`).lastInsertRowid);
    xoaNho();
    const g = mg.listNhom(QL, null).rows.find((x: any) => x.id === id);
    assert(g && d.lonCuaHangMuc(g.hangMuc) === HT && d.mucNhoCua(HT, [g]).some((x: any) => x.khoa === `nhom:${id}`), `mục tự thêm: ${JSON.stringify(g)}`);
    const v = tao(null);
    conn.prepare(`UPDATE tasks SET group_id = ?, hang_muc = 'khac-cham' WHERE id = ?`).run(id, v.id);
    const x = dongTay(v.id);
    assert(x && d.mucCuaViec(x) === `nhom:${id}` && d.tabCuaViec(x) === HT, `việc: ${JSON.stringify([x?.hangMuc, x && d.tabCuaViec(x)])}`);
  }));

  // ---------------------------------------------------------------- 3. Nơi suy từ nhóm
  check('D39a1-3 nơi suy từ nhóm · "học thuật" = đúng tập Chấm bài + Case cũ, không kéo SOS, tình hình, kỳ vọng', () => {
    for (const g of LOAI) assert(d.laViecHocThuat(viecGia(g)) === ['cham-diem', HT].includes(NHOM_TRUOC[g]) && d.laViecCham(viecGia(g)) === (g === 'score'), `${g}: ${d.laViecHocThuat(viecGia(g))}`);
    assert(d.laViecCham(viecGia('mgmt', { hangMuc: 'mock' })) && !d.laViecCham(viecGia('mgmt', { hangMuc: 'pa' })), 'việc tay');
    const ql = new Set([QL.userId]);
    for (const g of ['phoi_hop_sos', 'ky_vong_dau_ra', 'yt_hoi_tinh_hinh']) assert(mywork.viecQuanLy(viecGia(g, { ownerId: QL.userId }), ql) === true, `${g} của Head vẫn là việc quản lý`);
    for (const g of ['score', 'cause', 'no_plan']) assert(mywork.viecQuanLy(viecGia(g, { ownerId: QL.userId }), ql) === false, `${g} của Head là việc học thuật`);
  });

  check('D39a1-3 nơi suy từ nhóm · CX "Tất cả" vẫn thấy SOS, Tình hình học tập; không thấy việc chấm, Case của người khác', thu(() => {
    const hv = conn.prepare(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' LIMIT 1`).get(LOP).id;
    conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'tvv_gvcn', 'Thử D39a1', ?, ?, ?, 'mo')`).run(hv, LOP, QL.userId, `${TODAY}T01:00:00.000Z`, addDays(TODAY, 1));
    const { items } = viecCua(taiKhoan('cx'), { nguoi: 'tat-ca' }), co = new Set(items.map((x) => x.group));
    for (const g of ['phoi_hop_sos', 'yt_hoi_tinh_hinh', 'yt_xu_ly']) assert(co.has(g), `CX mất ${g}: ${[...co]}`);
    for (const g of ['score', 'cause', 'no_plan', 'ghi_ket_qua_pa', 'mini_test']) assert(!co.has(g), `CX thấy ${g}`);
  }));

  check('D39a1-3 nơi suy từ nhóm · quyền làm thay ở dòng SOS, Case không đổi; khối Ý thức của lớp giữ dòng SOS', thu(() => {
    const { items } = viecCua(QL, { nguoi: 'tat-ca' }), sos = items.filter((x) => x.group === 'phoi_hop_sos'), cs = items.filter((x) => ['cause', 'no_plan', 'xac_nhan_pa'].includes(x.group) && x.ownerId && x.classId);
    assert(sos.length > 0 && cs.length > 0, 'bộ mẫu thiếu SOS / Case');
    const [ql, gvbm] = [mywork.lamThayCua(QL, items), mywork.lamThayCua(P.sTeacher, sos)];
    assert(sos.filter((x) => x.ownerId).every(ql) && cs.some(ql), 'Head làm thay SOS và Case');
    assert(!sos.some(gvbm), 'GV bộ môn không làm thay SOS');
    for (const g of LOAI) assert(d.laViecYThucLop(viecGia(g)) === (NHOM_TRUOC[g] === 'y-thuc'), `khối Ý thức của lớp: ${g}`);
    assert(d.laViecYThucLop(viecGia('meeting_ket_qua', { xuLyId: 3 })) && !d.laViecYThucLop(viecGia('bao_ph_yt', { nhomChuyenLop: { lopId: 1 } })), 'họp vi phạm có, báo PH Chuyển lớp không');
  }));

  check('D39a1-3 nơi suy từ nhóm · Vận hành: bài chấm cộng vào Học thuật, tổng "Chưa làm" không đổi; "Việc đúng hạn" đủ tab; Tổng quan ghi "chấm"', () => {
    /* Bảng dựng cột theo `NHOM_VIEC`: hàng "Chưa có người giữ" lấy cột theo khoá, không theo số thứ tự (bốn nhóm thì cot[9] trống → sập trang). */
    assert(!/cot\[[3-9]\]/.test(web('phanTich/BangVanHanh.tsx')), 'bảng Vận hành lấy cột theo số thứ tự');
    assert(d.nhomVh('bai', '') === HT && Object.keys(d.nhomRong()).join() === d.NHOM_VIEC.join(), `bài → ${d.nhomVh('bai', '')}`);
    const nhom = d.nhomRong(), cho = [['bai', ''], ['bai', ''], ['viec', 'cause'], ['viec', 'phoi_hop_sos'], ['viec', 'yt_xu_ly'], ['bcph', 'bao_cao_ph']];
    for (const [l, k] of cho) nhom[d.nhomVh(l, k)].chua += 1;
    const g = d.gopVh({ vai: { gv: { dung: 0, muon: 0, chua: 0, quaHan: 0, nhom } } });
    assert(g.chuaLam === cho.length && g.nhom[HT].chua === 4, `tổng ${g.chuaLam}, Học thuật ${g.nhom[HT].chua}`);
    for (const x of LOAI) assert(d.TAB_VIEC_HAN.includes(d.tabViecHanCua(x)), `tab của ${x}`);
    assert(d.tabViecHanCua('phoi_hop_sos') === 'case' && d.tabViecHanCua('yt_hoi_tinh_hinh') === 'y-thuc', 'tab SOS, tình hình');
    for (const kind of ['mock', 'progress', 'checkpoint']) assert(d.loaiTq(viecGia('score', { kind })) === 'cham', `Tổng quan: ${kind}`);
    assert(d.loaiTq(viecGia('no_plan')) === 'pa' && d.nhanLoaiTq('cham') === 'chấm', 'Tổng quan: PA');
  });

  check('D39a1-3 nơi suy từ nhóm · Lưu trữ: việc chấm MT mới trước, còn lại của Học thuật theo HV, kỹ năng rồi MT mới', () => {
    const v = (group: string, ten: string, mt: number, kn: string[] = []) => ({ ...viecGia(group), key: `${group}:${ten}:${mt}:${kn}`, tieuDe: '', studentId: 1, studentName: ten, classId: 1, classCode: 'MB FT 101', contextLabel: `MT${mt}`, attemptNo: mt, kyNang: kn, urgency: 'normal', due: null, ownerId: 1 });
    const thu2 = (ds: any[]) => d.gopLuuTru(ds)[0].lop[0].items.map((x: any) => `${x.studentName}${x.attemptNo}`).join();
    assert(thu2([v('score', 'An', 1), v('score', 'Bình', 3), v('score', 'An', 2)]) === 'Bình3,An2,An1', 'chấm');
    assert(thu2([v('phoi_hop_sos', 'Bình', 3), v('phoi_hop_sos', 'An', 1), v('phoi_hop_sos', 'An', 2)]) === 'An2,An1,Bình3', 'SOS');
  });

  // ---------------------------------------------------------------- 4. Link cũ
  check('D39a1-4 link cũ · ?nhom= cũ về Học thuật; đường /test/cham và ô "Bài quá hạn" chỉ mở việc chấm, tổng bài = số ở ô', thu(() => {
    for (const k of ['cham-diem', 'cham-cheo', 'mock', 'pf', 'cp', 'xep-lich', 'kq-meeting', 'phoi-hop', 'tinh-hinh', 'ky-vong']) assert(d.tabTuThamSo(k) === HT, `${k} → ${d.tabTuThamSo(k)}`);
    assert(d.tabTuThamSo('bao-ph') === 'y-thuc' && d.tabTuThamSo('sau-thi') === 'ho-so', 'khoá cũ khác giữ');
    assert(d.DUONG_CHAM_CU === '/cong-viec?loai=score', d.DUONG_CHAM_CU);
    assert(d.duongChamCu(new URLSearchParams('lop=5'), { workOps: true }) === '/cong-viec?loai=score&nguoi=tat-ca&lop=5' && d.duongChamCu(new URLSearchParams(), { workChamDiem: true }) === '/cong-viec?nhom=diem&nguoi=tat-ca', d.duongChamCu(new URLSearchParams('lop=5'), { workOps: true }));
    const o = tq.tongQuanQuanLy(QL, {}).canXuLy.find((x: any) => x.metricId === 'bai-qua-han-nhap-diem'), q = new URLSearchParams(String(o?.den).split('?')[1]);
    assert(o && q.get('loai') === 'score' && !q.has('nhom') && q.get('loc') === 'qua-han', `ô Bài quá hạn: ${o?.den}`);
    const mo = viecCua(QL, { nguoi: 'tat-ca' }).dong.filter((x) => x.group === q.get('loai') && (q.get('khung') === 'tat-ca' || !x.khung || x.khung === q.get('khung')) && d.khopLocNhanh(x, 'qua-han', TODAY));
    const pv = d.demPhamVi(mo, true, { loc: 'qua-han', homNay: TODAY });   // số ở dòng phạm vi của trang Công việc
    assert(mo.length > 0 && pv.so === o.n && pv.donVi === 'bài cần chấm', `mở ra ${pv.so} ${pv.donVi}, ô ghi ${o.n}`);
  }));

  check('D39a1-4 link cũ · khoá dòng gộp mock / pf / cp và Tình hình đã gửi vẫn mở đúng việc', () => {
    const v = (group: string, sid: number | null, o: object = {}) => ({ ...viecGia(group, o), key: `${group}:${sid}`, tieuDe: '', studentId: sid, studentName: `HV ${sid}`, classId: 7, classCode: 'MB FT 101', contextLabel: '', urgency: 'normal', due: null, ownerId: 3 });
    for (const [muc, kind] of [['mock', 'mock'], ['pf', 'progress'], ['cp', 'checkpoint']]) {
      const x = v('score', null, { kind });
      assert(moViec.timDongTheoKhoa([v('cause', 1), x], `gop:${muc}:score:7:u3`) === x, `gop:${muc}:score`);
    }
    const th = v('yt_hoi_tinh_hinh', 4);
    assert(moViec.timDongTheoKhoa([v('bao_ph_yt', 4), th], 'gop:bao-ph:yt_hoi_tinh_hinh:7:u3') === th, 'gop:bao-ph:yt_hoi_tinh_hinh');
    assert(moViec.timDongTheoKhoa([th], 'gop:bao-ph:yt_hoi_tinh_hinh:8:u3') === undefined, 'lớp khác không khớp');
  });

  check('D39a1-4 link Tổng quan · họp nằm ở hai tab: link "Meeting" và ô của Head mở Mọi việc, không sót họp vi phạm; "Case chưa PA" chỉ mở việc đặt PA', () => {
    const sos = viecGia('meeting_ket_qua'), vp = viecGia('meeting_ket_qua', { xuLyId: 5 });
    assert(d.tabCuaLoai('meeting_ket_qua') === 'tat-ca' && d.tabCuaLoai('meeting_xep_lich') === 'tat-ca' && d.tabCuaLoai('no_plan') === HT, 'tab của `loai=`');
    assert(d.locCongViecCua('meeting', [sos, vp]) === 'nhom=tat-ca', `hai tab: ${d.locCongViecCua('meeting', [sos, vp])}`);
    assert(d.locCongViecCua('meeting', [vp]) === 'nhom=y-thuc' && d.locCongViecCua('meeting', [sos]) === `nhom=${HT}`, 'một tab');
    assert(d.locCongViecCua('case', [viecGia('no_plan')]) === 'loai=no_plan' && d.locCongViecCua('diem', [viecGia('score')]) === 'loai=score', 'Case, Điểm');
    const tqv = web('worklist/TongQuanVai.tsx');
    assert(!tqv.includes('nhom=kq-meeting') && tqv.includes('/cong-viec?loai=meeting_ket_qua') && tqv.includes('locCongViecCua(c, h.o[c]!.viec)'), 'Tổng quan chưa dùng link mới');
    assert(/params\.get\('loai'\) \? tabCuaLoai\(/.test(web('congViec/HoTroHocVienTab.tsx')), 'Công việc chưa mở theo tabCuaLoai');
  });

  // ---------------------------------------------------------------- 5. Admin ở hồ sơ GV
  check('D39a1-5 Admin ở hồ sơ GV · chỉ thấy việc chấm ở số và ở danh sách, kể cả gửi nhom=case-hoc-thuat; Head thấy cả Case, SOS', thu(() => {
    const admin = taiKhoan('office_admin'), GV = P.subjectTeacher.userId as number;
    const goi = (p: any, nhom?: string, qh?: boolean) => { xoaNho(); return hoSo.oHoSoGv(p, GV, { cot: 'viec', nhom, qh }); };
    const soCua = (p: any) => { xoaNho(); return hoSo.viecCuaGv(p, GV) as { nhom: string; n: number; quaHan: number }[]; };
    xoaNho();
    const cua = mywork.viecCuaNguoi(QL, GV).dong as any[], coLoai = (g: string) => cua.some((x) => x.group === g);
    assert(coLoai('score') && coLoai('no_plan') && coLoai('phoi_hop_sos'), `GV mẫu thiếu loại việc: ${[...new Set(cua.map((x) => x.group))]}`);
    const cham = d.demDongViec(cua.filter((x) => x.group === 'score'));
    assert(JSON.stringify(soCua(admin)) === JSON.stringify([{ nhom: HT, n: cham.n, quaHan: cham.quaHan }]), `số Admin ${JSON.stringify(soCua(admin))} ≠ ${cham.n}`);
    for (const nhom of [undefined, HT, 'cham-diem']) assert(goi(admin, nhom).n === cham.n, `danh sách Admin (nhom=${nhom}): ${goi(admin, nhom).n} ≠ ${cham.n}`);
    assert(goi(admin, 'y-thuc').n === 0 && goi(admin, HT, true).n === cham.quaHan, 'nhóm khác rỗng, quá hạn đúng số');
    const head = soCua(QL).find((x) => x.nhom === HT)!;
    assert(head.n > cham.n && goi(QL, HT).n === head.n, `Head: ${head.n} · ${goi(QL, HT).n}`);
  }));

  // ---------------------------------------------------------------- 6. Chip (hàm web chạy thật)
  const { build } = await import('esbuild');
  const goi = await build({ entryPoints: [`${goc}web/src/modules/congViec/LopCuaToi.tsx`], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', alias: { '@shared': `${goc}shared` }, loader: { '.css': 'empty', '.woff2': 'empty', '.svg': 'empty' },
    logLevel: 'silent', banner: { js: `import { createRequire as taoYeuCau } from 'node:module'; const require = taoYeuCau(${JSON.stringify(import.meta.url)});` } });
  const lct: any = await import(`data:text/javascript;base64,${Buffer.from(goi.outputFiles[0].contents).toString('base64')}`);
  const v = (group: string, sid: number | null, o: object = {}) => ({ ...viecGia(group, o), key: `${group}:${sid}:${JSON.stringify(o)}`, tieuDe: '', studentId: sid, studentName: `HV ${sid}`, classId: 7, classCode: 'MB FT 101', contextLabel: '', urgency: 'normal', due: null, ownerId: 3, mine: true });

  check('D39a1-6 chip · lớp có 2 việc chấm, 1 Case → một chip "Học thuật 3"; Speaking chung không đếm; bốn chip đúng tên', () => {
    const cham = [v('score', null, { kind: 'mock', soBai: 9 }), v('score', null, { kind: 'progress', soBai: 4 })], cs = v('cause', 1);
    const cheo = { ...v('score', null, { kind: 'mock' }), key: 'score:x|cc' };
    assert(d.laViecChamCheo(cheo), 'việc mẫu phải là chấm chéo');
    const ra = (ds: any[]) => lct.chipViecLop(ds, 7).map((c: any) => `${c.nhan} ${c.so}`).join(' | ');
    assert(ra([...cham, cs, cheo]) === 'Học thuật 3', ra([...cham, cs, cheo]));
    assert(lct.chipViecLop([...cham, cs], 7)[0].doc === '3 việc', `rê chuột: ${lct.chipViecLop([...cham, cs], 7)[0].doc}`);
    assert(ra([cs, v('yt_xu_ly', 1), v('ban_giao', 1), v('bao_cao_ph', null)]) === 'Học thuật 1 | Ý thức & PH 1 | Hồ sơ 1 | Vận hành 1', ra([cs, v('yt_xu_ly', 1), v('ban_giao', 1), v('bao_cao_ph', null)]));
    assert(ra([v('meeting_xep_lich', 1)]) === 'Xếp lịch họp 1', 'BPXL giữ tên việc');
    const vp = v('meeting_xep_lich', 2, { xuLyId: 5 });
    assert(ra([vp]) === 'Xếp lịch họp 1' && lct.chipViecEm([vp])[0].nhan === 'Xếp lịch họp', `họp vi phạm: ${ra([vp])}`);
    assert(ra([vp, v('yt_xu_ly', 1)]) === 'Ý thức & PH 2', `lẫn việc khác: ${ra([vp, v('yt_xu_ly', 1)])}`);
  });

  check('D39a1-6 chip · khối lớp không lọc bỏ việc chấm; cột HV bỏ việc chấm trước khi đếm chip; tab Ý thức của lớp đếm dòng khối', () => {
    const khoi = web('classes/ThanhViecLop.tsx'), hv = web('students/DanhSachHvLop.tsx'), lop = web('classes/ClassOverviewPage.tsx');
    assert(!khoi.includes('cham-diem') && /chipViecLop\(data\?\.dongToi \?\? \[\], classId, moCaDong\);/.test(khoi), 'khối lớp còn lọc việc chấm');
    assert(/filter\(\(x\) => !laViecCham\(x\)\)/.test(hv) && lct.chipViecEm([v('cause', 1)]).map((c: any) => `${c.nhan} ${c.so}`).join() === 'Học thuật 1', 'cột HV');
    assert(!lop.includes('chipViecLop') && lop.includes('laViecYThucLop') && web('yThuc/ClassYThucCard.tsx').includes('laViecYThucLop'), 'khối Ý thức của lớp theo mục');
  });
}
