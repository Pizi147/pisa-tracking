/**
 * N170 (chủ SP 08/12 tối, PTA chốt) — "Đề nghị bỏ" việc Phối hợp SOS HỆ THỐNG sinh: thẻ Chờ duyệt `bo_phoi_hop` (mẫu "Đề nghị đổi hạn" N119 — `deNghiHan.ts`).
 * Tệp riêng (không trong `phoiHop.ts`) để `phoiHop` không nhập `duyet/yeuCau` — vòng nhập đó làm `metrics.ts` chạy trước khi `phoiHop` khởi tạo xong.
 */
import { COORDINATION_REMOVE_REASON_LABEL, addDaysIso, hanDuyetMacDinh, hanPhanMeeting, hanPhoiHop, laMeetingCx, laViecTvvBaoPh, ngayTheoGioVN, type CoordinationRemoveReason } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import type { Principal } from '../permissions.ts';
import { db, tx } from '../db.ts';
import { badRequest, conflict, nowIso } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { taoYeuCau } from '../duyet/yeuCau.ts';
import { daoLai, timGhiDao } from '../platform/ghiDao.ts';
import { DOI_TUONG_BO, LOAI_BO_PHOI_HOP as LOAI_BO, boThang, ghiBo, kiemBo, kiemLyDoBo, loadAction, tieuDeViec, viewOf, type CoordinationAction } from './phoiHop.ts';
import { viecBaoPhDeGhi } from './baoPhTvv.ts';

/**
 * `POST /phoi-hop-sos/:id/de-nghi-bo` { reasonCode, reasonText } — GVCN (hoặc người được giao) đề nghị bỏ một việc HỆ THỐNG sinh. Thẻ Chờ duyệt cho Head chi nhánh em
 * + Quản trị. N179 ① (chủ SP chốt 08/12): việc TẠM DỪNG tới khi thẻ đóng (≤ 3 ngày) — xem `dungHan`. Người bỏ thẳng được (Head / QT, việc tự thêm) → 400 nói dùng Bỏ.
 */
export function deNghiBo(p: Principal, id: number, input: { reasonCode?: unknown; reasonText?: unknown }): CoordinationAction {
  const r = kiemDeNghi(p, id);
  if (boThang(p, r)) throw badRequest('Bạn bỏ thẳng được việc này — bấm Bỏ.');
  const { code, text } = kiemLyDoBo(input);
  const nhan = COORDINATION_REMOVE_REASON_LABEL[code as CoordinationRemoveReason];
  tx(() => {
    const yc = taoYeuCau(db(), { loai: 'bo_phoi_hop', doiTuongLoai: DOI_TUONG_BO, doiTuongId: id, hocVienId: r.student_id, nguoiXin: p.userId,
      lyDo: text ? `${nhan}: ${text}` : nhan, duLieu: { reasonCode: code, reasonText: text || null, ten: tieuDeViec(r), attemptId: r.attempt_id, ...dungHan(r) } });
    if (yc === null) throw conflict('Việc này đã có đề nghị bỏ đang chờ Head duyệt.');
    writeAudit({ actorUserId: p.userId, action: 'request.create', entityType: 'yeu_cau_duyet', entityId: yc, entityLabel: `Đề nghị bỏ · ${tieuDeViec(r)}`,
      after: { viec: id, reasonCode: code, reasonText: text || null } });
  });
  return viewOf(id, p);
}

/**
 * N237 ④ (chủ SP 17/12): Trao đổi với PH nguồn Phối hợp SOS (`talk_family` hệ thống sinh) — người GHI được việc TVV (TVV của em…) gửi Đề nghị bỏ thay vì bỏ thẳng;
 * thẻ đặt trên dòng nguồn (Head duyệt → `ghiBo` bỏ cả nguồn lẫn việc TVV). Việc khác: kiểm như Bỏ (`kiemBo`).
 */
function kiemDeNghi(p: Principal, id: number): any {
  const r = loadAction(id);
  if (!(r.kind === 'talk_family' && r.preset)) return kiemBo(p, id);
  const v = db().prepare(`SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'`).get(id) as { id: number } | undefined;
  if (r.status !== 'pending' || !v) throw badRequest('Chỉ đề nghị bỏ được việc Trao đổi với PH đang mở.');
  viecBaoPhDeGhi(p, v.id);   // 403 như ghi kết quả
  return r;
}

/** Head / QT duyệt (TRONG tx của hộp): bỏ việc bằng lý do của đề nghị, người bỏ = người duyệt — Khôi phục như việc bỏ thường. */
export function apDungDeNghiBo(p: Principal, yc: { doi_tuong_id: number; du_lieu: string | null }): void {
  const d = JSON.parse(yc.du_lieu ?? '{}') as { reasonCode: string; reasonText: string | null } & Partial<DungHan>;
  const r = loadAction(yc.doi_tuong_id);
  if (r.status === 'removed') throw conflict('Việc đã bỏ rồi.');
  if (r.status !== 'pending') throw conflict('Việc đã xong — đề nghị bỏ không còn hiệu lực.');   // rà #2779 P3-2: thẻ chết chưa kịp quét
  /* N179 ①: trả hạn trước lúc dừng rồi mới bỏ — bản ghi đảo của `ghiBo` chụp hạn gốc, Khôi phục không mang hạn tạm. */
  if (d.dung) { datHanChon(r.id, d.hanCu ?? null, d.hanDung ?? null); r.han_chon = d.hanCu ?? null; }
  for (const x of d.phu ?? []) datHanPhu(x, x.hanCu, x.hanDung);
  ghiBo(p, r, d.reasonCode, d.reasonText ?? '');
}

/*
 * N179 ① (chủ SP chốt 08/12): "Đề nghị bỏ" = việc TẠM DỪNG tối đa 3 ngày chờ Head — không tính hạn / quá hạn; Head duyệt → bỏ; từ chối / rút / quá hạn duyệt /
 * thẻ hết hiệu lực → việc chạy lại, hạn dời thêm số ngày đã dừng. Cách làm: hạn chọn (`han_chon`, mọi nơi đọc hạn qua `hanPhoiHop`) đẩy qua hạn duyệt lúc gửi
 * (không nơi nào báo quá hạn / sắp hạn trong lúc dừng — 0 chỗ đọc phải sửa); lúc thẻ đóng không duyệt: hạn = hạn gốc + số ngày đã dừng. Tuyến hiện "Tạm dừng"
 * và ẩn hạn tạm (`tuyen.ts`). Người đổi hạn trong lúc dừng (`han_chon` khác hạn tạm) → giữ hạn họ chọn, không ghi đè. Việc đã xong / đã bỏ: không đụng
 * (bản ghi đảo của Bỏ / Hoàn tác còn khớp).
 * K10-08 (N179 ①) + N237 ④: việc "phụ" mang hạn riêng dừng cùng — hai phần Meeting CX/GĐCN đang mở (`meeting_phan`) của dòng Meeting · việc TVV đang mở
 * (`viec_bao_ph`) của dòng Trao đổi với PH nguồn SOS. Cùng cách: `han_chon` đẩy qua hạn duyệt, lưu vào thẻ (`phu`), chạy lại / trả hạn như dòng chính.
 * ponytail: phần Kết quả họp sinh SAU lúc gửi (Xếp lịch xong trong lúc chờ) mang hạn thường — chưa gặp thì thôi.
 */
type Phu = { bang: 'meeting_phan' | 'viec_bao_ph'; id: number; hanCu: string | null; hanGoc: string; hanDung: string };
type DungHan = { dung?: true; hanCu?: string | null; hanGoc?: string; hanDung?: string; ngayDung: string; phu?: Phu[] };
/** Việc phụ đã dừng cùng thẻ (lưu lúc gửi) — Hoàn tác Rút chụp chúng cùng dòng chính. */
export const phuDungCua = (yc: { du_lieu?: string | null }): Phu[] => (JSON.parse(yc.du_lieu ?? '{}') as Partial<DungHan>).phu ?? [];
const soNgay = (tu: string, den: string) => Math.max(0, Math.round((Date.parse(den.slice(0, 10)) - Date.parse(tu.slice(0, 10))) / 864e5));
const datHanChon = (id: number, moi: string | null, cu: string | null) =>
  db().prepare(`UPDATE sos_coordination_actions SET han_chon = ?, updated_at = ? WHERE id = ? AND status = 'pending' AND han_chon IS ?`).run(moi, nowIso(), id, cu);
/** Hạn chọn của việc phụ — chỉ khi còn mở và hạn chưa ai đổi (`cu`); người đã sửa hạn trong lúc dừng → giữ hạn họ chọn. */
const datHanPhu = (x: Pick<Phu, 'bang' | 'id'>, moi: string | null, cu: string | null) =>
  db().prepare(`UPDATE ${x.bang} SET han_chon = ? WHERE id = ? AND trang_thai = 'mo' AND han_chon IS ?`).run(moi, x.id, cu);

/** Lúc gửi (TRONG tx): việc có hạn → hạn tạm = (hạn gốc, chưa quá thì giữ, quá rồi thì hôm nay) + số ngày tới hết hạn duyệt + 1. Trả phần lưu vào thẻ. */
function dungHan(r: any): DungHan | Record<string, never> {
  const homNay = demoToday(), hanDuyet = hanDuyetMacDinh('bo_phoi_hop', homNay);
  if (!hanDuyet) return {};
  const keo = (goc: string) => addDaysIso(goc > homNay ? goc : homNay, soNgay(homNay, hanDuyet) + 1);
  const ra: DungHan = { ngayDung: homNay };
  const hanGoc = hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null);
  if (hanGoc) {
    const hanDung = keo(hanGoc);
    datHanChon(r.id, hanDung, r.han_chon ?? null);
    Object.assign(ra, { dung: true, hanCu: r.han_chon ?? null, hanGoc, hanDung });
  }
  const phu: Phu[] = (laMeetingCx(r.kind)
    ? (db().prepare(`SELECT id, phan, han_chon, tao_luc FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'`).all(r.id) as any[])
      .map((m) => ({ bang: 'meeting_phan' as const, id: m.id, hanCu: m.han_chon ?? null, hanGoc: m.han_chon ?? hanPhanMeeting(m.phan, ngayTheoGioVN(m.tao_luc) ?? m.tao_luc.slice(0, 10), false) }))
    : laViecTvvBaoPh(r.kind)
      ? (db().prepare(`SELECT id, han, han_chon FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'`).all(r.id) as any[])
        .map((v) => ({ bang: 'viec_bao_ph' as const, id: v.id, hanCu: v.han_chon ?? null, hanGoc: v.han_chon ?? v.han }))
      : []).filter((x) => x.hanGoc).map((x) => ({ ...x, hanDung: keo(x.hanGoc) }));
  for (const x of phu) datHanPhu(x, x.hanDung, x.hanCu);
  if (phu.length) ra.phu = phu;
  return ra.dung || phu.length ? ra : {};
}

/** Thẻ đóng KHÔNG duyệt (từ chối · rút · quá hạn duyệt · hết hiệu lực) — TRONG tx của hộp: việc chạy lại, hạn = hạn gốc + số ngày đã dừng (0 ngày → hạn cũ y nguyên). */
export function chayLaiSauDung(yc: { id: number }): void {
  const t = db().prepare('SELECT doi_tuong_id, du_lieu FROM yeu_cau_duyet WHERE id = ?').get(yc.id) as { doi_tuong_id: number; du_lieu: string | null } | undefined;
  const d = JSON.parse(t?.du_lieu ?? '{}') as Partial<DungHan>;
  if (!t || !d.ngayDung) return;
  const homNay = demoToday();
  if (d.dung && d.hanDung && d.hanGoc) datHanChon(t.doi_tuong_id, hanChayLai(d, d.ngayDung, homNay), d.hanDung);
  for (const x of d.phu ?? []) datHanPhu(x, hanChayLai(x, d.ngayDung, homNay), x.hanDung);
}
/**
 * PR-25 (N179 ①): việc Xong trong lúc đề nghị chờ → thẻ hết ("Việc đã đổi") nhưng dòng đã xong giữ hạn tạm (không sửa dòng đã xong — Hoàn tác Xong so cả dòng).
 * Mở lại → TRONG tx, sau khi dòng mở lại: trả hạn như lúc thẻ đóng. Hạn đã chạy lại / người đã sửa (≠ hạn tạm) → không đụng; gọi lặp không đổi.
 * ponytail: chỉ đường Mở lại của việc TVV; Mở lại phần Meeting / Hoàn tác Xong vẫn mang hạn tạm — thêm lời gọi nếu gặp.
 */
export function traHanKhiMoLai(phoiHopId: number): void {
  const t = db().prepare(`SELECT du_lieu, xu_ly_luc FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND doi_tuong_loai = ? AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`)
    .get(DOI_TUONG_BO, phoiHopId) as { du_lieu: string | null; xu_ly_luc: string | null } | undefined;
  const d = JSON.parse(t?.du_lieu ?? '{}') as Partial<DungHan>;
  if (!t?.xu_ly_luc || !d.ngayDung) return;
  const ngay = new Date(Date.parse(t.xu_ly_luc) + 7 * 3_600_000).toISOString().slice(0, 10);   // ngày nghiệp vụ lúc thẻ đóng (`mocNghiepVu`)
  if (d.dung && d.hanDung && d.hanGoc) datHanChon(phoiHopId, hanChayLai(d, d.ngayDung, ngay), d.hanDung);
  for (const x of d.phu ?? []) datHanPhu(x, hanChayLai(x, d.ngayDung, ngay), x.hanDung);
}
/** Hạn khi việc chạy lại vào ngày `ngay`: hạn gốc + số ngày đã dừng (0 ngày → hạn cũ y nguyên). */
const hanChayLai = (x: { hanGoc?: string; hanCu?: string | null }, ngayDung: string, ngay: string): string | null => {
  const n = soNgay(ngayDung, ngay);
  return n ? addDaysIso(x.hanGoc!, n) : x.hanCu ?? null;
};

/**
 * PR-10 (B1-10): Huỷ quyết định / Hoàn tác ngắn (TRONG tx của hộp, mẫu `khiHuy`) — thẻ về Chờ duyệt, bước về TẠM DỪNG như lúc chờ duyệt.
 * Duyệt: trả đúng dòng trước khi bỏ (bản ghi đảo của `ghiBo`; đã đổi sau → 409) rồi đặt lại hạn tạm. Từ chối: hạn đã chạy lại → hạn tạm
 * (người đã sửa hạn sau khi từ chối → 409, giữ hạn họ chọn).
 */
export function huyQuyetDinhBo(p: Principal, yc: { trang_thai: string; doi_tuong_id: number; du_lieu: string | null; xu_ly_luc?: string | null }): void {
  const d = JSON.parse(yc.du_lieu ?? '{}') as Partial<DungHan>;
  const r = loadAction(yc.doi_tuong_id);
  let han: string | null = r.han_chon ?? null;
  if (yc.trang_thai === 'duyet') {
    const g = r.status === 'removed' ? timGhiDao(db(), LOAI_BO, 'sos_coordination_actions', r.id) : null;
    if (!g) throw conflict('Bước đã đổi sau khi duyệt — không huỷ quyết định được; GVCN Khôi phục ở việc nếu cần.');
    daoLai(db(), g, p.userId);   // dòng đã khác ảnh chụp → 409 nói rõ
    han = d.hanCu ?? null;   // `apDungDeNghiBo` trả hạn trước lúc dừng rồi mới bỏ
  } else {
    if (r.status !== 'pending') throw conflict('Bước đã đổi sau khi từ chối — không huỷ quyết định được.');
    if (d.dung && d.hanGoc && d.ngayDung && yc.xu_ly_luc) {
      const ngay = new Date(Date.parse(yc.xu_ly_luc) + 7 * 3_600_000).toISOString().slice(0, 10);   // ngày nghiệp vụ lúc từ chối (`mocNghiepVu`)
      if (han !== hanChayLai(d, d.ngayDung, ngay)) throw conflict('Hạn bước đã sửa sau khi từ chối — sửa hạn trực tiếp ở việc.');
    }
  }
  if (d.dung && d.hanDung) datHanChon(r.id, d.hanDung, han);
  /* Việc phụ về hạn tạm — chỉ khi hạn còn đúng như lúc thẻ đóng (người đã sửa → giữ). */
  const ngayDong = yc.xu_ly_luc ? new Date(Date.parse(yc.xu_ly_luc) + 7 * 3_600_000).toISOString().slice(0, 10) : null;
  for (const x of d.phu ?? []) datHanPhu(x, x.hanDung, yc.trang_thai === 'duyet' ? x.hanCu : ngayDong && d.ngayDung ? hanChayLai(x, d.ngayDung, ngayDong) : x.hanDung);
  writeAudit({ actorUserId: p.userId, action: 'sos_coordination.huy_quyet_dinh_bo', entityType: 'sos_coordination_action', entityId: r.id,
    entityLabel: tieuDeViec(r), before: { status: r.status, han: r.han_chon ?? null }, after: { status: 'pending', han: d.hanDung ?? han } });
}

