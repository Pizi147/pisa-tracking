/**
 * SV-YT-TVV (luật 1–2, chủ SP 21–22/10): mỗi lần LƯU xử lý vi phạm sinh việc "Trao đổi với PH · {bậc} · {em}" cho TVV của em (không có → QL chi nhánh).
 * Hạn = 23:59 giờ VN ngày (lưu + 4) — ngày lưu là ngày 1, quá hạn từ 00:00 ngày (lưu + 5). Lưu ngày, so ngày: quá hạn khi hôm nay > hạn.
 */
import { cacBanHan, hanTai } from './hanMacDinh.ts';
import { addDaysIso, laViecTvvBaoPh, theoHanDot35 } from './sos.ts';
import { hanChuNhat, ngayTheoGioVN } from './display.ts';
import { daQuaHan } from './hienThiNgay.ts';
import { mondayOfDate } from './week.ts';
import { bacNgan } from './yThuc.ts';


/** Hạn từ lúc lưu (ngày `YYYY-MM-DD` hoặc ISO có giờ — đổi về ngày giờ VN trước, 23:30 VN không lệch sang ngày UTC). */
/** QTV2-HAN: số ngày cộng thêm = hạn (tính cả ngày lưu) − 1, theo bản tại `moc` (gốc 5 − 1 = 4). */
/** N325: vi phạm và nhắc nhở theo hạn riêng, năm loại còn lại theo `bao_ph_khac`. */
export const khoaHanBaoPh = (loai: LoaiBaoPh) => (loai === 'vi_pham' || loai === 'nhac_nho' ? 'bao_ph_vi_pham' as const : 'bao_ph_khac' as const);
export const ngayCongBaoPh = (loai: LoaiBaoPh, moc?: string | null) => hanTai(khoaHanBaoPh(loai), moc).ngay - 1;
/** Cửa sổ SQL "quay lại": N lớn nhất qua mọi bản (giảm hạn không làm sót việc cũ); `hanBaoPhHieuLuc` lọc lại đúng bản. */
export const ngayCongBaoPhLonNhat = () => Math.max(...cacBanHan().flatMap((b) => [b.v.bao_ph_vi_pham.ngay, b.v.bao_ph_khac.ngay])) - 1;
/**
 * TUYEN-2 (mockup v27 T11c, N72 ⑤ — rà PTA #2273 P2-1): MỘT nguồn cho dòng Trao đổi với PH theo nguồn × đợt ở MỌI đường (/my-work theo luật · việc được giao · Tất cả):
 * nhãn nguồn + lớp của dòng (N223: bỏ khoá gộp lớp × nguồn — mỗi em một việc). Việc không theo nguồn (vi phạm, tình hình, Meeting) → null.
 * N193 (chủ SP 10/12): Chuyển lớp gộp theo LỚP MỚI × tuần vào (em từ nhiều lớp cũ cùng sang một lớp = một dòng); lệnh thiếu lớp mới → lớp hiện tại.
 * Nguồn TVV (Phối hợp SOS · Kết quả Progress / Final) trước Chuyển lớp (dòng gộp Final + Chuyển lớp mang nguồn Final).
 */
/**
 * N126 ⑰ (chủ SP 02/12): việc trao đổi với phụ huynh MỘT tên "Trao đổi với PH" (bỏ "Trao đổi với / gia đình"); mỗi việc có rõ "trao đổi về gì" — MỘT nhãn
 * nguồn cho dòng Công việc, đầu panel, Vừa xong: Phối hợp SOS · MT2 · Vi phạm · RP 1.1 · Meeting CX/GĐCN · Tình hình học tập · Kết quả Progress · Chuyển lớp.
 */
export function veGiBaoPh(r: { phKind?: string | null; phLuot?: number | null; nhan: string; meeting?: boolean; viPham?: boolean }): string {
  if (r.phKind === 'talk_family') return `Phối hợp SOS${r.phLuot ? ` · MT${r.phLuot}` : ''}`;
  if (r.meeting) return '';   // PR-C (N293): việc của TVV sau buổi họp gọi đúng "Trao đổi với PH"
  if (r.viPham) return `Vi phạm · ${bacNgan(r.nhan)}`;   // N346: việc cũ lưu "Report 1" → tên mới, gộp cùng bậc với việc mới
  return r.nhan;   // Kết quả Progress / Final · Chuyển lớp · Tình hình học tập (nhãn máy ghi lúc sinh việc)
}
/** "Trao đổi với PH · {về gì} · {HV}" — bỏ phần rỗng. */
export const tenBaoPh = (ve: string, hv?: string | null): string => ['Trao đổi với PH', ve, hv].filter(Boolean).join(' · ');
/**
 * N280 ② (chủ SP 19/12), N301: bảy loại Trao đổi với PH — chỉ gộp việc cùng HV + cùng người giữ + CÙNG LOẠI. Thứ tự nhánh như `viecBaoPhCuaToi`
 * (dòng gộp Final + Chuyển lớp mang nguồn Final = 'test'). `LOAI_BP_SQL` là bản SQL của cùng hàm (phép kiểm so hai bản trên bản chép).
 */
export type LoaiBaoPh = 'vi_pham' | 'nhac_nho' | 'tinh_hinh' | 'sos' | 'meeting' | 'test' | 'chuyen_lop';
export const loaiBaoPh = (r: { phoiHopId?: number | null; phKind?: string | null; lenhChuyenId?: number | null; tinhHinhId?: number | null; nhacNhoId?: number | null }): LoaiBaoPh =>
  r.phoiHopId != null ? (r.phKind === 'talk_family' ? 'sos' : r.phKind === 'bao_ph_tvv' ? 'test' : 'meeting')
    : r.lenhChuyenId != null ? 'chuyen_lop' : r.tinhHinhId != null ? 'tinh_hinh' : r.nhacNhoId != null ? 'nhac_nho' : 'vi_pham';
/** `v` = bí danh `viec_bao_ph`; kind của Phối hợp nguồn đọc theo `v.phoi_hop_id` (một câu con, chỉ hàng có Phối hợp). */
export const LOAI_BP_SQL = (v: string) => `(CASE WHEN ${v}.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = ${v}.phoi_hop_id), 'meeting') WHEN ${v}.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN ${v}.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN ${v}.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END)`;
export function nguonBaoPh(r: { phKind?: string | null; phLuot?: number | null; nhan: string; lenh?: boolean; lopMoi?: { id: number; code: string } | null; tuan?: string | null }):
  { nguon: string; lop: { id: number; code: string } | null } | null {
  if (r.phKind && laViecTvvBaoPh(r.phKind)) {
    const nguon = veGiBaoPh(r);
    return { nguon, lop: null };
  }
  if (r.lenh) return { nguon: r.nhan, lop: r.lopMoi ?? null };

  return null;
}
/** N479: năm loại ngoài vi phạm / nhắc nhở = Chủ nhật, tối thiểu 4 ngày. Hạn GHI lúc sinh (`viec_bao_ph.han`) nên việc đang mở không đổi. */
export const hanBaoPh = (luu: string, loai: LoaiBaoPh): string => { const d = ngayTheoGioVN(luu) ?? luu.slice(0, 10); return khoaHanBaoPh(loai) === 'bao_ph_khac' ? hanChuNhat(d, 4) : addDaysIso(d, ngayCongBaoPh(loai, d)); };
/**
 * N333 (chủ SP 22/12): hạn các việc chuyển lớp / đổi GV "Từ tuần …" = Chủ nhật TRƯỚC tuần vào. Vào T2 11/01 → CN 10/01.
 * N479: tối thiểu 3 ngày từ `homNay`, kể cả khi rơi sau ngày vào lớp; Head duyệt truyền `toiThieu` = 0. `schedule.ts` (`doiViecTheoMoc`) có bản SQL của công thức này.
 */
export const hanTruocTuanVao = (tuanVao: string, homNay: string, toiThieu = 3): string => {
  const cn = addDaysIso(mondayOfDate(tuanVao.slice(0, 10)), -1), som = addDaysIso(homNay, toiThieu);
  return cn > som ? cn : som;
};
/**
 * TL-1 (rà #1927 (3)): MỘT luật quá hạn cho việc Trao đổi với PH ở mọi nơi đọc (Công việc, panel, tab lớp, hồ sơ HV, Đang theo dõi): đang "Chờ GV sửa" (`viec_bao_ph.tra_lai_id`
 * / `WorkItem.choGvSua`) → hạn tạm dừng, không quá hạn. `han` = hạn hiệu lực (`hanBaoPhHieuLuc`).
 */
export const quaHanBaoPh = (han: string | null | undefined, homNay: string, choGvSua?: unknown, gio?: string | null, gioNay = '00:00'): boolean => !choGvSua && daQuaHan(han, gio, homNay, gioNay);   // N326: + giờ
/** TL-1 (N61): hạn GV xử lý vi phạm bị trả lại — `tra_lai_vi_pham` (gốc 3) ngày tính cả ngày trả, theo bản tại ngày trả. */
export const hanTraLai = (ngay: string): string => addDaysIso(ngay, hanTai('tra_lai_vi_pham', ngay).ngay - 1);
/** Tuyến quá hạn (spec 02/12 4.1): GV im lặng quá 2 ngày SAU hạn hiệu lực của việc trả lại → máy tự rút / tự thu hồi (gốc: ngày 5 tính cả ngày trả). */
export const NGAY_SAU_HAN_TU_RUT = 2;
/** Hoãn hạn một kiểu (spec 4.1): việc con chốt → hạn việc chính = muộn hơn (hạn cũ, `hanTheoNgay(ngày chốt, 3)`). */
export const NGAY_HOAN_VIEC_CON = 3;
/** Khoá `demo_config` migrate tuyến quá hạn (PR-A): trả lại đang mở đã quá mốc tự rút lúc lên bản → hạn mới từ ngày lên bản (một lần). */
export const KHOA_TRA_LAI_MOC = 'pr_tra_lai_moc_da_chay';

/**
 * QTV2 (PTA): số ngày cộng của BẢN LÚC SINH việc (không phải bản tại ngày hạn). `han` = ngày sinh + N(bản tại ngày sinh) → thử từng N của các bản:
 * N đúng khi bản tại (han − N) cho đúng N. Không cột thêm (ngày sinh suy từ hạn gốc). Không N nào khớp (dữ liệu trước phiên bản) → bản tại ngày hạn như cũ.
 * Nhiều N cùng khớp (đổi hạn hai lần sát nhau) → N lớn nhất (ngày sinh sớm nhất — Tạm dừng không bị bỏ sót).
 */
function ngayCongLucSinh(han: string, loai: LoaiBaoPh): number {
  const khop = [...new Set(cacBanHan().map((b) => b.v[khoaHanBaoPh(loai)].ngay - 1))].filter((n) => ngayCongBaoPh(loai, addDaysIso(han, -n)) === n);
  return khop.length ? Math.max(...khop) : ngayCongBaoPh(loai, han);
}

/**
 * HAN-BAO-PH (chủ SP 03/11, 17.1–17.3): `hanChon` (cột `han_chon`, NULL = mặc định) thắng mọi tính toán; mọi nơi (Công việc, hồ sơ, tab lớp, chuông,
 * Tổng quan TVV "đúng hạn") gọi hàm này với cùng ba tham số.
 * K7 (v4b L2): em Tạm dừng thì việc ẩn, không quá hạn; Quay lại học → hạn mới = ngày quay lại + 4 (không sớm hơn hạn gốc).
 * `khoang` = khoảng Tạm dừng của em (`khoangTamDung`); chỉ khoảng đã kết thúc, bắt đầu không sau hạn gốc, kết thúc từ ngày lưu (= hạn gốc − 4).
 * N479: loại ngoài vi phạm / nhắc nhở sinh từ mốc Đợt 35c (`taoLuc` = `viec_bao_ph.tao_luc`, hạn Chủ nhật nên không suy ngược được ngày sinh) → muộn hơn giữa
 * hạn đang có và Chủ nhật tối thiểu 4 ngày từ ngày quay lại. Câu đọc thiếu cột → báo lỗi, không lặng lẽ tính luật cũ.
 */
export function hanBaoPhHieuLuc(han: string, loai: LoaiBaoPh, khoang: readonly { tu: string; den: string | null }[] = [], hanChon?: string | null, taoLuc?: string | null): string {
  if (hanChon) return hanChon;   // HAN-BAO-PH (chủ SP 03/11): hạn người dùng chọn dùng ĐÚNG ngày đó — không trượt theo Tạm dừng
  const theoChuNhat = khoaHanBaoPh(loai) === 'bao_ph_khac';
  if (theoChuNhat && taoLuc === undefined) throw new Error(`hanBaoPhHieuLuc: việc loại ${loai} thiếu tao_luc`);
  if (!khoang.some((k) => k.den)) return han;   // HV không dừng: khỏi hỏi mốc, bảng Hạn (mỗi thứ một câu ở kết nối mới)
  if (theoChuNhat) {
    const tao = ngayTheoGioVN(taoLuc);
    if (tao && theoHanDot35(tao)) return khoang.reduce((h, k) => (k.den && k.tu <= h && k.den >= tao ? [h, hanChuNhat(k.den, 4)].sort()[1] : h), han);
  }
  const n = ngayCongLucSinh(han, loai);
  const taoNgay = addDaysIso(han, -n);
  let h = han;
  for (const k of khoang) if (k.den && k.tu <= h && k.den >= taoNgay) h = [h, addDaysIso(k.den, n)].sort()[1];
  return h;
}

/** N295 ⑨: nội dung đang tích của việc Trao đổi với PH — người dùng đã chọn (`chon`) thì theo họ, còn lại: nội dung "mới" không tích sẵn. N298 ②: nội dung đang chờ GVCN sửa không tích. */
export const tichNoiDung = (nds: readonly { id: number; moi: boolean; traLai?: readonly unknown[] }[], chon: ReadonlyMap<number, boolean>): number[] => nds.filter((x) => !x.traLai?.length && (chon.get(x.id) ?? !x.moi)).map((x) => x.id);

export const KET_QUA_BAO_PH = ['da_bao', 'chua_lien_he'] as const;
export type KetQuaBaoPh = (typeof KET_QUA_BAO_PH)[number];

/**
 * PR-85 khung ⑤ (N292, unslop 20/12 đã duyệt): ô Mô tả của MỘT HV trong panel nhóm Chuyển lớp lặp nguyên văn đầu panel — dòng phụ "Chuyển lớp · A → B",
 * dòng HV ghi tên — thì bỏ tên ở đầu ô, câu đầu "**HV** chuyển **A → B**." và dòng "Lớp mới". Chỉ khi đầu panel ghi đúng một lớp cũ VÀ một lớp mới, và
 * trùng lớp của HV. Câu đầu có "đạt Final" mà không có dòng "Thực trạng" → giữ (thông tin riêng). SOS / Test (đạt / chưa đạt, lượt) → luôn giữ.
 */
export function moTaLapDauPanel(moTa: { cauDau: string; dong: { nhan: string }[] }, em: { lopCu?: string | null; lopMoi?: string | null },
  dau: { lopCu: string | null; lopMoi: string | null } | null): boolean {
  if (!dau?.lopCu || !dau.lopMoi || em.lopCu !== dau.lopCu || em.lopMoi !== dau.lopMoi) return false;
  if (!moTa.cauDau.includes(`chuyển **${dau.lopCu} → ${dau.lopMoi}**.`)) return false;
  return !moTa.cauDau.includes('đạt Final') || moTa.dong.some((d) => d.nhan === 'Thực trạng');
}
