/**
 * PR-39 (chủ SP 16/12, lô sau duyệt đêm): N244 ③④⑤ ảnh · ⑦ tab 0 việc ẩn số · Bàn giao môn hai số một nguồn · N252 bậc nhóm · N230 bỏ chip.
 * Câu logic [M] (docs/pta/cau-hoi-logic.md): C3 (một số ở mọi nơi) · K5 Hoàn tác gỡ ảnh · máy chủ kiểm chữ HOẶC ảnh.
 */
import fs from 'node:fs';

export async function runPrPR39Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nPR-39 — lô sau duyệt đêm 16/12');
  const doc = (p: string) => fs.readFileSync(p, 'utf8');

  check('⑦: tab / nút 0 việc không hiện số, không "–"', () => {
    for (const f of ['congViec/CotMuc.tsx', 'students/NhomLuuTru.tsx']) { const b = doc(`web/src/modules/${f}`); assert(/\{!!x\.so && /.test(b) && !/'–'/.test(b), `${f}: ẩn số khi 0`); }
    assert(!/\.cv-nhom-so\.rong/.test(doc('web/src/index.css')), 'bỏ lớp rong');
  });

  check('N230: panel Xác nhận xử lý không còn chip "Yêu cầu xử lý"', () => {
    assert(!/t\('Yêu cầu xử lý'\)/.test(doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx')), 'chip đã bỏ');
  });

  check('C3 Bàn giao môn: đầu panel đếm theo cờ máy chủ canGhi, theo HV (một HV hai lệnh = một HV)', () => {
    const w = doc('web/src/modules/classes/BanGiaoPanel.tsx');
    assert(/const can = \(e: PhieuEm, m: string\) => !!oMon\(e, m\)\?\.canGhi;/.test(w), 'can = canGhi');
    assert(/new Set\(dto\.ds\.filter\(\(e\) => mons\.some\(\(m\) => can\(e, m\)\)\)\.map\(\(e\) => e\.studentId\)\)/.test(w), 'đếm theo HV');
    assert(/!om\.canGhi && !cu \? oTrong\(`\$\{mDs\[i\]\.ngan\}  \$\{t\('Không cần bàn giao'\)\}`\)/.test(w), 'ô ngoài tập việc không gõ được (khớp a/b)');
  });

  check('N252: lô Trao đổi với PH — dòng danh sách và đầu panel cùng hàm nguonLoChung (HV khác bậc → bỏ bậc)', () => {
    const l = doc('web/src/modules/congViec/lamTaiCho.ts');
    assert(/export const nguonLoChung = /.test(l) && /return ds\.length === 1 \? p : p\.slice\(0, 1\);/.test(l), 'luật bậc chung');
    assert(/const nguonCua = \(it: WorkItem\) => nguonLoChung\(it\)/.test(doc('web/src/modules/congViec/PanelBaoPhNhieu.tsx')), 'đầu panel');
    assert(/gop \? \[it\.phu\.split\(' · '\)\[0\], \.\.\.nguonLoChung\(it\)\]/.test(doc('web/src/modules/congViec/DanhSachViec.tsx')), 'dòng danh sách');
  });

  check('N244 ④: ô Mô tả Case / Nội dung PA = OSoan có ảnh (OGoTuLuu anh); Esc bỏ ảnh mới dán; Bằng chứng không đếm ảnh của ô', () => {
    const tc = doc('web/src/modules/cases/TaiCho.tsx'), cp = doc('web/src/modules/cases/CasePanel.tsx');
    assert(/\) : anh \? \(\s*<OSoan /.test(tc) && /void anh\?\.huyMoi\(\)/.test(tc) && /anh\?\.chot\(\)/.test(tc), 'OGoTuLuu dùng OSoan khi có ảnh');
    assert(/useAnhO\(\{ ownerType: 'sos_case', ownerId: data\.id, khoi: 'mo_ta'/.test(cp) && /useAnhO\(\{ ownerType: 'case_intervention', ownerId: iv\.id, khoi: 'noi_dung'/.test(cp), 'hai ô');
    assert((cp.match(/anh=\{anh(Pa)?\}/g) ?? []).length === 2 && /filter\(laTepDong\)\.length/.test(cp), 'gắn ô + đếm Bằng chứng');
  });

  check('K7: ChipHan + QuaHan ra dd/mm/yy ở MỌI trang (hồ sơ HV "Việc cần làm" cũng vậy) — không phụ thuộc vùng HanNgan', () => {
    const nh = doc('web/src/ui/Nhan.tsx');
    const than = (ten: string) => nh.slice(nh.indexOf(`export function ${ten}(`), nh.indexOf('\n}\n', nh.indexOf(`export function ${ten}(`)));
    for (const ten of ['ChipHan', 'QuaHan']) {
      const b = than(ten);
      assert(/ngayNgan\(han\)/.test(b) && !/useNgayHan|ngayHien/.test(b), `${ten} dùng ngayNgan trực tiếp`);
    }
    assert(/<ChipHan /.test(doc('web/src/modules/students/hoSo/CanChuY.tsx')), 'khối Cần chú ý vẫn qua ChipHan');   // 23/12: thay dải Việc cần làm
    /* Người dùng bấm thử (B27): chỗ chung phía web — chip <Han>, hook hạn, ngày nghiệp vụ "ngắn"; dòng "xác nhận" bàn giao ở hồ sơ HV. */
    assert((doc('web/src/ui/Han.tsx').match(/\{han \? (?:ngayNgan\(han\)|kemGio\(ngayNgan\(han\), gio\)) : v\.han\}/g) ?? []).length === 2, 'Han: ngày hạn dd/mm/yy (cả trongBang)');
    assert(/export const useNgayHan = \(\) => ngayNgan;/.test(doc('web/src/ui/hanNgan.ts')), 'useNgayHan luôn dd/mm/yy');
    assert(/ngan: \(iso: string \| null \| undefined\) => ngayNgan\(iso\)/.test(doc('web/src/ui/ngayNghiepVu.ts')), 'useNgayNghiepVu().ngan dd/mm/yy');
    assert(/xác nhận \{ngay\}', \{ ai: [^}]+, ngay: ngayNgan\(bg\.ngayXacNhan\) \}/.test(doc('web/src/modules/classes/DaiChuyenLop.tsx')), 'hồ sơ HV: "xác nhận dd/mm/yy"');
    assert(/<DauQuaHan \/>\}\{ngayNgan\(v\.han\)\}/.test(doc('web/src/modules/students/CotCaseHv.tsx')), 'cột Case hồ sơ HV: hạn dd/mm/yy');
  });

  check('Hộp Trả lại cả lần ghi người nhận THEO LUẬT (nguoiNhanTraLai), không phải người lưu', () => {
    assert(/nhanTraLai: nhanTl \?/.test(doc('server/src/yThuc/baoPhTvv.ts')) && /nguoiNhanTraLai\(\{ student_id: v\.student_id, violation_id: v\.nhac_nho_id \?\? null \}\)/.test(doc('server/src/yThuc/baoPhTvv.ts')), 'máy chủ: nhanTraLai từ nguoiNhanTraLai');
    const w = doc('web/src/modules/congViec/PanelBaoPhTvv.tsx');
    assert(/v\.nhanTraLai && t\('về \{ten\}'/.test(w) && !/t\('về GVCN \{ten\}', \{ ten: v\.boiCanh\.nguoiLuu/.test(w), 'hộp Trả lại dùng nhanTraLai');
  });

  check('N255: một luật "lệnh bị thay" cho phiếu / việc / hồ sơ lớp / tuyến / khung', () => {
    assert(/NOT \$\{LENH_BI_THAY_SQL\(l\)\}/.test(doc('shared/domain/chuyenLop.ts')), 'CO_PHIEU_SQL loại lệnh bị thay');
    assert(/AND NOT \$\{LENH_BI_THAY_SQL\('l'\)\}/.test(doc('server/src/classes/daiChuyenLop.ts')), 'hồ sơ lớp: dải bàn giao không tính lệnh bị thay');
    assert(/r\.bi_thay \? buoc\(\{ khoa: 'ban_giao', ten: t\.hanGvbm \? BUOC_CL\.gvcn : 'Bàn giao', trangThai: 'bo', chiTiet: 'Theo quyết định sau'/.test(doc('server/src/yThuc/tuyen.ts')), 'tuyến lệnh cũ: Bàn giao bỏ · Theo lệnh sau');
    assert(/o\.id < l\.id[\s\S]{0,400}if \(cu\.length\) dongBoViecChinh\(\{ lenh: cu, boi\b/.test(doc('server/src/classes/lienPhongBan.ts')), 'ra / huỷ lệnh → khung lệnh cũ tính lại');
  });

  check('K5 Trả lại: GVCN "Sửa rồi gửi lại" cả lần → link Hoàn tác của yêu cầu đi đường Sửa lần (hoanTacSuaLan), không 409', () => {
    const r = doc('server/src/routes/index.ts');
    const i = r.indexOf("api.post('/y-thuc/tra-lai/:id/hoan-tac'");
    const than = r.slice(i, r.indexOf('}));', i));
    assert(/suaLanCuaTraLai\(/.test(than) && /xuLySvc\.hoanTacSuaLan\(/.test(than), 'route hoàn tác trả lại chưa rẽ sang hoanTacSuaLan');
    assert(/\(r\.ket_qua === 'da_sua' \|\| r\.ket_qua === 'khong_sua'\) && r\.measure_id && !timGhiDao\(db\(\), LOAI_DAO_GV/.test(doc('server/src/yThuc/traLai.ts')), 'suaLanCuaTraLai: chỉ khi yêu cầu không có bản đảo tra_lai.gv');
  });

  if (!conn) return;
  const bg: any = await import('../classes/banGiao.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const bl: any = await import('../worklist/binhLuan.ts');
  const casesMod = await import('../cases/cases.ts');
  const tu: any = await import('../yThuc/tuyen.ts');

  check('C3 Bàn giao môn: mọi việc GVBM — số HV chưa ghi ở panel = emIds của việc (Tuyến / Công việc)', () => {
    xoaNho();
    const ds = bg.viecBanGiao(null).filter((v: any) => v.loai === 'gvbm');
    for (const v of ds) {
      const dto = bg.phieuBanGiao(loadPrincipal(v.userId), { lopNguonId: v.lopId, mon: v.mon });
      const mons = v.mon.split(',');
      const can = (e: any, m: string) => !!e.mon.find((x: any) => x.ma === m)?.canGhi;
      const daCo = (e: any, m: string) => { const o = e.mon.find((x: any) => x.ma === m); return !!o?.noiDung && !o.lamLai; };
      const chua = new Set(dto.ds.filter((e: any) => mons.some((m: string) => can(e, m) && !daCo(e, m))).map((e: any) => e.studentId));
      assert(chua.size === new Set(v.emIds).size && [...chua].every((id) => v.emIds.includes(id)), `${v.code} ${v.mon}: panel ${[...chua]} ≠ việc ${v.emIds}`);
    }
  });

  check('N255: HV chuyển nhiều lần cùng lớp nguồn — chỉ lệnh mới nhất là việc Bàn giao (panel MỘT dòng, việc GVBM một HV); chữ ở lệnh cũ giữ; huỷ lệnh sau → lệnh cũ lại là việc', () => {
    const l = conn.prepare(`SELECT l.* FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id AND s.status = 'active'
      WHERE l.trang_thai != 'huy' AND l.huong NOT IN ('dung_hoc', 'bao_luu') AND l.han_gvcn IS NOT NULL AND l.xac_nhan_luc IS NULL
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.student_id = l.student_id AND x.id != l.id) ORDER BY l.id DESC LIMIT 1`).get() as any;
    if (!l) { console.log('    (bỏ qua: DB không có lệnh có phiếu chưa xác nhận)'); return; }
    const mon = (bg.phieuBanGiao(loadPrincipal(1), { lopNguonId: l.lop_nguon_id }).lop.mon[0] ?? { ma: 'listening' }).ma;
    const dongCua = () => bg.phieuBanGiao(loadPrincipal(1), { lopNguonId: l.lop_nguon_id }).ds.filter((e: any) => e.studentId === l.student_id);
    const viecCo = () => bg.viecBanGiao(null).filter((v: any) => v.lopId === l.lop_nguon_id && v.emIds.includes(l.student_id));
    conn.exec('BEGIN IMMEDIATE');
    try {
      xoaNho();
      conn.prepare(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, dien_thay, ghi_luc) VALUES (?, ?, 'Câu bàn giao ở lệnh cũ', 1, 1, ?)`).run(l.id, mon, new Date().toISOString());
      const moi = Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, han_gvbm, han_gvcn, tao_luc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'da_chuyen', ?, ?, ?)`).run(l.student_id, l.lop_nguon_id, l.lop_dich_id, l.huong, l.boi_canh, l.tuan_bat_dau, l.nguoi_ra_lenh, l.ngay_ra_lenh,
        l.han_gvbm, l.han_gvcn, new Date().toISOString()).lastInsertRowid);
      xoaNho();
      const ds = dongCua();
      assert(ds.length === 1 && ds[0].lenhId === moi, `panel: một dòng của lệnh mới (được ${ds.map((e: any) => e.lenhId)})`);
      for (const v of viecCo()) assert(v.emIds.filter((x: number) => x === l.student_id).length === 1, `${v.loai} ${v.code}: HV một lần`);
      assert(conn.prepare('SELECT noi_dung FROM ban_giao_mon WHERE lenh_id = ? AND mon = ?').get(l.id, mon)?.noi_dung === 'Câu bàn giao ở lệnh cũ', 'chữ ở lệnh cũ giữ');
      xoaNho();
      assert(bg.phieuBanGiao(loadPrincipal(1), { lenhId: l.id }).ds.map((e: any) => e.lenhId).join() === String(l.id), 'mở thẳng phiếu lệnh cũ (hồ sơ HV) vẫn đọc được');
      xoaNho();
      const tc = tu.dungTuyen(loadPrincipal(1), tu.docKhoaTuyen('chuyen_lop', String(l.id))).buoc;
      assert(tc.some((b: any) => b.khoa === 'ban_giao' && b.trangThai === 'bo' && b.chiTiet === 'Theo quyết định sau') && !tc.some((b: any) => b.khoa.startsWith('ban_giao_mon') || b.khoa === 'ban_giao_nhom'),
        `tuyến lệnh cũ: Bàn giao bỏ, không bước con môn (được ${tc.map((b: any) => `${b.khoa}:${b.trangThai}`)})`);
      conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id = ?`).run(moi);
      xoaNho();
      const lai = dongCua();
      assert(lai.length === 1 && lai[0].lenhId === l.id, `huỷ lệnh sau → lệnh cũ lại là dòng (được ${lai.map((e: any) => e.lenhId)})`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('N261: lớp nguồn có 2 HV đi 2 lớp khác nhau — mở từ lớp đích nào (dải Đã nhận / Sắp nhận) chỉ thấy HV vào lớp đó; HV không có phiếu không hiện (N268 ②)', () => {
    const w = doc('web/src/modules/classes/ClassOverviewPage.tsx'), r = doc('server/src/routes/index.ts');
    assert(/<BanGiaoPanel classId=\{bg\.lop \?\? data\.id\} dich=\{bg\.lop \? data\.id : null\} sap=\{bg\.sap\}/.test(w), 'dải lớp đích truyền dich + sap');
    assert(/dich: qInt\(req, 'dich'\), sap: qStr\(req, 'sap'\) === '1' \}\);/.test(r), 'route nhận dich + sap');
    assert(/if \(!con\.length\) onDone\(\);/.test(doc('web/src/modules/classes/BanGiaoPanel.tsx')) && /toast\.hoanTac\(t\('Đã xác nhận bàn giao \{ten\}'/.test(doc('web/src/modules/classes/BanGiaoPanel.tsx')), 'xác nhận: Hoàn tác + còn HV chờ thì chưa báo xong');
    assert(/const theoDich = dsDichMon\.length > 1/.test(doc('web/src/modules/classes/BanGiaoPanel.tsx')) && /dauKhoi && <div role="row" className=\{`px-3\.5 py-2\.5 text-sm font-semibold text-slate-100[^\n]*\n\s*<span role="cell">→ \{e\.lopDich\?\.code \?\? '–'\} · [^\n]*'\{n\} HV'/.test(doc('web/src/modules/classes/BanGiaoPanel.tsx')) && /bg-mon mt-4 divide-y !pt-0/.test(doc('web/src/modules/classes/BanGiaoPanel.tsx')), 'GVBM: HV đi nhiều lớp đích → khối "→ lớp đích"');
    /* GVCN hai lớp A, B khác nhau; lớp nguồn S không ai trong hai người dạy; hai HV chưa có lệnh nào. */
    const g = conn.prepare(`SELECT a.class_id AS a, a.user_id AS ga, b.class_id AS b, b.user_id AS gb, s.id AS s FROM teacher_assignments a
      JOIN teacher_assignments b ON b.is_core = 1 AND b.status = 'active' AND b.class_id != a.class_id AND b.user_id != a.user_id
      JOIN classes s ON s.id NOT IN (a.class_id, b.class_id) AND s.programme_code IS NOT NULL
      WHERE a.is_core = 1 AND a.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments x WHERE x.status = 'active' AND x.user_id IN (a.user_id, b.user_id) AND x.class_id IN (s.id, CASE x.user_id WHEN a.user_id THEN b.class_id ELSE a.class_id END))
      LIMIT 1`).get() as any;
    const hv = conn.prepare(`SELECT id FROM students s WHERE s.status = 'active' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id) ORDER BY id LIMIT 3`).all() as any[];
    if (!g || hv.length < 3) { console.log('    (bỏ qua: DB không đủ lớp / HV dựng tình huống)'); return; }
    conn.exec('BEGIN IMMEDIATE');
    try {
      const luc = new Date().toISOString(), ngay = luc.slice(0, 10);
      const them = (sid: number, dich: number, han: string | null, tt = 'da_chuyen') => Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, han_gvbm, han_gvcn, xac_nhan_luc, tao_luc)
        VALUES (?, ?, ?, 'chuyen_lop', (SELECT boi_canh FROM lenh_chuyen_lop LIMIT 1), ?, 1, ?, ?, ?, ?, ?, ?)`).run(sid, g.s, dich, ngay, ngay, tt, han, han, han ? luc : null, luc).lastInsertRowid);
      const lA = them(hv[0].id, g.a, ngay);   // có phiếu, đã xác nhận
      const lB = them(hv[1].id, g.b, null);   // chưa có phiếu (hạn rỗng)
      const lS = them(hv[2].id, g.a, ngay, 'cho');   // Sắp nhận vào A, đã xác nhận
      const mo = (uid: number, f: any) => { xoaNho(); try { return bg.phieuBanGiao(loadPrincipal(uid), { lopNguonId: g.s, ...f }); } catch (e: any) { if (e.status === 403) return null; throw e; } };
      for (const [uid, ai] of [[1, 'QT'], [g.ga, 'GVCN A'], [g.gb, 'GVCN B']] as const) {
        for (const [dich, lenh] of [[g.a, lA], [g.b, lB]]) {
          const d = mo(uid, { dich });
          assert(!d || d.ds.every((e: any) => e.lopDich?.id === dich), `${ai} mở từ lớp ${dich}: thấy HV lớp khác (${d?.ds.map((e: any) => `${e.lenhId}→${e.lopDich?.id}`)})`);
          if (lenh === lA && (uid === 1 || uid === g.ga)) assert(d?.ds.some((e: any) => e.lenhId === lenh), `${ai} mở từ lớp ${dich}: thiếu HV của lớp (lệnh ${lenh})`);
          if (lenh === lB) assert(!d || !d.ds.some((e: any) => e.lenhId === lB), `${ai} mở từ lớp ${dich}: HV không có phiếu vẫn hiện "chưa ghi" (N268 ②)`);
        }
        /* Đọc theo một HV (`lenh`) phía đích: chỉ HV đó. */
        const c = mo(uid, { chon: lA });
        assert(!c || c.nguoiXem.xemTuNguon || c.ds.every((e: any) => e.lenhId === lA), `${ai} đọc theo lệnh ${lA}: kéo HV khác (${c?.ds.map((e: any) => e.lenhId)})`);
      }
      /* Dải Đã nhận / Sắp nhận không lẫn nhau (bấm thử: QT bấm Đã nhận mà phiếu tự chọn HV sắp nhận). */
      for (const uid of [1, g.ga]) {
        const da = mo(uid, { dich: g.a })!.ds.map((e: any) => e.lenhId), sap = mo(uid, { dich: g.a, sap: true })!.ds.map((e: any) => e.lenhId);
        assert(da.includes(lA) && !da.includes(lS) && sap.includes(lS) && !sap.includes(lA), `${uid}: Đã nhận ${da} / Sắp nhận ${sap}`);
      }
      assert(!(mo(g.gb, { dich: g.b })?.ds ?? []).length, 'N268 ②: lớp đích chỉ có HV không phiếu → panel rỗng');
      xoaNho();
      assert(bg.phieuBanGiao(loadPrincipal(1), { lenhId: lA }).ds.map((e: any) => e.lenhId).join() === String(lA), 'hồ sơ HV / ?ban-giao= (một lệnh): đúng HV đó');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('N244 ⑤: bình luận chỉ có ảnh — chữ trống + coAnh gửi được, chuông ghi "Ảnh"; trống không coAnh → 400; dòng trống không ảnh ẩn, có ảnh thì hiện', () => {
    const v = conn.prepare(`SELECT v.id, s.consultant_user_id AS tvv FROM viec_bao_ph v JOIN students s ON s.id = v.student_id
      WHERE v.trang_thai = 'mo' AND s.consultant_user_id IS NOT NULL ORDER BY v.id LIMIT 1`).get() as any;
    if (!v) { console.log('    (bỏ qua: DB không có việc Trao đổi với PH đang mở có TVV)'); return; }
    conn.exec('BEGIN IMMEDIATE');
    try {
      xoaNho();
      const tvv = loadPrincipal(v.tvv);
      let ma = 200; try { bl.vietBinhLuan(tvv, 'bao_ph', v.id, { noiDung: '  ' }); } catch (e: any) { ma = e.status; } xoaNho();
      assert(ma === 400, `trống không ảnh → 400 (được ${ma})`);
      const d = bl.vietBinhLuan(tvv, 'bao_ph', v.id, { noiDung: '', coAnh: true }); xoaNho();
      assert(d.id && d.noiDung === '', 'dòng chỉ-ảnh lưu chữ rỗng');
      assert(!bl.dsBinhLuan(tvv, 'bao_ph', v.id).some((x: any) => x.id === d.id), 'chưa có ảnh → không hiện'); xoaNho();
      conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('task_comment', ?, 'link', 'https://example.com/a.png', 'Ảnh 1', ?, ?)`)
        .run(d.id, v.tvv, new Date().toISOString());
      assert(bl.dsBinhLuan(tvv, 'bao_ph', v.id).some((x: any) => x.id === d.id && x.tep.length === 1), 'có ảnh → hiện'); xoaNho();
      const b = conn.prepare(`SELECT body FROM notifications WHERE dedup_key LIKE ? ORDER BY id DESC LIMIT 1`).get(`%binh_luan:${d.id}%`) as any;
      assert(!b || b.body === 'Ảnh', `chuông body "Ảnh" (được ${b?.body})`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('N244 ④: chi tiết Case gửi kèm tệp từng PA (iv.tep) — một câu cho mọi PA', () => {
    const cs: any = casesMod;
    const r = conn.prepare(`SELECT iv.case_id AS id, c.student_id FROM case_interventions iv JOIN sos_cases c ON c.id = iv.case_id ORDER BY iv.id DESC LIMIT 1`).get() as any;
    if (!r) { console.log('    (bỏ qua: DB không có PA)'); return; }
    xoaNho();
    const d = cs.caseDetail(P.admin, r.id); xoaNho();
    assert(d.interventions.length > 0 && d.interventions.every((iv: any) => Array.isArray(iv.tep)), 'mỗi PA có tep');
  });

  check('N244 ③: Hoàn tác sau Lưu gỡ ảnh dán trong lần sửa (Bình luận · Meeting · Trả lại)', () => {
    const h = doc('web/src/ui/HangAnh.tsx');
    assert(/const chot = \(\) => \{ const ids = moi\.current; moi\.current = \[\]; return ids; \};/.test(h) && /export async function boAnhVuaDan/.test(h), 'chot trả id + boAnhVuaDan');
    assert(/onBlur=\{\(\) => \{ void luuSua\(ao\.chot\(\)\); \}\}/.test(doc('web/src/modules/congViec/BinhLuanViec.tsx'))
      && /await boAnhVuaDan\(anhVua\); thay\(/.test(doc('web/src/modules/congViec/BinhLuanViec.tsx')), 'Bình luận');
    /* PR-C (N293): việc họp dùng ô Kết quả chung — mọi loại việc cùng một chỗ. */
    const oc = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/cu: truoc, anh: anh\?\.o\.chot\(\) \?\? \[\] \}\)/.test(oc) && /await boAnhVuaDan\(anhVua\);/.test(oc) && /hoanTac\(tt\.cu, tt\.anh\)/.test(oc), 'ô Mô tả / Kết quả chung (Meeting)');
    assert(/boAnhVuaDan\(anhVua\)\.then\(\(\) => api\.post\(`\/discipline-measures/.test(doc('web/src/modules/congViec/PanelTraLai.tsx')), 'Trả lại');
  });
}
