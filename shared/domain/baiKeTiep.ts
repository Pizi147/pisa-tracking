/**
 * R1-LUU-TIEP (chủ SP 26/10, thiết kế deploy-ux mục 4.1 luật 5): "Lưu · bài tiếp ›" sang bài CÒN THIẾU kế tiếp của người xem.
 * Một định nghĩa "còn thiếu" cho mọi lưới FT; thứ tự hàng là ẢNH CHỤP lúc mở hộp đầu tiên (lọc / tải lại không làm lệch bài kế).
 */
import { awaitingScore, type SkillProgress } from './fasttrack.ts';

export type ODiemConThieu = { required: boolean; canEdit: boolean; band: number | null; noShow?: unknown; progress: string };

/**
 * Ô FT người xem còn phải nhập: bắt buộc (môn đăng ký), sửa được, chưa band, không "-", đã tới tuần thi, không huỷ / vắng / chờ duyệt dời.
 * MT lịch sử (`lich_su`, nhập bù) cũng là còn thiếu để nhập — không phải nợ (`awaitingScore` không tính), nhưng "bài tiếp" vẫn phải sang.
 */
export const conThieuFt = (c: ODiemConThieu) =>
  c.required && c.canEdit && c.band === null && !c.noShow && (awaitingScore(c.progress as SkillProgress) || c.progress === 'lich_su');

/**
 * Ô FT CÒN TRỐNG CỦA TUẦN ĐANG XEM (bộ lọc "Còn trống" ở Lịch Test, chủ SP 26/11): bắt buộc, chưa band, chưa "-", chưa huỷ / vắng, và thi ĐÚNG tuần `tuan`
 * (ô thi tuần khác không tính). Không xét `canEdit` — lọc để biết còn trống phần nào, cùng nghĩa số `conBai` của hàng lớp (máy chủ `canCham.ts`).
 */
export const oTrongTuanFt = (c: Omit<ODiemConThieu, 'canEdit'> & { weekStart?: string | null }, tuan: string | null | undefined) =>
  !!tuan && c.weekStart === tuan && c.required && c.band === null && !c.noShow && c.progress !== 'cancelled' && c.progress !== 'absent';

/** Như trên cho LỚP THƯỜNG (N410): môn vắng đã dời tới tuần này vẫn là ô trống; "-" còn nằm ở chính tuần thi thì không. */
export const oTrongTuanThuong = (s: { weekStart: string | null; progress: string; noShow: boolean; movedFromStart: string | null; khongDuThi?: boolean },
  diem: number | null, tuan: string | null | undefined) =>
  !!tuan && s.weekStart === tuan && diem === null && !s.khongDuThi && !(s.noShow && s.movedFromStart === s.weekStart)
  && s.progress !== 'cancelled' && s.progress !== 'absent';

/** `khoa` = attemptId (lưới) hoặc id dòng (Speaking chéo). */
export type ViTriO = { khoa: number; kyNang: string };

/**
 * Ô còn thiếu kế tiếp (N145, chủ SP 06/12 — SỬA thứ tự cũ theo cột): kỹ năng kế của CÙNG khoá (cùng HV · cùng lượt) trong `kyNangToi` (thứ tự cột:
 * sau ô hiện tại, rồi kỹ năng đứng trước) → hết thì khoá kế trong `thuTu`, từ kỹ năng đầu. KHÔNG quay vòng lên khoá phía trước (hết → null, nơi gọi báo hết).
 * Kỹ năng người xem không được chấm không có trong `kyNangToi` → không mở (W2 trái quyền). Lượt khác của cùng HV là khoá khác → chỉ tới khi tới hàng đó.
 * `conThieu` kiểm trên dữ liệu MỚI NHẤT (khoá không còn → false). Không bao giờ trả lại chính `hienTai`.
 */
export function baiKeTiep(thuTu: readonly number[], conThieu: (v: ViTriO) => boolean, hienTai: ViTriO, kyNangToi: readonly string[]): ViTriO | null {
  const kn = kyNangToi.includes(hienTai.kyNang) ? kyNangToi : [hienTai.kyNang, ...kyNangToi];
  const j = kn.indexOf(hienTai.kyNang);
  for (const kyNang of [...kn.slice(j + 1), ...kn.slice(0, j)]) if (conThieu({ khoa: hienTai.khoa, kyNang })) return { khoa: hienTai.khoa, kyNang };
  for (const khoa of thuTu.slice(thuTu.indexOf(hienTai.khoa) + 1)) {
    if (khoa === hienTai.khoa) continue;
    for (const kyNang of kn) if (conThieu({ khoa, kyNang })) return { khoa, kyNang };
  }
  return null;
}

/**
 * NT-SUA (P1-2, nghiệm thu V6): MỘT cách đếm bài của việc Nhập điểm cho dòng việc ("W1 JUL · n bài" = ô còn thiếu của các em trên dòng) và đầu panel
 * ("còn n / m bài"). Gốc lệch: đầu panel đếm ô của CẢ LỚP (kể cả em ngoài dòng việc và em ngừng học) còn lưới chỉ vẽ em của việc (`emCuaViec`) → "còn 6 / 6"
 * trong khi dòng việc ghi 4. Nay cùng bộ lọc với lưới: em của việc · không ngừng học · ô bắt buộc sửa được · đúng tuần · đúng cột; `con` dùng `conThieuFt`.
 */
export type HangDemBai = {
  studentId: number; attemptNo: number; ngungHoc?: unknown;
  cells: readonly (ODiemConThieu & { skill: string; weekStart?: string | null })[];
};
export function demBaiViec(rows: readonly HangDemBai[], o: { em: readonly number[] | null; tuan?: string | null; cot: (skill: string) => boolean }): { con: number; tong: number; mt: number[] } {
  const ds = rows.filter((r) => !r.ngungHoc && (!o.em || o.em.includes(r.studentId)))
    .flatMap((r) => r.cells.filter((c) => c.required && c.canEdit && (o.tuan == null || c.weekStart === o.tuan) && o.cot(c.skill)).map((c) => ({ c, mt: r.attemptNo })));
  return { con: ds.filter((x) => conThieuFt(x.c)).length, tong: ds.length, mt: [...new Set(ds.map((x) => x.mt))] };
}

/**
 * GOPY-CON-BAI (chủ SP 03/12: "chấm xong 1 lượt, chưa chấm hết, web đã cho hoàn thành, tô xanh và ẩn cv"): việc chấm làm DẦN — lưu một ô KHÔNG phải
 * xong việc. Panel báo danh sách "đã làm" (ẩn dòng / "✓ Đã lưu" / Vừa xong) chỉ khi đã có lần lưu VÀ số bài còn của việc về 0; còn bài thì dòng giữ nguyên,
 * số "còn n / m" ở chân panel đổi tại chỗ, danh sách tải lại khi đóng panel (T8). Chưa biết số còn (`null`) → không báo.
 */
export const xongViecCham = (daLuu: boolean, con: number | null | undefined): boolean => daLuu && con === 0;
