/**
 * TAB PHÂN TÍCH LỚP · bảng kỹ năng (39c, màn 8) — mỗi kỹ năng: bao nhiêu HV dưới kỳ vọng, nhóm nguyên nhân, phương án nào tăng điểm, so với lần thi trước.
 *   HV đang học (lớp đã kết thúc: HV từng học): điểm, Case của lộ trình đang học. PA: làm ở LỚP NÀY (F03), kể cả HV đã rời lớp (`roi`).
 * Cặp điểm trước / sau PA: `capDiemPa`. Mọi số cộng từ danh sách HV bằng `gopKnLop` (shared).
 */
import {
  FT_CASE_CATEGORIES, NORMAL_CASE_CATEGORIES, PERMISSIONS, categoryOf, gopKnLop, issueLabel, laKhac, NHOM_CHUA, paTotNhat, soTenViet,
  type HvKnLop, type KyNangLop, type SoCaseKn,
} from '../../../shared/domain/index.ts';
import { db } from '../db.ts';
import { boVaiBpxl, can, require_, type Principal } from '../permissions.ts';
import { normalizeName } from '../util.ts';
import { CASE_THAT, NOT_UNCONFIRMED_PRESET } from '../cases/sosState.ts';
import { plansNeedingEvaluation } from '../cases/effectiveness.ts';
import { luotKck } from '../worklist/danhGia.ts';
import { capDiemPa, demCap, diemCuaMotLuot, moiHvMotCap, type CapDiem, type DiemKn } from '../phanTich/capDiemPa.ts';
import { hvXemDuoc, nhanPa } from '../phanTich/kyNangPa.ts';
import { napBaiLop, phanTichTuBai, type BaiLop, type PhanTichLop } from './phanTichLop.ts';

export function tabPhanTichLop(p: Principal, classId: number): PhanTichLop & { kyNang: KyNangLop | null } {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const bai = napBaiLop([classId]);
  /* N57 / N63 ⑤: Chuyên viên Xếp lịch không xem Case, PA. */
  return { ...phanTichTuBai(classId, bai), kyNang: can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId }) ? locQuyen(p, classId, kyNangLop(classId, bai)) : null };
}

/** PTA 26/12 ([XM] 1): HV người xem không mở được hồ sơ — tên không link, bỏ điểm sau thi ở lớp khác. Chạy SAU khi cộng số, nên số ở dòng không đổi. */
function locQuyen(p: Principal, classId: number, d: KyNangLop): KyNangLop {
  const xem = hvXemDuoc(p, [...new Set(d.hang.flatMap((h) => h.hv.map((x) => x.id)))]);
  return { ...d, hang: d.hang.map((h) => ({ ...h, hv: h.hv.map((x) => (xem.has(x.id) ? x : {
    ...x, xemHoSo: false as const, pa: x.pa.map((y) => (y.sau && y.sau.lop !== classId ? { ...y, truoc: null, sau: null, dat: null, an: true as const } : y)),
  })) })) };
}

type Ca = { id: number; student_id: number; cycle_id: number | null; kn: string | null; status: string; may_dong: string | null; co_pa: number; ma: string | null; ban: number | null };

/** KHÔNG kiểm quyền — nơi gọi kiểm trước. */
export function kyNangLop(classId: number, bai: BaiLop): KyNangLop {
  const prog = bai.prog.get(classId) ?? null;
  const thuong = prog?.scoringMode === 'ratio';
  const hvLop = db().prepare(`SELECT s.id, s.full_name, s.archived_at IS NOT NULL AS luu_tru FROM students s WHERE s.id IN (SELECT student_id FROM enrollments WHERE class_id = ?)`).all(classId) as any[];
  const ten = new Map(hvLop.map((r) => [r.id as number, r.full_name as string]));
  const luuTru = new Set(hvLop.filter((r) => r.luu_tru).map((r) => r.id as number));
  const dangHoc = new Set((bai.hv.get(classId) ?? []).map((h) => h.id));
  const attempts = bai.bai.get(classId) ?? [];
  const loTrinh = new Set<number>([...(bai.hv.get(classId) ?? []).map((h) => h.cycle_id), ...attempts.map((a) => a.cycle_id)].filter((x): x is number => x != null));

  /* Điểm từng kỹ năng của từng HV, cũ → mới. */
  const diem = new Map<string, (DiemKn & { stt: number })[]>();
  const o = <T>(m: Map<string, T[]>, k: string) => m.get(k) ?? m.set(k, []).get(k)!;
  for (const a of attempts) {
    if (thuong ? !['progress', 'final', 'checkpoint'].includes(a.kind) : a.kind !== 'mock' || luotKck(a)) continue;
    /* Lượt của `napBaiLop` không kèm mã chương trình: chấm theo chương trình của lớp, như bảng "Qua các MT". */
    for (const [kn, d] of diemCuaMotLuot({ ...a, programme_code: prog?.code }, thuong, bai.bundle)) if (d.dat !== null) o(diem, `${kn}|${a.student_id}`).push({ ...d, stt: a.attempt_no });
  }
  for (const ds of diem.values()) ds.sort((a, b) => a.tuan.localeCompare(b.tuan) || a.stt - b.stt);

  /* Case thật của HV đang học: MỘT câu; nhóm nguyên nhân chỉ của lộ trình đang học. `soCase`: lớp đang học đếm mọi lộ trình (như bảng Case của lớp, danh sách khi bấm số), lớp đã kết thúc chỉ lộ trình học ở lớp đó. */
  const ca = (db().prepare(
    `SELECT sc.id, sc.student_id, COALESCE(sc.cycle_id, a.cycle_id) AS cycle_id, sc.category, sc.topic, sc.status, sc.system_close_reason AS may_dong,
            EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status != 'cancelled' AND ${NOT_UNCONFIRMED_PRESET('iv')}) AS co_pa,
            ci.taxonomy_code AS ma, ci.taxonomy_version AS ban
       FROM sos_cases sc
       LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       LEFT JOIN case_issues ci ON ci.id = (SELECT MIN(x.id) FROM case_issues x WHERE x.case_id = sc.id AND x.role = 'primary')
      WHERE sc.student_id IN (SELECT student_id FROM enrollments WHERE class_id = ?) AND ${CASE_THAT('sc')}
      ORDER BY sc.id`,
  ).all(classId) as any[]).map((r): Ca => ({ ...r, kn: r.category ?? categoryOf(r.topic) ?? r.topic })).filter((c) => dangHoc.has(c.student_id));
  const caCua = new Map<string, Ca[]>();
  for (const c of ca) if (c.kn && c.cycle_id !== null && loTrinh.has(c.cycle_id)) o(caCua, `${c.kn}|${c.student_id}`).push(c);

  const cap = capDiemPa({ hv: [...ten.keys()] }).filter((c) => c.ivId !== null && c.classId === classId);
  const maPa = (c: CapDiem) => (c.tenRieng ? `khac:${normalizeName(c.tenRieng)}` : c.loai);
  const capCua = new Map<string, CapDiem[]>();
  for (const ds of moiHvMotCap(cap, (c) => `${c.kn}|${maPa(c)}`).values()) for (const c of ds) o(capCua, `${c.kn}|${c.hv}`).push(c);

  const thuTu: string[] = thuong ? [...new Set((prog?.skills ?? []).map((k) => categoryOf(k) ?? k))] : [...FT_CASE_CATEGORIES];
  const kns = [...new Set([...thuTu, ...NORMAL_CASE_CATEGORIES.filter(() => thuong), ...[...diem.keys(), ...caCua.keys(), ...capCua.keys()].map((k) => k.split('|')[0])])]
    .filter((kn) => thuTu.includes(kn) || (thuong && [diem, caCua, capCua].some((m) => [...m.keys()].some((k) => k.startsWith(`${kn}|`)))));

  const hang = kns.map((kn) => {
    const hv: HvKnLop[] = [];
    for (const [id, t] of ten) {
      const k = `${kn}|${id}`;
      const ds = dangHoc.has(id) ? diem.get(k) ?? [] : [];
      const cs = caCua.get(k)?.at(-1);
      const pa = (capCua.get(k) ?? []).map((c) => ({ ma: maPa(c), nhan: c.tenRieng ?? nhanPa(c.loai), truoc: c.truoc, sau: c.sau, dat: c.dat, ...(c.chuaChay ? { chuaChay: true as const } : {}) }));
      if (!ds.length && !cs && !pa.length) continue;
      const [cu, moi] = [ds.at(-2), ds.at(-1)];
      hv.push({
        id, ten: t, roi: !dangHoc.has(id), ...(luuTru.has(id) ? { luuTru: true as const } : {}), mt: moi ? { luot: moi.luot, lan: moi.lan, v: moi.v, kv: moi.kv, dat: moi.dat!, mocNguong: moi.mocNguong } : null,
        lanTruoc: cu ? { lan: cu.lan, v: cu.v } : null, coCase: !!cs, nhom: cs?.ma ? { ma: cs.ma, nhan: issueLabel(cs.ma, cs.ban as any) } : null, pa,
      });
    }
    hv.sort((a, b) => soTenViet(a.ten, b.ten));
    const cuaKn = ca.filter((c) => c.kn === kn && (!bai.ketThuc.includes(classId) || (c.cycle_id !== null && loTrinh.has(c.cycle_id))));
    const soCase: SoCaseKn = {
      dang: cuaKn.filter((c) => c.status !== 'done').length, coPa: cuaKn.filter((c) => c.co_pa).length, xong: cuaKn.filter((c) => c.status === 'done' && c.may_dong === null).length,
    };
    return gopKnLop(kn, hv, soCase);
  });
  const ti = (x: { duoi: number; co: number }) => (x.co ? x.duoi / x.co : 0);
  hang.sort((a, b) => ti(b) - ti(a) || b.duoi - a.duoi);   // sort ổn định: bằng nhau giữ thứ tự kỹ năng

  const oNhom = hang.flatMap((h) => h.nhom.filter((x) => x.ma !== NHOM_CHUA).map((x) => ({ kn: h.kn, ...x })));
  const ro = oNhom.filter((x) => !laKhac(x.ma));
  const nn = [...(ro.length ? ro : oNhom)].sort((a, b) => b.hv - a.hv)[0];
  return {
    hang, yeuNhat: hang[0]?.duoi ? hang[0].kn : null, nguyenNhan: nn ? { kn: nn.kn, nhan: nn.nhan, hv: nn.hv } : null,
    paTot: paTotNhat([...moiHvMotCap(cap, (c) => c.loai)].map(([ma, ds]) => ({ ma, nhan: nhanPa(ma), ...demCap(ds) }))),
    chuaGhi: plansNeedingEvaluation({ studentIds: [...ten.keys()], attribution: { classId } }).count,
  };
}
