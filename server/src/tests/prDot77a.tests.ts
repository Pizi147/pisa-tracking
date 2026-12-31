/**
 * PHÉP KIỂM ĐỢT 77a (N585 ý 1, 2, 4; kế hoạch `docs/superpowers/specs/2026-12-31-dot-76/ke-hoach.md` mục 14–16): trang Công việc — nhãn mức SOS ở dòng nhiều HV,
 * cột "TVV của nhóm" / "CVXL của nhóm", "Lớp của tôi", ô Hạn của dòng SOS ở "Tất cả".
 */
import fs from 'node:fs';
import { napDanhSach, napLopCuaToi, napVe } from './prDot25d.tests.ts';

export async function runPrDot77aTests(t: any) {
  const { check, assert, conn, TODAY, addDays } = t;
  console.log('\nĐợt 77a · trang Công việc: nhãn SOS, cột nhóm, Lớp của tôi');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const mw: any = await import('../worklist/mywork.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts'), sc: any = await import('../yThuc/sosCha.ts');
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return chayTrongRequest('GET', fn); } finally { xoaNho(); } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);

  // ---------------------------------------------------------------- mục 14
  const QUA = addDays(TODAY, -3), SAU = addDays(TODAY, 9);
  const ph = (hv: number, o: object = {}): any => ({ key: `bao-ph:${hv}${(o as any).them ?? ''}`, group: 'bao_ph_yt', loaiBaoPh: 'sos', studentId: hv, studentName: `HV ${hv}`, classId: 7, classCode: 'MB FT 01', ownerId: 3, owner: 'Tư Vấn', mine: true,
    urgency: 'normal', due: SAU, tieuDe: 'Trao đổi với PH · Phối hợp SOS', phu: 'Phối hợp SOS', contextLabel: null, count: null, actionLabel: 'Ghi báo PH', reason: '', href: '', level: null, attemptId: null, attemptNo: null, caseId: null, statusLabel: null, ...o });
  const gop = (ds: any[], xong: string[] = []) => d.gopDeHien(ds, (g: string) => g, TODAY, new Set(xong));
  const nhan = (r: any) => [r.sos ?? null, r.demSos ?? null];
  check('D77a-14a · dòng nhóm: cả nhóm một mức → một nhãn; khác mức hoặc chỉ vài HV có mức → số HV từng mức', () => {
    bang(nhan(gop([ph(1, { sos: 2 }), ph(2, { sos: 2 })])[0]), [2, null], 'cùng mức');
    bang(nhan(gop([ph(1, { sos: 3 }), ph(2, { sos: 2 }), ph(3, { sos: 3 })])[0]), [null, { 3: 2, 2: 1 }], 'khác mức');
    bang(nhan(gop([ph(1, { sos: 3 }), ph(2)])[0]), [null, { 3: 1 }], 'một phần HV');
    bang(nhan(gop([ph(1), ph(2)])[0]), [null, null], 'không ai có mức');
    bang(nhan(gop([ph(1, { level: { text: 'SOS 3', tone: 'danger' } }), ph(2, { sos: 1 })])[0]), [null, { 3: 1, 1: 1 }], 'mức nằm ở `level`');
  });
  check('D77a-14b · đếm HV chưa xong, mỗi HV một lần (mức nặng nhất)', () => {
    const ds = [ph(1, { sos: 3 }), ph(2, { sos: 2 }), ph(3, { sos: 2 })];
    bang(nhan(gop(ds, ['bao-ph:1'])[0]), [2, null], 'HV S3 đã xong → còn một mức');
    bang(nhan(gop([ph(1, { sos: 2 }), ph(1, { sos: 3, them: 'b' }), ph(2, { sos: 2 })])[0]), [null, { 3: 1, 2: 1 }], 'một HV hai việc');
  });
  const ve = await napDanhSach();
  const html = (ds: any[], o: any = {}) => ve({ muc: [{ key: 'han-sau', label: 'Mục', items: gop(ds) }], dem: new Map([['han-sau', { n: ds.length, quaHan: 0, ganHan: 0 }]]), soHien: 10, onOpen() {}, chon: null, xong: new Set(),
    moTrang: () => false, moCaDong: () => false, theoDoi: () => false, moHet: true, nhomXo: { mo: () => false, dat() {} }, ...o }) as string;
  const chu = (h: string) => h.replace(/<span class="sr-only">.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  check('D77a-14c · trên màn: "3 HV S3 2 S2 1", mức nặng trước, một nhãn khi cùng mức, dòng một HV giữ nhãn sau tên; không chữ nào thêm', () => {
    const khac = chu(html([ph(1, { sos: 2 }), ph(2, { sos: 3 }), ph(3, { sos: 3 })])), mot = chu(html([ph(1, { sos: 2 }), ph(2, { sos: 2 })])), le = chu(html([ph(1, { sos: 1 })]));
    assert(/MB FT 01 3 HV S3 2 S2 1 Trao đổi với PH/.test(khac), khac);
    assert(/MB FT 01 2 HV S2 Trao đổi với PH/.test(mot), mot);
    assert(/HV 1 S1 Trao đổi với PH/.test(le), le);
  });
  check('D77a-14d · việc con SOS đứng riêng mang mức của lượt: mọi tài khoản, dòng việc con có lượt đang mở thì có mức', () => {
    const muc = new Map<number, number>();
    let co = 0; const thieu: string[] = [];
    for (const { id } of conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`).all() as { id: number }[]) {
      const p = loadPrincipal(id); let dong: any[];
      try { dong = doc(() => mw.myWork(p, { nguoi: 'tat-ca' })).dong ?? []; } catch { continue; }
      const la = dong.flatMap((x) => [x, ...(x.con ?? [])]);
      for (const x of la) if (x.key.startsWith('sos_cha:') && x.sos) muc.set(x.attemptId, x.sos);
      for (const x of la) if (x.key.startsWith('phoi_hop_viec:') && muc.has(x.attemptId)) { if (x.sos === muc.get(x.attemptId)) co++; else thieu.push(x.key); }
    }
    assert(co > 0 && !thieu.length, `có mức ${co}, thiếu ${thieu.length}: ${thieu.slice(0, 5)}`);
  });

  // ---------------------------------------------------------------- ô Hạn của dòng SOS ở "Tất cả"
  const cha = (due: string, o = {}) => ph(5, { key: 'sos_cha:11', group: 'phoi_hop_sos', loaiBaoPh: undefined, attemptId: 11, due, urgency: due < TODAY ? 'overdue' : 'normal', tieuDe: 'SOS · HV 5', sos: 3, ...o });
  const con = (key: string, ownerId: number, due: string) => ph(5, { key, group: 'phoi_hop_viec', loaiBaoPh: undefined, chaSos: 11, attemptId: 11, ownerId, due, urgency: due < TODAY ? 'overdue' : 'normal' });
  check('D77a-17 · "Tất cả": dòng SOS ở Quá hạn vì việc con trễ → ô Hạn ghi hạn việc con trễ sớm nhất, màu đỏ; việc chính trễ hoặc không ai trễ thì giữ hạn việc chính; "Của tôi" như cũ', () => {
    const QUA5 = addDays(TODAY, -5), dong = (due: string, ...c: any[]) => d.locNhieuNguoi(d.longViecConSos([cha(due), ...c]))[0];
    const hai = [con('phoi_hop_viec:2', 3, QUA), con('phoi_hop_viec:3', 3, QUA5)];
    bang([d.hanHien(dong(SAU, ...hai)).due, d.hanHien(dong(QUA, ...hai)).due, d.hanHien(dong(SAU, con('phoi_hop_viec:2', 3, SAU))).due], [QUA5, QUA, SAU], 'hạn hiện');
    bang(d.hanHien(d.longViecConSos([cha(SAU), ...hai])[0]).due, SAU, 'Của tôi');
    const ngay = d.ngay(QUA5, TODAY), h = html([dong(SAU, ...hai)], { muc: [{ key: 'han-qua', label: 'Mục', items: [dong(SAU, ...hai)] }], coPt: true });
    assert(new RegExp(`cvA-hn qua"[^]*?${ngay}`).test(h), h.slice(h.indexOf('cvA-hn') - 20, h.indexOf('cvA-hn') + 260));
  });
  check('D77a-18 · "Tất cả" › Quá hạn: dòng SOS đứng theo hạn đang ghi ở ô Hạn, xen đúng chỗ với việc trễ khác; dòng gộp cũng vậy; "Của tôi" xếp như cũ', () => {
    const N = (n: number) => addDays(TODAY, -n), tre = (id: number, due: string) => ph(id, { key: `bao-ph:${id}`, due, urgency: 'overdue' });
    const sos = [cha(SAU), con('phoi_hop_viec:2', 3, N(10))], le = [tre(1, N(20)), tre(2, N(3))];
    const nhieu = d.locNhieuNguoi(d.longViecConSos([...le, ...sos])), thu = (ds: any[]) => d.chiaMucHan(ds, TODAY)[0].items.map((x: any) => x.key);
    bang(thu(nhieu), ['bao-ph:1', 'sos_cha:11', 'bao-ph:2'], 'Tất cả');
    const muc = d.chiaMucHan(nhieu, TODAY)[0].items.map((x: any) => d.hanHien(x).due); bang(muc, [...muc].sort(), 'ô Hạn tăng dần');
    bang(d.chiaMucTab([...nhieu].reverse()).flatMap((m: any) => m.items).filter((x: any) => x.group !== 'phoi_hop_sos').map((x: any) => x.key), ['bao-ph:1', 'bao-ph:2'], 'theo loại');
    bang(thu(d.longViecConSos([...le, ...sos])), ['bao-ph:1', 'bao-ph:2', 'sos_cha:11'], 'Của tôi');
  });
  check('D77a-19 · Trao đổi với PH, Meeting CX / GĐCN của Phối hợp SOS mang mức của lượt; kết quả Test (không SOS) không có mức', () => {
    let co = 0; const sai: string[] = [];
    /* Dữ liệu mẫu không có việc sau Meeting đang mở: đổi tạm một việc Trao đổi gia đình có mức sang Meeting, xong trả lại. */
    const mau = conn.prepare(`SELECT ph.id FROM viec_bao_ph v JOIN sos_coordination_actions ph ON ph.id = v.phoi_hop_id JOIN assessment_attempts a ON a.id = ph.attempt_id
      WHERE v.trang_thai = 'mo' AND ph.kind = 'talk_family' AND ${sc.sosLuotSql('a')} > 0 ORDER BY ph.id LIMIT 1`).get() as any;
    assert(!!mau, 'không có việc Trao đổi gia đình mẫu');
    conn.exec('SAVEPOINT d77a');
    try {
    conn.prepare(`UPDATE sos_coordination_actions SET kind = 'cx_meeting_student' WHERE id = ?`).run(mau.id);
    for (const { id } of conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`).all() as { id: number }[]) {
      let ds: any[]; try { ds = doc(() => bp.viecBaoPhCuaToi(loadPrincipal(id), { today: TODAY, tatCa: true, branchId: null })); } catch { continue; }
      for (const x of ds) {
        const r = conn.prepare(`SELECT ph.kind, ${sc.sosLuotSql('a')} AS muc FROM viec_bao_ph v JOIN sos_coordination_actions ph ON ph.id = v.phoi_hop_id JOIN assessment_attempts a ON a.id = ph.attempt_id WHERE v.id = ?`).get(x.viecId) as any;
        if (!r) continue;
        const can = r.kind === 'bao_ph_tvv' ? undefined : r.muc ?? undefined;
        if (x.sos !== can) sai.push(`${x.key} ${r.kind} ${x.sos}/${can}`); else if (x.group === 'phoi_hop_tvv' && can) co++;
      }
    }
    } finally { conn.exec('ROLLBACK TO d77a'); conn.exec('RELEASE d77a'); xoaNho(); }
    assert(co > 0 && !sai.length, `có mức ${co}, sai ${sai.length}: ${[...new Set(sai)].slice(0, 4)}`);
  });

  // ---------------------------------------------------------------- mục 15
  const web = (f: string) => fs.readFileSync(f, 'utf8');
  const cn: any = await napVe('CotNhom');
  const ng = (id: number, ten: string, viec: number, quaHan: number) => ({ id, ten, loai: 'tvv', moTa: 'TVV', viec, quaHan });
  const nhom = [ng(1, 'Lê Bình', 6, 0), ng(2, 'Trần An', 6, 0), ng(3, 'Võ Cường', 0, 0), ng(4, 'Hồ Dung', 9, 5), ng(5, 'Đỗ Em', 12, 5), ng(6, 'Lý Giang', 40, 30)];
  const veCot = (o: object = {}) => cn.ve({ ten: 'TVV', ds: nhom, chon: null, onChon() {}, loi: null, ...o }) as string;
  check('D77a-15a · cột "TVV của nhóm": quá hạn nhiều trước, rồi nhiều việc, rồi tên; mỗi người một nút, số 0 là "–", người đang xem được đánh dấu', () => {
    const h = veCot({ chon: 5 }), nut = [...h.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*aria-label="([^"]*)"/g)].map((m) => [m[1], m[2]]);
    bang(nut.map((x) => x[1]), ['Lý Giang: 40 việc, 30 quá hạn', 'Đỗ Em: 12 việc, 5 quá hạn', 'Hồ Dung: 9 việc, 5 quá hạn', 'Trần An: 6 việc, 0 quá hạn', 'Lê Bình: 6 việc, 0 quá hạn', 'Võ Cường: 0 việc, 0 quá hạn'], 'thứ tự');
    bang(nut.filter((x) => x[0] === 'true').length, 1, 'một người đang xem');
    assert(/TVV của nhóm 6 TVV Việc Quá hạn Lý Giang 40 30 Đỗ Em 12 5/.test(chu(h)) && /Võ Cường – –/.test(chu(h)), chu(h));
  });
  check('D77a-15b · cột đang tải, lỗi, nhóm trống đều có nội dung riêng', () => {
    assert(!/aria-pressed/.test(veCot({ ds: undefined })) && /LỖI TẢI/.test(veCot({ ds: undefined, loi: 'LỖI TẢI' })) && /Không có ai trong phạm vi của bạn/.test(veCot({ ds: [] })), 'trạng thái');
  });
  check('D77a-15c · số của Lead = số khi mở từng người = bảng Người quá hạn (người không kiêm vai quản lý)', () => {
    const ds = (conn.prepare(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id
      WHERE u.status = 'active' AND u.deleted_at IS NULL AND ((r.key = 'lead_consultant' AND ur.branch_id IS NOT NULL) OR (r.key = 'scheduler' AND ur.branch_id IS NULL))`).all() as { id: number }[]).map((x) => x.id);
    const ql = new Set((conn.prepare(`SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.status = 'active' AND r.key IN ('manager', 'branch_director', 'system_admin', 'cx')`).all() as { id: number }[]).map((x) => x.id));
    const qt = (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.status = 'active' AND r.key = 'system_admin' AND ur.branch_id IS NULL ORDER BY ur.user_id LIMIT 1`).get() as { id: number }).id;
    const bangQh = new Map(d.nhomTheoGv(d.quaHanCuaGv(doc(() => mw.myWork(loadPrincipal(qt), { nguoi: 'tat-ca', tachCuaToi: true, kemVai: true })).dong)).map((g: any) => [g.ownerId, g.viec.length]));
    let so = 0;
    for (const id of ds) {
      const p = loadPrincipal(id); if (ql.has(id)) continue;
      for (const n of doc(() => mw.soViecNguoiChon(p, null)) as any[]) {
        const s = doc(() => mw.viecCuaNguoi(p, n.id, null)).summary;
        bang([n.viec, n.quaHan], [s.viec, s.viecQuaHan], `${n.id} mở ra`);
        if (!ql.has(n.id)) { bang(n.quaHan, bangQh.get(n.id) ?? 0, `${n.id} bảng Người quá hạn`); so++; }
      }
    }
    console.log(`      Lead: ${ds.length}, người đã so: ${so}`);
  });
  check('D77a-15d · trang Công việc: Lead có cột nhóm, không còn nút Chọn TVV / Chọn BPXL; Head giữ Chọn người; chữ BPXL ở trang này thành CVXL', () => {
    const s = web('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!/Chọn TVV|Chọn BPXL|Của BPXL'/.test(s.replace(/\/\*[\s\S]*?\*\//g, '')) && s.includes("t('Của CVXL')") && s.includes("t('Chọn người')") && /<CotNhom /.test(s), 'HoTroHocVienTab');
    assert(/bpxl: 'CVXL'/.test(web('web/src/modules/congViec/ChonNguoiXem.tsx')) && /Của CVXL/.test(web('shared/huongDan/bpxl.ts')), 'hộp Chọn người, trợ giúp');
    assert(/scheduler: 'CVXL'/.test(web('server/src/worklist/xemViec.ts')), 'nhãn dưới tên trong hộp Chọn người (N581 câu 2, N77)');
    /* Cột không hiện (Chờ duyệt, Đang theo dõi, panel mở, màn hẹp đang xem Việc) thì không gọi, không tải lại (98 đến 126 câu). */
    assert(/const hienNhom = coNhom && !coPanel && !\(viec && !data\) && \(!manHep \|\| xemLop\);/.test(s) && /if \(hienNhom\) duongNhom\.current = /.test(s) && /useApi<\{ ds: NguoiChon\[\] \}>\(duongNhom\.current, \[\], \{ giuCu: true, hoanTaiLai: hienNhom \? null : 'an' \}\)/.test(s), 'chỉ tải khi cột hiện');
    /* Cạnh cột nhóm, màn dưới 1360: Trạng thái thu thành ô xổ trước, "Của tôi · Của TVV · Tất cả" vẫn lộ (mẫu v80). */
    assert(/const hangDk = [^\n]*coNhom && <span className="ml-auto min-\[1360px\]:hidden">\{elTtGon\}/.test(s) && /coNhom \? 'max-\[1359px\]:hidden' : ''/.test(s), 'hàng lọc cạnh cột nhóm');
  });

  // ---------------------------------------------------------------- mục 16
  const lct: any = await napLopCuaToi();
  check('D77a-16 · "Lớp của tôi": mỗi kỹ năng phụ trách một ô riêng, "GVCN" chữ thường đứng trước; môn tự đặt ghi đủ tên; lớp từng dạy giữ ô mờ', () => {
    const dong = (o: object) => ({ classId: 7, code: 'MB FT 07', mon: ['L', 'W1'], chuNhiem: true, test: null, chip: [], ...o });
    const h = lct.ve({ dong: [dong({}), dong({ classId: 8, code: 'MB BE 08', mon: ['Ngữ pháp và Từ vựng tổng hợp'], chuNhiem: false }), dong({ classId: 9, code: 'MB FT 09', mon: ['S'], chuNhiem: false, tungDay: true, ketThuc: '2026-12-01' })], onLoc() {}, dangTai: false, loi: null }) as string;
    const o = [...h.matchAll(/<span class="lct-day([^"]*)">(.*?)<\/span><\/span><\/span>/g)].map((m) => [m[1].trim(), chu(m[2])]);
    bang(o, [['', 'GVCN L W1'], ['', 'Ngữ pháp và Từ vựng tổng hợp'], ['cu', 'S']], 'cột Dạy');
    bang((h.match(/class="cv-kn"/g) ?? []).length, 4, 'mỗi kỹ năng một ô');
  });
}
