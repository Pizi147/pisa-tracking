/**
 * N432 (chủ SP 24/12 "Trả về lớp cũ thì đúng nhưng vì cùng lộ trình nên vẫn cần hiển thị điểm số trong HS HV và HS lớp"): MT đã thi ở lớp cũ mà nhập nhầm vào
 * lớp HV chuyển tới → `class_id` về lớp lúc thi (`lopLucThi`). Điểm vẫn hiện ở lớp mới, chỉ xem (`MT_THEO_EM_SQL`). Gồm cả MT lịch sử nhập bù.
 * Thiếu một điều kiện thì chỉ báo, không sửa. Dòng lệnh: `runTraBaiVeLopCu.ts`. Khác `prVeLopLucThi` (bài CÒN ô chờ, chạy lúc migrate).
 */
import { db, theoLo, tx } from '../db.ts';
import { O_CHO_TU_SQL, capNhatConOCho } from '../fasttrack/conOCho.ts';
import { MT_THEO_EM_SQL } from '../fasttrack/mt0.ts';
import { lopLucThi } from '../phanTich/luatBai.ts';
import { ghiDanhCuaEm } from '../phanTich/lopLucThi.ts';
import { writeAuditLo } from '../platform/audit.ts';

const VIEC = 'attempt.tra_lop_cu';
const VIEC_HOAN_TAC = 'attempt.tra_lop_cu_hoan_tac';

/** `cu` = lớp lúc thi (nơi trả về), `moi` = lớp bài đang nằm. */
export type BaiTra = { id: number; cu: number; moi: number; lichSu: boolean };
export type KeHoachTra = { tra: BaiTra[]; chiBao: (BaiTra & { viSao: string })[] };

/** CHỈ ĐỌC: mọi MT có điểm mà lớp lúc thi khác lớp đang ghi. */
export function tinhTraBai(): KeHoachTra {
  const conn = db();
  const ds = conn.prepare(`SELECT a.id, a.class_id, a.student_id, a.lich_su, ${O_CHO_TU_SQL} AS cho,
        COALESCE((SELECT GROUP_CONCAT(DISTINCT substr(kp.week_start, 1, 10)) FROM attempt_skills k JOIN report_periods kp ON kp.id = k.planned_period_id
            WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status NOT IN ('cancelled', 'absent')),
          (SELECT substr(pr.week_start, 1, 10) FROM report_periods pr WHERE pr.id = a.planned_period_id)) AS tuan
      FROM assessment_attempts a
     WHERE a.kind = 'mock' AND a.status != 'cancelled' AND a.class_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))
       AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = a.student_id AND e.class_id != a.class_id)
     ORDER BY a.id`).all() as { id: number; class_id: number; student_id: number; lich_su: number; cho: string | null; tuan: string | null }[];
  const ghiDanh = ghiDanhCuaEm([...new Set(ds.map((a) => a.student_id))]);
  const lech = ds.flatMap((a) => {
    const lop = [...new Set((a.tuan ?? '').split(',').filter(Boolean).map((t) => lopLucThi(ghiDanh.get(a.student_id) ?? [], t, a.class_id)))];
    const cu = lop.find((l) => l !== a.class_id);
    return cu === undefined ? [] : [{ id: a.id, cu, moi: a.class_id, lichSu: !!a.lich_su, cho: a.cho !== null, haiLop: lop.length > 1 }];
  });
  const lopCua = new Map<number, { programme_code: string | null; route: string | null }>();
  theoLo([...new Set(lech.flatMap((x) => [x.cu, x.moi]))], (lo, ph) => {
    for (const c of conn.prepare(`SELECT id, programme_code, route FROM classes WHERE id IN (${ph})`).all(...lo) as any[]) lopCua.set(c.id, c);
  });
  /* Bài sau khi trả còn hiện ở lớp mới không: chính `MT_THEO_EM_SQL`, đọc trên bảng lượt giả định `class_id` đã là lớp cũ. */
  const con = new Set((conn.prepare(`WITH tra AS (SELECT json_extract(value, '$[0]') AS id, json_extract(value, '$[1]') AS cu, json_extract(value, '$[2]') AS moi FROM json_each(?)),
      assessment_attempts AS (SELECT g.id, g.student_id, g.kind, g.status, tra.cu AS class_id FROM tra JOIN main.assessment_attempts g ON g.id = tra.id)
      SELECT x.id FROM (${MT_THEO_EM_SQL('SELECT moi FROM tra')}) x JOIN tra ON tra.id = x.id AND tra.moi = x.lop`)
    .all(JSON.stringify(lech.map((x) => [x.id, x.cu, x.moi]))) as any[]).map((r) => r.id as number));
  const viSao = (x: (typeof lech)[number]): string | null => {
    const [cu, moi] = [lopCua.get(x.cu), lopCua.get(x.moi)];
    if (x.cho) return 'còn kỹ năng chờ thi hoặc chờ điểm';
    if (x.haiLop) return 'các kỹ năng thi ở hai lớp khác nhau';
    if (!cu) return 'lớp cũ không còn trong kho';
    if (cu.programme_code !== moi?.programme_code || cu.route !== moi?.route) return 'hai lớp khác chương trình hoặc khác lộ trình';
    return con.has(x.id) ? null : 'trả về thì điểm không còn hiện ở lớp mới (HV không còn học lớp đó)';
  };
  const kh: KeHoachTra = { tra: [], chiBao: [] };
  for (const x of lech) {
    const bai = { id: x.id, cu: x.cu, moi: x.moi, lichSu: x.lichSu }, ly = viSao(x);
    if (ly) kh.chiBao.push({ ...bai, viSao: ly }); else kh.tra.push(bai);
  }
  return kh;
}

/** Đổi `class_id` từng bài [id, từ, tới], ghi nhật ký, tính lại cờ ô chờ + sổ nghĩa vụ. Gọi trong giao dịch. */
function doiLop(ds: readonly { id: number; tu: number; toi: number }[], action: string): void {
  const up = db().prepare('UPDATE assessment_attempts SET class_id = ? WHERE id = ? AND class_id = ?');
  for (const x of ds) up.run(x.toi, x.id, x.tu);
  writeAuditLo(ds.map((x) => ({ actorUserId: null, action, entityType: 'assessment_attempt', entityId: x.id, before: { classId: x.tu }, after: { classId: x.toi } })));
  capNhatConOCho(ds.map((x) => x.id));
}

/** Trả bài thật — tính lại ngay trong giao dịch ghi. Chạy lần hai: không còn bài lệch → không đổi. */
export const traBaiVeLopCu = (): KeHoachTra => tx(() => {
  const kh = tinhTraBai();
  if (kh.tra.length) doiLop(kh.tra.map((x) => ({ id: x.id, tu: x.moi, toi: x.cu })), VIEC);
  return kh;
});

/** Hoàn tác theo nhật ký: chỉ bài mà lớp hiện tại vẫn đúng lớp lệnh đã đặt; bài đã có người chuyển tiếp thì bỏ qua. Bài đã hoàn tác không xét lại. */
export const hoanTacTraBai = (): { tra: BaiTra[]; boQua: number[] } => tx(() => {
  const ds = db().prepare(`SELECT h.entity_id AS id, json_extract(h.before_json, '$.classId') AS moi, json_extract(h.after_json, '$.classId') AS cu, a.class_id AS nay, a.lich_su AS ls
      FROM audit_logs h LEFT JOIN assessment_attempts a ON a.id = h.entity_id
     WHERE h.entity_type = 'assessment_attempt' AND h.action = ?1
       AND NOT EXISTS (SELECT 1 FROM audit_logs s WHERE s.entity_type = 'assessment_attempt' AND s.action IN (?1, ?2) AND s.entity_id = h.entity_id AND s.id > h.id)
     ORDER BY h.id`).all(VIEC, VIEC_HOAN_TAC) as { id: number; moi: number; cu: number; nay: number | null; ls: number }[];
  const tra = ds.filter((x) => x.nay === x.cu).map((x) => ({ id: x.id, cu: x.cu, moi: x.moi, lichSu: !!x.ls }));
  if (tra.length) doiLop(tra.map((x) => ({ id: x.id, tu: x.cu, toi: x.moi })), VIEC_HOAN_TAC);
  return { tra, boQua: ds.filter((x) => x.nay !== x.cu).map((x) => x.id) };
});
