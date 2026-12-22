/**
 * PHÉP KIỂM PR-38c · N251 (chủ SP 16/12: chỉ xem, không migrate): Bình luận cho ba việc chỉ xem — Xét kỳ vọng (`ky_vong`, id = lớp),
 * Khai bậc (`khai_bac`, id = lớp), Nhập dự kiến thi (`ngay_thi`, id = mốc case_interventions).
 *  · Cổng = cổng đọc của chính panel: người ngoài 403, id không có 404.
 *  · Viết → đọc lại được; chuông thẳng tới người giữ việc (Head · GVCN) với link mở đúng dòng Công việc.
 *  · "@" người chưa xem được việc → 400 (việc chỉ xem không có Theo dõi để mở quyền).
 * Mỗi ca cuộn lại (`thu`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function runPrN251cTests(t: { check: any; assert: any; conn: any; P: any; classId: (c: string) => number }) {
  const { check, assert, conn, P, classId } = t;
  const bl: any = await import('../worklist/binhLuan.ts');
  const { headCua }: any = await import('../worklist/nguoiNhan.ts');
  const { gvcnCuaLop }: any = await import('../worklist/theoDoiMacDinh.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { moViecTheoKhoa }: any = await import('../worklist/moViec.ts');

  const mw: any = await import('../worklist/mywork.ts');
  console.log('\nPR-38c · N251 việc chỉ xem: Bình luận');

  const LOP = classId('MB FT 101');
  const cnLop = (conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(LOP) as any).branch_id as number;
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } finally { xoaNho(); } };
  const duongCua = (uid: number, loai: string, id: number, blId: number) =>
    (conn.prepare('SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?').get(uid, `bl:${loai}:${id}:${blId}`) as any)?.duong as string | undefined;
  /** Viết (admin — người nhận chuông không phải người viết) → đọc lại + chuông người giữ việc. */
  const vietDoc = (loai: string, id: number, nguoiDoc: any, nhan: number, khoa: string) => {
    const r = bl.vietBinhLuan(P.admin, loai, id, { noiDung: `N251c ${loai}` });
    xoaNho();
    const ds = bl.dsBinhLuan(nguoiDoc, loai, id);
    xoaNho();
    assert(ds.some((d: any) => d.id === r.id && d.noiDung === `N251c ${loai}`), `${loai}: đọc lại ${JSON.stringify(ds)}`);
    assert(nhan && nhan !== P.admin.userId, `tiền đề ${loai}: có người giữ việc khác người viết`);
    assert(duongCua(nhan, loai, id, r.id) === `/cong-viec?viec=${khoa}:${id}&bl=${r.id}`, `${loai}: link chuông ${duongCua(nhan, loai, id, r.id)}`);
  };

  check('N251c-1 · Xét kỳ vọng: Head đọc / viết, GV 403, lớp không có 404; chuông Head chi nhánh mở `kyvong:`', () => thu(() => {
    assert(ma(() => bl.dsBinhLuan(P.w1Teacher, 'ky_vong', LOP)) === 403 && ma(() => bl.vietBinhLuan(P.w1Teacher, 'ky_vong', LOP, { noiDung: 'x' })) === 403, 'GV → 403');
    assert(ma(() => bl.dsBinhLuan(P.admin, 'ky_vong', 99999999)) === 404, 'lớp không có → 404');
    vietDoc('ky_vong', LOP, P.mbManager, headCua(cnLop), 'kyvong');
  }));

  check('N251c-2 · Khai bậc: người xem được lớp đọc / viết, QL chi nhánh khác 403; chuông GVCN (không GVCN → Head) mở `khai_bac:`', () => thu(() => {
    assert(ma(() => bl.dsBinhLuan(P.cpManager, 'khai_bac', LOP)) === 403, 'QL chi nhánh khác → 403');
    assert(ma(() => bl.vietBinhLuan(P.coreTeacher, 'khai_bac', LOP, { noiDung: 'GVCN viết' })) === 200, 'GVCN viết được');
    vietDoc('khai_bac', LOP, P.coreTeacher, gvcnCuaLop(LOP) ?? headCua(cnLop), 'khai_bac');
  }));

  check('N251c-3 · Nhập dự kiến thi: người xem được HV đọc / viết, QL chi nhánh khác 403, mốc không có 404; chuông Head mở `moc:`', () => thu(() => {
    const r = conn.prepare(`SELECT iv.id, s.branch_id AS cn FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
       WHERE s.branch_id = ? ORDER BY iv.id LIMIT 1`).get(cnLop) as any;
    assert(r, 'tiền đề: có mốc SOS ở chi nhánh MB');
    assert(ma(() => bl.dsBinhLuan(P.cpManager, 'ngay_thi', r.id)) === 403, 'QL chi nhánh khác → 403');
    assert(ma(() => bl.dsBinhLuan(P.admin, 'ngay_thi', 99999999)) === 404, 'mốc không có → 404');
    vietDoc('ngay_thi', r.id, P.mbManager, headCua(r.cn), 'moc');
  }));

  check('N251c-4 · "@" người chưa xem được việc chỉ xem → 400, không ghi dòng; loại lạ vẫn 400', () => thu(() => {
    const truoc = (conn.prepare('SELECT COUNT(*) AS n FROM viec_binh_luan').get() as any).n;
    let msg = '';
    try { bl.vietBinhLuan(P.admin, 'ky_vong', LOP, { noiDung: 'nhắc GV', nhac: [P.w1Teacher.userId] }); } catch (e: any) { msg = `${e.status} ${e.message}`; } finally { xoaNho(); }
    assert(msg.startsWith('400') && msg.includes('chưa xem được việc này'), `"@" GV: ${msg}`);
    assert((conn.prepare('SELECT COUNT(*) AS n FROM viec_binh_luan').get() as any).n === truoc, 'không ghi dòng');
    assert(ma(() => bl.docLoaiBinhLuan('ky_vong_x')) === 400, 'loại lạ → 400');
  }));

  check('N251c-6 · Bảo mật: người ngoài phạm vi không đọc / viết / sửa / xoá / gợi ý "@" bình luận của cả ba loại; không đổi dòng nào', () => thu(() => {
    const moc = (conn.prepare(`SELECT iv.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
       WHERE s.branch_id = ? ORDER BY iv.id LIMIT 1`).get(cnLop) as any).id as number;
    for (const [loai, id, ngoai] of [['ky_vong', LOP, P.w1Teacher], ['khai_bac', LOP, P.cpManager], ['ngay_thi', moc, P.cpManager]] as const) {
      const r = bl.vietBinhLuan(P.admin, loai, id, { noiDung: `N251c-6 ${loai}` });
      xoaNho();
      const truoc = JSON.stringify(conn.prepare('SELECT * FROM viec_binh_luan ORDER BY id').all());
      const ma5 = [
        ma(() => bl.dsBinhLuan(ngoai, loai, id)), ma(() => bl.vietBinhLuan(ngoai, loai, id, { noiDung: 'x' })),
        ma(() => bl.suaBinhLuan(ngoai, r.id, { noiDung: 'sửa trộm' })), ma(() => bl.xoaBinhLuan(ngoai, r.id, true)), ma(() => bl.nguoiNhac(ngoai, loai, id)),
      ];
      assert(ma5.every((m) => m === 403), `${loai}: đọc / viết / sửa / xoá / "@" = ${ma5}`);
      assert(JSON.stringify(conn.prepare('SELECT * FROM viec_binh_luan ORDER BY id').all()) === truoc, `${loai}: không đổi dòng`);
    }
  }));

  check('N251c-7 · (người dùng bấm thử) link `kyvong:` / `khai_bac:` mở được cho người khác trong phạm vi (Quản trị, Head) — cùng dòng /my-work; ngoài phạm vi 403; "@" gợi ý có người xem được việc', () => thu(() => {
      for (const [nhom, loai] of [['ky_vong_dau_ra', 'ky_vong'], ['khai_bac', 'khai_bac']] as const) {
        const d = (mw.myWork(P.admin, { nguoi: 'tat-ca', chiNhom: new Set([nhom]) }).items as any[])[0];
        xoaNho();
        if (!d) { console.log(`    (bỏ qua ${nhom}: dữ liệu thử không có dòng)`); continue; }
        const r = moViecTheoKhoa(P.admin, d.key);
        xoaNho();
        assert(r.key === d.key && r.group === d.group && r.classId === d.classId, `${nhom}: mở bằng link ${JSON.stringify({ key: r.key, group: r.group })}`);
        const ngoai = (conn.prepare('SELECT branch_id AS cn FROM classes WHERE id = ?').get(d.classId) as any).cn === cnLop ? P.cpManager : P.mbManager;
        assert(ma(() => moViecTheoKhoa(ngoai, d.key)) === 403, `${nhom}: QL chi nhánh khác → 403`);
        const ds = bl.nguoiNhac(P.admin, loai, d.classId);
        xoaNho();
        assert(ds.length > 0 && ds.every((n: any) => n.id !== P.admin.userId), `${loai}: "@" có người khác xem được việc (${ds.length})`);
      }
      assert(ma(() => moViecTheoKhoa(P.admin, 'kyvong:99999999')) === 404, 'lớp không có → 404');
  }));

  check('N251c-5 · Mở Bàn giao môn theo khoá (link chuông / F5): ngoài phạm vi 403, khoá hỏng 404; dòng mang khung theo môn đầu (chưa có dòng khung → id null)', () => thu(() => {
    const khoa = `ban_giao_mon:${LOP}:listening,reading`;
    assert(ma(() => moViecTheoKhoa(P.cpManager, khoa)) === 403, 'QL chi nhánh khác → 403');
    assert(ma(() => moViecTheoKhoa(P.mbManager, `ban_giao_mon:${LOP}:`)) === 404, 'khoá hỏng → 404');
    conn.prepare(`DELETE FROM viec_ban_giao_mon WHERE lop_id = ? AND mon = 'listening'`).run(LOP);
    let r = moViecTheoKhoa(P.mbManager, khoa);
    assert(r.key === khoa && r.group === 'ban_giao' && r.classId === LOP && r.khungViec?.loai === 'ban_giao_mon' && r.khungViec.id === null, `chưa có khung: ${JSON.stringify(r)}`);
    const id = Number(conn.prepare(`INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, tao_luc) VALUES (?, 'listening', 'mo', ?)`).run(LOP, new Date().toISOString()).lastInsertRowid);
    xoaNho();
    r = moViecTheoKhoa(P.mbManager, khoa);
    assert(r.khungViec?.id === id, `khung môn đầu: ${JSON.stringify(r.khungViec)}`);
  }));

  check('N251c-8 · (agent PR-40) link `sos_cha:` mở được cho người xem tuyến — dòng có HV + lớp + "SOS · HV"; ngoài phạm vi 404 "Bạn không xem được việc này."', () => thu(() => {
    const l = conn.prepare(`SELECT a.id, a.student_id sid, s.full_name ten FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      JOIN students s ON s.id = a.student_id WHERE s.branch_id = ? ORDER BY a.id LIMIT 1`).get(cnLop) as any;
    assert(l, 'tiền đề: có lượt SOS có việc phối hợp ở chi nhánh MB');
    const r = moViecTheoKhoa(P.admin, `sos_cha:${l.id}`);
    assert(r.studentId === l.sid && r.studentName === l.ten && r.classCode && r.tieuDe === `SOS · ${l.ten}`, `dòng: ${JSON.stringify(r)}`);
    let loi: any = null;
    try { moViecTheoKhoa(P.cpManager, `sos_cha:${l.id}`); } catch (e: any) { loi = e; } finally { xoaNho(); }
    assert(loi?.status === 404 && loi.message === 'Bạn không xem được việc này.', `ngoài phạm vi: ${loi?.status} ${loi?.message}`);
  }));

  check('N251c-9 · (agent PR-38c, K5) Hoàn tác xoá bình luận: `POST /binh-luan/:id/khoi-phuc` khớp TRƯỚC `/binh-luan/:loai/:id`; Hoàn tác hỏng thì báo lỗi', () => {
    const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');
    const r = doc('server/src/routes/index.ts');
    const kp = r.indexOf("api.post('/binh-luan/:id/khoi-phuc'"), viet = r.indexOf("api.post('/binh-luan/:loai/:id'");
    assert(kp > 0 && viet > 0 && kp < viet, `thứ tự route: khoi-phuc ${kp} · viết ${viet}`);
    const w = doc('web/src/modules/congViec/BinhLuanViec.tsx');
    assert(w.includes('hoanTacBao(async () => thay(await api.post<Dong>(`/binh-luan/${d.id}/khoi-phuc`)))') && w.includes("lam().catch((e) => toast.push('error'"),
      'Hoàn tác bình luận hỏng mà im lặng');
  });
  check('N251c-10 · (agent PR-38c · Cần thiết 1, 3, 4) việc gom (chấm · Báo cáo PH) không vẽ Theo dõi khi chưa ai theo dõi, Nhật ký không nhắc Theo dõi; Bàn giao Mở lại đọc lại khối + báo danh sách; dải Đã giao sống qua lần vẽ lại', () => {
    const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');
    const td = doc('web/src/modules/congViec/theoDoiViec.tsx');
    /* Đợt 3 · f (PTA 22/12, N287): Báo cáo PH luôn có ô Theo dõi (giao được). Đợt 7 · 2b (bấm thử): chấm gom rỗng chỉ vẽ khi người xem thêm được người theo dõi. */
    assert(td.includes("const gom = loai !== 'case';") && td.includes("g && !(loai === 'cham' && !g.theoDoi.length && !g.coTheSuaTheoDoi)") && td.includes("phu={gom ? undefined"), 'việc chấm gom còn vẽ Theo dõi rỗng');
    const bg = doc('web/src/modules/classes/BanGiaoPanel.tsx');
    assert(bg.includes("invalidate('/giao-viec'); invalidate('/tuyen'); };") && bg.includes("baoDoi?.({ loai: 'ban_giao', id: dto.lop.id, han: null, moLai: true })"), 'Mở lại Bàn giao không đọc lại khối Phụ trách · Hạn · Tuyến (cả /tuyen — N268)');
    const kg = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(kg.includes('VUA_GIAO.get(khoaVua)') && kg.includes('VUA_GIAO.set(khoaVua, v)'), 'dải Đã giao mất khi panel vẽ lại');
  });
}
