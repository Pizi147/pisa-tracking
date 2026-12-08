/**
 * N170 (chủ SP 08/12 tối, PTA chốt) — "Đề nghị bỏ" việc Phối hợp SOS HỆ THỐNG sinh: thẻ Chờ duyệt `bo_phoi_hop` (mẫu "Đề nghị đổi hạn" N119 — `deNghiHan.ts`).
 * Tệp riêng (không trong `phoiHop.ts`) để `phoiHop` không nhập `duyet/yeuCau` — vòng nhập đó làm `metrics.ts` chạy trước khi `phoiHop` khởi tạo xong.
 */
import { COORDINATION_REMOVE_REASON_LABEL, type CoordinationRemoveReason } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { db, tx } from '../db.ts';
import { badRequest, conflict } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { taoYeuCau } from '../duyet/yeuCau.ts';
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
  if (r.status !== 'pending') throw conflict('Việc đã xong — đề nghị bỏ không còn hiệu lực.');   // rà #2779 P3-2: thẻ chết chưa kịp quét
  ghiBo(p, r, d.reasonCode, d.reasonText ?? '');
}

