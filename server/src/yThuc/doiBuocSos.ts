/**
 * Đợt 42a (N479, khung v75 màn 5): "Đổi bước" sau khi mở tuyến SOS — bỏ và lấy lại nhiều bước, kỹ năng trong một lần lưu. Tệp này chỉ gom: quyền, lý do, HV Tạm dừng
 * và cách ghi đều theo các hàm sẵn có của từng bước (Đề nghị bỏ, Bỏ, Khôi phục, Rút).
 */
import { TRAN_CHU_DAI, duLyDoBuoc, laChonBuoc, laViecTvvBaoPh } from '../../../shared/domain/index.ts';
import { caseCoNguoiLam, xetXongPa } from '../cases/chonKyNang.ts';
import { goChuCase } from '../cases/sos.ts';
import { chayHenNgay, db, tx } from '../db.ts';
import { rutYeuCau } from '../duyet/yeuCau.ts';
import { dongSos } from '../keHoach/hoanTacSos.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { chupKhac, daoLai, luuGhiDao, timGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { badRequest, conflict, loi } from '../util.ts';
import { boViecBaoPh, khoiPhucViecBaoPh } from './baoPhTvv.ts';
import { DA_LAM, HOAN_TAC_GIAY, boDaQuyet, coNguoiLam, ghiMoLaiBuoc, moLaiKyNang } from './chonBuocSos.ts';
import { deNghiBo } from './deNghiBo.ts';
import { DOI_TUONG_BO, boThang, cacDong, loadAction, removeCoordination } from './phoiHop.ts';
import { chaSua, goKhepGiuaChung } from './sosCha.ts';
import { docBuocDoi } from './tuyen.ts';

const LOAI = 'doi_buoc_sos';
type Than = { bo: { id: number; lyDo: string }[]; laiBuoc: number[]; laiCase: number[]; thay: string };

const chuThay = (ds: readonly { id: number; trangThai: string }[]) => JSON.stringify([...ds].sort((a, b) => a.id - b.id).map((x) => [x.id, x.trangThai]));
function docThan(b: { thay?: unknown; bo?: unknown; lai?: unknown }): Than {
  const mang = (v: unknown): any[] => { if (v === undefined) return []; if (!Array.isArray(v) || v.some((x) => !x || typeof x !== 'object')) throw badRequest('Gửi danh sách bước.'); return v; };
  if (!Array.isArray(b.thay)) throw badRequest('Thiếu bản đang xem. Tải lại rồi đổi.');
  const id = (v: unknown): number => { if (!Number.isInteger(v)) throw badRequest('Bước không có trong tuyến này. Tải lại.'); return v as number; };
  const bo = mang(b.bo).map((x) => {
    const chu = typeof x.lyDo === 'string' ? x.lyDo.trim() : '';
    if (!duLyDoBuoc(chu)) throw badRequest('Ghi lý do bỏ (ít nhất 3 chữ cái).');
    if (chu.length > TRAN_CHU_DAI) throw loi(400, '{label} quá dài (tối đa {max} ký tự).', { label: 'Lý do', max: TRAN_CHU_DAI });
    return { id: id(x.id), lyDo: chu };
  });
  const lai = mang(b.lai), laiCase = lai.filter((x) => x.caseId !== undefined).map((x) => id(x.caseId)), laiBuoc = lai.filter((x) => x.caseId === undefined).map((x) => id(x.id));
  const buoc = [...bo.map((x) => x.id), ...laiBuoc];
  if (new Set(buoc).size !== buoc.length || new Set(laiCase).size !== laiCase.length) throw badRequest('Một bước gửi hai lần. Tải lại.');
  if (!buoc.length && !laiCase.length) throw badRequest('Chưa đổi bước nào.');
  return { bo, laiBuoc, laiCase, thay: chuThay(mang(b.thay)) };
}

const viecBaoPhCua = (phoiHopId: number, tt: 'mo' | 'bo') => (db().prepare('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = ?').get(phoiHopId, tt) as { id: number } | undefined)?.id;
/** Bỏ một bước đang mở: Head, QT (và bước GVCN tự thêm) bỏ thẳng, còn lại gửi Head duyệt. Trả true = đã gửi thẻ. */
function boMot(p: Principal, id: number, lyDo: string): boolean {
  const r = loadAction(id), ly = { reasonCode: 'other', reasonText: lyDo };
  if (!boThang(p, r)) { deNghiBo(p, id, ly); return true; }
  const bp = laViecTvvBaoPh(r.kind) && r.preset ? viecBaoPhCua(id, 'mo') : undefined;
  if (bp) boViecBaoPh(p, bp, { lyDo: 'other', lyDoKhac: lyDo }); else removeCoordination(p, id, ly);
  return false;
}
/** Lấy lại một bước đã bỏ hoặc đang chờ Head. */
function laiMot(p: Principal, id: number): void {
  const r = loadAction(id);
  if (r.status === 'pending') {
    const y = db().prepare(`SELECT id FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND trang_thai = 'cho' AND doi_tuong_loai = ? AND doi_tuong_id = ?`).get(DOI_TUONG_BO, id) as { id: number } | undefined;
    if (!y) throw conflict('Tuyến vừa đổi. Xem lại rồi lưu.');
    rutYeuCau(p, y.id);
    return;
  }
  const bp = laViecTvvBaoPh(r.kind) && r.preset ? viecBaoPhCua(id, 'bo') : undefined;
  if (bp) khoiPhucViecBaoPh(p, bp); else ghiMoLaiBuoc(p, id, true);
}

/** Mọi dòng một lần đổi có thể đụng: phần SOS của HV (`dongSos`) + thẻ, chuông của thẻ và của việc chính, bản ghi đảo của từng bước (Khôi phục đánh dấu đã đảo). */
const dongDoi = (attemptId: number, sid: number): DongChup[] => {
  const ph = 'SELECT id FROM sos_coordination_actions WHERE attempt_id = ?1', the = 'SELECT id FROM yeu_cau_duyet WHERE hoc_vien_id = ?2';
  return [...dongSos(sid), { bang: 'journey_events', dk: 'student_id = ?', args: [sid], k: 'ca' },   // thẻ duyệt của HV: `dongSos` đã chụp
    { bang: 'ghi_dao', dk: `(bang = 'sos_coordination_actions' AND doi_tuong_id IN (${ph})) OR (bang = 'viec_bao_ph' AND doi_tuong_id IN (SELECT id FROM viec_bao_ph WHERE phoi_hop_id IN (${ph}))) OR (bang = 'yeu_cau_duyet' AND doi_tuong_id IN (${the}))`, args: [attemptId, sid], k: 'ca' },
    { bang: 'notifications', dk: `(entity_type = 'yeu_cau_duyet' AND entity_id IN (${the})) OR (entity_type = 'student' AND entity_id = ?2) OR (entity_type = 'assessment_attempt' AND entity_id = ?1)`, args: [attemptId, sid], k: 'ca' }];
};

/** `POST /phoi-hop-sos/luot/:id/doi-buoc` { thay: [{ id, trangThai }] các bước đang thấy, bo: [{ id, lyDo }], lai: [{ id } | { caseId }] }. Một mục lỗi thì không ghi mục nào. */
export function doiBuoc(p: Principal, attemptId: number, body: { thay?: unknown; bo?: unknown; lai?: unknown }): { attemptId: number; choDuyet: boolean; hoanTacGiay: number } {
  const cha = chaSua(p, attemptId), v = docThan(body);
  if (cha.viecChon || cha.thay) throw conflict('Tuyến vừa đổi. Xem lại rồi lưu.');
  return tx(() => {
    const conn = db(), ds = new Map(docBuocDoi(p, attemptId).map((b) => [b.id, b]));
    if (chuThay([...ds.values()]) !== v.thay) throw conflict('Tuyến vừa đổi. Xem lại rồi lưu.');
    if (v.bo.some((x) => ds.get(x.id)?.trangThai !== 'mo') || v.laiBuoc.some((x) => !['bo', 'cho'].includes(ds.get(x)?.trangThai ?? ''))) throw badRequest('Bước không đổi được ở đây. Tải lại.');
    const chon = v.laiCase.length ? cacDong(attemptId).find((x) => laChonBuoc(x.kind)) : null;
    if (v.laiCase.length && !chon) throw badRequest('Kỹ năng không lấy lại được ở đây. Tải lại.');
    const { kq, g } = chupKhac(conn, dongDoi(attemptId, cha.studentId), () => {
      /* Lấy lại trước, bỏ sau: giữa chừng không có lúc nào hết bước mở mà việc chính tự khép. */
      const lai = [...v.laiBuoc.map((x) => `b${x}`), ...v.laiCase.map((x) => `k${x}`)];
      if (lai.length) boDaQuyet(attemptId, lai);   // trước vòng lặp: mục còn chờ duyệt có thể đóng thẻ, lúc đó thẻ phải sạch phần đã lấy lại
      for (const x of v.laiBuoc) laiMot(p, x);
      for (const x of v.laiCase) moLaiKyNang(p, chon.id, x, true);
      const the = v.bo.map((x) => boMot(p, x.id, x.lyDo));
      chayHenNgay();
      return the.some(Boolean);
    });
    luuGhiDao(conn, { loai: LOAI, bang: 'assessment_attempts', id: attemptId, nguoi: p.userId, ghi: g });
    return { attemptId, choDuyet: kq, hoanTacGiay: HOAN_TAC_GIAY };
  });
}

/** `POST /phoi-hop-sos/luot/:id/doi-buoc/hoan-tac` — chính người vừa đổi, trong `HOAN_TAC_GIAY` (+ 10 giây mạng); đã có người làm hay Head đã trả lời thì 409, giữ nguyên. */
export function hoanTacDoiBuoc(p: Principal, attemptId: number): { attemptId: number } {
  chaSua(p, attemptId);
  const g = timGhiDao(db(), LOAI, 'assessment_attempts', attemptId);
  /* Lần đổi cuối đã hoàn tác rồi (bấm đúp, mạng gửi lại): không hoàn tác lấn sang lần đổi trước đó. */
  if (!g || g.nguoi !== p.userId || db().prepare(`SELECT 1 FROM ghi_dao WHERE loai = ? AND bang = ? AND doi_tuong_id = ? AND id > ?`).get(LOAI, g.bang, attemptId, g.id)) throw conflict('Không còn lần đổi bước nào của bạn để hoàn tác.');
  if (Date.now() - Date.parse(g.luc) > (HOAN_TAC_GIAY + 10) * 1000) throw conflict('Đã quá thời gian hoàn tác. Mở Đổi bước để sửa lại.');
  const muc = JSON.parse(g.du_lieu) as { bang: string; truoc: { __r: number }[] }[], dong = (bang: string) => muc.filter((m) => m.bang === bang).flatMap((m) => m.truoc.map((x) => x.__r));
  const cs = dong('sos_cases'), tu = new Date(Date.parse(g.luc) + 1).toISOString();   // +1 ms: không tính dòng ghi cùng lúc lưu
  tx(() => {
    if (coNguoiLam(dong('sos_coordination_actions'), tu, []) || (cs.length && caseCoNguoiLam(cs, g.luc).size)) throw conflict(DA_LAM);
    const goKhep = goKhepGiuaChung([attemptId]);
    try { daoLai(db(), g, p.userId); } catch (e: any) { throw e?.status === 409 ? conflict(DA_LAM) : e; }
    goKhep();
    if (cs.length) { goChuCase([attemptId]); xetXongPa({ luot: attemptId }); }
    writeAudit({ actorUserId: p.userId, action: 'sos_coordination.doi_buoc_hoan_tac', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: 'Đổi bước SOS' });
  });
  return { attemptId };
}
