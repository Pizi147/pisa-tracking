/**
 * PHÉP KIỂM ĐỢT 71h (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 12 và 9): trang Lớp, hồ sơ HV.
 * Ca máy chủ cuộn lại sau khi chạy; web chạy thật bằng khung React giả của Đợt 40c-2.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';

export async function runPrDot71hTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, classId, addDays } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const { classOverview, classRoster }: any = await import('../classes/classes.ts');
  const { bangYThucLop }: any = await import('../yThuc/board.ts');
  const { gomTinLuot }: any = await import('../classes/tinLuotChuyen.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 71h: trang Lớp, hồ sơ HV');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const HEAD = P.mbManager, FT = classId('MB FT 101') as number;

  // ---------------------------------------------------------------- nhóm 12
  check('71h-1 · đầu hồ sơ lớp: "HV có bậc" và "cần xử lý" bằng đúng hai tầng của tab Vi phạm, kể cả khi có HV chỉ mới có vi phạm chờ', thu(() => {
    const ds = all(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active'`, FT).map((x) => x.id);
    const sach = bangYThucLop(HEAD, FT).emLop.find((e: any) => ds.includes(e.studentId) && !e.bac).studentId; xoaNho();
    conn.prepare(`INSERT INTO violations (student_id, class_id, category, description, occurred_on, reported_on, reported_by, created_at, cycle_id)
      SELECT ?, ?, 'homework', 'Phép kiểm 71h', ?, ?, 1, ?, (SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active')`).run(sach, FT, TODAY, TODAY, `${TODAY}T03:00:00.000Z`, sach); xoaNho();
    for (const lop of all(`SELECT id FROM classes WHERE status != 'finished' AND branch_id = (SELECT branch_id FROM classes WHERE id = ?)`, FT).map((x) => x.id)) {
      const b = bangYThucLop(HEAD, lop); xoaNho(); const o = classOverview(HEAD, lop); xoaNho();
      const can = new Set(b.dongThoiGian.filter((x: any) => d.tangCuaDong(x) === 'can').map((x: any) => x.studentId));
      if (lop === FT) assert(can.has(sach), 'vi phạm mới ở Cần xử lý');
      bang([o.soHvCoBac, o.canhBaoYThuc], [b.emLop.filter((e: any) => e.bac > 0).length, can.size], `lớp ${lop}`);
    }
  }));

  check('71h-2 · lớp đã kết thúc: bảng HV đọc lộ trình học ở lớp này, không phải lộ trình mới; lớp đang chạy vẫn đọc lộ trình đang mở', thu(() => {
    const a = one(`SELECT a.student_id AS sid, a.cycle_id AS cu, c.target_score AS tg FROM assessment_attempts a JOIN learning_cycles c ON c.id = a.cycle_id AND c.status = 'active' AND c.target_score IS NOT NULL
      JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active' WHERE a.class_id = ? LIMIT 1`, FT);
    const cot = all('PRAGMA table_info(learning_cycles)').map((x) => x.name).filter((x) => !['id', 'seq', 'status', 'target_score'].includes(x)).join(', ');
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(a.cu);
    conn.prepare(`INSERT INTO learning_cycles (seq, status, target_score, ${cot}) SELECT seq + 1, 'active', target_score + 1, ${cot} FROM learning_cycles WHERE id = ?`).run(a.cu); xoaNho();
    const tg = () => { xoaNho(); return classRoster(HEAD, FT).find((r: any) => r.id === a.sid).cycle.target; };
    bang(tg(), a.tg + 1, 'đang chạy'); conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, FT); bang(tg(), a.tg, 'đã kết thúc');
  }));

  check('71h-3 · tin gộp có cả "Ngay hôm nay" và Nhận thông tin: bấm mở việc Nhận thông tin; tin chỉ có "Ngay hôm nay" giữ đường cũ', thu(() => {
    const hv = all(`SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' LIMIT 2`, FT).map((x) => x.id), dich = one('SELECT id FROM classes WHERE id != ? LIMIT 1', FT).id, luc = new Date().toISOString();
    const duong = (sid: number, coViec: boolean) => {
      const lenh = Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc) VALUES (?, ?, ?, 'chuyen_lop', 'giua_khoa', ?, 1, ?, 'cho', ?)`)
        .run(sid, FT, dich, TODAY, TODAY, luc).lastInsertRowid);
      const tin = (k: string, body: string) => conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at) VALUES (?, 'giao_viec', 'Việc mới', ?, ?, ?)`).run(P.admin.userId, body, k, luc);
      tin(`cl-ngay:${dich}:${lenh}`, 'A → B · Ngay hôm nay');
      let viec = 0;
      if (coViec) {
        viec = Number(conn.prepare(`INSERT INTO viec_nhan_tin (loai, class_id, han, tao_luc) VALUES ('chuyen_lop', ?, ?, ?)`).run(dich, TODAY, luc).lastInsertRowid);
        conn.prepare('INSERT INTO viec_nhan_tin_dong (viec_id, lenh_id) VALUES (?, ?)').run(viec, lenh);
        tin(`cl-nt:${viec}:${lenh}`, 'A → B');
      }
      gomTinLuot(HEAD.userId, `71h-${sid}`, sid, '2000-01-01', { nguon: FT, dich });
      return [one(`SELECT duong FROM notifications WHERE user_id = ? AND kind = 'cl_luot' ORDER BY id DESC LIMIT 1`, P.admin.userId).duong, viec];
    };
    const [d1, v1] = duong(hv[0], true); bang(d1, `/cong-viec?viec=nhan_tin:${v1}`, 'gộp');
    bang(duong(hv[1], false)[0], `/hoc-vien/lop/${dich}`, 'chỉ báo');
  }));

  check('71h-4 · Thiếu điểm ở đầu lớp: đếm riêng HV đã chuyển sang lớp khác', () => {
    const o = (ds: any[]) => d.tomTatThieuLop([{ tuan: '2026-01-05', dot: 'MT1', periodId: 1, hv: ds }], '2026-02-02');
    bang([o([{ id: 1, ten: 'a', lopNay: 'L2' }, { id: 2, ten: 'b' }]), o([{ id: 1, ten: 'a' }])].map((x) => [x.hv, x.chuyen]), [[2, 1], [1, 0]], 'số');
  });

  const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? chu(x.props?.children) : String(x));
  let web: Awaited<ReturnType<typeof napWebThiThat>> | null = null;
  const TK = { lop: { id: 1, code: 'L', loai: 'ft' }, dai: { hocVien: 3, datTarget: 1, chuaDat: 1, choKetQua: 0 }, dong: [
    { studentId: 1, ten: 'A', loTrinhId: 1, roiSom: false, ketLuan: 'reached', thiThat: { ovr: 7 } }, { studentId: 2, ten: 'B', loTrinhId: 2, roiSom: false, ketLuan: 'not_reached', thiThat: { ovr: 5 } },
    { studentId: 3, ten: 'C', loTrinhId: 3, roiSom: false, ketLuan: null, thiThat: { ovr: 6 } }, { studentId: 4, ten: 'D', loTrinhId: null, roiSom: true, ketLuan: null, thiThat: null }] };
  try {
    web = await napWebThiThat(async () => ({ ma: 200, than: TK }), TODAY, ['classes/DauTrangLop.tsx:duongLopKe', 'classes/TabTongKetLop.tsx:TabTongKetLop', 'students/SuaCaLopPanel.tsx:chuBandO', 'yThuc/TangViPham.tsx:DongCan', 'yThuc/BangSosLop.tsx:useDotSos']
      .map((x) => { const [tep, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${tep}';`; }).join('\n'));

    await checkAsync('71h-5 · nút ‹ ›: sang lớp kế giữ tab, cách xem, tuần; bỏ bộ lọc và panel của lớp cũ', async () => {
      const kq = await web!.mo((m) => ['?tab=hoc-vien&che-do=tien-do&tuan=2026-09-07&loc=thieu-3&viec=5', '?che-do=mock-test', ''].map((q) => m.duongLopKe(9, new URLSearchParams(q))))();
      bang(kq, ['/hoc-vien/lop/9?tab=hoc-vien&che-do=tien-do&tuan=2026-09-07', '/hoc-vien/lop/9?che-do=mock-test', '/hoc-vien/lop/9'], 'đường');
    });

    await checkAsync('71h-6 · Tổng kết lớp: các ô cộng đủ số HV của lớp, ô Khác và Rời sớm ghi tên khi rê chuột', async () => {
      const v = await web!.mo((m) => m.TabTongKetLop({ classId: 1 }))(), o = timPt(v, (y) => typeof y.props.nhan === 'string' && 'v' in y.props).map((y) => [y.props.nhan, y.props.v, y.props.ten ?? null]);
      bang(o, [['Học viên', 4, null], ['Đạt Target', 1, null], ['Chưa đạt', 1, null], ['Chờ kết quả', 0, null], ['Khác', 1, 'C'], ['Rời sớm', 1, 'D']], 'ô');
    });

    await checkAsync('71h-7 · Sửa thông tin cả lớp: điểm tròn hiện một số lẻ', async () => {
      bang(await web!.mo((m) => ['7', '6.5', '6 KCK', '', '10'].map(m.chuBandO))(), ['7.0', '6.5', '6.0 KCK', '', '10.0'], 'band');
    });

    await checkAsync('71h-8 · Cần xử lý: vi phạm mới của HV đang chờ Head chưa có hạn thì ghi "chờ Head"', async () => {
      const dong = async (o: object) => chu(await web!.mo((m) => m.DongCan({ ten: 'A', vp: [], phai: null, han: null, homNay: TODAY, nut: null, xem: true, toi: 1, onMo: null, dangMo: null, onMoVp() {}, ...o }))());
      bang([/chờ Head/.test(await dong({ choHead: true })), /chờ Head/.test(await dong({ choHead: false }))], [true, false], 'chữ');
    });

    await checkAsync('71h-9 · tab Tình hình học tập: SOS của HV chưa đủ điểm ghi "tạm" như bảng Mock Test', async () => {
      const chip = async (thieu: boolean) => timPt(await web!.mo((m) => m.useDotSos({}, TODAY, () => {}).oDot({ id: 1, fullName: 'A', timeline: [], standing: null }, { attemptId: 1, muc: 2, kn: [], overall: null, kyVong: null, thieu }, null, 'muc'))(), (y) => y.props.muc === 2)[0].props.tam;
      bang([await chip(true), await chip(false)], [true, false], 'tạm');
    });
  } finally { web?.don(); }
}
