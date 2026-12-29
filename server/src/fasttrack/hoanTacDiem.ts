import { chayHenNgay, db, tx } from '../db.ts';
import { loi, notFound, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { GhiDao, HOAN_TAC_PHUT, chayCoChup, coNguoiGhi, daoDuoc, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { writeAudit } from '../platform/audit.ts';
import { demoToday } from '../demoConfig.ts';
import { laMtFt, DA_HUY_THAT_SQL } from '../../../shared/domain/index.ts';
import { capNhatTinVang } from '../keHoach/tinVang.ts';
import { capNhatConOCho } from './conOCho.ts';
import { chamBuBaiCu, luotChiGhiDiem, refreshOutcome, resultOf } from './attempts.ts';
import { refreshRegularOutcome } from '../normal/regular.ts';
import { entrySkillsOf } from './scoring.ts';
import { mocPaTheoDao } from './skillSchedule.ts';
import { dongDaoChuyenNgay, theoViec } from '../classes/hoanTacChuyenNgay.ts';
import { DONG_CUA_CASE, DONG_CUA_LUOT_S, DONG_CUA_PA, tenNganCaseSv } from '../cases/cases.ts';
import { giuCaseHetSos, goChuCase } from '../cases/sos.ts';
import { goKhepGiuaChung } from '../yThuc/sosCha.ts';
import { DA_THAY_MT, DOI_TUONG_BO, goThayMt } from '../yThuc/phoiHop.ts';

/**
 * Rà chặn cứng ④ (PTA rà #2602): HOÀN TÁC SỬA ĐIỂM ĐÈ, nay chỉ còn lớp thường (MT: N539 ⑦ ở `BANG_LUU_DIEM`). Lần lưu đè một điểm bằng điểm khác chụp dòng ô (`ghi_dao` loại `sua_diem`) — CHỈ khi lần lưu
 * KHÔNG gây hệ quả ngoài ô (lượt, kỹ năng, Case / PA / tín hiệu / thẻ / chuông / mốc / Hành trình của HV y nguyên — `dauHeQua`) và không phải Thi lại.
 * Có hệ quả (vd sửa qua ngưỡng kỳ vọng làm Case khép, PA huỷ, chuông) → không cấp Hoàn tác (sửa lại thì đi đường thường, hệ quả tính lại như luật).
 * Đảo = trả NGUYÊN dòng ô (điểm, người nhập, lúc nhập, nhận xét, GV chấm, nhóm nguyên nhân) — chỉ người vừa lưu, trong `HOAN_TAC_PHUT`, dòng còn y như sau lần lưu.
 */
export const LOAI_SUA_DIEM = 'sua_diem';

/** Đợt 9: nhập điểm vào phần ĐÃ HUỶ (kèm "Thi tuần") — Hoàn tác trả điểm, tuần và trạng thái huỷ; tín hiệu / Case dựng trên điểm đó tính lại theo luật xoá điểm. */
const LOAI_BO_HUY = 'bo_huy_diem';
/** Đợt 45: "Bỏ vắng" — Hoàn tác trả đúng dấu, lịch, lần vắng như trước khi bỏ. Ghi lại "-" là một lần vắng MỚI: môn đang huỷ thì bị chặn, lịch được giữ thì dời thêm một tuần. */
export const LOAI_BO_VANG = 'bo_vang';

/**
 * N539 ⑦ (chủ SP 29/12, Đợt 62c): Hoàn tác MỌI lần lưu điểm MT, trả cả Case, PA, SOS, tin lần lưu đó sinh ra. Dòng một lần lưu chạm được, theo HV (?1), lượt (?2), '[HV]' (?3),
 * lớp + số MT (?4): đo trên bản chép thật, phép kiểm D62c-4 so MỌI bảng trước / sau Hoàn tác nên bảng mới bị sót là đỏ ngay. Cha trước con, sổ phụ của việc sau cùng (đảo đi ngược).
 * MỘT câu trước, MỘT câu sau lần lưu (thay hai câu `dauHeQua` + chụp ô), cả hai đi cùng lô đọc sẵn có nên lưu điểm không thêm câu, không thêm lượt mạng.
 */
const CUA_CASE = 'case_id IN (SELECT id FROM sos_cases WHERE student_id = ?1)';
const NHAT_KY = 'audit_logs';
/** Dòng của `bang` trỏ tới một trong `ds` (loại, id). CROSS JOIN: đi từ `ds` theo chỉ mục (loại, id), không thì SQLite quét cả bảng. */
const troToi = (bang: string, loai: string, id: string, ds: string) => `rowid IN (SELECT y.rowid FROM (${ds}) x CROSS JOIN ${bang} y ON y.${loai} = x.l AND y.${id} = x.id)`;
const CASE_VA_PA = (c: string, pa: string) => `SELECT '${c}' AS l, id AS id FROM sos_cases WHERE student_id = ?1 UNION ALL SELECT '${pa}', id FROM case_interventions WHERE ${CUA_CASE}`;
/** Thẻ Chờ duyệt về Case, PA, bước SOS của HV. */
const theCuaHv = () => troToi('yeu_cau_duyet', 'doi_tuong_loai', 'doi_tuong_id', `${CASE_VA_PA('sos_case', 'intervention')} UNION ALL SELECT '${DOI_TUONG_BO}', id FROM sos_coordination_actions WHERE student_id = ?1`);
const LUOT = 'CAST(?2 AS INTEGER)';   // libsql gửi số dạng thực: nối chuỗi thẳng thì ra "1009.0", không khớp khoá nào
const dauKhoa = (cot: string, dau: string) => `(${cot} >= ${dau} || ':' AND ${cot} < ${dau} || ';')`;   // theo chỉ mục, không LIKE
/** Tin cũ mà một lần lưu có thể gỡ hay đổi (Case vào Thùng rác, SOS về tạm, thẻ tự đóng), theo dòng mà tin nói tới. Bảng tin chỉ có chỉ mục theo khoá, nên tìm theo đầu khoá + id, không theo `entity_id`.
 *  Hàm, không tính sẵn lúc nạp: tệp này và `cases.ts` nạp vòng nhau. */
const khan = (ds: readonly string[]) => ds.map((l) => `khan-dong:${l}:`);
const tinCua = (): [ids: string, dau: string[]][] => [
  ['sos_cases WHERE student_id = ?1', ['case_open:', 'sos-case:', 'case_giao:', 'case_dong_gv:', 'case_dong_gv_cu:', 'case_nhan:', 'case_review:', 'tu_choi_ktd:', 'case-tam-dung:', ...khan(DONG_CUA_CASE)]],
  [`case_interventions WHERE ${CUA_CASE}`, ['pa_moi:', ...khan(DONG_CUA_PA)]],
  ['assessment_attempts WHERE student_id = ?1', ['sos:', 'gv:sos:', 'nxs:', ...khan(DONG_CUA_LUOT_S)]], ['mini_test WHERE student_id = ?1', khan(['minitest'])],
  ['sos_coordination_actions WHERE student_id = ?1', ['gv:phoi_hop:', 'hop-bo:sos:']], ['viec_bao_ph WHERE student_id = ?1', ['gv:bao_ph:', 'bao-ph-moi:', 'bao-ph-dong:']],
  ['meeting_phan WHERE student_id = ?1', ['gv:meeting:', 'hop-moi:']], [`yeu_cau_duyet WHERE ${theCuaHv()}`, ['duyet_moi:', 'duyet_ket_qua:', 'duyet_huy:', 'tu_duyet:']],
];
export const BANG_LUU_DIEM = (): [bang: string, dk: string][] => [
  ['learning_cycles', 'student_id = ?1'], ['assessment_attempts', 'student_id = ?1'], ['attempt_skills', 'attempt_id = ?2'], ['assessment_scores', 'attempt_id = ?2'],
  ['ket_qua_huy', 'attempt_id = ?2'], ['attempt_schedule_history', 'attempt_id = ?2'], ['ban_chup_lo_trinh', 'student_id = ?1'], ['ban_chup_luot', 'attempt_id = ?2'],
  ['sos_cases', 'student_id = ?1'], ['case_interventions', CUA_CASE], ['case_issues', CUA_CASE], ['case_milestones', CUA_CASE], ['sos_case_history', CUA_CASE], ['case_signals', 'student_id = ?1'],
  /* Bảng còn lại mà xoá Case đụng tới (`CAU_XOA_CASE`): thiếu bảng nào thì Hoàn tác trả Case mà mất dòng bảng đó. D62c-5b so danh sách này với câu xoá. */
  ['case_followups', CUA_CASE], ['case_intervention_revisions', CUA_CASE], ['case_sources', CUA_CASE], ['task_case_links', CUA_CASE], ['task_students', 'student_id = ?1'],
  ['tasks', 'source_sos_case_id IN (SELECT id FROM sos_cases WHERE student_id = ?1)'], ['attachments', troToi('attachments', 'owner_type', 'owner_id', CASE_VA_PA('sos_case', 'case_intervention'))],
  ['yeu_cau_duyet', theCuaHv()],
  /* Chỉ để biết lần lưu này có đóng việc của MT cũ không: `hoanTacDiemMt` ghi dấu gỡ, không xoá nhật ký. */
  [NHAT_KY, `entity_type = 'assessment_attempt' AND entity_id = ?2 AND action = '${DA_THAY_MT}'`],
  ['mini_test', 'student_id = ?1'], ['sos_coordination_actions', 'student_id = ?1'], ['meeting_phan', 'student_id = ?1'], ['viec_bao_ph', 'student_id = ?1'],
  ['viec_bao_ph_lan', 'viec_id IN (SELECT id FROM viec_bao_ph WHERE student_id = ?1)'], ['viec_sos_cha', 'attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?1)'],
  ['nghia_vu', dauKhoa('khoa', `'bai:' || ${LUOT}`)], ['journey_events', 'student_id = ?1'], ['thung_rac', 'rowid > ?6'],
  ...(['viec_theo_doi', 'viec_giao_lan'].map((b) => [b, `${theoViec().replaceAll('?1', '?3')} OR (loai = 'sos' AND ref_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?1))`]) as [string, string][]),
  ['notifications', `rowid > ?5 OR dedup_key = 'case-mt:' || ?4
    OR dedup_key IN (SELECT 'vang_lop:' || a.class_id || ':' || substr(r.week_start, 1, 10) FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id JOIN report_periods r ON r.id = s.no_show_period_id WHERE s.attempt_id = ?2)
    OR rowid IN (SELECT n.rowid FROM (${tinCua().map(([ids, dau]) => `SELECT j.value || x.id AS k FROM json_each('${JSON.stringify(dau)}') j, (SELECT id FROM ${ids}) x`).join(' UNION ALL ')}) t
    JOIN notifications n ON n.dedup_key = t.k OR (n.dedup_key > t.k || ':' AND n.dedup_key < t.k || ';'))`],
];
/** Lần lưu có thể làm dòng thôi khớp điều kiện mà dòng vẫn còn (xoá Case gỡ dấu trỏ ở việc, đóng thẻ của nó): lần chụp sau tìm thêm theo số dòng đã chụp trước (?7). */
const THEO_DONG_CU = ['tasks', 'yeu_cau_duyet', 'notifications'];
type Dong = Record<string, unknown>;
type AnhHv = { bang: Map<string, Map<number, Dong>>; tin: number; rac: number; dao: number };
/** Câu đọc và tên cột của `BANG_LUU_DIEM`, dựng một lần cho mỗi kết nối. */
const cauHv = new WeakMap<object, { truoc: string; sau: string; cot: Map<string, string[]> }>();
function docHv(conn: any, a: { id: number; student_id: number; class_id: number | null; attempt_no: number }, truoc?: AnhHv): AnhHv {
  if (!cauHv.has(conn)) {
    const ds = BANG_LUU_DIEM().map(([b, dk]) => [b, THEO_DONG_CU.includes(b) ? `${dk} OR rowid IN (SELECT value FROM json_each(?7, '$.${b}'))` : dk]), cot = new Map<string, string[]>(ds.map(([b]) => [b, []]));
    for (const r of conn.prepare(`SELECT j.value AS b, p.name AS c FROM json_each(?) j JOIN pragma_table_info(j.value) p`).all(JSON.stringify([...cot.keys()])) as { b: string; c: string }[]) cot.get(r.b)!.push(r.c);
    /* Mỗi bảng một cột JSON, cả câu một dòng: Turso chỉ nhận 20 vế UNION, và lưu điểm giữ trần số dòng đọc. */
    const cau = (bo?: string) => `SELECT ${ds.filter(([b]) => b !== bo).map(([b, dk]) => `(SELECT json_group_array(json_array(rowid, ${cot.get(b)!.map((c) => `"${c}"`).join(',')})) FROM ${b} WHERE ${dk}) AS ${b}`).join(',\n')},
      (SELECT MAX(rowid) FROM notifications) AS tin, (SELECT MAX(rowid) FROM thung_rac) AS rac, (SELECT seq FROM sqlite_sequence WHERE name = 'ghi_dao') AS dao`;
    cauHv.set(conn, { cot, truoc: cau(), sau: cau('nghia_vu') });
  }
  const { cot, ...c } = cauHv.get(conn)!;
  const x = conn.prepare(truoc ? c.sau : c.truoc).get(a.student_id, a.id, `[${a.student_id}]`, `${a.class_id ?? 0}:${a.attempt_no}`, truoc?.tin ?? 9e15, truoc?.rac ?? 9e15,
    JSON.stringify(Object.fromEntries(truoc ? THEO_DONG_CU.map((b) => [b, [...truoc.bang.get(b)!.keys()]]) : []))) as Record<string, any>;
  const doc = (b: string) => new Map((JSON.parse(x[b] ?? '[]') as unknown[][]).map(([r, ...o]) => [r as number, Object.fromEntries([['__r', r], ...cot.get(b)!.map((c, i) => [c, o[i]])]) as Dong]));
  return { bang: new Map([...cot.keys()].map((b) => [b, doc(b)])), tin: x.tin ?? 0, rac: x.rac ?? 0, dao: x.dao ?? 0 };
}
type LuotChup = Parameters<typeof docHv>[1];
/** Ảnh HV trước lần lưu điểm MT. Gọi TRONG giao dịch lưu, trước khi ghi. */
export const chupTruocLuu = (conn: any, a: LuotChup): AnhHv => docHv(conn, a);
/** Ảnh sau, để khai cho `docTruocGhi` cùng lô đọc cuối (không gồm sổ nghĩa vụ: `luuHoanTacDiem`). */
export const chupSauLuu = (conn: any, a: LuotChup, truoc: AnhHv): AnhHv => docHv(conn, a, truoc);
/** So với ảnh trước → bản ghi đảo; trả id `dao` + `doiViec`. Gọi CUỐI giao dịch: việc hẹn trước COMMIT (sổ nghĩa vụ, việc chính SOS tự xong) chạy ngay ở đây để vào bản chụp. */
export function luuHoanTacDiem(conn: any, p: Principal, truoc: AnhHv, a: LuotChup, loai = LOAI_SUA_DIEM): { dao: number; doiViec?: true } {
  chayHenNgay();
  const sau = chupSauLuu(conn, a, truoc), g = new GhiDao(conn), tao: typeof g.muc = [], sua: typeof g.muc = [], xoa: typeof g.muc = [];
  for (const [bang, cu] of truoc.bang) {
    if (bang === 'nghia_vu') continue;
    const nay = sau.bang.get(bang)!, con = [...cu.values()].filter((d) => nay.has(d.__r as number)), moi = [...nay.values()].filter((d) => !cu.has(d.__r as number));
    const mat = [...cu.values()].filter((d) => !nay.has(d.__r as number));
    /* Ô điểm: giữ cả ô không đổi, lúc Hoàn tác biết ô khác của lượt có vừa đổi không. */
    const doi = con.filter((d) => bang === 'assessment_scores' || JSON.stringify(d) !== JSON.stringify(nay.get(d.__r as number)));
    tao.push({ k: 'tao', bang, truoc: moi, sau: moi });
    sua.push({ k: 'sua', bang, truoc: doi, sau: doi.map((d) => nay.get(d.__r as number)!) });
    xoa.push({ k: 'xoa', bang, truoc: mat, sau: mat.map((d) => ({ __r: d.__r, __mat: 1 })) });
  }
  const laCha = (m: (typeof g.muc)[number]) => m.bang === 'viec_sos_cha';   // N434, như `chupKhac`
  g.muc = [...xoa.filter((m) => !laCha(m)), ...sua, ...xoa.filter(laCha), ...tao].filter((m) => m.truoc.length);
  /* Dòng sổ nghĩa vụ vừa ghi do chính câu INSERT đọc, id là số kế tiếp (khoá ghi đang giữ): cả hai đi cùng COMMIT, không thêm lượt mạng (trần `TRAN_LUOT_GHI.oDiem`). */
  const nv = [...truoc.bang.get('nghia_vu')!.values()], dong = `json_object('__r', rowid, ${cauHv.get(conn)!.cot.get('nghia_vu')!.map((c) => `'${c}', "${c}"`).join(', ')})`;
  const nvSau = (dk: string) => `json((SELECT json_group_array(${dong}) FROM (SELECT rowid, * FROM nghia_vu WHERE ${dk} ORDER BY rowid)))`;
  const cu = nvSau('rowid IN (SELECT value FROM json_each(?4))'), moi = nvSau(`${dauKhoa('khoa', `'bai:' || ${LUOT}`)} AND rowid NOT IN (SELECT value FROM json_each(?4))`);
  conn.prepare(`INSERT INTO ghi_dao (id, loai, bang, doi_tuong_id, du_lieu, nguoi, luc) VALUES (?1, ?6, 'ft', ?2, json_insert(?3, '$[#]', json_object('k', 'sua', 'bang', 'nghia_vu', 'truoc', json(?5), 'sau', ${cu}),
      '$[#]', json_object('k', 'tao', 'bang', 'nghia_vu', 'truoc', ${moi}, 'sau', ${moi})), ?7, ?8)`)
    .run(sau.dao + 1, a.id, JSON.stringify(g.muc), JSON.stringify(nv.map((d) => d.__r)), JSON.stringify(nv.sort((x, y) => (x.__r as number) - (y.__r as number))), loai, p.userId, nowIso());
  /* Lần lưu có đổi gì ngoài ô và bản chụp không (giờ ghi lại không tính): có thì web tải lại Công việc (D20B-8). */
  const doiViec = g.muc.some((m) => !['assessment_scores', 'ban_chup_lo_trinh', 'ban_chup_luot', NHAT_KY].includes(m.bang)
    && (m.k !== 'sua' || m.truoc.some((t, i) => Object.keys(t).some((c) => c !== 'updated_at' && t[c] !== m.sau[i][c]))));
  return { dao: sau.dao + 1, ...(doiViec && { doiViec }) };
}

/** Dấu "hệ quả" của một lượt + HV, MỘT câu — so trước / sau lần lưu. Bỏ `updated_at` (ghi lại y giá trị không phải hệ quả). */
export function dauHeQua(attemptId: number): string {
  const r = db().prepare(
    `SELECT
       json_object('s', a.status, 'h', a.cancel_reason, 'o', a.o_cho_tu, 'b', a.bo_mon) AS luot,
       (SELECT json_group_array(json_array(skill, sit_status, planned_period_id)) FROM attempt_skills WHERE attempt_id = a.id) AS kn,
       (SELECT json_group_array(json_array(id, status, outcome, closed_at)) FROM sos_cases WHERE student_id = a.student_id) AS ca,
       (SELECT json_group_array(json_array(iv.id, iv.status, iv.closed_reason, iv.action_due)) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE sc.student_id = a.student_id) AS pa,
       (SELECT json_group_array(json_array(id, status, case_id)) FROM case_signals WHERE student_id = a.student_id) AS sig, (SELECT MAX(id) FROM notifications) AS chuong, (SELECT MAX(id) FROM case_milestones) AS moc,
       (SELECT MAX(id) FROM sos_case_history) AS ls, (SELECT MAX(id) FROM journey_events) AS ht, (SELECT MAX(id) FROM yeu_cau_duyet) AS the,
       (SELECT json_group_array(json_array(id, trang_thai)) FROM yeu_cau_duyet WHERE hoc_vien_id = a.student_id) AS theHv
     FROM assessment_attempts a WHERE a.id = ?`,
  ).get(attemptId);
  return JSON.stringify(r ?? null);
}

/** Bắt đầu một lần lưu điểm: chụp dòng ô + dấu hệ quả. Gọi TRONG giao dịch lưu, trước khi ghi. */
export function batDauChupDiem(conn: any, attemptId: number, skill: string) {
  const g = new GhiDao(conn);
  g.sua('assessment_scores', 'attempt_id = ? AND skill = ?', attemptId, skill);
  return { g, dau: dauHeQua(attemptId) };
}

/** Kết thúc: đè điểm khác (`doiDiem`), không Thi lại, không hệ quả → lưu bản đảo, trả id `dao`; còn lại null. */
export function ketThucChupDiem(conn: any, p: Principal, c: { g: GhiDao; dau: string }, attemptId: number, doiDiem: boolean, kieu: 'ft' | 'thuong'): number | null {
  if (!doiDiem || c.g.rong || dauHeQua(attemptId) !== c.dau) return null;
  return luuGhiDao(conn, { loai: LOAI_SUA_DIEM, bang: kieu, id: attemptId, nguoi: p.userId, ghi: c.g });
}

/** Chấm bù Final đủ điểm sinh bổ trợ (Case, PA, Mini Test) hoặc việc Trao đổi với PH ở lộ trình mới (`capNhatCuoiKhoaSauChuyen`) — chụp kèm để Hoàn tác gỡ theo, đã có người làm tiếp thì `daoLai` chặn. */
const BANG_SAU_FINAL = new Set(['sos_cases', 'case_interventions', 'mini_test', 'case_milestones', 'sos_case_history', 'sos_coordination_actions', 'viec_bao_ph', 'viec_bao_ph_lan', 'viec_theo_doi', 'viec_giao_lan', 'viec_han_lan', 'journey_events', 'notifications']);
function dongSauFinal(conn: any, attemptId: number) {
  const a = conn.prepare('SELECT kind, student_id FROM assessment_attempts WHERE id = ?').get(attemptId) as { kind: string; student_id: number };
  return a.kind === 'final' ? dongDaoChuyenNgay(a.student_id, []).filter((d) => BANG_SAU_FINAL.has(d.bang)) : [];
}

/** Chạy `luu` (điểm + bỏ huỷ + tuần, hoặc Bỏ vắng — một giao dịch) có chụp ô, lịch kỹ năng, lượt và bản điểm cất; trả kèm `dao`. */
export function luuCoHoanTacHuy(conn: any, p: Principal, attemptId: number, assessed: string, luu: () => any, loai = LOAI_BO_HUY, kieu: 'ft' | 'thuong' = 'ft') {
  if (kieu === 'ft' && loai === LOAI_BO_HUY) return tx(() => {   // N539 ⑦: nhập vào phần đã huỷ cũng là một lần lưu điểm MT
    const a = conn.prepare('SELECT id, student_id, class_id, attempt_no FROM assessment_attempts WHERE id = ?').get(attemptId) as LuotChup, truoc = chupTruocLuu(conn, a);
    return { ...luu(), ...luuHoanTacDiem(conn, p, truoc, a, loai) };
  });
  const o = kieu === 'thuong' ? [assessed] : entrySkillsOf(assessed as Parameters<typeof entrySkillsOf>[0]);
  return tx(() => {
    const { kq, g } = chayCoChup(conn, [
      { bang: 'assessment_scores', dk: `attempt_id = ? AND skill IN (${o.map(() => '?').join(',')})`, args: [attemptId, ...o], k: 'ca' },
      { bang: 'attempt_skills', dk: 'attempt_id = ? AND skill = ?', args: [attemptId, assessed], k: 'sua' },
      { bang: 'assessment_attempts', dk: 'id = ?', args: [attemptId], k: 'sua' },
      { bang: 'ket_qua_huy', dk: 'attempt_id = ?', args: [attemptId], k: 'sua' },
      ...(kieu === 'thuong' ? dongSauFinal(conn, attemptId) : []),
    ], luu);
    return { ...kq, dao: luuGhiDao(conn, { loai, bang: kieu, id: attemptId, nguoi: p.userId, ghi: g }) };
  });
}

/** POST /diem/hoan-tac { dao } — chỉ người vừa lưu, trong `HOAN_TAC_PHUT`; ô đã đổi tiếp → 409. Trả dòng ô sau khi đảo. */
export function hoanTacSuaDiem(p: Principal, daoVao: unknown) {
  const conn = db();
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai IN (?, ?, ?)').get(Number(daoVao), LOAI_SUA_DIEM, LOAI_BO_HUY, LOAI_BO_VANG) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  if (g.nguoi !== p.userId) throw loi(403, 'Chỉ người vừa sửa điểm hoàn tác được — người khác sửa trực tiếp ở ô.');
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw loi(409, 'Đã quá {n} phút — sửa điểm trực tiếp ở ô.', { n: HOAN_TAC_PHUT });
  if (g.bang === 'ft' && g.loai !== LOAI_BO_VANG) return tx(() => hoanTacDiemMt(conn, p, g));
  return tx(() => {
    /* Ô vừa nhập = dòng ô có điểm khác bản chụp (Writing vào phần đã huỷ chụp cả hai task). */
    const cacO = (JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[] }[]).filter((m) => m.bang === 'assessment_scores')
      .flatMap((m) => m.truoc.map((d) => ({ d, moi: m.k === 'tao', nay: conn.prepare('SELECT * FROM assessment_scores WHERE rowid = ?').get(d.__r) as any })));
    const { d: dong, nay: hienTai } = cacO.find((x) => (g.loai === LOAI_BO_VANG ? x.d.no_show_period_id : x.moi || x.nay?.band !== x.d.band || x.nay?.raw_score !== x.d.raw_score)) ?? cacO[0];
    const oNay = cacO.flatMap((x) => x.nay?.skill ?? []);
    const chiGhi = g.bang === 'thuong' ? chamBuBaiCu(conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(g.doi_tuong_id) as any, oNay) : luotChiGhiDiem(g.doi_tuong_id, oNay);   // N363: hỏi TRƯỚC khi đảo
    daoLai(conn, g, p.userId);
    mocPaTheoDao(g);
    const sau = conn.prepare('SELECT * FROM assessment_scores WHERE rowid = ?').get(dong?.__r) as any;
    if (g.loai !== LOAI_SUA_DIEM) {
      /* Writing: task kia có điểm sau đó thì phần thi không còn "đã huỷ" được nữa (ô "chưa chấm" thì được: W1 có điểm, W2 chưa chấm). */
      if (conn.prepare(`SELECT 1 FROM assessment_scores s JOIN attempt_skills k ON k.attempt_id = s.attempt_id AND ${DA_HUY_THAT_SQL('k')} AND k.skill = CASE WHEN s.skill LIKE 'writing%' THEN 'writing' ELSE s.skill END
          WHERE s.attempt_id = ? AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)`).get(g.doi_tuong_id)) throw loi(409, 'Không hoàn tác được: đã có thay đổi sau thao tác này — sửa trực tiếp ở màn đó.');
      if (g.bang === 'thuong') refreshRegularOutcome(p, g.doi_tuong_id, chiGhi); else refreshOutcome(p, g.doi_tuong_id, false, chiGhi);
    }
    capNhatConOCho([g.doi_tuong_id]);
    if (g.loai === LOAI_BO_VANG) {   // tin vắng của BPXL và nhật ký ô: như lúc ghi "-", không phải sửa điểm
      const v = conn.prepare(`SELECT a.class_id, a.kind, rp.code, rp.week_start FROM assessment_attempts a LEFT JOIN report_periods rp ON rp.id = ? WHERE a.id = ?`).get(sau.no_show_period_id, g.doi_tuong_id) as any;
      if (laMtFt(v) && v.week_start) capNhatTinVang(v.class_id, v.week_start, false, demoToday());
      writeAudit({ actorUserId: p.userId, action: 'score.no_show', entityType: 'assessment_attempt', entityId: g.doi_tuong_id, entityLabel: hienTai.skill, before: hienTai, after: { noShow: true, week: v.code, hoanTac: true } });
      return { score: sau };
    }
    writeAudit(g.bang === 'thuong'
      ? { actorUserId: p.userId, action: 'regular.score', entityType: 'assessment_score', entityId: sau?.id ?? hienTai.id, entityLabel: hienTai.skill, before: hienTai, after: { ...sau, lyDo: 'Hoàn tác' } }
      : { actorUserId: p.userId, action: 'score.edit', entityType: 'assessment_attempt', entityId: g.doi_tuong_id, entityLabel: hienTai.skill, before: hienTai, after: { ...sau, lyDo: 'Hoàn tác' } });
    return { score: sau ?? null };
  });
}

type MucDao = { k: 'sua' | 'tao' | 'xoa'; bang: string; truoc: any[]; sau: any[] };
const nhuNhau = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const coDiemO = (d: any) => d?.band != null || d?.raw_score != null;
/**
 * N539 ⑦: trả một lần lưu điểm MT. Chưa ai đụng gì sau lần lưu → mọi dòng về y như trước. Đã có người làm tiếp (điểm kỹ năng khác, mô tả hay PA của Case vừa sinh…) → trả đúng ô
 * điểm rồi tính lại kết quả theo luật 9.4; Case có người viết hoặc thêm PA thì GIỮ, trả tên ở `giuCase` để web nói rõ. Chính ô đó đã đổi tiếp → 409.
 */
function hoanTacDiemMt(conn: any, p: Principal, g: BanGhiDao): { score: any; giuCase?: string[] } {
  const id = g.doi_tuong_id, ca = JSON.parse(g.du_lieu) as MucDao[], daThay = ca.some((m) => m.bang === NHAT_KY), { muc, tinDoi } = boTinGopDaDoi(conn, ca.filter((m) => m.bang !== NHAT_KY));
  g = { ...g, du_lieu: JSON.stringify(muc) };
  const cua = (bang: string, k?: MucDao['k']) => muc.filter((m) => m.bang === bang && (!k || m.k === k)).flatMap((m) => m.truoc.map((t, i) => ({ k: m.k, truoc: m.k === 'tao' ? null : t, sau: m.k === 'xoa' ? null : m.sau[i], r: t.__r as number })));
  const o = cua('assessment_scores'), doi = o.filter((x) => !nhuNhau(x.truoc, x.sau));
  const dich = doi.find((x) => x.truoc?.band !== x.sau?.band || x.truoc?.raw_score !== x.sau?.raw_score) ?? doi[0], kn = dich.sau.skill as string;
  const nay = new Map((conn.prepare('SELECT rowid AS __r, * FROM assessment_scores WHERE attempt_id = ?').all(id) as any[]).map((d) => [d.__r as number, d]));
  const khac = (x: { sau: any; r: number }) => { const n = nay.get(x.r); return !n || Object.keys(x.sau).some((c) => n[c] !== x.sau[c]); };
  const doiTiep = nay.size !== o.length || o.some((x) => !doi.includes(x) && khac(x));
  const chiGhi = luotChiGhiDiem(id, [kn]);   // N363: hỏi TRƯỚC khi đảo
  let giuCase: string[] = [];
  const tron = !doiTiep && daoDuoc(g);
  /* Trả các dòng của `x`; ghi từng bước thì trigger có lúc thấy hết việc con mà khép việc chính, gỡ ngay sau. */
  const tra = (x: BanGhiDao, cha: readonly number[]) => {
    const goKhep = goKhepGiuaChung([...cha, id]);
    daoLai(conn, x, p.userId);
    goKhep();
    for (const r of cha) conn.prepare('INSERT OR IGNORE INTO viec_sos_cha (attempt_id) VALUES (?)').run(r);   // `goKhep` dọn cả dòng trống có từ trước
  };
  if (tron) {
    conn.pragma('defer_foreign_keys = ON');   // Case tạm đã xoá được chèn lại sau dòng trỏ tới nó
    tra(g, cua('viec_sos_cha', 'sua').map((x) => x.r));
    mocPaTheoDao(g);
    if (daThay) goThayMt([id], p.userId);   // việc MT cũ vừa mở lại: không có dấu này thì lượt chốt lại không khép chúng nữa
  } else {
    /* Writing: task kia có điểm từ sau lần lưu này thì buổi thi vẫn là đã làm; ô vốn đã huỷ thì không về "đã huỷ" được nữa. */
    const kiaCo = kn.startsWith('writing') && [...nay.values()].some((d) => d.skill !== kn && d.skill.startsWith('writing') && coDiemO(d) && !coDiemO(o.find((x) => x.r === d.__r)?.sau));
    if (kiaCo && g.loai === LOAI_BO_HUY) throw loi(409, 'Không hoàn tác được: đã có thay đổi sau thao tác này — sửa trực tiếp ở màn đó.');
    const doiTuan = (t: any, s: any) => t.id === id && t.planned_period_id !== s.planned_period_id;
    const phan = muc.flatMap((m): MucDao[] => {
      if (m.bang === 'assessment_attempts' && m.k === 'sua') { const i = m.truoc.findIndex((t, n) => doiTuan(t, m.sau[n])); return i < 0 ? [] : [{ ...m, truoc: [m.truoc[i]], sau: [m.sau[i]] }]; }
      if (m.bang === 'assessment_scores') { const giu = m.truoc.map((t, i) => i).filter((i) => m.k !== 'sua' || !nhuNhau(m.truoc[i], m.sau[i])); return giu.length ? [{ ...m, truoc: giu.map((i) => m.truoc[i]), sau: giu.map((i) => m.sau[i]) }] : []; }
      return m.bang === 'ket_qua_huy' || (m.bang === 'attempt_skills' && !kiaCo) ? [m] : [];
    });
    const g2 = { ...g, du_lieu: JSON.stringify(phan) }, caGiu = cua('sos_cases').filter((x) => (x.k === 'tao' || (x.truoc?.status === 'done' && x.sau?.status !== 'done')) && nguoiLamTiep(conn, x.sau, g.luc));
    daoLai(conn, g2, p.userId);
    mocPaTheoDao(g2);
    /* Case giữ lại không còn đứng trên điểm vừa trả: gỡ tín hiệu của nó để lần tính lại (và các lần lưu sau của lượt) không rút Case. Case tạm thành Case thường, không thì vẫn bị rút. */
    if (caGiu.length) {
      conn.prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = 'Hoàn tác lưu điểm', updated_at = ? WHERE attempt_id = ? AND status = 'linked' AND case_id IN (SELECT value FROM json_each(?))`)
        .run(nowIso(), id, JSON.stringify(caGiu.map((x) => x.r)));
      const luot = conn.prepare('SELECT id, attempt_no FROM assessment_attempts WHERE id = ?').get(id);
      for (const c of conn.prepare(`SELECT id FROM sos_cases WHERE tam = 1 AND status != 'done' AND id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(caGiu.map((x) => x.r))) as { id: number }[]) giuCaseHetSos(p.userId, c.id, luot, 'Hoàn tác lưu điểm, giữ Case đã có người viết');
    }
    refreshOutcome(p, id, false, chiGhi);
    const con = conn.prepare(`SELECT id, category, topic, origin_kind FROM sos_cases WHERE status != 'done' AND id IN (SELECT value FROM json_each(?))`);
    if (caGiu.length) giuCase = (con.all(JSON.stringify(caGiu.map((x) => x.r))) as any[]).map(tenNganCaseSv);
    /* Lần lưu này đã khép việc SOS của MT trước ("Thay bởi MTn") mà nay lượt hết chốt → việc đó về như trước; dòng nào người khác đã đụng sau đó thì để nguyên. */
    if (daThay && !resultOf(conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(id)).chot) {
      const banDao = (m: MucDao[]) => ({ ...g, du_lieu: JSON.stringify(m) }), cu = viecMtTruoc(muc, id);
      const duoc = daoDuoc(banDao(cu)) ? cu : locDong(cu, (m, i) => daoDuoc(banDao([{ ...m, truoc: [m.truoc[i]], sau: [m.sau[i]] }])));
      if (duoc.length) tra(banDao(duoc), duoc.flatMap((m) => (m.bang === 'viec_sos_cha' && m.k === 'sua' ? m.truoc.map((d) => d.__r as number) : [])));
      goThayMt([id], p.userId);
    }
    capNhatConOCho([id]);
  }
  if (tinDoi || !tron) goChuCase([id]);
  /* Tin "n HV vắng" của lớp chung nhiều HV: không trả y dòng cũ được (có HV khác vừa vắng, vừa thi) thì tính lại từ dấu vắng hiện có. */
  for (const [khoa, cu] of new Map(ca.filter((m) => m.bang === 'notifications' && m.k !== 'tao').flatMap((m) => m.truoc.filter((d) => String(d.dedup_key).startsWith('vang_lop:')).map((d) => [d.dedup_key as string, d] as const)))) {
    const [, lop, tuan] = khoa.split(':');
    if ((conn.prepare('SELECT body FROM notifications WHERE dedup_key = ?').get(khoa) as any)?.body !== cu.body) capNhatTinVang(Number(lop), tuan, false, demoToday());
  }
  const sau = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(id, kn) as any;
  writeAudit({ actorUserId: p.userId, action: 'score.edit', entityType: 'assessment_attempt', entityId: id, entityLabel: kn, before: nay.get(dich.r), after: { ...sau, lyDo: 'Hoàn tác' } });
  return { score: sau ?? null, ...(giuCase.length ? { giuCase } : {}) };
}
const locDong = (muc: readonly MucDao[], giu: (m: MucDao, i: number) => boolean): MucDao[] => muc.flatMap((m) => {
  const o = m.truoc.map((_, i) => i).filter((i) => giu(m, i));
  return o.length ? [{ ...m, truoc: o.map((i) => m.truoc[i]), sau: o.map((i) => m.sau[i]) }] : [];
});
/** Các dòng của lần lưu thuộc việc SOS của lượt KHÁC mà nó khép (`dongViecLuotCu`): bước, việc của TVV, phần họp, việc chính, lịch sử, người theo dõi, tin. */
function viecMtTruoc(muc: readonly MucDao[], id: number): MucDao[] {
  const du = (m: MucDao, i: number) => ({ ...m.truoc[i], ...m.sau[i] });
  const idCua = (bang: string, dung: (d: any) => boolean, cot = 'id') => new Set<number>(muc.filter((m) => m.bang === bang).flatMap((m) => m.truoc.map((_, i) => du(m, i)).filter(dung).map((d) => d[cot])));
  const phoi_hop = idCua('sos_coordination_actions', (d) => d.attempt_id !== id && d.remove_reason_code === 'system_thay_mt');
  const sos = idCua('viec_sos_cha', (d) => d.attempt_id !== id && String(d.ly_do).startsWith('thay:'), 'attempt_id');
  const nhom: Record<string, Set<number>> = { phoi_hop, sos, bao_ph: idCua('viec_bao_ph', (d) => phoi_hop.has(d.phoi_hop_id)), meeting: idCua('meeting_phan', (d) => phoi_hop.has(d.phoi_hop_id)) };
  const dauTin = Object.entries({ 'gv:phoi_hop:': phoi_hop, 'hop-bo:sos:': phoi_hop, 'gv:sos:': sos, 'sos:': sos, 'gv:bao_ph:': nhom.bao_ph, 'bao-ph-moi:': nhom.bao_ph, 'gv:meeting:': nhom.meeting, 'hop-moi:': nhom.meeting })
    .flatMap(([dau, ids]) => [...ids].map((x) => `${dau}${x}:`));
  return locDong(muc, (m, i) => {
    const d = du(m, i);
    if (m.bang === 'sos_coordination_actions') return phoi_hop.has(d.id);
    if (m.bang === 'viec_sos_cha') return sos.has(d.attempt_id);
    if (m.bang === 'viec_bao_ph' || m.bang === 'meeting_phan') return phoi_hop.has(d.phoi_hop_id);
    if (m.bang === 'viec_theo_doi' || m.bang === 'viec_giao_lan') return !!nhom[d.loai]?.has(d.ref_id);
    return m.bang === 'notifications' && dauTin.some((x) => `${d.dedup_key}:`.startsWith(x));
  });
}
/** Tin gộp chung nhiều HV ("Việc mới · Case SOS · n HV", "n HV vắng"): lượt khác vừa vào hay ra thì không trả dòng tin (không được chặn Hoàn tác, không được mất HV kia); `goChuCase` rút riêng HV này, `capNhatTinVang` tính lại. */
function boTinGopDaDoi(conn: any, muc: MucDao[]): { muc: MucDao[]; tinDoi: boolean } {
  const laGop = (d: any) => /^(case-mt|vang_lop):/.test(d.dedup_key ?? '');
  const gop = muc.filter((m) => m.bang === 'notifications' && m.k !== 'xoa').flatMap((m) => m.sau.filter(laGop));
  if (!gop.length) return { muc, tinDoi: false };
  const nay = new Map((conn.prepare('SELECT id, title, hv, body FROM notifications WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(gop.map((d) => d.id))) as any[]).map((d) => [d.id, d]));
  const doi = new Set(gop.filter((d) => nay.get(d.id)?.title !== d.title || nay.get(d.id)?.hv !== d.hv || nay.get(d.id)?.body !== d.body).map((d) => d.id));
  if (!doi.size) return { muc, tinDoi: false };
  const giu = (m: MucDao, ds: any[]) => ds.filter((_, i) => !doi.has(m.sau[i].id));
  return { muc: muc.map((m) => (m.bang === 'notifications' && m.k !== 'xoa' ? { ...m, truoc: giu(m, m.truoc), sau: giu(m, m.sau) } : m)), tinDoi: true };
}
/** Sau `luc` có người sửa chữ của Case (`ca` = dòng lúc lưu), viết mô tả, chọn nhóm vấn đề, thêm hay nhận PA, ghi kết quả / bình luận, gửi tệp? Dòng máy tự đổi (mức SOS, hết tạm, chủ Case) không tính. */
function nguoiLamTiep(conn: any, ca: any, luc: string): boolean {
  const nay = conn.prepare('SELECT * FROM sos_cases WHERE id = ?').get(ca.id) as any;
  if (!nay) return false;
  if (['title', 'summary', 'note', 'urgency', 'acknowledged_by', 'head_confirmed_by'].some((c) => nay[c] !== ca[c])) return true;
  if (conn.prepare(`SELECT 1 FROM sos_case_history WHERE case_id = ? AND created_at > ? AND actor_user_id IS NOT NULL AND field IN ('primaryCode', 'observation', 'nhomPhu', 'nhom_nguyen_nhan', 'mo_ta_nguon')`).get(ca.id, luc)) return true;
  const pa = conn.prepare('SELECT id, recorded_by, created_at, confirmed_at FROM case_interventions WHERE case_id = ?').all(ca.id) as any[];
  return pa.some((x) => (x.recorded_by != null && x.created_at > luc) || (x.confirmed_at ?? '') > luc)
    || coNguoiGhi(conn, [['sos_cases', ca.id, luc], ...pa.map((x) => ['case_interventions', x.id as number, luc] as const)]);
}
