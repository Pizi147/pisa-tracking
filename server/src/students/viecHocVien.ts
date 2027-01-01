import { chuKhung } from '../worklist/khungViec.ts';
import { db } from '../db.ts';
import { ngayNgan, O_TRONG, CHU_DA_XONG, CHU_THEM_PA, TEN_GAN_TVV, HAN_GAN_NGAY, PERMISSIONS, hanBanGiao, kyGhiKetQua, nhanLoaiXuLy, toiKyGhi, kyHieuCham, tenMon, type DaiHocVien, nhanBaiThuong } from '../../../shared/domain/index.ts';
import { activeAt, bangLop, boVaiCx, can, coVaiCx, isCoreTeacherOf, lopCnHet30, type Principal } from '../permissions.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { gioHanLo } from '../worklist/hanGio.ts';
import { daQuaHan, soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { addDays, diffDays } from '../util.ts';
import { nguoiGiuYThuc, type EmYThuc } from '../yThuc/trangThai.ts';
import { viecBuocTiep } from '../loTrinh/buocTiep.ts';
import { chuViecTvv, laLeadTvv, tvvCuaEm } from '../worklist/viecTvv.ts';
/** VAI-0: loại việc của phía TVV (Lead TVV giữ khi em chưa có TVV). */
const LOAI_TVV: ReadonlySet<string> = new Set(['bao-ph-yt', 'phoi-hop-tvv', 'bo-sung', 'buoc-tiep', 'thi-that']);   // 'bao-ph' = Phối hợp được giao — không phải việc TVV
/** 41c: việc Case, PA, bài chấm của người khác — CX không thấy. */
const LOAI_CASE: ReadonlySet<string> = new Set(['nguyen-nhan', 'nhan-case', 'de-ra-pa', 'xac-nhan-pa', 'ghi-ket-qua', 'mini-test', 'cho-duyet', 'nhap-diem']);
import { viecNhapDiemCuaEm } from '../worklist/mywork.ts';
import { caseDangGiu } from '../cases/hanChuyenLop.ts';
import { mucThayViec, nhinCaLop } from '../worklist/thayViec.ts';
import { nguoiPhamViViec, nhinNhuQl, phamViXemViec } from '../worklist/xemViec.ts';
import { nguoiO, nguoiQuanLy } from '../worklist/nguoiNhan.ts';
import { vaiThat } from '../worklist/dongMacDinh.ts';
import { viecHoiTinhHinhCuaToi } from '../yThuc/tinhHinh.ts';
import { docListAttempts } from '../fasttrack/attempts.ts';
import type { SauThiEm } from '../loTrinh/thiThat.ts';
import { duongHoSoHocVien, hanKqThiThat, ngay, nhanDot, nhanDotNgan, quaHanBaoPh } from '../../../shared/domain/index.ts';
import { dongPhoiHopTheoViec, nguoiGiuPhoiHop } from '../yThuc/phoiHop.ts';
import { viecBaoPhCuaToi } from '../yThuc/baoPhTvv.ts';
import { dongViecGiao, ganGio, giaoCuaDong, viecGiaoChoToi } from '../worklist/giaoViec.ts';
import { kem, type Bien } from '../../../shared/i18n/index.ts';

/** Độ gấp của hạn (V22) — MỘT hàm cho mọi dòng việc của hồ sơ; `quaHan` ép đỏ khi nguồn đã có cờ quá hạn riêng (ô Nhập điểm). */
const gapCua = (han: string | null, today: string, quaHan = false): ViecHocVien['gap'] =>
  quaHan || (han && han < today) ? 'qua-han' : !han ? null : han <= addDays(today, HAN_GAN_NGAY) ? 'gan' : 'chua';

const TRUONG_GOC = ['tieuDe', 'phu', 'contextLabel', 'actionLabel', 'reason', 'kind', 'luot', 'attemptNo', 'tuanThi', 'ten', 'loaiPa', 'loaiBaoPh', 'noiDung', 'nhomChuyenLop', 'nguoiHoi', 'nguoiTraLoi', 'classCode', 'kyNang', 'kns', 'kn', 'chonBuoc', 'conTong', 'conXong'] as const;
export type GocViec = Partial<Record<(typeof TRUONG_GOC)[number], any>>;
const gocCua = (v: any): GocViec => Object.fromEntries(TRUONG_GOC.filter((k) => v[k] != null).map((k) => [k, v[k]]));

export type ViecHocVien = {
  /** Đúng khoá của `myWork` (Q2) — phép kiểm so hai đường theo khoá. Việc "chờ Quản lý duyệt" không có ở Công việc → khoá `cho-duyet:…`. */
  key: string;
  loai: 'nguyen-nhan' | 'nhan-case' | 'de-ra-pa' | 'xac-nhan-pa' | 'ghi-ket-qua' | 'cho-duyet' | 'bao-ph' | 'mini-test' | 'y-thuc' | 'yt-xem' | 'yt-thuc-hien'
    | 'ban-giao' | 'ban-giao-mon' | 'buoc-tiep' | 'thi-that' | 'nhap-diem' | 'tinh-hinh'
    /* P1-04 (B2-06, B2-07): cùng nhóm Công việc `phoi_hop_sos` · `phoi_hop_tvv` · `bao_ph_yt` · `bo_sung_ho_so`. */
    | 'phoi-hop-sos' | 'phoi-hop-tvv' | 'bao-ph-yt' | 'bo-sung'
    /* B2-06 (AUDIT-2111): việc Vận hành / việc tay có em này là HV liên quan, giao cho người xem. */
    | 'van-hanh';
  /** "Kết quả W3–W4 SEP · PA Tăng cường bài tập Writing Task 2" — động từ đầu câu. */
  chu: string;
  /** PR-EN-c: khoá + biến của `chu` (câu có biến) — web dịch bằng `dichChu`. Câu không biến dịch theo chính `chu`. */
  khoa?: string; bien?: Bien;
  /** U02 (mockup `audit-0311/u02` dòng 3): thẻ phụ dưới tên việc — "Kỳ W5 OCT – W1 NOV" · "PA Học Tutor" (chữ, tên PA giữ nguyên). */
  the?: { chu: string; khoa?: string; bien?: Bien }[];
  kyNang: string | null; caseId: number | null; paId: number | null;
  /** P1-04: id việc Trao đổi với PH (`viec_bao_ph`) — panel Ghi báo PH của Công việc ghi đúng việc. */
  viecId?: number;
  /** PR-D: việc họp (`meeting_…`) mở đúng panel Meeting — theo lần xử lý vi phạm / theo lượt SOS. */ xuLyId?: number; phoiHopId?: number;
  han: string | null; /** N326: giờ của hạn. */ gio?: string | null; quaHanNgay: number | null;
  /** GD-7a (luật hạn V22): độ gấp để web tô màu — đỏ quá hạn · vàng gần tới hạn (≤ `HAN_GAN_NGAY`) · thường chưa tới · null không hạn. KHÔNG chuỗi ⚠. */
  gap: 'qua-han' | 'gan' | 'chua' | null;
  tone: 'danger' | 'warn' | 'info' | 'wait';
  /** "Đỗ Thanh Tùng · GVBM Speaking" · "Quản lý" (vai, không tên). */
  nguoi: { id: number | null; ten: string; vai: string | null };
  cuaBan: boolean;
  /** 41c: tầng ở khối Công việc của người thấy việc cả lớp — của bạn · GV bộ môn · TVV · Head · BPXL xếp lịch · GĐCN họp. */
  tang: 'ban' | 'gv' | 'tvv' | 'head' | 'xep-lich' | 'gdcn';
  /** Đợt 79b: vai thật của người giữ, khi khác tên tầng. */ vaiTang?: string;
  /** 41c: phần của dòng Công việc mà `tenViecDu` đọc — khối ở Hồ sơ HV gọi việc cùng một tên với Công việc, cột việc của lớp (N493). */
  goc?: GocViec;
  /** Nút động từ + chỗ mở (Ngăn Case / tab Ý thức / trang bàn giao). */
  nut: string;
  mo: { loai: 'case'; caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'xac-nhan' | 'xac-nhan-pa' | 'them-pa' }
    | { loai: 'tab'; tab: 'y-thuc'; sub?: 'phoi-hop' }
    /** GD-7a: panel Nhập điểm lớp × tuần của việc (như Công việc: `classId` · `luot` · `kns` · `tuanThi`). */
    | { loai: 'nhap-diem'; classId: number; luot: string; kns: string[]; tuanThi: string | null; periodId: number | null; kind: string | null; soBai: number | null }
    /** GD-7a: panel Trả lời tình hình (`viecId` = id câu hỏi, như `yt_hoi_tinh_hinh:{id}` của Công việc) · GD-7: `cauHoi` = câu TVV hỏi (đầu panel). */
    | { loai: 'tinh-hinh'; viecId: number; cauHoi: string }
    | { loai: 'duong'; href: string } | null;
};

type Nguon = {
  /** OV-13m: lộ trình FT mới nhất có kết quả thi thật, chưa chọn bước tiếp — chỉ khi đó mới hỏi việc "Chọn bước tiếp" (một câu). */
  choBuocTiep?: boolean;
  /** OV-13q: lộ trình FT mới nhất "Đã thi · chờ kết quả" (`sauThiCuaEm`) — việc "Cập nhật kết quả thi thật" của người nhập được. */
  sauThi?: SauThiEm | null;
  trangThaiEm: string; lopId: number | null; chuongTrinh: string | null;
  yThuc: EmYThuc | null | undefined;
  /** `gv` = người dạy bổ trợ có tài khoản đầu tiên của nhóm (cùng câu `myWork`), null → GVCN. */
  miniTest: { id: number; han: string | null; tyLe: number | null; nhom: string; caseId: number | null; paId: number | null; gv: number | null; ngayDuKien: string; khongLam?: string | null } | null;
  dai: DaiHocVien | null;
  /** P1-04: TVV của em + các trường hồ sơ còn thiếu (cùng `missingForStudent` của việc "Bổ sung hồ sơ thiếu", `viecHoSoTvv`) — hồ sơ đã nạp, 0 câu. */
  boSung?: { tvv: number | null; thieu: string[] } | null;
};

/** Phần đọc của việc HV đang học, theo người xem — `viecCuaHocVien` dùng, `docViecCuaHocVien` gửi trước đúng các lời gọi này. */
function nguonViec(p: Principal, sid: number, lopId: number | null, today: string) {
  /* 41c: thấy việc của ai. GVCN đọc việc của người khác bằng góc nhìn GĐCN của chi nhánh lớp; CX, Lead TVV như "Tất cả" ở Công việc của họ (chỉ đọc, lọc ở `viecCuaHocVien`). */
  const cn = lopId ? bangLop().get(lopId)?.branchId ?? null : null;
  const muc = mucThayViec(p, lopId ? { id: lopId, branchId: cn } : null), tatCa = muc === 'het' || muc === 'cx';
  const gvcn = muc === 'het' && lopId && cn !== null && !can(p, PERMISSIONS.CASE_APPROVE, { classId: lopId }) ? nhinCaLop(p, cn) : p;
  const x = muc === 'cx' || muc === 'doi' ? nhinNhuQl(p) : gvcn;
  const giuLop = !!lopId && tatCa;
  const lopCn = [...new Set([...p.assignments.filter((a) => a.isCore && a.effectiveFrom <= today && (!a.effectiveTo || a.effectiveTo >= today)).map((a) => a.classId), ...lopCnHet30(p, today)])];
  const lopPh = [...new Set([...(giuLop ? [lopId!] : []), ...lopCn])];
  return {
    giuLop, muc, x,
    phoiHop: lopPh.length ? () => {
      const giaoPh: any[] = [];   // GV-1: Phối hợp đã giao — cùng câu, đứng tên người được giao
      const dongPh = dongPhoiHopTheoViec(lopPh, sid, giuLop ? giaoPh : undefined, { cuTu: addDays(today, -30) });
      const giu = nguoiGiuPhoiHop<-2 | null>(dongPh, today);
      return { dongPh, giaoPh, giu };
    } : null,
    /* N473 (sửa N354, N373 ⑤; 41c: chỉ GVCN) — GVCN của HV đọc được cả việc Trao đổi với PH của TVV ("người khác", chỉ xem). */
    baoPh: () => viecBaoPhCuaToi(x, { today, tatCa: true, branchId: null, studentId: sid, gvXem: !!lopId && isCoreTeacherOf(p, lopId, today) }),
    nhapDiem: () => viecNhapDiemCuaEm(x, sid, today, lopId, muc === 'het'),
    tinhHinh: () => viecHoiTinhHinhCuaToi(x, { today, tatCa, branchId: null, studentId: sid }),
    giao: () => viecGiaoChoToi(gvcn, { today, studentId: sid, vanHanh: true, tatCa }),
  };
}

/** Đợt 20 Việc 3 (N387): việc của HV đang học không chờ bảng kỹ năng → hồ sơ gửi trước (`docTruoc`). CX: + phần của vai khác (`boVaiCx`), như `viecCuaHocVien`. */
export function docViecCuaHocVien(p: Principal, sid: number, lopId: number | null): (() => unknown)[] {
  const nguoi = [p, ...(coVaiCx(p) ? [boVaiCx(p)].filter((x) => x.grants.length) : [])];
  const nhapDiem = !!lopId && (can(p, PERMISSIONS.CASE_APPROVE, { classId: lopId }) || p.assignments.some((a) => a.classId === lopId && activeAt(a, demoToday())) || can(p, PERMISSIONS.SCORE_EDIT, { classId: lopId }));   // cổng của `viecNhapDiemCuaEm`
  const [, , , caseLuot, phanCong] = docListAttempts(p, { studentId: sid, chiDangHoc: true, chiConO: true });   // lịch và điểm: hồ sơ HV đã khai cho mọi lượt của em
  return [gioHanLo, ...(nhapDiem ? [caseLuot, phanCong] : []), ...nguoi.flatMap((x) => { const { giuLop: _g, muc: _m, x: _x, ...doc } = nguonViec(x, sid, lopId, demoToday()); return Object.values(doc).filter((f): f is NonNullable<typeof f> => !!f); })];
}

/**
 * VIỆC CỦA MỘT EM THEO NGƯỜI (PR-VAI-b Task 2, K3-01) — mọi việc đang mở của em, MỖI VIỆC CÓ NGƯỜI LÀM, cùng luật người làm với Công việc (Q2):
 *   Xác nhận nguyên nhân / Thêm PA / Xác nhận PA → người phụ trách Case · Ghi kết quả PA → người giữ việc (`nguoiGiuKetQua`, đọc từ `plan.nguoiId` của bảng)
 *   · Trao đổi với PH về kết quả Test, Xử lý vi phạm, Ghi nhận vi phạm mới, Ghi "Đã thực hiện" → GVCN (Trao đổi với PH Cuối khoá → Quản lý) · Mini Test → người giữ việc (`nguoiGiuMiniTest`, PR-CT2), không có thì GVCN · Bàn giao → người xem
 *   theo `dai.nut` · "Chờ Quản lý duyệt…" → "Quản lý" (không ai trong số giáo viên, không vào thanh việc).
 * KHÔNG chạy `myWork` (quét cả phạm vi): Case/PA đọc từ `board` đã dựng, Ý thức / Mini Test / dải chuyển lớp do hồ sơ nạp sẵn.
 * Thêm hai câu: Trao đổi với PH của em · tên + vai người làm. Em Tạm dừng / đã kết thúc → rỗng (mọi hạn dừng, T65) — trừ "Chọn bước tiếp sau thi" (OV-12a).
 */
export function viecCuaHocVien(p: Principal, sid: number, board: { rows: any[] }, n: Nguon): { cuaBan: ViecHocVien[]; nguoiKhac: ViecHocVien[] } {
  const today = demoToday(), luc = gioNay(), gioHan = gioHanLo();
  const nguon = nguonViec(p, sid, n.lopId, today), { muc, x: nhin } = nguon, tatCaTvv = muc === 'het' || muc === 'doi';   // 41c: + việc sau thi người khác giữ
  type Nhap = Omit<ViecHocVien, 'nguoi' | 'cuaBan' | 'tang' | 'quaHanNgay' | 'gap'> & { nguoiId: number | null; vaiChu?: string; cuaBanTheoVai?: boolean; quaHan?: boolean;
    /** TL-1 (rà #1927 (3)): Trao đổi với PH "Chờ GV sửa" — hạn tạm dừng (`quaHanBaoPh`). */ tamDung?: boolean };
  const ds: Nhap[] = [];
  /** N394: hạn của hai việc sau thi — giờ, số ngày quá, màu cùng một phép so (`daQuaHan`). */
  const mucHanSt = (loai: 'buoc_tiep' | 'thi_that', id: number, han: string | null) => {
    const gio = gioHan(loai, id, han), qua = daQuaHan(han, gio, today, luc);
    return { ...(gio ? { gio } : {}), quaHanNgay: han && han < today ? diffDays(today, han) : null, gap: gapCua(han, today, qua), tone: qua ? 'danger' as const : 'info' as const };
  };
  /* OV-12a → OV-13m: lộ trình FT có kết quả thi thật (em còn học, Tạm dừng hay đã Kết thúc học) — "Chọn bước tiếp" của người xem; cùng tập + quyền với Công việc
     (`viecBuocTiep`: QL / TVV của chi nhánh). Dòng: "Đã xong · OVR 6.5 · Đạt Target" + nút mở panel Bước tiếp. */
  const bt: ViecHocVien[] = (n.choBuocTiep === false ? [] : viecBuocTiep(nhin, { today, branchId: null, studentId: sid, tatCa: tatCaTvv })).flatMap((v): ViecHocVien[] => {
    /* UI-HO-SO-HV (nợ #515): câu bắt đầu bằng động từ như mọi việc — "Chọn bước tiếp · OVR 6.5 · Đạt Target" (không "Đã xong · …"). */
    const kq = String(v.contextLabel ?? '').replace(new RegExp(`^${CHU_DA_XONG}( · )?`), '');   // contextLabel = nhanDaXong(…) [· đã gia hạn]
    const dong = { key: v.key, goc: gocCua(v), loai: 'buoc-tiep' as const, chu: kq ? `Chọn bước tiếp · ${kq}` : 'Chọn bước tiếp', ...(kq ? { khoa: 'Chọn bước tiếp · {kq}', bien: { kq } } : {}), kyNang: null, caseId: null, paId: null, han: v.due,
      nut: 'Chọn bước tiếp ›', mo: { loai: 'duong' as const, href: v.href } };
    if (!v.mine) { ds.push({ ...dong, tone: 'info', nguoiId: v.ownerId }); return []; }
    return [{ ...dong, ...mucHanSt('buoc_tiep', v.cycleId, v.due), nguoi: { id: p.userId, ten: p.fullName, vai: null }, cuaBan: true, tang: 'ban' }];
  });
  /* OV-13q: "Cập nhật kết quả thi thật ›" mở panel Kết quả thi thật ngay trong hồ sơ (`?viec=thi-that`); hạn = hạn sau thi (cùng việc Công việc). */
  const st = n.sauThi;
  /* SV-TVV-VIEC: việc của người giữ (TVV của em / QL khi em chưa có TVV) — GVCN vẫn nhập được ở panel nhưng không còn là việc của GVCN. */
  /* rà #1960 vòng 2: chi nhánh em từ lớp đang học (`bangLop`, nhớ tiến trình — 0 câu) → `chuViecTvv` không đọc chi nhánh em. */
  const cnEm = n.lopId ? bangLop().get(n.lopId)?.branchId ?? undefined : undefined;
  /* LPB-1 (rà PTA #2280 P1-1): việc đã giao đi rời hồ sơ người mặc định, vào người được giao; hạn đặt tay thắng — cùng `chuKhung` với Công việc. */
  const chuTt = st && st.giaiDoan === 'da_thi_cho_kq' && (st.coTheNhap || tatCaTvv)
    ? chuKhung(nhin, tatCaTvv, 'thi_that', st.cycleId, chuViecTvv(nhin, sid, tvvCuaEm([sid]).get(sid) ?? null, tatCaTvv, cnEm)) : null;
  if (st && chuTt && (!chuTt.mine || st.coTheNhap)) {
    const hanTt = hanKqThiThat(st.ngayThi, chuTt.han);   // PR-B (rà #2505 (6)): một hàm hạn với Công việc
    const dong = { key: `thi_that:${st.cycleId}`, goc: st.ngayThi ? { contextLabel: ngay(st.ngayThi) } : {}, loai: 'thi-that' as const, chu: 'Cập nhật kết quả thi thật', kyNang: null, caseId: null, paId: null, han: hanTt, nut: 'Cập nhật kết quả thi thật ›',
      mo: { loai: 'duong' as const, href: duongHoSoHocVien(sid, { loTrinh: st.cycleId, viec: 'thi-that' }) } };
    if (chuTt.mine) bt.push({ ...dong, ...mucHanSt('thi_that', st.cycleId, hanTt), nguoi: { id: p.userId, ten: p.fullName, vai: null }, cuaBan: true, tang: 'ban' });
    else ds.push({ ...dong, tone: 'info', nguoiId: chuTt.ownerId });
  }
  if (n.trangThaiEm !== 'active') return { cuaBan: bt, nguoiKhac: [] };
  const conn = db();

  /* N46: Case của lộ trình đã có KQ thi thật (`sauThi`, cùng `CASE_SAU_THI_SQL` với Công việc) không sinh việc. */
  const cases = board.rows.flatMap((r) => r.cases.filter((c: any) => c.status !== 'done' && !c.sauThi).map((c: any) => ({ r, c })));
  /* P1 G2-03 (rà 11/11): "Ghi kết quả PA" chỉ thành việc từ hạn − 2 — cùng khung Công việc (`toiKyGhi`); sớm hơn: N151 chưa ghi được, nút mờ "mở từ {ngày}". */
  const chayDuoc = (pl: any) => (pl.status === 'planned' || pl.status === 'started') && toiKyGhi(pl.actionDue, today, pl.ky) && !pl.pendingApproval && !(pl.preset && !pl.confirmedAt);
  /* Đề xuất #1 (rà 11/11): lần ghi cuối của PA GIỮ Mini Test còn chờ → việc là "Ghi Mini Test", không "Ghi kết quả" (cùng `boKetQuaChoMiniTest` của Công việc). */
  const choMini = n.miniTest && n.miniTest.tyLe === null && !n.miniTest.khongLam ? n.miniTest.paId : null;

  const { choNhan, paChoNhan } = caseDangGiu();   // N140: Case bàn giao đang chờ người nhận chọn — việc "Nhận Case" thay các bước của Case, như Công việc
  for (const { r, c } of cases) {
    const kn: string = r.label;
    const nhan = choNhan.get(c.id), dsLuot = c.attempts ?? [];
    /* Lượt đang gắn với Case (chưa đạt tiếp thì là MT sau, `sos_cases.attempt_id`), như Công việc và panel — ý 82 Đợt 61; Case tự tạo không có. */
    const luot = dsLuot.find((a: any) => (a.tenBai ?? nhanDot(a.attemptKind, a.attemptNo)) === c.luot?.dot) ?? dsLuot[0];
    const goc: GocViec = luot ? { contextLabel: luot.tenBai ?? nhanDotNgan(luot.attemptKind, luot.attemptNo), tuanThi: luot.week } : { ten: 'Case tự tạo' };
    if (nhan) {
      ds.push({ key: `nhan_case:${c.id}`, goc: {}, loai: 'nhan-case', ...kem('Nhận Case {kn}', { kn }), kyNang: r.category, caseId: c.id, paId: null, han: nhan.han, tone: 'info', nguoiId: nhan.nguoiMoi,
        nut: 'Nhận Case', mo: { loai: 'case', caseId: c.id } });
    }
    const v = nhan ? null : c.viecTiep as { chu: string; han: string | null } | null;
    /* OV-12c: Progress "Xác nhận Case" (một bước); Case MT chưa mô tả → "Mô tả Case" (MO-TA-CASE, N8). */
    const xn = !nhan && !!c.sos?.awaitingCause;   // N355 ③: Case đang theo PA bổ trợ sau Final vẫn còn việc Xác nhận Case
    if (xn || v?.chu === 'Mô tả Case') {
      ds.push({ key: `${xn ? 'cause' : 'ghi_nhan_xet'}:${c.id}`, goc, loai: 'nguyen-nhan', ...(xn ? kem('Xác nhận Case {kn}', { kn }) : kem('Mô tả Case {kn}', { kn })), kyNang: r.category, caseId: c.id, paId: null,
        han: xn ? c.sos.dueOn : v!.han, tone: 'info', nguoiId: c.ownerId ?? null, nut: xn ? 'Xác nhận Case' : v!.chu, mo: { loai: 'case', caseId: c.id, viec: 'xac-nhan' } });   // Ngăn Case mở đúng khối theo trạng thái
    }
    /* PR-S6F-b (Q5): Case chưa có PA → "Thêm PA" của người phụ trách Case; khoá `support:{caseId}` như Công việc (nhóm no_plan), hạn = hạn lập PA. */
    if (v?.chu === CHU_THEM_PA) {
      ds.push({ key: `support:${c.id}`, goc, loai: 'de-ra-pa', ...kem('Thêm PA {kn}', { kn }), kyNang: r.category, caseId: c.id, paId: null,
        han: v.han, tone: 'info', nguoiId: c.ownerId ?? null, nut: CHU_THEM_PA, mo: { loai: 'case', caseId: c.id, viec: 'them-pa' } });
    }
    if (v?.chu === 'Chờ Head duyệt · không theo dõi') {
      ds.push({ key: `cho-duyet:case:${c.id}`, loai: 'cho-duyet', ...kem('Case {kn} chờ Head duyệt · không theo dõi', { kn }), kyNang: r.category, caseId: c.id, paId: null,
        han: null, tone: 'wait', nguoiId: null, vaiChu: 'Head', nut: 'Mở Case', mo: { loai: 'case', caseId: c.id } });
    }
    for (const pl of c.plans) {
      if (paChoNhan.has(pl.id)) continue;
      /* P1 G2-02: Case chờ QL duyệt "không theo dõi" — việc ở Quản lý, không giao Xác nhận PA (cùng `viecTiepCuaCase` và `mywork.ts` `CO_THE_KHONG_THEO_DOI`). */
      if (pl.choXacNhan && c.sos?.hasCause && !c.sos?.choDuyetKhongTheoDoi) {
        const chon = !!v?.chu.startsWith('Chọn PA');   // N331: Case còn PA đang chạy
        ds.push({ key: `xnpa:${pl.id}`, goc: chon ? { ...goc, tieuDe: 'Chọn PA' } : goc, loai: 'xac-nhan-pa', ...kem(chon ? 'Chọn PA {pa} · {kn}' : 'Xác nhận PA {pa} · {kn}', { pa: pl.name, kn }), kyNang: r.category, caseId: c.id, paId: pl.id,
          han: c.sos?.dueOn ?? null, tone: 'info', nguoiId: c.ownerId ?? null, nut: chon ? 'Chọn PA' : 'Xác nhận PA', mo: { loai: 'case', caseId: c.id, paId: pl.id, viec: 'xac-nhan-pa' } });
      }
      /* N71: PA tự tạo trong hạn GV cũ — việc của Người dạy cũ, hạn thứ Ba tuần sau ngày chuyển (cùng Công việc 2b'); chủ Case mới chưa có việc này. */
      if (pl.gvCu) {
        ds.push({ key: `action:${pl.id}`, goc, loai: 'ghi-ket-qua', ...kem('Ghi kết quả PA · {kn}', { kn }), the: [{ chu: `PA ${pl.name}` }],
          kyNang: r.category, caseId: c.id, paId: pl.id, han: pl.gvCu.han, tone: 'info', nguoiId: pl.gvCu.nguoiId,
          nut: 'Ghi kết quả PA', mo: { loai: 'case', caseId: c.id, paId: pl.id, viec: 'ghi-ket-qua' } });
      } else if (chayDuoc(pl) && !(pl.lanCuoi && pl.id === choMini)) {
        const cuoi = !!pl.lanCuoi;
        ds.push({ key: `action:${pl.id}`, goc, loai: 'ghi-ket-qua',
          /* U02 dòng 3, 8: tên việc nói kỹ năng ("Ghi kết quả PA · Writing Task 2"), kỳ + PA thành thẻ phụ; nút cùng tên việc (không nút trần "Kết quả"). */
          ...(cuoi ? kem('Ghi kết quả cuối · {kn}', { kn }) : kem('Ghi kết quả PA · {kn}', { kn })),
          the: [...(cuoi ? [] : [kem('Kỳ {ky}', { ky: kyGhiKetQua(pl.actionDue, today, pl.ky) })]), { chu: `PA ${pl.name}` }],
          kyNang: r.category, caseId: c.id, paId: pl.id, han: pl.actionDue, tone: 'info', nguoiId: pl.nguoiId ?? null,
          nut: cuoi ? 'Ghi kết quả cuối' : 'Ghi kết quả PA', mo: { loai: 'case', caseId: c.id, paId: pl.id, viec: 'ghi-ket-qua' } });
      }
      if (pl.pendingApproval) {
        ds.push({ key: `cho-duyet:pa:${pl.id}`, loai: 'cho-duyet', ...kem('PA {pa} chờ Head duyệt', { pa: pl.name }), kyNang: r.category, caseId: c.id, paId: pl.id,
          han: pl.approvalDue ?? null, tone: 'wait', nguoiId: null, vaiChu: 'Head', nut: 'Mở Case', mo: { loai: 'case', caseId: c.id, paId: pl.id } });
      }
    }
  }

  /* P1-04 (B2-06): Phối hợp SOS của em — CÙNG hàm, khoá với Công việc. Lượt của lộ trình đã thi thật không vào (N46, trong câu). +1 câu.
     Rà #1788: người giữ lớp em đang học (GVCN hiệu lực · QL lớp — nhận thay khi lớp chưa có GVCN) đọc cả lớp; GVCN (đang / thôi trong 30 ngày) lớp KHÁC chỉ đọc
     việc mình giữ lúc hạn (N83). Vai khác 0 câu. Người giữ: `nguoiGiuPhoiHop` (CÙNG hàm Công việc) — `-2` = GVCN hiệu lực (lớp chưa có GVCN → người xem). */
  const { giuLop, phoiHop } = nguon;
  if (phoiHop) {
    /* YT-3 (N91 một mô hình): mỗi việc con của GVCN MỘT dòng, CÙNG khoá việc con của Công việc (`phoi_hop_viec:{id}`) → panel việc con khung chung. */
    const { dongPh, giaoPh, giu } = phoiHop();
    for (const l of dongPh) for (const e of l.em) {
      const u = giu(l, e, l.classId === n.lopId && giuLop ? -2 : null);
      if (u == null || (!giuLop && u !== p.userId)) continue;   // GVCN lớp khác: chỉ việc mình giữ lúc hạn
      for (const r of e.viec) {
        const v = dongViecGiao(r, today, u === -2 ? p.userId : u, true);
        ds.push({ key: v.key, goc: gocCua(v), loai: 'phoi-hop-sos', chu: l.ten, kyNang: null, caseId: null, paId: null, viecId: r.id,
          han: v.due, tone: 'info', nguoiId: u, nut: 'Mở', mo: { loai: 'tab', tab: 'y-thuc', sub: 'phoi-hop' } });
      }
    }
    for (const r of giaoPh) {
      const v = dongViecGiao(r, today, r.phu_trach_id, r.phu_trach_id === p.userId);
      ds.push({ key: v.key, goc: gocCua(v), loai: 'phoi-hop-sos', chu: v.tieuDe.split(' · ')[0], kyNang: null, caseId: null, paId: null, viecId: r.id,
        han: v.due, tone: 'info', nguoiId: r.phu_trach_id, nut: 'Mở', mo: { loai: 'tab', tab: 'y-thuc', sub: 'phoi-hop' } });
    }
    /* N206 Q3 (chủ SP 11/12): việc chính "SOS · {HV}" không còn dòng một mình khi người giữ hết việc con — như Công việc (chỉ ở Đang theo dõi). */
  }
  /* P1-04 (B2-07): Trao đổi với PH về vi phạm / tình hình / sau Meeting CX — CÙNG hàm Công việc (`viecBaoPhCuaToi`: người giữ TVV của em → GVCN / QL), khoá `bao-ph:{id}`.
     `tatCa`: QL thấy cả việc TVV giữ (dòng "người khác"). GV đang dạy lớp của HV: chỉ xem (N473). Người xem không giữ, không dạy → 0 câu; còn lại +1 câu. */
  const coGio = <T extends Parameters<typeof ganGio>[0]>(x: T) => { ganGio(x, today); return x; };   // N326
  for (const v of coGio(nguon.baoPh())) {
    const tvv = v.group === 'phoi_hop_tvv';
    ds.push({ key: v.key, goc: gocCua(v), loai: tvv ? 'phoi-hop-tvv' : 'bao-ph-yt', chu: tvv ? 'Trao đổi với PH · Meeting CX/GĐCN với HV' : v.phu ?? v.tieuDe, kyNang: null, caseId: null, paId: null,
      viecId: v.viecId ?? undefined, han: v.due, gio: v.gio, tone: 'info', nguoiId: v.ownerId, nut: v.actionLabel === TEN_GAN_TVV ? TEN_GAN_TVV : tvv ? 'Ghi KQ' : 'Ghi báo PH', tamDung: !!v.choGvSua,
      mo: { loai: 'tab', tab: 'y-thuc', ...(tvv ? { sub: 'phoi-hop' as const } : {}) } });
  }
  /* P1-04 (B2-07): Bổ sung hồ sơ thiếu — người giữ như Công việc (`chuViecTvv`: TVV của em, chưa có TVV → QL), khoá dòng tổng của người giữ (`bo-sung-ho-so:{người}`). */
  const chuBs = n.boSung?.thieu.length ? chuKhung(nhin, true, 'bo_sung_ho_so', sid, chuViecTvv(nhin, sid, n.boSung.tvv, true, cnEm)) : null;   // LPB-1 (rà #2280 P1-1)
  if (chuBs) {
    ds.push({ key: `bo-sung-ho-so:${chuBs.ownerId ?? 'ql'}:${n.lopId ?? 0}`, goc: { reason: n.boSung!.thieu.join(' · ') }, loai: 'bo-sung',   // d26: khoá dòng (người × lớp) như Công việc
      chu: 'Bổ sung hồ sơ', the: n.boSung!.thieu.map((chu) => ({ chu })), kyNang: null, caseId: null, paId: null,
      han: chuBs.han ?? null, tone: 'info', nguoiId: chuBs.ownerId, nut: 'Bổ sung hồ sơ', mo: { loai: 'duong', href: duongHoSoHocVien(sid) } });
  }
  /* Mini Test — người giữ việc (`emConMiniTest().gv` = `nguoiGiuMiniTest`, cùng `mywork.ts`), không có thì GVCN. */
  const mt = n.miniTest;
  /* N46: Case của nhóm bổ trợ thuộc lộ trình đã có KQ thi thật → không việc Ghi Mini Test (như Công việc). */
  /* N131: việc = lần ghi cuối Kết quả PA, từ ngày buổi cuối — cùng điều kiện `MINI_TEST_TOI_LUOT_SQL` (Công việc, bảng lớp). */
  if (mt && mt.tyLe === null && !mt.khongLam && mt.ngayDuKien <= today && !board.rows.some((r) => r.cases.some((c: any) => c.id === mt.caseId && c.sauThi))) {
    const gv = mt.gv ?? -1;
    ds.push({ key: `minitest:${mt.id}`, goc: { loaiPa: 'bo_tro_mien_phi' }, loai: 'mini-test', chu: 'Kết quả PA · bổ trợ miễn phí', kyNang: null, caseId: mt.caseId, paId: mt.paId,
      han: mt.han, tone: 'info', nguoiId: gv, nut: 'Kết quả PA',
      mo: mt.caseId ? { loai: 'case', caseId: mt.caseId, paId: mt.paId ?? undefined, viec: 'ghi-ket-qua' } : null });
  }
  /* Ý thức: bắt buộc xử lý, chưa có đề xuất chờ duyệt → GVCN (`mywork.ts` 5b). */
  const em = n.yThuc;
  /* N219 A3: người giữ việc Ý thức — CÙNG hàm Công việc (`nguoiGiuYThuc`: quá hạn / em rời lớp gốc trước hạn / Head làm thay); không khoá = GVCN hôm nay. */
  const giuYt = em && !em.tamDung && em.gvcnId && (em.soBatBuoc > 0 || em.soMoi > 0) ? nguoiGiuYThuc(new Map([[sid, em]]), today) : null;
  if (em && em.gvcnId && em.conViecXuLy) {
    const ke = nhanLoaiXuLy(em.keTiep.kind);
    /* N246: chỉ vi phạm chờ GVCN quyết → "Ghi nhận / Xử lý vi phạm" (động từ đầu như mọi việc đầu hồ sơ; nút cùng chữ); có bắt buộc → chữ cũ. Hạn = min(bắt buộc, chờ quyết). */
    const bb = em.soBatBuoc > 0;
    ds.push({ key: `yt_xu_ly:${sid}`, goc: { phu: `GV ghi ${bb ? em.soBatBuoc : em.soMoi} vi phạm`, actionLabel: bb ? 'Xác nhận xử lý' : 'Ghi nhận / Xử lý' }, loai: 'y-thuc', ...(bb ? kem('Xác nhận xử lý Ý thức · {ke}', { ke }) : kem('Ghi nhận / Xử lý vi phạm ({n})', { n: em.soMoi })),
      kyNang: null, caseId: null, paId: null,
      han: em.hanXl, tone: 'warn', nguoiId: giuYt?.get(`x:${sid}`) ?? em.gvcnId, nut: bb ? 'Xác nhận xử lý' : 'Ghi nhận / Xử lý', mo: { loai: 'tab', tab: 'y-thuc' } });
  }
  /* Bàn giao khi chuyển lớp — nút theo vai của NGƯỜI XEM (`daiHocVien`), hạn GVCN / GVBM của lệnh. */
  const dai = n.dai;
  if (dai?.nut.includes('ban-giao')) {
    ds.push({ key: `ban_giao:${dai.lopNguon.id}`, loai: 'ban-giao', ...(dai.lopDich?.code ? kem('Bàn giao sang {lop}', { lop: dai.lopDich.code }) : { chu: 'Bàn giao sang lớp mới' }), kyNang: null, caseId: null, paId: null,
      han: dai.banGiao?.hanGvcn ?? null, tone: 'info', nguoiId: p.userId, nut: 'Bàn giao',
      mo: { loai: 'duong', href: `/hoc-vien/lop/${dai.lopNguon.id}?viec=ban-giao&lenh=${dai.lenhId}` } });
  }
  if (dai?.nut.includes('ban-giao-mon') && dai.mon) {
    ds.push({ key: `ban_giao_mon:${dai.lopNguon.id}:${dai.mon.ma}`, loai: 'ban-giao-mon', ...kem('Bàn giao môn {mon}', { mon: dai.mon.ngan }), kyNang: null, caseId: null, paId: null,
      /* OV-11d (HV-13): hạn ĐÃ LƯU trên lệnh (`hanBanGiaoLenh` lúc ra lệnh) — cùng số với dải Sắp chuyển và Công việc; lệnh cũ không có thì luật cũ. */
      han: (conn.prepare('SELECT han_gvbm FROM lenh_chuyen_lop WHERE id = ?').get(dai.lenhId) as any)?.han_gvbm ?? hanBanGiao(dai.ngayRaLenh).gvbm,
      tone: 'info', nguoiId: p.userId, nut: `Bàn giao môn ${dai.mon.ngan}`,
      mo: { loai: 'duong', href: `/hoc-vien/lop/${dai.lopNguon.id}?viec=ban-giao&lenh=${dai.lenhId}&mon=${dai.mon.ma.split(',').map(encodeURIComponent).join(',')}` } });
  }

  /* GD-7a (XM-10): Nhập điểm + Trả lời tình hình của NGƯỜI XEM với em này — cùng hàm với Công việc (`viecNhapDiemCuaEm` = `listAttempts` + `gomBaiNhapDiem`,
     `viecHoiTinhHinhCuaToi`), cùng khoá → hai nơi không lệch; việc xong thì nguồn không còn trả. Chỉ đọc đúng em này (thêm ~2 câu). */
  for (const v of nguon.nhapDiem()) {
    const nhieu = (v.soBai ?? 0) > 1;
    ds.push({ key: v.key, goc: gocCua(v), loai: 'nhap-diem', chu: 'Nhập điểm',
      the: [...(v.kns ?? []).map((k) => ({ chu: tenMon(n.chuongTrinh, k) })), ...(v.contextLabel ? [{ chu: v.contextLabel }] : []),
        ...(nhieu ? [kem('{n} bài', { n: v.soBai! })] : [])],
      kyNang: v.kn ?? null, caseId: null, paId: null, han: v.due, tone: 'info', quaHan: v.urgency === 'overdue', nguoiId: v.ownerId, nut: 'Nhập điểm',
      mo: v.classId && v.luot ? { loai: 'nhap-diem', classId: v.classId, luot: v.luot, kns: v.kns ?? [], tuanThi: v.tuanThi ?? null, periodId: v.periodId ?? null, kind: v.kind ?? null, soBai: v.soBai ?? null } : { loai: 'duong', href: v.href } });
  }
  for (const v of nguon.tinhHinh()) {
    const hoi = String(v.due ? addDays(v.due, -2) : '');   // hạn = ngày hỏi + 2 (`hanHoiTinhHinh`)
    ds.push({ key: v.key, goc: gocCua(v), loai: 'tinh-hinh', chu: 'Trả lời tình hình', the: [{ chu: 'TVV hỏi' }, ...(hoi ? [{ chu: ngayNgan(hoi) }] : [])],
      kyNang: null, caseId: null, paId: null, han: v.due ?? null, tone: 'info', nguoiId: v.ownerId, nut: 'Trả lời',
      mo: v.viecId ? { loai: 'tinh-hinh', viecId: v.viecId, cauHoi: String(v.reason ?? '') } : { loai: 'duong', href: v.href } });
  }

  /* GV-1 (N58): việc người khác giao cho NGƯỜI XEM với em này (+ phần Meeting của người xem) — cùng hàm Công việc (`viecGiaoChoToi`, một câu), cùng khoá. */
  const LOAI_GIAO_HV: Record<string, ViecHocVien['loai']> = { bao_ph_yt: 'bao-ph-yt', phoi_hop_tvv: 'phoi-hop-tvv', phoi_hop: 'bao-ph', phoi_hop_sos: 'phoi-hop-sos',
    yt_hoi_tinh_hinh: 'tinh-hinh', meeting_xep_lich: 'phoi-hop-sos', meeting_ket_qua: 'phoi-hop-sos', yt_tra_lai: 'y-thuc', mgmt: 'van-hanh' };   // TL-1: Vi phạm bị trả lại — tab Ý thức
  const coKhoa = new Set(ds.map((x) => x.key));
  const giaoToi = new Set<string>();   // P1-06: việc giao cho người xem / Kết quả meeting của CX — như `/my-work` (`mywork.ts` GV-1)
  for (const v of coGio(nguon.giao())) {   // B2-06: + việc Vận hành có em này (cùng câu)
    if (v.mine) giaoToi.add(v.key);   // khớp `mywork.ts` GV-1 (`if (it.mine)`)
    const hien = ds.find((x) => x.key === v.key);
    if (hien) { if (v.mine) hien.nguoiId = p.userId; continue; }
    if (coKhoa.has(v.key)) continue;
    ds.push({ key: v.key, goc: gocCua(v), loai: LOAI_GIAO_HV[v.group] ?? 'phoi-hop-sos', chu: v.group === 'mgmt' ? v.tieuDe : v.phu ?? v.tieuDe.split(' · ')[0], kyNang: null, caseId: null, paId: null, viecId: v.viecId ?? undefined, xuLyId: v.xuLyId ?? undefined, phoiHopId: v.phoiHopId ?? undefined,
      han: v.due, gio: v.gio, tone: 'info', nguoiId: v.mine ? p.userId : v.ownerId, nut: v.actionLabel, tamDung: !!v.choGvSua,   // TL-1 (rà #1927 lần 2): Trao đổi với PH đã giao, đang chờ GV sửa
      mo: v.group === 'mgmt' ? { loai: 'duong', href: v.href }
        : v.group === 'yt_hoi_tinh_hinh' && v.viecId ? { loai: 'tinh-hinh', viecId: v.viecId, cauHoi: String(v.reason ?? '') }
        : { loai: 'tab', tab: 'y-thuc', ...(v.group === 'bao_ph_yt' || v.group === 'yt_tra_lai' || v.xuLyId ? {} : { sub: 'phoi-hop' as const }) } });
  }

  /* Tên + vai người làm — MỘT câu: người có việc + GVCN lớp đang học (Trao đổi với PH / Mini Test không người dạy dùng `-1` = GVCN). */
  const ids = [...new Set(ds.map((x) => x.nguoiId).filter((x): x is number => !!x && x > 0))];
  const nguoi = new Map<number, { ten: string; gvcn: boolean; mon: string[] }>();
  let gvcnId: number | null = null;
  for (const u of conn.prepare(
    `SELECT u.id, u.full_name, ta.is_core, ta.skill FROM users u
       LEFT JOIN teacher_assignments ta ON ta.user_id = u.id AND ta.class_id = ? AND ta.status = 'active'
        AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)   -- rà #1788: phân công còn hiệu lực (GVCN như Công việc)
      WHERE u.id IN (${ids.map(() => '?').join(',') || 'NULL'}) OR (ta.is_core = 1)
      ORDER BY u.id, ta.is_core DESC, ta.id`,
  ).all(n.lopId ?? -1, today, today, ...ids) as any[]) {
    const x = nguoi.get(u.id) ?? { ten: u.full_name as string, gvcn: false, mon: [] as string[] };
    if (u.is_core) { x.gvcn = true; gvcnId ??= u.id; }
    if (u.skill) x.mon.push(u.skill);
    nguoi.set(u.id, x);
  }
  /* Vai theo lớp em đang học: GVCN · GVBM {môn của việc} (GV dạy hai môn thì lấy đúng môn của việc) · người ngoài lớp → không vai. */
  const vaiCua = (id: number, kn: string | null) => {
    const x = nguoi.get(id);
    if (!x) return null;
    if (x.gvcn) return 'GVCN';
    const mon = kn && x.mon.includes(kn) ? kn : x.mon[0];
    return mon ? `GVBM ${tenMon(n.chuongTrinh, mon)}` : null;
  };

  /* 41c: tầng của việc người khác — theo loại việc; việc người ngoài lớp giữ (việc tay, bài chấm chưa phân công) theo vai của họ. */
  const tangCua = (x: Pick<Nhap, 'key' | 'loai'>, id: number | null): ViecHocVien['tang'] => {
    if (x.key.startsWith('meeting_xep_lich')) return 'xep-lich';
    if (x.key.startsWith('meeting_ket_qua')) return 'gdcn';
    if (LOAI_TVV.has(x.loai)) return 'tvv';
    if (x.loai === 'cho-duyet') return 'head';
    if (!id || vaiCua(id, null)) return 'gv';
    return nguoiQuanLy().has(id) ? 'head' : nguoiO('consultant', cnEm).includes(id) ? 'tvv' : 'gv';
  };
  /* Đợt 79b: tên tầng là theo loại việc, người giữ có thể mang vai khác (BPXL, Admin, CX…) → dòng ghi vai thật; GV bộ môn đúng là GV của lớp thì giữ tên tầng. */
  const UU_TIEN: Partial<Record<ViecHocVien['tang'], string[]>> = { tvv: ['consultant', 'lead_consultant'], head: ['manager'], gdcn: ['branch_director', 'cx'], 'xep-lich': ['scheduler'] };
  const vaiTang = (tang: ViecHocVien['tang'], id: number): string | undefined => {
    const lopVai = vaiCua(id, null);
    if (tang === 'gv') return lopVai ? undefined : vaiThat(id, cnEm);
    return (UU_TIEN[tang] && vaiThat(id, cnEm, UU_TIEN[tang])) || lopVai?.split(' ')[0] || vaiThat(id, cnEm);
  };
  const ra: ViecHocVien[] = ds.map(({ nguoiId, vaiChu, cuaBanTheoVai, quaHan: qh, tamDung, ...x }) => {
    const g = x.gio || !x.han ? null : giaoCuaDong(x), gio = x.gio ?? (g && gioHan(g[0], g[1], x.han));
    const quaHan = qh || (!!gio && !tamDung && daQuaHan(x.han, gio, today, luc));
    const id = nguoiId === -1 ? gvcnId : nguoiId === -2 ? gvcnId ?? p.userId : nguoiId;
    const quaHanNgay = quaHanBaoPh(x.han, today, tamDung) ? diffDays(today, x.han!) : null;
    const cuaBan = cuaBanTheoVai ?? (x.loai !== 'cho-duyet' && !!id && id === p.userId);
    const kn = x.goc && !x.goc.kyNang ? kyHieuCham(n.chuongTrinh, ...(x.goc.kns ?? (x.kyNang ? [x.kyNang] : []))) : [];   // Đợt 83: ô kỹ năng theo chương trình như trang Công việc (FOU: G+V, P)
    const tang = cuaBan ? 'ban' : tangCua(x, id ?? null), vt = !cuaBan && id ? vaiTang(tang, id) : undefined;
    return {
      ...x, ...(kn.length ? { goc: { ...x.goc, kyNang: kn } } : {}), ...(gio ? { gio } : {}), ...(vt ? { vaiTang: vt } : {}), quaHanNgay, gap: tamDung ? 'chua' : gapCua(x.han, today, quaHan), tone: quaHanNgay !== null || quaHan ? 'danger' : x.tone,
      nguoi: id ? { id, ten: nguoi.get(id)?.ten ?? O_TRONG, vai: vaiCua(id, x.kyNang) } : { id: null, ten: vaiChu ?? 'Chưa có người phụ trách', vai: null },
      cuaBan, tang,
    };
  });
  /* Quá hạn → hạn sớm (cùng ngày thì giờ sớm trước) → không hạn (T72). */
  ra.sort((a, b) => soHanGio(a.han, a.gio, b.han, b.gio));
  /* 41c: việc của người khác lọc ở đây, trước khi trả — GV bộ môn, TVV, BPXL không nhận dòng nào; Admin giữ như cũ (phiếu 41c câu ⑤). */
  const doi = muc === 'doi' ? new Set(nguoiPhamViViec(p, 'gv') ?? []) : null, admin = muc === 'toi' && phamViXemViec(p) === 'cham-diem';
  const duocThay = (x: ViecHocVien) => muc === 'het' || admin || (muc === 'cx' ? !LOAI_CASE.has(x.loai) && x.loai !== 'van-hanh' : !!doi && x.nguoi.id !== null && doi.has(x.nguoi.id));
  const kq = { cuaBan: [...bt, ...ra.filter((x) => x.cuaBan)], nguoiKhac: ra.filter((x) => !x.cuaBan && duocThay(x)) };
  if (!coVaiCx(p)) return kq;
  /* N52: CX không là chủ việc — "của bạn" chỉ khi vai KHÁC của tài khoản giữ việc; còn lại sang "người khác" (CX làm thay được, không hạn của CX). */
  const chu = boVaiCx(p);
  const that = new Set(chu.grants.length ? viecCuaHocVien(chu, sid, board, n).cuaBan.map((x) => x.key) : []);
  for (const k of giaoToi) that.add(k);
  /* VAI-0 (N76b): Lead TVV giữ việc TVV của em chưa có TVV (người giữ tính ở `chuViecTvv` / `viecBaoPhCuaToi`) — vẫn "của bạn". */
  if (laLeadTvv(p)) for (const x of kq.cuaBan) if (LOAI_TVV.has(x.loai)) that.add(x.key);
  const lamThay = kq.cuaBan.filter((x) => !that.has(x.key) && duocThay(x))
    .map((x) => ({ ...x, cuaBan: false, tang: tangCua(x, null), nguoi: x.nguoi.id === p.userId ? { id: null, ten: 'Chưa có người phụ trách', vai: null } : x.nguoi }));
  return { cuaBan: kq.cuaBan.filter((x) => that.has(x.key)), nguoiKhac: [...lamThay, ...kq.nguoiKhac] };
}
