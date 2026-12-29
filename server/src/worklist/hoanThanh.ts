/**
 * CV-M2 (N100, N105, N113 — kế hoạch `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 4): MỘT đường cho nút trạng thái "Đang làm" ⇄ "Hoàn thành" và MỘT
 * đường lưu ba khối chữ (Mô tả việc chính · Mô tả việc con · Kết quả / ghi chú) của panel việc liên phòng ban.
 * Nút trạng thái gọi lại đường xong / mở lại SẴN CÓ của từng luồng — quyền, lịch sử, tin Cập nhật, tự xong việc chính giữ nguyên chỗ cũ; nội dung luồng cần
 * (Nội dung báo PH, kết quả tình hình, ghi chú Phối hợp, kết quả họp) = chữ của khối Kết quả. Thiếu chữ → lỗi của chính luồng (nói rõ cần ghi gì).
 */
import { db, docKhiMo, docTruocGhi, ghiGop, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { LOAI_HOAN_THANH, baoDoiKetQuaHop, baoSuaXong, coTheHoanThanh, coTheoTrangThai, ghiLamThay, laLeadBpxl, khungChinh, lyDoChan, daXong, docBaoSuaXong, docKhoiViec, docNguoiViec, docViec, hanCua, hanKhiBoXong, laXong, phanHoanThanh, moLaiPhanMeeting, suaMoTa, thuSuaXong, traHanMoLai, xemGiaoViec, xongPhanMeeting, type KhoiGiaoViec, type LoaiGiao, type Viec } from './giaoViec.ts';
import { daRutBaoPh, ghiKetQuaBaoPh, moLaiBaoPh } from '../yThuc/baoPhTvv.ts';
import { suaMoTaLan } from '../yThuc/xuLy.ts';
import { moLaiTraLaiKhiHoanTacBaoPh } from '../yThuc/traLai.ts';
import { dongBoPhoiHopTheoKetQuaMeeting, ghiXongPhoiHop, hoanTacMoTheoCha, loadAction } from '../yThuc/phoiHop.ts';
import { ghiMoLaiBuoc } from '../yThuc/chonBuocSos.ts';
import { moLaiTinhHinh, traLoiTinhHinh } from '../yThuc/tinhHinh.ts';
import { moLaiNhanTin, xacNhanNhanTin } from '../classes/lienPhongBan.ts';
import { baoSuaCha, chaSua, docGiuChinhSos, mocTuXongSos, suaMoTaCha } from '../yThuc/sosCha.ts';
import { buocVeTam, loiVeTam } from '../yThuc/sosVeTam.ts';
import { activeClassOf } from '../yThuc/access.ts';
import { trongBoNho } from '../platform/nguCanhRequest.ts';
import { baoSuaVh, ketQuaVh, vhDaXong } from './mgmttasks.ts';
import { TRAN_CHU_DAI } from '../../../shared/domain/index.ts';

/** N138: Kết quả không giới hạn chữ — trần kỹ thuật chung, cùng trần với mọi luồng nhận nó (báo PH, tình hình, Phối hợp, họp). */
export const TRAN_KET_QUA = TRAN_CHU_DAI;

/** CV-M2b (PTA rà #2427, compute): nút trạng thái trả PHẦN ĐỔI — web gộp vào khối đang mở (không dựng lại cả khối). `lichSuMoi` = dòng lịch sử của lần bấm. */
export type DoiHoanThanh = Pick<KhoiGiaoViec, 'loai' | 'id' | 'mo' | 'ketQua' | 'conMo'> & { hoanThanh: NonNullable<KhoiGiaoViec['hoanThanh']>; lichSuMoi: KhoiGiaoViec['lichSu'] }
  & Pick<KhoiGiaoViec, 'tamDung' | 'khan' | 'coTheKhan' | 'coTheXoa' | 'quanViecCon' | 'khungChinh'>   // N284 ①: mọi cờ theo trạng thái — panel đổi ngay, không tải lại
  & Partial<Pick<KhoiGiaoViec, 'han' | 'hanChon'>> & {
    /** N223 ⑤: việc đã ở trạng thái được bấm (bấm đôi / hai người cùng bấm) — web báo "đã xong" rồi tải lại panel, không báo lưu. */
    daCo?: true };
/** Bỏ hoàn thành (`han`): hạn có thể vừa dời (đã qua → hôm nay + 3) — trả hạn mới để panel không đọc lại cả khối. */
const phanDoi = (p: Principal, loai: LoaiGiao, id: number, tu?: string, han = false): DoiHoanThanh => {
  const v = docViec(loai, id);
  const h = han ? hanCua(v) : null;
  const { coKhan, ...phan } = phanHoanThanh(v, tu);
  return { loai, id, mo: v.mo, hoanThanh: { xong: laXong(v), coThe: coTheHoanThanh(p, v) && !daRutBaoPh(v.row), ...(daRutBaoPh(v.row) && { daRut: true as const }) }, ...phan, ...coTheoTrangThai(p, v, coKhan),
    khungChinh: v.row.attempt_id ? null : khungChinh(loai, v), ...(h && { han: h.han, hanChon: h.chon }) };
};

/** Đợt 28b: câu Kết quả / việc con / khẩn chỉ cần id — đi cùng lượt với câu dòng việc. */
const docPhan = (loai: LoaiGiao, id: number, tu?: string) => () => phanHoanThanh({ loai, id, row: {} } as Viec, tu);
const docPhoiHop = (v: Viec): (() => unknown)[] => [() => loadAction(v.id), () => activeClassOf(v.studentId!)];
/** Đọc `phanDoi` một lượt: người, dòng việc, Kết quả, lịch sử của lần bấm. */
const traDoi = (p: Principal, v: Viec, tu?: string, han = false): DoiHoanThanh => {
  docTruocGhi([() => phanDoi(p, v.loai, v.id, tu, han), ...docNguoiViec(v.loai, v.id, v), docPhan(v.loai, v.id, tu)]);
  return phanDoi(p, v.loai, v.id, tu, han);
};

/** PR-10 (K2-02): `nhanh` (khi `xong` = false) = Hoàn tác ngay trên toast — về nguyên trạng: không dời hạn, không chuông "mở lại". */
export const hoanThanhViec = (...a: Parameters<typeof hoanThanhGoc>): DoiHoanThanh => ghiGop(() => hoanThanhGoc(...a));   // Đợt 28b (N437): giao dịch gộp
function hoanThanhGoc(p: Principal, loai: LoaiGiao, id: number, body: { xong?: unknown; ngay?: unknown; cung?: unknown; ketQuaTu?: unknown; nhanh?: unknown }): DoiHoanThanh {
  if (typeof body.xong !== 'boolean') throw badRequest('Thiếu trạng thái: xong = true (Hoàn thành) hoặc false (Đang làm).');
  if (!LOAI_HOAN_THANH.has(loai)) throw badRequest('Việc này dùng nút của luồng — không có nút Hoàn thành.');
  docTruocGhi([...docNguoiViec(loai, id), docPhan(loai, id)]);
  const v = docViec(loai, id);
  /* N219 A5 · N206 Q4: "Cùng báo" — việc Trao đổi với PH khác của CÙNG em xong / mở lại theo việc này (một lần gọi PH, cùng Kết quả). Quyền từng việc: luồng ghi. */
  const cung = loai !== 'bao_ph' || body.cung == null ? [] : [...new Set((Array.isArray(body.cung) ? body.cung : []).map(Number))].filter((c) => c !== id);
  if (cung.length > 20 || cung.some((c) => !Number.isInteger(c) || c <= 0)) throw badRequest('Danh sách việc cùng báo không hợp lệ.');
  docTruocGhi(cung.map((c) => () => docViec('bao_ph', c)));
  const cungV = cung.map((c) => docViec('bao_ph', c));
  for (const x of cungV) {
    if (x.studentId !== v.studentId) throw badRequest('Việc cùng báo phải của cùng học viên.');
    if (!coTheHoanThanh(p, x)) throw forbidden(lyDoChan(p, x.branchId, 'Bạn không bấm Hoàn thành được việc cùng báo.'));
  }
  if (body.xong && !v.mo && !laXong(v) && buocVeTam(loai === 'phoi_hop' ? id : v.row.phoi_hop_id)) throw loiVeTam();   // N541: việc vừa rút lúc panel đang mở
  if (!trongBoNho(() => coTheHoanThanh(p, v))) throw forbidden(lyDoChan(p, v.branchId, 'Bạn không bấm Hoàn thành được việc này.'));
  if (laXong(v) === body.xong) return { ...traDoi(p, v), daCo: true };   // bấm đôi / hai người cùng bấm: không làm hai lần
  /* N223 (mỗi em một việc): Kết quả nằm ở nội dung ĐẦU (id nhỏ nhất) — bỏ tích nội dung đầu thì web gửi `ketQuaTu` = nội dung đầu (cùng em). */
  const tuId = loai === 'bao_ph' && body.ketQuaTu != null ? Number(body.ketQuaTu) : id;
  if (!Number.isInteger(tuId) || tuId <= 0) throw badRequest('Việc giữ Kết quả không hợp lệ.');
  const vKq = tuId === id ? v : docViec('bao_ph', tuId);
  if (vKq.studentId !== v.studentId) throw badRequest('Kết quả phải của cùng học viên.');
  const chu = phanHoanThanh(vKq).ketQua?.noiDung ?? '';
  const tu = nowIso();
  const homNay = demoToday();
  let doiHan = false;
  /* PTA rà #2428: Trao đổi với PH cần Kết quả (ô Nội dung cũ đã bỏ) — câu chặn nói đúng khối trên panel. */
  if (body.xong && loai === 'bao_ph' && !chu.trim()) throw badRequest('Ghi Kết quả trước khi Hoàn thành.');
  if (body.xong) {
    /* N171: Ngày gọi (ONgay) — `ghiKetQuaBaoPh` kiểm ISO, không sau hôm nay; vắng = hôm nay. */
    if (loai === 'bao_ph') {
      /* Rà PTA #2914 (4): chỉ việc cùng báo còn ĐANG MỞ — việc đã chuyển "bỏ" trong lúc panel mở không bị ghi (ghiKetQuaBaoPh sẽ mở lại việc bỏ, RKC-3a). */
      const ids = [id, ...cungV.filter((x) => x.row.trang_thai === 'mo').map((x) => x.id)];
      ghiKetQuaBaoPh(p, { viecIds: ids, ketQua: 'da_bao', ngay: body.ngay ?? homNay, ghiChu: chu }, { traVe: false, doc: [v, ...cungV].flatMap((x) => docGiuChinhSos(x.row.phoi_hop_id, x.row.attempt_id)) });
    }
    else if (loai === 'phoi_hop') { if (body.nhanh !== true) docTruocGhi(docPhoiHop(v)); if (!(body.nhanh === true && hoanTacMoTheoCha(p, id))) ghiXongPhoiHop(p, id, { performedOn: homNay, note: chu }); }   // PR-68: Hoàn tác Mở lại bước "theo việc chính" → về như cũ
    else if (loai === 'tinh_hinh') traLoiTinhHinh(p, id, { traLoi: chu });
    else if (loai === 'meeting') xongPhanMeeting(p, id, chu ? { ketQua: chu } : {}, { traVe: false, v });
    else xacNhanNhanTin(p, id, { traVe: false });
    if (body.nhanh === true) { thuSuaXong(v, p, 'mở lại'); doiHan = traHanMoLai(p, v); }   // N273 (Việc để sau PR-52): Hoàn tác "Mở lại" trên toast → rút "mở lại" khỏi chuông
  } else {
    docKhiMo([mocTuXongSos, ...(loai === 'phoi_hop' ? docPhoiHop(v) : loai === 'meeting' ? docNguoiViec(loai, id, v) : [])]);
    doiHan = tx(() => {
      if (loai === 'bao_ph') for (const c of [id, ...cungV.filter(laXong).map((x) => x.id)]) moLaiBaoPh(p, c, { traVe: false });
      else if (loai === 'phoi_hop') ghiMoLaiBuoc(p, id);
      else if (loai === 'tinh_hinh') moLaiTinhHinh(p, id);
      else if (loai === 'meeting') moLaiPhanMeeting(p, id, { traVe: false });
      else moLaiNhanTin(p, id, { traVe: false });
      /* Chủ SP 09/12 trưa: bỏ hoàn thành = về đang làm — hạn đã qua → hôm nay + 3; chuông người theo dõi + người giữ việc. */
      if (body.nhanh === true && loai === 'bao_ph') for (const c of [id, ...cung]) moLaiTraLaiKhiHoanTacBaoPh(c, p.userId);
      if (body.nhanh === true) return false;   // PR-10: Hoàn tác nhanh — không dời hạn, không chuông
      docTruocGhi([...docBaoSuaXong(v, p), () => hanKhiBoXong(p, v)]);
      const doi = hanKhiBoXong(p, v);
      baoSuaXong(v, p, 'mở lại');
      return doi;
    });
  }
  return traDoi(p, v, tu, doiHan);   // hạn trả lại chỉ khi vừa dời (bớt một câu đọc tạm dừng)
}

/**
 * Lưu MỘT khối chữ (bấm chữ là sửa — N97): `khoi` = `mo_ta` (Mô tả việc con — `viec_mo_ta`) · `ket_qua` (Kết quả / ghi chú — `viec_ket_qua`) · `mo_ta_chinh`
 * (Mô tả việc chính "SOS · {HV}" — `sosCha.suaMoTaCha`). So-và-đổi: `noiDungCu` khác chữ đang hiện → 409, không đè chữ người khác. Trả khối mới.
 */
export const suaKhoiChu = (...a: Parameters<typeof suaKhoiChuGoc>): KhoiGiaoViec => ghiGop(() => suaKhoiChuGoc(...a));
function suaKhoiChuGoc(p: Principal, loai: LoaiGiao, id: number, body: { khoi?: unknown; noiDung?: unknown; noiDungCu?: unknown; lan?: unknown }): KhoiGiaoViec {
  if (!('noiDungCu' in body)) throw badRequest('Thiếu chữ đang xem — mở lại việc rồi sửa.');
  if (body.khoi === 'mo_ta') return suaMoTa(p, loai, id, { moTa: body.noiDung, moTaCu: body.noiDungCu, lan: body.lan });
  if (body.khoi === 'mo_ta_chinh') {
    docTruocGhi(docKhoiViec(p, loai, id));
    const cha = xemGiaoViec(p, loai, id).viecChinh;
    if (!cha) throw badRequest('Việc này không có việc chính.');
    if (cha.loai === 'tinh_hinh') throw forbidden('Chữ GV gửi chỉ sửa ở tình hình học tập của HV.');
    (cha.loai === 'sos' ? suaMoTaCha : suaMoTaLan)(p, cha.id, { moTa: body.noiDung, moTaCu: body.noiDungCu });
    docTruocGhi(docKhoiViec(p, loai, id));
    return xemGiaoViec(p, loai, id);
  }
  if (body.khoi !== 'ket_qua') throw badRequest('Khối chữ không hợp lệ (mo_ta · ket_qua · mo_ta_chinh).');
  if (!LOAI_HOAN_THANH.has(loai)) throw badRequest('Việc này ghi kết quả trong luồng của nó.');
  docTruocGhi(docKhoiViec(p, loai, id));
  const dang = xemGiaoViec(p, loai, id);
  if (!dang.coTheSuaKetQua) throw forbidden('Bạn không ghi Kết quả được việc này.');
  const moi = chuTuDo(body.noiDung, 'Kết quả', TRAN_KET_QUA)?.trim() || null;
  const cuHien = dang.ketQua?.noiDung ?? null;
  const cuGui = body.noiDungCu == null || body.noiDungCu === '' ? null : String(body.noiDungCu);
  if (cuGui !== cuHien) throw conflict('Kết quả vừa được người khác sửa — mở lại việc để xem.');
  if (moi === cuHien) return dang;
  const luc = ghiKetQua(p, loai, id, cuHien, moi, dang.tieuDe, laLeadBpxl(p) ? () => ghiLamThay(p, docViec(loai, id)) : undefined);
  if (!dang.mo || dang.hoanThanh?.xong) { const v = docViec(loai, id); if (loai === 'meeting' && v.row.trang_thai === 'xong') baoDoiKetQuaHop(v, p, moi, luc); else if (daXong(v)) baoSuaXong(v, p, 'sửa kết quả'); }   // chủ SP 09/12 trưa
  /* Tốc độ: chỉ phần vừa đổi (Kết quả + một dòng lịch sử) — không đọc lại cả khối; xoá chữ thì đọc lại (về chữ của luồng cũ). */
  if (!moi || laLeadBpxl(p)) { docTruocGhi(docKhoiViec(p, loai, id)); return xemGiaoViec(p, loai, id); }
  return { ...dang, ketQua: { noiDung: moi, suaBoi: p.fullName ?? null, suaLuc: luc },
    lichSu: [...dang.lichSu, { truong: 'ket_qua', cu: cuHien, moi, cuTen: null, moiTen: null, nguoi: p.fullName ?? null, luc }] };
}

/** Ghi / xoá MỘT khối Kết quả (`viec_ket_qua`) + một dòng lịch sử + nhật ký — một giao dịch. Trả giờ lưu. */
function ghiKetQua(p: Principal, loai: LoaiGiao | 'sos' | 'van_hanh', id: number, cu: string | null, moi: string | null, nhan: string, kem?: () => void): string {
  let luc = '';
  tx(() => {
    kem?.();
    luc = nowIso();
    if (moi) db().prepare(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES (?,?,?,?,?)
        ON CONFLICT(loai, ref_id) DO UPDATE SET noi_dung = excluded.noi_dung, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc`).run(loai, id, moi, p.userId, luc);
    else db().prepare('DELETE FROM viec_ket_qua WHERE loai = ? AND ref_id = ?').run(loai, id);
    /* B5-12: Meeting đã Hoàn thành giữ chữ ở `meeting_phan.ket_qua` (luồng cũ — khối Kết quả trống thì đọc chữ này) → sửa / xoá đi cùng, xoá hết được; phần Kết quả họp
       đã xong → khung Meeting (ghi chú dòng phối hợp) theo. */
    if (loai === 'meeting') {
      const m = db().prepare('SELECT phoi_hop_id, phan, trang_thai FROM meeting_phan WHERE id = ?').get(id) as { phoi_hop_id: number | null; phan: string; trang_thai: string } | undefined;
      db().prepare('UPDATE meeting_phan SET ket_qua = ? WHERE id = ?').run(moi, id);
      if (m?.phoi_hop_id && m.phan === 'ket_qua' && m.trang_thai === 'xong') dongBoPhoiHopTheoKetQuaMeeting(m.phoi_hop_id, 'sua', { ketQua: moi, boi: p.userId });
    }
    db().prepare('INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?,?,?,?,?,?,?)').run(loai, id, 'ket_qua', cu, moi, p.userId, luc);
    writeAudit({ actorUserId: p.userId, action: 'giao_viec.ket_qua', entityType: loai, entityId: id, entityLabel: nhan, before: { ketQua: cu }, after: { ketQua: moi } });
  });
  return luc;
}

/**
 * CV-M2b (PTA 02/12): khối Kết quả / ghi chú của VIỆC CHÍNH "SOS · {HV}" (`sos`, id = lượt — GVCN / Head) và VIỆC TAY (`van_hanh`, id = `tasks.id` — người cập nhật
 * được việc), cùng đường `PUT /giao-viec/:loai/:id/chu {khoi: 'ket_qua', noiDung, noiDungCu}`. Không có nút trạng thái chung (hai loại giữ nút Hoàn thành riêng).
 * Trả phần đổi `{ loai, id, ketQua, lichSuMoi }` — khối đọc (`chaCuaLuot`, `mgmtTaskDetail`) đọc lại cùng câu sẵn có.
 */
export function suaKetQuaRieng(p: Principal, loai: 'sos' | 'van_hanh', id: number, body: { khoi?: unknown; noiDung?: unknown; noiDungCu?: unknown }) {
  if (!('noiDungCu' in body)) throw badRequest('Thiếu chữ đang xem — mở lại việc rồi sửa.');
  if (body.khoi !== 'ket_qua') throw badRequest('Khối chữ không hợp lệ (mo_ta · ket_qua · mo_ta_chinh).');
  const dang = loai === 'sos' ? (() => { const c = chaSua(p, id); return { ten: c.ten, ketQua: c.ketQua, cha: c }; })()
    : (() => { const v = ketQuaVh(p, id); if (!v.coThe) throw forbidden('Bạn không ghi Kết quả được việc này.'); return v; })();
  const moi = chuTuDo(body.noiDung, 'Kết quả', TRAN_KET_QUA)?.trim() || null;
  const cuHien = dang.ketQua?.noiDung ?? null;
  const cuGui = body.noiDungCu == null || body.noiDungCu === '' ? null : String(body.noiDungCu);
  if (cuGui !== cuHien) throw conflict('Kết quả vừa được người khác sửa — mở lại việc để xem.');
  if (moi === cuHien) return { loai, id, ketQua: dang.ketQua, lichSuMoi: [] };
  const luc = ghiKetQua(p, loai, id, cuHien, moi, dang.ten, 'ghiThay' in dang ? dang.ghiThay : undefined);
  /* Chủ SP 09/12 trưa: việc đã xong → chuông "A đã sửa kết quả". */
  if ('cha' in dang) { if (dang.cha.trangThai !== 'mo') baoSuaCha(dang.cha, p, 'sửa kết quả'); } else { const t = vhDaXong(id); if (t) baoSuaVh(t, p, 'sửa kết quả'); }
  return { loai, id, ketQua: moi ? { noiDung: moi, suaBoi: p.fullName ?? null, suaLuc: luc } : null,
    lichSuMoi: [{ truong: 'ket_qua', cu: cuHien, moi, cuTen: null, moiTen: null, nguoi: p.fullName ?? null, luc }] };
}
