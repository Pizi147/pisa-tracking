/**
 * PHÉP KIỂM ĐỢT 76c (N581 câu 12, 13, 18, 19, 22, 23; N583): quá hạn theo từng việc của từng người, hạn Nhận Case, việc Quản trị kiêm CX thấy,
 * "W đang có Case" ở Xét kỳ vọng, bài chỉ ghi điểm ở Phân tích, Áp lịch MT không vào sau ngày thi. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
export async function runPrDot76cTests(t: any) {
  const { check, assert, conn, TODAY, addDays } = t;
  console.log('\nĐợt 76c · quá hạn, hạn, số liệu');
  const D: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const mw: any = await import('../worklist/mywork.ts');
  const fs = await import('node:fs');
  const { EN }: any = await import('../../../shared/i18n/en.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return chayTrongRequest('GET', fn); } finally { xoaNho(); } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);

  // ---------------------------------------------------------------- mục 8 (N583)
  const QUA = addDays(TODAY, -2), SAU = addDays(TODAY, 9);
  const v = (key: string, ownerId: number, due: string, o: Record<string, unknown> = {}): any => ({ key, ownerId, due, urgency: due < TODAY ? 'overdue' : 'normal', group: 'phoi_hop_sos', studentId: 5, studentName: 'HV Thử',
    classId: 1, classCode: 'MB FT 1', owner: `Người ${ownerId}`, tieuDe: key, reason: '', mine: ownerId === 7, attemptId: key.startsWith('sos_cha:') ? 11 : null, ...o });
  const cha = (due: string, o = {}) => v('sos_cha:11', 7, due, o), conGv = (due: string) => v('phoi_hop_viec:2', 7, due, { chaSos: 11 });
  const hop = (due: string) => v('meeting_ket_qua:3', 9, due, { group: 'meeting_ket_qua', phoiHopId: 30, ownerQl: true });
  const long = (...ds: any[]) => D.longViecConSos(ds) as any[];
  const dem = (ds: any[]) => { const x = D.demDongViec(ds, TODAY); return [x.n, x.quaHan]; };

  check('D76c-8a · việc chính và việc con cùng người giữ là hai việc: mỗi việc trễ tính một lần, không mượn nhau', () => {
    bang([dem(long(cha(SAU), conGv(QUA))), dem(long(cha(QUA), conGv(SAU))), dem(long(cha(QUA), conGv(QUA))), dem(long(cha(SAU), conGv(SAU)))], [[2, 1], [2, 1], [2, 2], [2, 0]], 'số việc, quá hạn');
    const dv = D.donViDem(long(cha(QUA), conGv(QUA)));
    bang([dv.map((x: any) => x.key), D.donViDem(dv).length], [['sos_cha:11', 'phoi_hop_viec:2'], 2], 'đơn vị đếm, đếm lại không nhân đôi');
    bang(dem([{ ...cha(SAU), chonBuoc: true, con: [conGv(SAU)] }]), [1, 0], '"Chọn bước SOS": dòng và việc chọn là MỘT việc');
  });

  check('D76c-8b · bảng Người quá hạn: bước trễ tính cho người giữ bước đó (GĐCN chưa meeting), không tính cho GVCN', () => {
    const nhom = (...ds: any[]) => D.nhomTheoGv(D.quaHanCuaGv(long(...ds))).map((g: any) => [g.ownerId, g.viec.map((x: any) => x.key)]).sort();
    bang(nhom(cha(SAU), conGv(SAU), hop(QUA)), [[9, ['meeting_ket_qua:3']]], 'chỉ GĐCN trễ');
    bang(nhom(cha(QUA), conGv(QUA), hop(QUA)), [[7, ['sos_cha:11', 'phoi_hop_viec:2']], [9, ['meeting_ket_qua:3']]], 'cả ba việc trễ');
    bang(nhom(hop(QUA)), [[9, ['meeting_ket_qua:3']]], 'việc chính đã xong, bước của GĐCN còn trễ');
    bang(nhom(v('mgmt:1', 9, QUA, { group: 'mgmt', ownerQl: true })), [], 'việc quản lý khác vẫn không đếm (K1-02)');
  });

  check('D76c-8c · danh sách nhiều người ("Tất cả"): việc con của người khác nằm trong dòng SOS không cộng cho người giữ việc chính; "của tôi" chỉ lấy phần của tôi', () => {
    const ds = long(cha(SAU), conGv(SAU), hop(QUA));
    bang(dem(D.dongCuaToi(ds)), [2, 0], 'của GVCN');
    bang(dem(D.dongCuaToi(ds, (x: any) => x.ownerId === 9)), [1, 1], 'của GĐCN');
    bang([mw.demSo(ds).viecQuaHan, mw.demSo(ds, (x: any) => x.ownerId === 9).viecQuaHan], [0, 1], 'demSo');
  });

  check('D76c-8d · Nhắc việc ghi từng việc: việc con trễ đứng ở Muộn dù việc chính chưa tới hạn; số = số ở menu', () => {
    for (const ds of [long(cha(SAU), conGv(QUA)), long(cha(QUA), conGv(QUA)), long(cha(QUA), conGv(SAU))]) {
      const k = D.chiaNhacViec(ds, TODAY, '00:00');
      bang([k.n, D.demNhacViec('muon', k.muon), k.muon.length], [D.demDongViec(ds, TODAY).quaHan, D.demDongViec(ds, TODAY).quaHan, D.demDongViec(ds, TODAY).quaHan], 'Nhắc việc = menu');
    }
    bang(D.chiaNhacViec(long(cha(SAU), conGv(QUA)), TODAY, '00:00').muon.map((x: any) => x.key), ['phoi_hop_viec:2'], 'đúng việc trễ');
  });

  check('D76c-8e · Công việc: dòng SOS có việc con của mình trễ vẫn tìm được ở "Quá hạn"; xong việc chính trước thì việc con còn lại vẫn đếm', () => {
    const [d1] = long(cha(SAU), conGv(QUA)), [d2] = long(cha(SAU), hop(QUA));
    bang([D.khoangHan(d1, TODAY), D.khopLocNhanh(d1, 'qua-han', TODAY), D.khoangHan(d2, TODAY) === 'han-qua', D.khopLocNhanh(d2, 'qua-han', TODAY)], ['han-qua', true, false, false], 'chỗ đứng của dòng');
    bang(dem(D.boVuaLam([d1], new Set(['sos_cha:11']))), [1, 1], 'xong việc chính trước');
    bang(dem(D.boVuaLam([d1], new Set(['phoi_hop_viec:2']))), [0, 0], 'hết việc con của mình: việc chính rời danh sách (N206 Q3), như máy chủ');
  });

  check('D76c-8f · mọi tài khoản: mỗi việc chính SOS trễ theo hạn của chính nó; menu = Công việc = Nhắc việc; bảng Người quá hạn không lặp việc', thu(() => {
    /* Đẩy hạn việc chính ra xa, việc con lùi về quá khứ: trước đây việc chính mượn mức khẩn của việc con. */
    const luot = all(`SELECT DISTINCT p.attempt_id a FROM sos_coordination_actions p WHERE p.status = 'pending' AND p.kind = 'gvcn_meeting'`).map((r) => r.a as number);
    assert(luot.length > 0, 'dữ liệu mẫu cần lượt SOS còn bước của GVCN');
    for (const a of luot) {
      conn.prepare('INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?1, ?2) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = ?2').run(a, SAU);
      conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = 'pending'`).run(QUA, a);
    }
    let so = 0;
    for (const { id } of all(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`)) {
      let w: any; try { w = doc(() => mw.myWork(loadPrincipal(id), {})); } catch { continue; }
      const ds = (w.items ?? []) as any[]; if (!w.dong) continue;
      for (const c of ds.filter(D.laChaSos)) {
        assert(c.urgency === (c.due && c.due < TODAY ? 'overdue' : c.due === TODAY ? 'today' : 'normal'), `${c.key}: mức ${c.urgency}, hạn ${c.due}`);
        if (c.urgency !== 'overdue' && ds.some((x) => x.chaSos === c.attemptId && x.urgency === 'overdue')) so++;
      }
      const nv = D.chiaNhacViec(w.dong, TODAY, '00:00');
      bang([w.summary.viecQuaHan, D.demDongViec(D.dongCuaToi(w.dong), TODAY).quaHan], Array(2).fill(D.demNhacViec('muon', nv.muon)), `tài khoản ${id}`);
    }
    assert(so > 0, 'phép so rỗng: không có việc chính chưa trễ mà việc con đã trễ');
    const qt = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'system_admin' AND ur.status = 'active' ORDER BY 1`).id;
    const qh = D.quaHanCuaGv(doc(() => mw.myWork(loadPrincipal(qt), { nguoi: 'tat-ca', tachCuaToi: true })).dong) as any[];
    bang(new Set(qh.map((x) => x.key)).size, qh.length, 'mỗi việc một lần');
  }));

  // ---------------------------------------------------------------- rà PTA: màn nhìn nhiều người đếm cùng tập với Tổng quan
  const quaCua = (ds: any[]) => D.donViDem(ds).filter((x: any) => x.urgency === 'overdue').map((x: any) => x.key).sort();
  const laGv = (x: any) => D.khopNguoiViec(x, 'gv') && D.viecGapCuaGv(x, TODAY);
  check('D76c-14a · việc chính SOS chưa tới hạn, việc con trễ: "Tất cả", "Của GV", lọc Quá hạn, chip của lớp cùng số với Tổng quan, một việc một lần', () => {
    const xa = { mine: false };
    for (const [ten, con] of [['BPXL', v('meeting_xep_lich:4', 8, QUA, { group: 'meeting_xep_lich', phoiHopId: 30 })], ['GĐCN', hop(QUA)], ['GVCN', { ...conGv(QUA), ...xa }]] as [string, any][]) {
      const ds = long(cha(SAU, xa), con), tq = D.quaHanCuaGv(ds).map((x: any) => x.key).sort(), tc = D.locNhieuNguoi(ds), gv = D.locNhieuNguoi(ds, laGv);
      bang([tq, quaCua(tc), quaCua(gv), quaCua(tc.filter((x: any) => D.khopLocNhanh(x, 'qua-han', TODAY))), quaCua(gv.filter((x: any) => D.khopLocNhanh(x, 'qua-han', TODAY)))], Array(5).fill([con.key]), `việc con của ${ten}`);
      bang([D.demDongViec(tc, TODAY).quaHan, D.badgeTab(tc, TODAY).quaHan, D.khoangHan(tc[0], TODAY), D.quaHanKhoi(D.dongKhoi([cha(SAU, xa), con], TODAY))], [1, 1, 'han-qua', 1], `đầu trang, mục, chỗ đứng, chip của lớp: ${ten}`);
    }
    /* "Của GV" bỏ việc của chính người xem; "Chọn bước SOS" vẫn một việc; dòng "n HV" gộp các dòng chọn bước không giấu việc con của người khác. */
    bang([quaCua(D.locNhieuNguoi(long(cha(SAU, xa), { ...hop(QUA), mine: true }), laGv)), D.demDongViec(D.locNhieuNguoi([{ ...cha(QUA), chonBuoc: true, con: [conGv(QUA)] }]), TODAY).quaHan], [[], 1], 'việc của tôi, chọn bước');
    const chon = (n: number, ...them: any[]) => ({ ...cha(SAU, xa), key: `sos_cha:${n}`, attemptId: n, studentId: n, studentName: `HV ${n}`, chonBuoc: true, con: [{ ...conGv(SAU), ...xa, key: `phoi_hop_viec:${n}` }, ...them] });
    const gop = D.gopDeHien(D.locNhieuNguoi([chon(21, hop(QUA)), chon(22)]), (g: string) => g, TODAY);
    bang(D.donViDem(gop).map((x: any) => x.key).sort(), ['meeting_ket_qua:3', 'sos_cha:21', 'sos_cha:22'], 'dòng "n HV"');
    /* Danh sách của một người không đổi. */
    bang(dem(D.dongCuaToi(long(cha(SAU), hop(QUA)))), [1, 0], 'của GVCN');
  });

  check('D76c-14b · mọi người xem được việc của người khác: mỗi việc quá hạn ở Tổng quan có ở "Tất cả"; việc không phải của mình có ở "Của GV"; lọc Quá hạn ra đủ; không lặp', thu(() => {
    for (const a of all(`SELECT DISTINCT attempt_id a FROM sos_coordination_actions WHERE status = 'pending'`).map((r) => r.a as number)) {
      conn.prepare('INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?1, ?2) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = ?2').run(a, SAU);
      conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = 'pending'`).run(QUA, a);
    }
    let muon = 0;
    for (const p0 of [t.P.admin, t.P.mbManager, t.P.cpManager]) {
      const p = doc(() => loadPrincipal(p0.userId)), dong = doc(() => mw.myWork(p, { nguoi: 'tat-ca', tachCuaToi: true })).dong as any[];
      const tq = D.quaHanCuaGv(dong) as any[], khoa = tq.map((x) => x.key).sort(), cuaHo = tq.filter((x) => !x.mine).map((x) => x.key).sort();
      const tc = D.locNhieuNguoi(dong), gv = D.locNhieuNguoi(dong, laGv);
      const trong = (ds: string[], o: string[]) => { const co = new Set(o); return ds.filter((k) => !co.has(k)); };
      bang([trong(khoa, quaCua(tc)), trong(khoa, quaCua(tc.filter((x: any) => D.khopLocNhanh(x, 'qua-han', TODAY)))), quaCua(gv).filter((k: string) => !D.laViecChamCheo({ key: k })), quaCua(tc).length], [[], [], cuaHo, new Set(quaCua(tc)).size], `người xem ${p0.userId}`);
      muon += dong.filter((x) => D.laChaSos(x) && x.urgency !== 'overdue' && x.con?.some((c: any) => c.urgency === 'overdue')).length;
    }
    assert(muon > 0, 'phép so rỗng: không có dòng SOS nào chỉ trễ ở việc con');
  }));

  check('D76c-14c · trang Công việc và khối Công việc của lớp dùng cùng hàm đó', () => {
    const cv = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    assert(/const locNguoi = /.test(cv) && /locNhieuNguoi\(/.test(cv) && !/dsGoc\.filter\(\((?:it|x)\) => khopNguoi/.test(cv), 'HoTroHocVienTab còn lọc theo dòng');
  });

  check('D76c-15 · Lớp cần chú ý: chỉ việc chính SOS trễ thì lớp vẫn hiện; dòng "Chọn bước SOS" không tính hai lần', () => {
    const o = (ds: any[]) => D.maTranLop(ds, ['meeting'], TODAY).map((h: any) => [h.classId, h.o.meeting.muc, h.o.meeting.viec.map((x: any) => x.key)]);
    bang(o(long(cha(QUA), conGv(SAU))), [[1, 'qua', ['sos_cha:11', 'phoi_hop_viec:2']]], 'việc chính trễ');
    bang(o([{ ...cha(QUA), chonBuoc: true, con: [conGv(QUA)] }]), [[1, 'qua', ['phoi_hop_viec:2']]], 'chọn bước');
  });

  check('D76c-16 · "Đến hết tuần": dòng SOS có việc con trễ vẫn ở lại dù việc chính hạn sau Chủ nhật', () => {
    const [d] = long(cha(SAU), conGv(QUA)), [e] = long(cha(addDays(TODAY, 14)), conGv(addDays(TODAY, 14)));
    bang([D.khopLocNhanh(d, 'den-het-tuan', TODAY), D.khopLocNhanh(e, 'den-het-tuan', TODAY)], [true, false], 'lọc');
  });

  check('D76c-17 · hướng dẫn Nhận Case ghi hạn Chủ nhật, tối thiểu 4 ngày, có bản tiếng Anh', () => {
    const gv = fs.readFileSync('shared/huongDan/gv.ts', 'utf8'), han = /id: 'nhan-case'[\s\S]*?han: '([^']*)'/.exec(gv)![1];
    assert(/^\{hang:cn_4\}/.test(han) && !/xac_nhan_case/.test(gv), `hạn: ${han}`);
    assert(EN[han], 'thiếu bản tiếng Anh');
  });

  // ---------------------------------------------------------------- mục 10 (câu 13)
  const accounts: any = await import('../platform/accounts.ts');
  let seq = 0;
  const nguoi = (...roles: [string, string[]][]): any => {
    const id = accounts.createAccount(t.P.admin, { email: `dot76c.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot76c', fullName: `Thu D76c ${seq}`, roles: roles.map(([role, branches]) => ({ role, branches })) }).userId as number;
    return doc(() => loadPrincipal(id));
  };
  const hocThuat = (p: any): string[] => (doc(() => mw.myWork(p, { nguoi: 'tat-ca', tachCuaToi: true })).items as any[]).filter((i) => D.laViecHocThuat(i)).map((i) => [i.key, i.ownerId, !!i.mine, !!i.lamThay, i.due].join('|')).sort();
  check('D76c-10 · Quản trị kiêm CX: "Tất cả" có đủ việc học thuật như Quản trị thường; Admin kiêm CX, CX thuần giữ như trước', thu(() => {
    const qt = hocThuat(nguoi(['system_admin', []]));
    assert(qt.length > 5, `dựng: Quản trị phải thấy việc học thuật (${qt.length})`);
    bang(hocThuat(nguoi(['system_admin', []], ['cx', []])), qt, 'Quản trị kiêm CX');
    bang(hocThuat(nguoi(['office_admin', ['MB']], ['cx', []])), hocThuat(nguoi(['cx', []])), 'Admin kiêm CX');
    bang(hocThuat(nguoi(['cx', []])), [], 'CX thuần');
  }));

  // ---------------------------------------------------------------- mục 12 (câu 22)
  check('D76c-12a · bài "chỉ ghi điểm" không vào mẫu số phần trăm trượt', () => {
    bang([D.tyLeDuDiem(5, { luot: 50, chuaDu: 30, 'chi-diem': 10 }), D.tyLeDuDiem(0, { luot: 10, 'chi-diem': 10 }), D.mauDuDiem({ luot: 50, chuaDu: 30, 'chi-diem': 10 }), D.mauDuDiem({ luot: 50, chuaDu: 30 })], [50, null, 10, 20], 'mẫu số');
  });
  const th: any = await import('../phanTich/tongHop.ts');
  const { clearScoringModeCache }: any = await import('../fasttrack/skillSchedule.ts');
  check('D76c-12b · Tổng hợp trả số bài chỉ ghi điểm ở từng dòng và dòng Tổng; mẫu số = đúng số bài đã xếp cột, khớp báo cáo Chi nhánh; Excel không thêm cột', thu(() => {
    const f = { branchId: null, ct: 'thuong', soTuan: 52, classId: null, theo: 'lop' };
    const COT = ['gk-dat', 'gk-1', 'gk-2', 'ck-duoi50', 'ck-50', 'ck-60', 'ck-dat'], cong = (o: any) => COT.reduce((n, k) => n + (o[k] ?? 0), 0);
    const truoc = doc(() => th.tongHop(t.P.admin, f));
    bang([D.mauDuDiem(truoc.tong), truoc.tong['chi-diem']], [cong(truoc.tong), 0], 'chưa có bài chỉ ghi điểm');
    /* Chương trình của một lớp có bài Progress đủ điểm thành "không xét đạt". */
    const lop = truoc.hang.find((h: any) => h.o['gk-dat'] + h.o['gk-1'] + h.o['gk-2'] > 0);
    conn.prepare('UPDATE classes SET nguong_dat = 0 WHERE id = ?').run(Number(lop.khoa.split(':')[1])); clearScoringModeCache();
    let sau: any; try { sau = doc(() => th.tongHop(t.P.admin, f)); } finally { clearScoringModeCache(); }
    const dong = sau.hang.find((h: any) => h.khoa === lop.khoa);
    assert(dong.o['chi-diem'] > 0 && sau.tong['chi-diem'] >= dong.o['chi-diem'], `dựng: ${JSON.stringify(dong.o)}`);
    for (const h of [...sau.hang, { khoa: 'tong', o: sau.tong }]) bang(D.mauDuDiem(h.o), cong(h.o), `mẫu số ${h.khoa}`);
    bang([sau.cot.includes('chi-diem'), D.bangXuatTongHop(sau, new Set(['ket-qua']), 'x').some((r: any[]) => r.some((o) => /chi-diem|chỉ ghi/i.test(String(o))))], [false, false], 'không thêm cột');
  }));
}
