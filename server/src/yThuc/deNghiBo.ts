/**
 * N170 (chủ SP 08/12 tối, PTA chốt) — "Đề nghị bỏ" việc Phối hợp SOS HỆ THỐNG sinh: thẻ Chờ duyệt `bo_phoi_hop` (mẫu "Đề nghị đổi hạn" N119 — `deNghiHan.ts`).
 * Tệp riêng (không trong `phoiHop.ts`) để `phoiHop` không nhập `duyet/yeuCau` — vòng nhập đó làm `metrics.ts` chạy trước khi `phoiHop` khởi tạo xong.
 */
import { COORDINATION_REMOVE_REASON_LABEL, LY_DO_HET_HAN_BO, type CoordinationRemoveReason } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { db, tx } from '../db.ts';
import { badRequest, conflict } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { chotYeuCau, taoYeuCau } from '../duyet/yeuCau.ts';
import { DOI_TUONG_BO, boThang, ghiBo, kiemBo, kiemLyDoBo, loadAction, tieuDeViec, viewOf, type CoordinationAction } from './phoiHop.ts';

/**
 * `POST /phoi-hop-sos/:id/de-nghi-bo` { reasonCode, reasonText } — GVCN (hoặc người được giao) đề nghị bỏ một việc HỆ THỐNG sinh. Thẻ Chờ duyệt cho Head chi nhánh em
 * + Quản trị; việc GIỮ NGUYÊN (vẫn mở, vẫn tính hạn) tới khi Head duyệt. Người bỏ thẳng được (Head / QT, việc tự thêm) → 400 nói dùng Bỏ.
 */
export function deNghiBo(p: Principal, id: number, input: { reasonCode?: unknown; reasonText?: unknown }): CoordinationAction {
  const r = kiemBo(p, id);
  if (boThang(p, r)) throw badRequest('Bạn bỏ thẳng được việc này — bấm Bỏ.');
  const { code, text } = kiemLyDoBo(input);
  const nhan = COORDINATION_REMOVE_REASON_LABEL[code as CoordinationRemoveReason];
  tx(() => {
    const yc = taoYeuCau(db(), { loai: 'bo_phoi_hop', doiTuongLoai: DOI_TUONG_BO, doiTuongId: id, hocVienId: r.student_id, nguoiXin: p.userId,
      lyDo: text ? `${nhan}: ${text}` : nhan, duLieu: { reasonCode: code, reasonText: text || null, ten: tieuDeViec(r), attemptId: r.attempt_id } });
    if (yc === null) throw conflict('Việc này đã có đề nghị bỏ đang chờ Head duyệt.');
    writeAudit({ actorUserId: p.userId, action: 'request.create', entityType: 'yeu_cau_duyet', entityId: yc, entityLabel: `Đề nghị bỏ · ${tieuDeViec(r)}`,
      after: { viec: id, reasonCode: code, reasonText: text || null } });
  });
  return viewOf(id, p);
}

/** Head / QT duyệt (TRONG tx của hộp): bỏ việc bằng lý do của đề nghị, người bỏ = người duyệt — Khôi phục như việc bỏ thường. */
export function apDungDeNghiBo(p: Principal, yc: { doi_tuong_id: number; du_lieu: string | null }): void {
  const d = JSON.parse(yc.du_lieu ?? '{}') as { reasonCode: string; reasonText: string | null };
  const r = loadAction(yc.doi_tuong_id);
  if (r.status === 'removed') throw conflict('Việc đã bỏ rồi.');
  ghiBo(p, r, d.reasonCode, d.reasonText ?? '');
}

/** Quét (`quetYeuCau`, lúc đọc — không hàm đêm): thẻ quá hạn 3 ngày → `tu_dong` + `LY_DO_HET_HAN_BO`; việc giữ nguyên. Trả số thẻ. */
export function quetDeNghiBo(conn: any, homNay: string): number {
  const ds = conn.prepare(`SELECT doi_tuong_id FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND trang_thai = 'cho' AND han_duyet IS NOT NULL AND han_duyet < ?`).all(homNay) as any[];
  if (!ds.length) return 0;
  tx(() => { for (const y of ds) chotYeuCau(conn, { loai: 'bo_phoi_hop', doiTuongLoai: DOI_TUONG_BO, doiTuongId: y.doi_tuong_id }, 'tu_dong', { lyDo: LY_DO_HET_HAN_BO }); });
  return ds.length;
}
