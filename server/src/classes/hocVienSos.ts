/**
 * HỌC VIÊN & LỚP · "ĐANG SOS" + PANEL MỘT EM (OV-12f, đặc tả OV-12 mục 3.5 / 7.9, mockup 3 v2 + panel v3 §9).
 *
 * SL2 (9.1-4, X-22): Đang SOS = "SOS hiện tại" — CHÍNH tập `hv-sos-hien-tai` (đợt mới nhất hợp lệ, gồm SOS tạm), một em một dòng, không lọc tuần thi.
 * Lượt SOS theo tuần (số trong kỳ) ở Phân tích › Test + SOS. PA + kết quả là tình trạng HÔM NAY.
 * Phạm vi: quyền xem lượt (`attempt.view`) + Phạm vi của trang (Lớp tôi dạy · HV của tôi · Chi nhánh · Tất cả). Case: `listCases` (lọc quyền sẵn).
 */
import { DS_JSON, db, docTruoc, theoLo } from '../db.ts';
import {
  tenLoaiBai, NHOM_THEO_COT, chipSosTuKetQua, PERMISSIONS, tenPaGon, outcomeLabelFor, laChiXepLich, vaiXemHocVien, chuanHoaMaLop,
  trangThaiLichThi,
  type LienHe, type NhomXuLy, type PhamVi, soTenViet, locLienHe } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { forbidden } from '../util.ts';
import { can, vaiTaiChiNhanh, type Principal } from '../permissions.ts';
import { metricSet } from '../worklist/metrics.ts';
import { attemptsNewestFirst, evaluateAttemptRow, latestAttempts, studentsInScope, type AttemptEval } from '../worklist/danhGia.ts';
import { loadBundle } from '../fasttrack/attempts.ts';
import { allProgrammes, programmeByCode, tenBaiLop } from '../normal/regular.ts';
import { dauVaoCua, type DauVaoFt } from '../loTrinh/dauVao.ts';
import { lopCuaTap } from '../worklist/chuongTrinh.ts';
import { listCases, type MappedCase } from '../cases/cases.ts';
import { chiTietCaseMo, docChiTietCase, viecTiepNguoi, type ViecTiepNguoi } from '../cases/caseLop.ts';
import { xuLyCaseMany } from '../cases/sosState.ts';
import { emTheoTvv, phamViTrang } from './hocVienLop.ts';
import { lan } from './dongHocVien.ts';
import { demBuocSos, nguoiVai } from '../yThuc/tuyen.ts';
import { nguoiGiuVai } from '../worklist/giaoViec.ts';
import { vaiTvvConHieuLuc } from '../worklist/viecTvv.ts';
import { diemHvTuStanding, standingFor } from '../students/standing.ts';
import { nhanLuot } from '../worklist/diemDong.ts';
import { sauThiCuaEm } from '../loTrinh/thiThat.ts';
import { examPlanOf } from '../fasttrack/cycles.ts';
import { fmtBand } from '../../../shared/domain/display.ts';
import { huyVangKn } from '../../../shared/domain/vang.ts';

export type CaseTomTat = {
  id: number; topic: string | null; kyNang: string | null;
  nguyenNhan: string | null; nhanXet: string | null;
  /** N278 ⑥: id `case_issues` của Mô tả + Nội dung PA người gõ (`moTa`) — nút Dịch tại chỗ ở hồ sơ HV / HV & Lớp. */ nhanXetId: number | null;
  pa: { id: number; ten: string; nguoi: string | null; choXacNhan: boolean; choDuyet: boolean; duocThay: boolean; xong: boolean; moTa: string | null }[];
  /** Kết quả PA gần nhất (tình trạng tới hôm nay) — chữ 5 mức + ngày ghi. */
  ketQua: string | null; ketQuaNgay: string | null;
  nhom: NhomXuLy; trangThai: string;
  /** `nguoi` (UI-HV-LOP, khu d): người làm việc tiếp — người của PA việc đó, việc mức Case thì người giữ Case. */
  viecTiep: ViecTiepNguoi | null;
  /** Lượt sinh / lặp Case — panel ghép Case với lượt SOS ("MT2"). */
  attemptId: number | null; attemptNo: number | null; done: boolean;
  /** PR-30 (vùng mở rộng Đang SOS, 0 câu — cùng dòng `MappedCase`): kỹ năng gốc (thẻ L R W1 W2 S theo `caseKn`), người giữ Case, ngày mở, mã kết quả PA (màu). */
  category: string | null; ownerName: string | null; moNgay: string | null; ketQuaMa: string | null;
};
export type DongSos = {
  attemptId: number; studentId: number; ten: string; ma: string; classId: number; classCode: string; branchName: string | null; ft: boolean;
  luot: string; tuan: string; sosLevel: number; kyNang: string[];
  /** OV-15f: lượt chưa chấm đủ (SOS tạm) — tệp xuất "Tạm / Chính thức". */
  tam: boolean;
  /** Đợt 83c: HV không có Case nào ở `cases` mà còn Case mở không hiện ở đây (Case tạm khi lượt chưa chấm đủ, Case ẩn sau thi thật N46): số Case đó, không phải "chưa mở Case". */ caseAn: number;
  cases: CaseTomTat[]; tvv: string | null; lienHe: LienHe;
  /** Đợt 40c-1: bước Phối hợp SOS đã xong / tổng của lượt (`demBuocSos`: cùng số với đầu tuyến SOS và dòng Công việc); lượt chưa có bước nào → null. */
  phoiHop: { xong: number; tong: number } | null;
  /** PR-30: lớp thường — mã chương trình + bộ môn chương trình (thẻ môn của vùng mở rộng, `hangCanHoTro`). FT: null. Cùng câu lớp sẵn có, 0 câu thêm. */
  ct: string | null; mon: readonly string[] | null;
};
export type TrangSos = { phamVi: PhamVi; rows: DongSos[] };

/** Tóm tắt Case cho bảng / panel — một nguồn (`chiTietCaseMo`, cùng luật trạng thái V4 + việc tiếp của hồ sơ lớp). */
export function tomTatCase(cases: readonly MappedCase[]): Map<number, CaseTomTat> {
  const out = new Map<number, CaseTomTat>();
  const homNay = demoToday();
  const docNhanXet = () => {
    const nhanXet = new Map<number, { chu: string; id: number }>();
    theoLo(cases.map((c) => c.id), (lo, ph) => {
      for (const r of db().prepare(`SELECT id, case_id, observation FROM case_issues WHERE role = 'primary' AND case_id IN (${ph}) ORDER BY id`).all(...lo) as any[]) {
        if (r.observation && !nhanXet.has(r.case_id)) nhanXet.set(r.case_id, { chu: r.observation, id: r.id });
      }
    });
    return nhanXet;
  };
  /* Đợt 20 Việc 3 (N387): câu không chờ nhau đi chung lượt mạng. */
  docTruoc([...docChiTietCase(cases.filter((c) => c.studentId !== null).map((c) => c.id)), docNhanXet, () => xuLyCaseMany(cases.map((c) => c.id), homNay)]);
  const ct = chiTietCaseMo(cases);
  const nhanXet = docNhanXet();
  const xl = xuLyCaseMany(cases.map((c) => c.id), homNay);   // OV-12d: cùng nhóm với Tổng hợp / Tổng quan
  for (const c of cases) {
    const x = ct.get(c.id);
    if (!x) continue;
    out.set(c.id, {
      id: c.id, topic: c.topic, kyNang: c.topicLabel ?? c.categoryLabel, nguyenNhan: c.primaryLabel, nhanXet: nhanXet.get(c.id)?.chu ?? null, nhanXetId: nhanXet.get(c.id)?.id ?? null,
      pa: x.pas.map((p) => ({ id: p.id, ten: tenPaGon(p.ten), nguoi: p.nguoi, choXacNhan: p.choXacNhan, choDuyet: p.choDuyet, duocThay: p.duocThay, xong: p.xong, moTa: p.moTa })),
      ketQua: c.lastOutcome ? outcomeLabelFor(c.lastOutcome) : null, ketQuaNgay: c.lastOutcomeOn,
      nhom: NHOM_THEO_COT[xl.get(c.id)?.cot ?? 'choDuyet'], trangThai: x.trangThai.chu,
      viecTiep: viecTiepNguoi(x, c.ownerName ?? null, homNay),
      attemptId: c.attemptId, attemptNo: c.attemptNo, done: c.status === 'done',
      category: c.category, ownerName: c.ownerName ?? null, moNgay: c.detectedAt ?? null, ketQuaMa: c.lastOutcome,
    });
  }
  return out;
}

/**
 * Tên + mã + TVV + liên hệ của các em (một câu mỗi lô). PR-27 A1: PH theo vai người xem ở chi nhánh của em (`locLienHe`) — chi nhánh lấy TRONG câu này
 * (`students.branch_id` + lớp đang học, như `branchesOfStudent` với em đang học), không thêm câu.
 */
export function thongTinEm(p: Pick<Principal, 'grants'>, ids: readonly number[]): Map<number, { ten: string; ma: string; tvv: string | null; lienHe: LienHe }> {
  const out = new Map<number, { ten: string; ma: string; tvv: string | null; lienHe: LienHe }>();
  theoLo([...new Set(ids)], (lo, ph) => {
    for (const s of db().prepare(
      `SELECT s.id, s.full_name, s.student_code, s.phone, s.parent_name, s.parent_relation, s.parent_phone, u.full_name AS tvv, s.branch_id,
              (SELECT group_concat(DISTINCT c.branch_id) FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active') AS cn_lop
         FROM students s LEFT JOIN users u ON u.id = s.consultant_user_id WHERE s.id IN (${ph})`,
    ).all(...lo) as any[]) {
      const cn = [s.branch_id as number | null, ...String(s.cn_lop ?? '').split(',').filter(Boolean).map(Number)];
      out.set(s.id, {
        ten: s.full_name, ma: s.student_code ?? '', tvv: s.tvv ?? null,
        lienHe: locLienHe({ phone: s.phone ?? null, parentName: s.parent_name ?? null, parentRelation: s.parent_relation ?? null, parentPhone: s.parent_phone ?? null }, vaiTaiChiNhanh(p, cn)),
      });
    }
  });
  return out;
}

/** Đợt 50b: lớp của các bài lớp thường, để đọc tên riêng của bài — lượt vừa được `latestAttempts` nạp nên trong một request là 0 câu. */
export const lopCuaLuot = (ds: Iterable<AttemptEval>): Map<number, number | null> => {
  const em = [...new Set([...ds].filter((a) => a.kind !== 'mock').map((a) => a.studentId))];
  return new Map(em.length ? [...attemptsNewestFirst(em).values()].flat().map((a) => [a.id as number, (a.class_id ?? null) as number | null]) : []);
};
const mucKyNang = (a: AttemptEval) => ({ sosLevel: Math.min(3, a.sosLevel ?? 1), kyNang: Object.entries(a.skills).filter(([, s]) => s.evaluable && s.under).map(([k]) => k) });
/** SL2: nhãn lượt + kỹ năng dưới kỳ vọng của lượt "SOS hiện tại" — một chỗ cho Đang SOS và tệp xuất. */
export const sosCuaLuot = (a: AttemptEval, lopLuot: ReadonlyMap<number, number | null>) => ({
  luot: a.kind === 'mock' ? `MT${a.attemptNo}` : tenBaiLop(lopLuot.get(a.attemptId), a.kind, a.attemptNo) ?? tenLoaiBai(a.kind, a.attemptNo) ?? a.kind, tuan: a.tuanSos ?? a.weekStart ?? '',
  ...mucKyNang(a),
});

/* Admin chỉ hai góc Tất cả · Cần làm (mockup 3 v2 §9 — Admin không làm Case): máy chủ chặn cùng giao diện. */
export const xemDuocSos = (p: Principal): boolean => vaiXemHocVien(p.roleKeys) !== 'admin' && can(p, PERMISSIONS.CASE_VIEW, { anyScope: true });

/** Ý 87 (Đợt 61): Admin không có góc Đang SOS nhưng cột SOS, ô lọc SOS ở Danh sách đếm cùng tập với Head, CX (trước: chỉ HV lớp FT). */
export const chiXemMucSos = (p: Principal): boolean => vaiXemHocVien(p.roleKeys) === 'admin' || laChiXepLich(p.roleKeys);   // N539 ⑮: BPXL cùng số với Head

type LocSos = { phamVi?: string | null; branchId?: number | null; cnNho?: number | null; q?: string | null; tvv?: string | null };

/** Phạm vi của góc "Đang SOS": chi nhánh của tập SOS + lọc TVV. */
function phamViSos(p: Principal, f: LocSos) {
  const vai = vaiXemHocVien(p.roleKeys);
  /* TVV mặc định "HV của tôi", CX mọi chi nhánh — như trang TVV / CX (OV-10b). */
  const muon = f.phamVi ?? (vai === 'tvv' ? 'cua-toi' : vai === 'cx' && !f.branchId ? 'tat-ca' : null);
  const { dangDung, chiNhanh, phanCong, tvv } = phamViTrang(p, { ...f, phamVi: muon }, demoToday());
  /* HV-LOC-TVV: "HV của tôi" hoặc ô TVV (một TVV / chưa có TVV) — cùng `emTheoTvv`. */
  return { dangDung, phanCong, cnSos: dangDung === 'chi-nhanh' ? chiNhanh : null, theoTvv: dangDung === 'cua-toi' ? p.userId : tvv };
}
/* SL2 (9.1-4): MỘT tập — `hv-sos-hien-tai` (cùng quyền `attempt.view`) giao phạm vi trang; lớp của dòng = lớp em ĐANG học (cùng cách chia cột SOS Tổng quan). */
const sosHienTai = (p: Principal, cnSos: number | null) => metricSet(p, 'hv-sos-hien-tai', { branchId: cnSos });

/** Câu đọc của `tapSos` cho Học viên & Lớp gửi chung lượt mạng với trang (`kem` của `danhSachHocVienLop`). `emSos`: mọi HV được xét SOS. */
export function docTapSos(p: Principal, f: LocSos): { emSos: () => readonly number[]; docSos: (() => unknown)[] } {
  const pv = lan(() => phamViSos(p, f)), ids = () => sosHienTai(p, pv().cnSos).ids;
  return { emSos: () => studentsInScope(p, pv().cnSos),
    docSos: [() => lopCuaTap('hoc-vien', ids()), () => thongTinEm(p, ids()), () => { const t = pv().theoTvv; if (t !== null) emTheoTvv(t); }] };
}

/** Tập em "Đang SOS" của trang (phạm vi, ô tìm) + lượt SOS từng em — phần chung của bảng (`dangSos`) và số trên tab (`demSos`). */
function tapSos(p: Principal, f: LocSos) {
  const homNay = demoToday();
  const { dangDung, phanCong, cnSos, theoTvv } = phamViSos(p, f);
  const sos = sosHienTai(p, cnSos);
  docTruoc([() => lopCuaTap('hoc-vien', sos.ids), () => thongTinEm(p, sos.ids), () => theoTvv !== null && emTheoTvv(theoTvv)]);   // Đợt 20 Việc 3 (N387)
  const lop = lopCuaTap('hoc-vien', sos.ids);
  let ids = sos.ids;
  if (dangDung === 'toi') {
    const lopToi = new Set(phanCong.map((a) => a.classId));
    ids = ids.filter((id) => lopToi.has(lop.get(id)?.classId ?? -1));
  }
  if (theoTvv !== null) {
    const em = emTheoTvv(theoTvv);
    ids = ids.filter((id) => em.has(id));
  }
  const em = thongTinEm(p, sos.ids);   // cả tập SOS (rộng hơn `ids` khi lọc lớp / TVV): đi chung lượt mạng với câu lớp
  const q = (f.q ?? '').trim().toLowerCase();
  const qMa = chuanHoaMaLop(f.q ?? '');
  if (q) ids = ids.filter((id) => (em.get(id)?.ten ?? '').toLowerCase().includes(q) || (em.get(id)?.ma ?? '').toLowerCase().includes(q)
    || (!!qMa && chuanHoaMaLop(lop.get(id)?.code ?? '').includes(qMa)));
  /* Lượt của dòng = CHÍNH lượt hàm SOS đã chọn (đợt mới nhất hợp lệ, nhớ trong request). */
  const luot = latestAttempts(ids, 'valid', homNay);
  return { dangDung, sos, lop, ids, em, luot };
}

/**
 * TD-QUET (17/11): số trên tab "Đang SOS" của Học viên & Lớp — cùng tập dòng với `dangSos` (em có lượt SOS + lớp đang học), chỉ các trường web lọc / đếm
 * (lớp, FT, TVV, mức, kỹ năng: ô SOS của dòng HV). Không đọc Case / PA / liên hệ (`listCases` từng chi nhánh — phần nặng); bảng SOS tải riêng khi mở tab (`goc=sos`).
 */
export function demSos(p: Principal, f: LocSos = {}): { phamVi: PhamVi; rows: Pick<DongSos, 'studentId' | 'classId' | 'ft' | 'tvv' | 'sosLevel' | 'kyNang' | 'tam'>[] } {
  if (!xemDuocSos(p) && !chiXemMucSos(p)) throw forbidden('Đang SOS dành cho người theo dõi Case.');
  const { dangDung, sos, lop, ids, em, luot } = tapSos(p, f), tam = new Set(sos.splits?.tamThoi ?? []);
  return { phamVi: dangDung, rows: ids.flatMap((id) => {
    const l = lop.get(id);
    const a = luot.get(id);
    return a && l?.classId ? [{ studentId: id, classId: l.classId, ft: !!l.isFt, tvv: em.get(id)?.tvv ?? null, tam: tam.has(id), ...mucKyNang(a) }] : [];
  }) };
}

/** `boPhoiHop`: nơi gọi không dùng cột Phối hợp (`phoiHop` = null mọi dòng) — không đọc bước của từng lượt. */
export function dangSos(p: Principal, f: LocSos = {}, boPhoiHop = false): TrangSos {
  if (!xemDuocSos(p)) throw forbidden('Đang SOS dành cho người theo dõi Case.');
  const { dangDung, sos, lop, ids, em, luot } = tapSos(p, f);
  const tam = new Set(sos.splits?.tamThoi ?? []);
  const lopIds = [...new Set(ids.map((id) => lop.get(id)?.classId).filter((x): x is number => !!x))];
  const docCn = () => {
    const cn = new Map<number, { branchId: number; ten: string | null; ct: string | null }>();
    theoLo(lopIds, (lo, ph) => {
      for (const r of db().prepare(`SELECT c.id, c.branch_id, c.programme_code, b.name FROM classes c LEFT JOIN branches b ON b.id = c.branch_id WHERE c.id IN (${ph})`).all(...lo) as any[]) {
        cn.set(r.id, { branchId: r.branch_id, ten: r.name ?? null, ct: r.programme_code ?? null });
      }
    });
    return cn;
  };

  /* Case của các lượt: Case sinh từ lượt (`sc.attempt_id`, như Tổng hợp) + Case cũ còn mở trượt LẠI ở lượt này (mốc `repeat`). */
  const idLuot = new Set([...luot.values()].map((a) => a.attemptId));
  const docLapLai = () => {
    const lapLai = new Map<number, number[]>();
    theoLo([...idLuot], (lo, ph) => {
      for (const r of db().prepare(`SELECT case_id, attempt_id FROM case_milestones WHERE kind = 'repeat' AND attempt_id IN (${ph})`).all(...lo) as any[]) {
        lapLai.set(r.attempt_id, [...(lapLai.get(r.attempt_id) ?? []), r.case_id]);
      }
    });
    return lapLai;
  };
  const docPhoiHop = (): ReturnType<typeof demBuocSos> => (boPhoiHop ? new Map() : demBuocSos([...idLuot]));
  const docAn = () => new Map(ids.length ? (db().prepare(`SELECT student_id AS s, COUNT(*) AS n FROM sos_cases WHERE status != 'done' AND student_id IN (${DS_JSON}) GROUP BY student_id`)
    .all(JSON.stringify(ids)) as { s: number; n: number }[]).map((r) => [r.s, r.n] as const) : []);
  docTruoc([docCn, docLapLai, docAn]);   // `docAn` đi cùng lượt mạng: đọc cả tập, chỉ dùng cho HV không có Case hiện
  const cn = docCn(), lapLai = docLapLai();
  const caseLapLai = new Set([...lapLai.values()].flat());
  /* ponytail: Case lấy theo chi nhánh lớp em ĐANG học — em vừa chuyển chi nhánh thì Case của lượt ở chi nhánh cũ không hiện trong dòng (panel một em vẫn đủ). */
  const caseCn = [...new Set([...cn.values()].map((x) => x.branchId))].map((b) => () => listCases(p, { branchId: b, anSauThi: true }).rows);
  docTruoc([...caseCn, docPhoiHop, ...(idLuot.size && !boPhoiHop ? [nguoiGiuVai, nguoiVai, vaiTvvConHieuLuc] : [])]);   // đếm phối hợp cần ba bảng vai (như `/my-work`): đi cùng lượt với danh sách Case
  const phoiHop = docPhoiHop();
  const conMoTuTruoc = (c: MappedCase) => {
    const a = c.status !== 'done' && c.studentId !== null ? luot.get(c.studentId) : undefined;
    return !!a && mucKyNang(a).kyNang.some((k) => k === c.topic || k === c.category || (c.topic === 'writing' && k.startsWith('writing')));   // Case Writing cũ: cả W1, W2
  };
  const cases = caseCn
    .flatMap((doc) => doc())   // D-01 (N46): tóm tắt Case / PA đang mở bỏ Case của lộ trình đã thi thật
    /* Ý 88 (Đợt 61): thêm Case còn mở từ lượt trước của kỹ năng đang SOS. Case tạm không vào số đếm (OV-13a). */
    .filter((c) => (c.attemptId !== null && idLuot.has(c.attemptId)) || caseLapLai.has(c.id) || conMoTuTruoc(c));
  const moTruoc = new Map(cases.filter(conMoTuTruoc).map((c) => [c.id, c.studentId]));
  const tt = tomTatCase(cases), lopLuot = lopCuaLuot(luot.values());

  const rows: DongSos[] = ids.flatMap((id) => {
    const a = luot.get(id);
    const l = lop.get(id);
    if (!a || !l?.classId) return [];
    const e = em.get(id);
    const cuaLuot = [...tt.values()].filter((c) => c.attemptId === a.attemptId || (lapLai.get(a.attemptId) ?? []).includes(c.id) || moTruoc.get(c.id) === id);
    return [{
      attemptId: a.attemptId, studentId: id, ten: e?.ten ?? '', ma: e?.ma ?? '', classId: l.classId, classCode: l.code ?? '',
      branchName: cn.get(l.classId)?.ten ?? null, ft: !!l.isFt,
      ...sosCuaLuot(a, lopLuot),
      tam: tam.has(id), caseAn: 0, cases: cuaLuot, phoiHop: phoiHop.get(a.attemptId)?.tong ? phoiHop.get(a.attemptId)! : null, tvv: e?.tvv ?? null, lienHe: e?.lienHe ?? { phone: null, parentName: null, parentRelation: null, parentPhone: null },
      ...monThuong(l.isFt ? null : cn.get(l.classId)?.ct ?? null),
    }];
  }).sort((a, b) => b.sosLevel - a.sosLevel || soTenViet(a.ten, b.ten));
  const an = docAn();
  for (const r of rows) if (!r.cases.length) r.caseAn = an.get(r.studentId) ?? 0;
  return { phamVi: dangDung, rows };
}

/**
 * PANEL MỘT EM (mockup panel v3 §9): mọi Case của em người xem được thấy (Case còn mở trước, Case xong sau), tóm tắt cùng hàm với bảng Đang SOS.
 * Việc của người xem trên từng Case: web đọc `/my-work` (cùng nguồn Công việc) — máy chủ không dựng lần hai.
 */
export function panelMotEm(p: Principal, studentId: number) {
  if (!can(p, PERMISSIONS.STUDENT_VIEW, { studentId })) throw forbidden('Bạn không xem được học viên này.');
  const s = db().prepare(
    `SELECT s.id, s.full_name, s.student_code, c.id AS lop_id, c.code AS lop_code, c.is_fast_track
       FROM students s
       LEFT JOIN enrollments e ON e.id = (SELECT x.id FROM enrollments x WHERE x.student_id = s.id ORDER BY x.status IN ('active', 'paused') DESC, x.id DESC LIMIT 1)
       LEFT JOIN classes c ON c.id = e.class_id
      WHERE s.id = ?`,
  ).get(studentId) as any;
  if (!s) throw forbidden('Bạn không xem được học viên này.');
  const em = thongTinEm(p, [studentId]).get(studentId)!;
  const ds = can(p, PERMISSIONS.CASE_VIEW, { studentId }) ? listCases(p, { studentId, kemTam: true }).rows : [];   // OV-13a: panel một em hiện cả Case tạm
  const tt = tomTatCase(ds);
  const cases = [...tt.values()].sort((a, b) => Number(a.done) - Number(b.done) || (b.attemptNo ?? 0) - (a.attemptNo ?? 0) || b.id - a.id);
  const st = standingFor([studentId]).get(studentId);
  const chip = st ? chipSosTuKetQua(st) : null;
  /* PANEL-RIENG (B5, mockup `.em-dau .gt`): hàng Lớp · Target · TVV · Thi — lộ trình mới nhất của em (+1 câu, 1 dòng). Lịch thi cùng hàm đầu hồ sơ (`trangThaiLichThi`). */
  const lt = db().prepare(
    `SELECT c.id, c.target_score, c.khong_cam_ket, c.exam_date, c.exam_month, c.exam_period_id, c.thi_that_ngay, pr.code AS exam_week_code, pr.week_start AS exam_week_start,
            c.baseline_attempt_id, c.baseline_score, c.baseline_listening, c.baseline_reading, c.baseline_writing, c.baseline_speaking,
            c.baseline_writing1, c.baseline_writing2, c.baseline_grammar
       FROM learning_cycles c LEFT JOIN report_periods pr ON pr.id = c.exam_period_id
      WHERE c.student_id = ? ORDER BY (c.status = 'active') DESC, c.seq DESC LIMIT 1`,
  ).get(studentId) as any;
  const lich = lt ? trangThaiLichThi(lt, examPlanOf(lt), demoToday()) : null;
  return {
    em: { id: s.id as number, ten: s.full_name as string, ma: s.student_code as string, lop: s.lop_id ? { id: s.lop_id as number, code: s.lop_code as string, ft: !!s.is_fast_track } : null,
      tvv: em.tvv, lienHe: em.lienHe,
      target: lt ? (lt.target_score != null ? `${fmtBand(lt.target_score)}${lt.khong_cam_ket ? ' KCK' : ''}` : lt.khong_cam_ket ? 'KCK' : null) : null,
      lichThi: lich && lich.trangThai !== 'chua-co' ? lich : null },
    /* Dòng 2 đầu panel: lượt gần nhất · SOS (không mã HV — panel v3 "Đã lược bỏ"). PANEL-MC (B5): + tạm, kỹ năng hụt, số cho hộp "Vì sao SOS" (CÙNG `chipSosTuKetQua` của bảng). */
    luot: st ? { nhan: st.attemptLabel, sosLevel: st.sosLevel ?? null, tam: st.provisional, kyNang: chip?.kyNang ?? [], soLieu: chip?.soLieu ?? [] } : null,
    /* PANEL-MC (B5): dòng điểm của lượt gần nhất (`standingFor` đã gọi — 0 câu). */
    diem: st ? diemHvTuStanding(st) : null,
    cases,
    /* OV-13q: dòng "Đã thi · chờ kết quả · hạn …" + nút Nhập kết quả / Chọn bước tiếp / Gia hạn (cùng hàm với việc Công việc). */
    sauThi: sauThiCuaEm(p, studentId),
    /* PR-30: 2 lượt gần nhất theo kỹ năng / môn — vùng mở rộng Đang SOS (thẻ "trước → mới" + dòng Điểm). */
    diemGan: st?.attemptId ? diemGan(studentId, st.cycleId, st.attemptId, lt?.id === st.cycleId ? lt : null) : null,
  };
}

/** PR-30: lớp thường → mã chương trình + bộ môn (`programmeByCode`, nhớ trong request); FT → null. */
function monThuong(ct: string | null): { ct: string | null; mon: readonly string[] | null } {
  const prog = ct && ct !== 'FT' ? programmeByCode(ct) : null;
  return prog?.scoringMode === 'ratio' ? { ct: prog.code, mon: prog.skills } : { ct: null, mon: null };
}

/** Ô điểm một kỹ năng / môn của một lượt: FT `v` = band; lớp thường `v` = điểm đúng, `tong` = tổng, `kq` theo ngưỡng lớp (`evaluateRegular`). */
export type ODiemGan = { v: number | null; tong: number | null; kq: 'pass' | 'fail' | null; /** N314: ô không điểm của kỹ năng bị huỷ — mã lý do. */ huy?: number };
export type LuotGan = { id: number; nhan: string; kyVong: number | null; /** Lớp thường: mốc tô màu điểm (N590). */ nguong?: number; mocNguong?: string | null; o: Record<string, ODiemGan> };
/**
 * PR-30 (thiết kế 17/12 mục 6): điểm 2 lượt gần nhất của lộ trình đang xét (lượt `standing` + lượt có điểm liền trước), mới nhất trước, + Đầu vào khi
 * lộ trình < 3 lượt có điểm và không có MT0 (cùng luật bảng hồ sơ lớp `classRoster`). Lượt đọc từ `attemptsNewestFirst` (`standingFor` vừa nạp — 0 câu);
 * điểm + lịch kỹ năng qua `loadBundle` (lượt mới nhất đã nhớ) — thêm tối đa 2 câu (lượt trước + bài Đầu vào gộp một lô). Chấm cùng `evaluateAttemptRow`.
 */
function diemGan(studentId: number, cycleId: number | null, attemptId: number, cycle: any): { ratio: boolean; luot: LuotGan[]; dauVao: DauVaoFt | null } {
  const ds = (attemptsNewestFirst([studentId]).get(studentId) ?? []).filter((a) => a.cycle_id === cycleId && a._co_diem);
  const tu = ds.findIndex((a) => a.id === attemptId);
  const hai = tu < 0 ? [] : ds.slice(tu, tu + 2);
  const coDv = ds.length < 3 && !ds.some((a) => a.kind === 'mt0');
  const dvId = coDv ? cycle?.baseline_attempt_id ?? null : null;
  const bundle = loadBundle([...hai.map((a) => a.id as number), ...(dvId ? [dvId] : [])], { boCase: true });
  const prog = allProgrammes();
  let ratio = false;
  const luot = hai.map((a): LuotGan => {
    const ev = evaluateAttemptRow(a, bundle, prog);
    const diem = bundle.scores.get(a.id) ?? [];
    if (ev.nguong !== undefined) {
      ratio = true;
      return { id: a.id, nhan: tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanLuot(a.kind, a.attempt_no), kyVong: ev.kyVong, nguong: ev.nguong, mocNguong: ev.mocNguong, o: Object.fromEntries(Object.entries(ev.skills).map(([k, s]) => {
        const r = diem.find((x) => x.skill === k);
        return [k, { v: r?.raw_score ?? null, tong: r?.raw_total ?? null, kq: s.under ? 'fail' : s.evaluable ? 'pass' : null }];
      })) };
    }
    const o: Record<string, ODiemGan> = Object.fromEntries(diem.map((r) => [r.skill, { v: r.band ?? null, tong: null, kq: null }]));
    /* N314: kỹ năng bị huỷ, ô trống → "Đã huỷ" (dòng lịch `writing` phủ W1 · W2). 0 câu (lịch đã nạp). */
    for (const [k, ma] of Object.entries(huyVangKn(bundle.skillRows.get(a.id), diem).huyKn))
      for (const s of k === 'writing' ? ['writing1', 'writing2'] : [k]) if (o[s]?.v == null) o[s] = { v: null, tong: null, kq: null, huy: ma };
    return { id: a.id, nhan: nhanLuot(a.kind, a.attempt_no), kyVong: ev.kyVong, o };
  });
  const dauVao = !ratio && coDv && cycle
    ? dauVaoCua(cycle, dvId ? Object.fromEntries((bundle.scores.get(dvId) ?? []).map((r) => [r.skill, r.band ?? null])) : undefined) : null;
  return { ratio, luot, dauVao };
}
