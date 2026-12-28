/**
 * SV-LOP (V5 `08` mục 6 · brief C19 · `thiet-ke/v5/ho-so-lop-truy-vet.md` C19): VIỆC THEO EM của hồ sơ lớp — lấy NGUYÊN từng việc của `/my-work`
 * (`myWork().items`, chưa gộp dòng), không dựng luật việc thứ hai (thay `viecTiepCuaEm` ở hồ sơ lớp; UI-HO-SO-LOP đọc route này). Một em nhiều việc →
 * đủ từng việc, việc của CHÍNH người xem trước (`mine`), việc người khác (chỉ QL / Admin) kèm tên người giữ (`owner`), rồi giữ thứ tự của Công việc.
 * Nguồn: QL / Admin = "Tất cả trong phạm vi" (`phamViXemViec`); GV = CHỈ việc của mình (`mine` — P11 VIEC-DUNG-VAI, chủ SP 24/10 mục 6.1);
 * vai không có khu Công việc (TVV / CX) chỉ nhóm việc của TVV của chính mình — như Tổng quan TVV.
 */
import { PERMISSIONS, addDaysIso, demDongViec, dongNhinThay, gopViecTheoLop, laViecChamCheo, longViecConSos, laVaiQuanLy, tabCuaViec, vaiXemHocVien, type ViecTiepTheo } from '../../../shared/domain/index.ts';
import { db, docTruoc } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { bangLop, boVaiCx, can, coVaiCx, laHeadGdcnCua, require_, type Principal } from '../permissions.ts';
import { lamThayCua, myWork, nhanNhomViec, NHOM_VIEC_TVV, type WorkGroupKey, type WorkItem } from '../worklist/mywork.ts';
import { nguoiPhamViViec, phamViXemViec } from '../worklist/xemViec.ts';
import { doiDuoc, type LoaiGhiDe } from '../worklist/ghiDe.ts';
import { quanLyDoiCham } from '../worklist/doiNguoiCham.ts';
import { mucThayViec, nhinCaLop, NHOM_VIEC_CX } from '../worklist/thayViec.ts';
import { viecXongCua, type ViecXong } from '../phanTich/viecDaXong.ts';
import { listCases } from '../cases/cases.ts';
import { programmeOfClass } from '../normal/regular.ts';
import { nhapDiemTheoEm, viecHocVienTheoLop } from './dongHocVien.ts';

export type ViecEmLop = Omit<WorkItem, 'con' | 'emIds'>;
/** 41c: dòng cột Công việc — giữ `emIds` (khung Bổ sung hồ sơ, Nhập điểm mở đúng HV của dòng). */
export type ViecCot = Omit<WorkItem, 'con'>;

const itemsCua = (w: unknown) => ((w as { items?: WorkItem[] }).items ?? []);

/** LOP-1-LOP: chỉ phép kiểm bật — `myWork` đọc lượt cả chi nhánh như trước PR (so "giống hệt đường đủ"). */
export const viecLopDayDuKhiKiem = { bat: false };

/**
 * GET /classes/:id/viec-theo-em → `{ theoEm: { [studentId]: ViecEmLop[] }, cuaToi: ViecEmLop[], soQuaHanLop }` — chỉ em đang học lớp, chỉ việc gắn lớp này (hoặc không gắn lớp).
 * UI-HO-SO-LOP: `cuaToi` = thanh "Việc cần làm" đầu hồ sơ lớp — việc CỦA NGƯỜI XEM ở lớp này (việc của em + việc cấp lớp như Chấm MTn), cùng thứ tự.
 * LOP-1-LOP: `myWork` chỉ đọc lượt của lớp (`classIds`) — việc từ lượt mang `classId` của lượt, lượt `class_id NULL` đã bị `chiDangHoc` loại, nên
 * `cuaLop` không mất việc nào; mọi khối khác của `myWork` y như cũ. `chiToi` (`?chi=toi`, web chỉ đọc `cuaToi`) → `theoEm = {}`.
 * `soQuaHanLop` = badge "n việc quá hạn" đầu hồ sơ lớp — dòng việc quá hạn gắn lớp (`demDongViec`, S11), trên `items` của `myWork` trước lọc;
 * GV chỉ `mine`); vai không có badge `qua-han` (TVV / CX / Admin — `badgeHienTheoVai`) → `null`.
 * P1 G2-03 (rà 11/11): `dongToi` = DÒNG hiển thị của `cuaToi` như Công việc (`gopViecTheoLop` → `dongNhinThay`, bỏ chấm chéo; dòng gộp kèm `con` — AUDIT-1611 P1-01) —
 * dải "Việc của tôi" vẽ ô + đếm từ đây nên số = `demDongViec` ("Cả lớp" = 1), không lớn hơn số tổng của Công việc. Không thêm câu.
 * 41c `cot` = cột Công việc của lớp, từng việc (chưa gộp), chỉ khi người xem thấy việc người khác (`mucThayViec` khác `toi`): GVCN, lãnh đạo cả lớp · CX, Lead TVV đúng
 * nhóm của họ. Không có `cot` → web dùng việc của chính người đó. Việc tự giao của người khác không vào; `lamThay` tính bằng tài khoản thật.
 */
export function viecTheoEmCuaLop(p: Principal, classId: number, o: { chiToi?: boolean } = {}):
  { theoEm: Record<number, ViecEmLop[]>; cuaToi: ViecEmLop[]; dongToi: ViecEmLop[]; soQuaHanLop: number | null; moc?: { due: string | null; gio?: string | null }[]; cot?: ViecCot[] } {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const conn = db();
  const docLop = () => conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(classId) as { branch_id: number | null } | undefined;
  const docEm = () => conn.prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(classId) as any[];
  docTruoc([docLop, docEm]);   // Đợt 28b (N437): hai câu không chờ nhau
  const lop = docLop();
  const em = new Set(docEm().map((r) => r.student_id as number));
  const theoEm: Record<number, ViecEmLop[]> = {};
  const ql = laVaiQuanLy(p.roleKeys), coBadge = ql || vaiXemHocVien(p.roleKeys) === null;
  const muc = lop ? mucThayViec(p, { id: classId, branchId: lop.branch_id }) : 'toi';
  /* Lớp không em vẫn có badge (việc cấp lớp) — trước PR web đọc `/my-work` bất kể sĩ số. */
  if (!lop || (!em.size && !coBadge && muc === 'toi')) return { theoEm, cuaToi: [], dongToi: [], soQuaHanLop: coBadge ? 0 : null };
  const f = { branchId: lop.branch_id ?? undefined, ...(viecLopDayDuKhiKiem.bat ? {} : { classIds: [classId], chiLop: classId }) };   // TD-VIEC: `chiLop` — các khối khác cũng đọc một lớp
  const cuaLop = (it: WorkItem) => it.studentId !== null && em.has(it.studentId) && (it.classId === null || it.classId === classId);
  /* P1 G5-01: "Chốt lộ trình" (việc QL) đã có dải riêng ở đầu hồ sơ lớp (`DaiChuyenLop`, nút Cuối khoá ›) — không thêm ô trùng ở "Việc của tôi". */
  const capLop = (it: WorkItem) => it.studentId === null && it.classId === classId && it.mine && it.group !== 'chot_len_ft';

  let w: WorkItem[], ca: WorkItem[] | null = null;   // `ca`: việc của mọi người mà người xem được thấy (nguồn của `cot`)
  /* 41c: GVCN — một lần `myWork` ở góc nhìn GĐCN của đúng chi nhánh lớp (không phải Head: việc Head tự giao sẽ lộ); các trường cũ chỉ đọc dòng `mine`. */
  /* Quản trị kiêm CX cũng đi đường này: "Tất cả" của tài khoản có vai CX bỏ việc học thuật của người khác. Head, GĐCN kiêm CX đi như Head, GĐCN thường (N522 ⑪, N527): bỏ vai CX khi dựng, khỏi thêm lượt lồng của CX (đo: 122 → 95 câu, trần 100). */
  const boHocThuat = coVaiCx(p) && !laHeadGdcnCua(p, lop.branch_id);
  if (muc === 'het' && lop.branch_id !== null && (boHocThuat || !can(p, PERMISSIONS.CASE_APPROVE, { classId }))) {
    ca = itemsCua(myWork(nhinCaLop(p, lop.branch_id), { ...f, nguoi: 'tat-ca' }));
    w = ca.filter((it) => it.mine);
  } else if (!can(p, PERMISSIONS.WORK_VIEW, { anyScope: true })) w = itemsCua(myWork(p, { ...f, chiNhom: NHOM_VIEC_TVV }));
  /* N52: CX không có việc của mình ở lớp — đi nhánh "của tôi" (rỗng, 0 câu), không dựng Công việc "Tất cả" (hồ sơ lớp CX 55 → 112 câu, vượt trần 100). */
  else if (phamViXemViec(p) && !boHocThuat) { w = itemsCua(myWork(coVaiCx(p) ? boVaiCx(p) : p, { ...f, nguoi: 'tat-ca' })); if (muc === 'het') ca = w; }
  /* P11 VIEC-DUNG-VAI: GV chỉ việc CỦA MÌNH — việc của GV khác xem ở Công việc › Của một GV (quyền không đổi). Không còn nạp `/my-work` từng GV dạy lớp. */
  else w = itemsCua(myWork(p, f)).filter((it) => it.mine);
  /* CX, Lead TVV: chỉ dựng nhóm được thấy (cả danh sách thì vượt trần 100 câu), ghép sau việc của chính họ. */
  if (muc === 'cx' || muc === 'doi') {
    const doi = muc === 'doi' ? new Set(nguoiPhamViViec(p, 'gv') ?? []) : null, cuaToi = new Set(w.map((it) => it.key));
    ca = [...w, ...itemsCua(myWork(p, { ...f, nguoi: 'tat-ca', chiNhom: doi ? NHOM_VIEC_TVV : NHOM_VIEC_CX })).filter((it) => !cuaToi.has(it.key) && (!doi || it.mine || (it.ownerId !== null && doi.has(it.ownerId))))];
  }
  /* S11 (chủ SP 05/11): đếm DÒNG việc như Công việc (`demDongViec` trên dòng gộp của chính các việc đó — "Cả lớp" = 1). */
  const soQuaHanLop = coBadge ? demDongViec(longViecConSos(gopViecTheoLop(w.filter((it) => it.urgency === 'overdue' && it.classId === classId && (ql || it.mine)), nhanNhomViec) as WorkItem[])).n : null;   // YT-3: việc chính SOS không cộng đôi
  /* N394: giờ hạn của việc người khác (chỉ đếm, không có dòng ở gói này) — web biết lúc nào số quá hạn cũ. */
  const moc = ql ? w.filter((it) => it.gio && it.classId === classId && !it.mine).map((it) => ({ due: it.due, gio: it.gio })) : [];
  /* `myWork` có `chiLop` vẫn trả họp, việc giao của lớp khác trong chi nhánh → lọc lại đúng lớp. Việc cấp lớp: của mọi người, cả "Chốt lộ trình". */
  const cot = ca?.filter((it) => (cuaLop(it) || (it.studentId === null && it.classId === classId)) && (it.mine || !it.tuGiao) && !laViecChamCheo(it));
  if (cot && w !== ca && muc === 'het') ganQuyenThat(p, lop.branch_id, cot);
  const kemCot = cot ? { cot: cot.map(({ con: _c, ...it }) => it) } : {};
  if (!em.size) return { theoEm, cuaToi: [], dongToi: [], soQuaHanLop, moc, ...kemCot };
  const items = w.filter(cuaLop), lopToi = w.filter(capLop);
  /* `sort` ổn định: trong mỗi phần giữ thứ tự của Công việc (quá hạn → hôm nay → hạn sớm). */
  const hang = (it: WorkItem) => ({ overdue: 0, today: 1, normal: 2 })[it.urgency] ?? 2;
  items.sort((a, b) => Number(b.mine) - Number(a.mine) || hang(a) - hang(b) || (a.due ?? '9').localeCompare(b.due ?? '9'));
  const gon = ({ con: _c, emIds: _e, ...it }: WorkItem): ViecEmLop => it;
  if (!o.chiToi) for (const it of items) (theoEm[it.studentId!] ??= []).push(gon(it));
  const toi = [...lopToi, ...items.filter((it) => it.mine)].sort((a, b) => hang(a) - hang(b) || (a.due ?? '9').localeCompare(b.due ?? '9'));
  /* AUDIT-1611 P1-01: dòng gộp GIỮ `con` (lá đã gọn) — chip dải đếm DÒNG như "Lớp của tôi" (`chipViecLop` trên dòng), panel vẫn đi từng em "i / n". */
  const dongToi = dongNhinThay(longViecConSos(gopViecTheoLop(toi, nhanNhomViec) as WorkItem[])).filter((d) => !laViecChamCheo(d))   // YT-3: cùng lồng việc con SOS như Công việc
    .map((d) => { const { emIds: _e, con, ...x } = d as WorkItem; return (con?.length ? { ...x, con: con.map(gon) } : x) as ViecEmLop; });
  return { theoEm, cuaToi: toi.map(gon), dongToi, soQuaHanLop, moc, ...kemCot };
}

/** 41c: danh sách dựng bằng góc nhìn GĐCN → cờ làm thay, đổi người, đổi người chấm, bỏ qua tính lại theo tài khoản thật (GVCN không có nút lưu sẽ 403). Sửa tại chỗ. */
function ganQuyenThat(p: Principal, branchId: number | null, ds: WorkItem[]): void {
  const cuaNguoiKhac = ds.filter((it) => !it.mine);
  docTruoc([() => lamThayCua(p, cuaNguoiKhac), () => quanLyDoiCham(p, branchId)]);
  const lt = lamThayCua(p, cuaNguoiKhac), qlCham = quanLyDoiCham(p, branchId);
  for (const it of ds) {
    if (it.doiNguoi && !doiDuoc(p, branchId, it.doiNguoi.loai as LoaiGhiDe)) delete it.doiNguoi;
    if (it.mine) continue;
    it.lamThay = lt(it);
    if (!qlCham) delete it.doiCham;
    delete it.boQuaDuoc;
  }
}

/** 41c: "Đã xong" ở cột Công việc lấy việc xong trong bốn tuần. */
export const XONG_LOP_NGAY = 28;
/**
 * GET /classes/:id/viec-da-xong → việc đã xong của lớp trong 4 tuần, mới xong trước; ai thấy việc của ai theo `mucThayViec`, không việc tự giao của người khác.
 * ponytail: "mọi người" = nhân sự gán đúng chi nhánh (`nguoiPhamViViec`), nên việc do Lead BPXL toàn hệ thống làm không có ở đây; thêm khi có người hỏi.
 */
export function viecXongCuaLop(p: Principal, classId: number): { ds: ViecXong[] } {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const homNay = demoToday(), cn = bangLop().get(classId)?.branchId ?? null, muc = mucThayViec(p, { id: classId, branchId: cn });
  const x = muc === 'het' && cn !== null && !can(p, PERMISSIONS.CASE_APPROVE, { classId }) ? nhinCaLop(p, cn) : p;
  const ai = [p.userId, ...(muc === 'toi' ? [] : nguoiPhamViViec(x, muc === 'doi' ? 'gv' : 'tat-ca') ?? [])];
  const em = new Set((db().prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(classId) as { student_id: number }[]).map((e) => e.student_id));
  const ds = viecXongCua(x, { tu: addDaysIso(homNay, -XONG_LOP_NGAY), den: homNay }, ai, classId).filter((v) => {
    const cuaToi = v.mine !== false && v.ownerId === p.userId;
    return (v.classId === classId || (v.classId == null && v.studentId != null && em.has(v.studentId)))
      && (cuaToi || (!(v as { tuGiao?: boolean }).tuGiao && (muc !== 'cx' || NHOM_VIEC_CX.has(v.group as WorkGroupKey))));
  });
  return { ds: ds.sort((a, b) => `${b.xong}|${b.key}`.localeCompare(`${a.xong}|${a.key}`)) };
}

/**
 * Việc tiếp theo theo em của MỘT lớp — CÙNG hàm `viecHocVienTheoLop` của badge lớp (thay `viecTiepTheo` đã gỡ khỏi `/roster` — UI-HO-SO-LOP). Chỉ em đang học lớp.
 * UI-HV-LOP: web không còn gọi (`?kieu=tiep` gỡ khỏi route); giữ làm cửa phép kiểm luật `viecTiepCuaEm` (`tests/viecTiepLop.ts`, HSL-2b).
 */
export function viecTiepTheoCuaLop(p: Principal, classId: number): { viecTiep: Record<number, ViecTiepTheo[]> } {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const em = (db().prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(classId) as any[]).map((r) => r.student_id as number);
  const homNay = demoToday();
  const vl = viecHocVienTheoLop(p, {
    emTheoLop: new Map([[classId, em]]), cases: listCases(p, { classId }).rows, homNay,
    chuongTrinhTheoLop: new Map([[classId, programmeOfClass(classId)?.code ?? null]]),
    nhapDiemTheoEm: nhapDiemTheoEm(p, [classId], homNay, () => classId),
  });
  return { viecTiep: Object.fromEntries([...vl.theoEm].map(([id, v]) => [id, v.viec])) };
}
