/**
 * PR-84 (N291, chủ SP 20/12): Hoàn tác ngay sau khi lưu quyết định "Từ tuần …" (panel: mỗi HV một bản ghi `dao`; Đợt 22b: chốt Cuối khoá — cả lô một bản ghi). Chỉ chụp dòng quyết định và phần đi
 * kèm của chính nó (không chụp cả chục bảng như "Ngay hôm nay"). Người khác đã sửa / huỷ, hoặc HV đã sang lớp → 409 nói ai, không đụng dữ liệu.
 */
import { DS_JSON, db, tx } from '../db.ts';
import { loi, conflict, forbidden, nowIso } from '../util.ts';
import { type Principal } from '../permissions.ts';
import { GhiDao, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { dongBoMt0 } from '../fasttrack/mt0.ts';
import { dongBoCheTaiFinal } from '../normal/cuoiKhoa.ts';
import type { Huong, ProgrammeCode } from '../../../shared/domain/index.ts';
import { dongBoTuLenh } from './loTrinhTiep.ts';
import { LOI_LENH_HEAD, duocChuyenLop, khoaLenhNguoiKhac } from './quyenChuyenLop.ts';
import { dongBoLienPhongLenh } from './lienPhongBan.ts';
import { moiHanThe } from '../duyet/yeuCau.ts';
import { boDongLuot } from './tinLuotChuyen.ts';
import { DE_XUAT_CHO, KHOA_TIN_DOI, chanChuyenLop, demLaiSapNhan, doiTuanVao, huyMotLenh, mt0GiuaKhoa, thongBaoSapNhan } from './lenhChuyen.ts';

export const LOAI_TUAN_SAU = 'lenh.tuan_sau';
type Dong = Record<string, any>;
type Muc = { k: 'sua' | 'tao' | 'xoa'; bang: string; truoc: Dong[]; sau: Dong[] };

/** Cột của QUYẾT ĐỊNH — còn y bản vừa lưu thì Hoàn tác được. Xác nhận bàn giao, hạn, lỗi quét… không tính (GVCN vào làm bàn giao không chặn Hoàn tác). */
export const COT_QD = ['lop_dich_id', 'huong', 'boi_canh', 'tuan_bat_dau', 'muc_tieu', 'khong_cam_ket', 'ngay_thi', 'ngay_xem_lai', 'ly_do', 'reset_bac', 'nguoi_ra_lenh'] as const;
export const khacQuyetDinh = (a: Dong, b: Dong, boCot: readonly string[] = []): boolean =>
  COT_QD.some((c) => !boCot.includes(c) && (a[c] ?? null) !== (b[c] ?? null)) || (a.han_gvcn == null) !== (b.han_gvcn == null);

/**
 * Chạy `ra` (ra / sửa quyết định) có chụp để Hoàn tác — trả thêm `dao`: MỘT bản ghi cho cả lần lưu. Một HV (`vao` là số) → gắn HV; cả lô chốt Cuối khoá (mảng,
 * Đợt 22b) → gắn lớp nguồn. Mỗi bảng một câu đọc, không theo số HV.
 */
export function raLenhCoHoanTac<T extends { ok: number[] }>(p: Principal, vao: number | readonly number[], lopNguonId: number, ra: () => T): T & { dao?: number } {
  const conn = db(), sids = [vao].flat(), ds = JSON.stringify(sids), em = `student_id IN (${DS_JSON})`, CHO = `${em} AND trang_thai = 'cho'`;
  return tx(() => {
    const g = new GhiDao(conn);
    g.sua('lenh_chuyen_lop', CHO, ds);
    const cu = (g.muc[0]?.truoc ?? []) as Dong[], ck = cu.filter((l) => l.boi_canh === 'cuoi-khoa').map((l) => l.id);
    if (ck.length) g.sua('ban_giao_mon', `lenh_id IN (${DS_JSON})`, JSON.stringify(ck));
    /* Lớp thường: quyết định Cuối khoá ghi đè Lộ trình tiếp theo và xoá nháp của GVCN → chụp để trả lại. */
    g.sua('lo_trinh_tiep_theo', `${em} AND class_id = ?`, ds, lopNguonId);
    g.xoa('lo_trinh_nhap', `${em} AND class_id = ?`, ds, lopNguonId);
    g.sua('yeu_cau_duyet', `${DE_XUAT_CHO} AND doi_tuong_id IN (${DS_JSON})`, ds);   // đề xuất của GVCN đóng theo lượt lưu (`dongDeXuatCho`)
    const kq = cu.length === sids.length ? ra() : g.theoDoi('lenh_chuyen_lop', CHO, [ds], ra);
    if (!kq.ok.length) return kq;
    /* HV của lô không lưu được: quyết định cũ của HV đó không thuộc lượt này. */
    const ok = new Set<unknown>(kq.ok);
    for (const m of g.muc) if (m.k === 'sua' && m.bang === 'lenh_chuyen_lop') m.truoc = m.truoc.filter((l) => ok.has(l.student_id));
    return { ...kq, dao: luuGhiDao(conn, { loai: LOAI_TUAN_SAU, ...(typeof vao === 'number' ? { bang: 'students', id: vao } : { bang: 'classes', id: lopNguonId }), nguoi: p.userId, ghi: g }) };
  });
}

const tenNguoi = (id: number | null | undefined) => (id ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? 'Người khác' : 'Hệ thống');

/** Một HV của lượt: dòng trước (null = lượt TẠO quyết định) / sau của từng bảng. */
type CuaHv = { sid: number; sau: Dong; truoc: Dong | null; banGiao: [Dong, Dong][]; ltt?: [Dong, Dong]; nhap: Dong[]; deXuat?: [Dong, Dong] };
function theoHv(g: BanGhiDao): CuaHv[] {
  const muc = JSON.parse(g.du_lieu) as Muc[];
  const cap = (bang: string) => muc.filter((m) => m.bang === bang).flatMap((m) => m.truoc.map((d, i): [Dong, Dong] => [d, m.sau[i]]));
  const banGiao = cap('ban_giao_mon'), ltt = cap('lo_trinh_tiep_theo'), nhap = cap('lo_trinh_nhap'), deXuat = cap('yeu_cau_duyet');
  return muc.filter((m) => m.bang === 'lenh_chuyen_lop').flatMap((m) => m.sau.map((sau, i): CuaHv => {
    const sid = sau.student_id as number;
    return { sid, sau, truoc: m.k === 'sua' ? m.truoc[i] : null, banGiao: banGiao.filter(([d]) => d.lenh_id === sau.id), ltt: ltt.find(([d]) => d.student_id === sid),
      nhap: nhap.filter(([d]) => d.student_id === sid).map(([d]) => d), deXuat: deXuat.find(([d]) => d.doi_tuong_id === sid) };
  }));
}

/**
 * Trả quyết định của lượt lưu `g` (một HV hoặc cả lô — cùng lớp nguồn) về đúng trước đó: lượt TẠO → huỷ; lượt SỬA → về bản cũ. Tất cả hoặc không: kiểm HẾT mọi HV
 * rồi mới ghi. Phần tính lại (Lộ trình tiếp theo, MT0, bổ trợ Final, việc liên phòng, chuông) một lần cho cả lô.
 */
export function hoanTacLenhTuanSau(p: Principal, g: BanGhiDao): { lopId: number } {
  const cua = theoHv(g), lopId = cua[0].sau.lop_nguon_id as number;
  if (!duocChuyenLop(p, lopId)) throw chanChuyenLop();
  if (g.dao_luc) throw conflict('Thao tác này đã được hoàn tác.');
  const conn = db();
  return tx(() => {
    const nay = new Map((conn.prepare(`SELECT * FROM lenh_chuyen_lop WHERE id IN (${DS_JSON})`).all(JSON.stringify(cua.map((x) => x.sau.id))) as Dong[]).map((l) => [l.id, l]));
    const tenHv = new Map((conn.prepare(`SELECT id, full_name AS t FROM students WHERE id IN (${DS_JSON})`).all(JSON.stringify(cua.map((x) => x.sid))) as Dong[]).map((r) => [r.id, r.t as string]));
    const ds = cua.map((x) => {
      const l = nay.get(x.sau.id), hv = tenHv.get(x.sid) ?? 'Học viên';
      if (!l || l.trang_thai === 'da_chuyen') throw loi(409, 'Không hoàn tác được: {hv} đã sang lớp mới.', { hv });
      if (l.trang_thai !== 'cho') throw loi(409, 'Không hoàn tác được: {ten} đã huỷ quyết định của {hv} sau đó.', { ten: tenNguoi(l.huy_boi), hv });
      if (khacQuyetDinh(l, x.sau)) throw loi(409, 'Không hoàn tác được: {ten} đã sửa quyết định của {hv} sau đó.', { ten: tenNguoi(l.nguoi_ra_lenh), hv });
      if (khoaLenhNguoiKhac(p, l)) throw forbidden(LOI_LENH_HEAD);
      return { ...x, l, hv, doiTuan: !x.truoc || doiTuanVao(l as any, x.truoc.tuan_bat_dau) };
    });
    const nguon = conn.prepare('SELECT * FROM classes WHERE id = ?').get(lopId) as Dong;
    const homNay = demoToday();
    for (const { sid, l, sau, truoc, banGiao, hv } of ds) {
      if (!truoc) { huyMotLenh(p, l, 'Hoàn tác', true); continue; }
      traVe('lenh_chuyen_lop', truoc, sau, l, { sua_luc: nowIso() });
      for (const [d, s] of banGiao) traVe('ban_giao_mon', d, s);
      /* Tin "đã đổi quyết định" của lượt vừa hoàn tác: quyết định về như cũ thì gỡ. */
      conn.prepare('DELETE FROM notifications WHERE user_id = ? AND dedup_key GLOB ? AND created_at >= ?').run(truoc.nguoi_ra_lenh, KHOA_TIN_DOI(l.id, '*'), truoc.sua_luc);
      writeAudit({ actorUserId: p.userId, action: 'lenh_chuyen.sua', entityType: 'student', entityId: sid, entityLabel: hv,
        before: { huong: l.huong, tuan: l.tuan_bat_dau }, after: { huong: truoc.huong, tuan: truoc.tuan_bat_dau, _hoan: true } });
    }
    const laCk = (d: Dong | null) => d?.boi_canh === 'cuoi-khoa';
    if (!nguon.is_fast_track) {
      theoQuyetDinhCu(p, nguon, ds.filter((x) => laCk(x.truoc)));
      mt0GiuaKhoa(p, lopId, ds.filter((x) => (x.truoc ?? x.l).boi_canh === 'giua-khoa').map((x) => ({
        sid: x.sid, len: x.truoc?.huong === 'fast_track', tuLen: x.l.huong === 'fast_track', mucTieu: x.truoc?.muc_tieu ?? null, doiTuan: x.doiTuan, mo: !!x.truoc })));
      /* Lượt vừa hoàn tác là quyết định Cuối khoá đầu tiên → Lộ trình tiếp theo và MT0 về như trước lượt. */
      traLoTrinhTiep(p, nguon, ds.filter((x) => laCk(x.sau) && !laCk(x.truoc)));
      dongBoCheTaiFinal(p, lopId, ds.filter((x) => laCk(x.l) || laCk(x.truoc)).map((x) => x.sid));
    }
    for (const n of ds.flatMap((x) => x.nhap)) {
      const cot = Object.keys(n).filter((c) => c !== '__r' && c !== 'id');
      conn.prepare(`INSERT OR IGNORE INTO lo_trinh_nhap (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((c) => n[c]));
    }
    for (const x of ds) boDongLuot({ sid: x.sid, tu: x.sau.sua_luc });   // N295 ㉕
    dongBoLienPhongLenh(ds.map((x) => x.l.id as number), p.userId, { hoanTac: true });
    demLaiSapNhan(nguon, ds.filter((x) => x.truoc?.lop_dich_id !== x.l.lop_dich_id).map((x) => x.l.lop_dich_id), homNay);
    const lopCu = [...new Set(ds.map((x) => x.truoc?.lop_dich_id as number | null | undefined).filter((x): x is number => !!x))];
    if (lopCu.length) thongBaoSapNhan(p, nguon, lopCu, new Map((conn.prepare(`SELECT id, code, branch_id FROM classes WHERE id IN (${DS_JSON})`).all(JSON.stringify(lopCu)) as Dong[]).map((d) => [d.id, d])), homNay);
    const dx = ds.flatMap((x) => (x.deXuat ? [x.deXuat] : []));
    if (dx.length) {
      /* GVCN đã gửi đề xuất mới trong lúc đó → giữ cái mới (mỗi HV một đề xuất chờ). */
      const moi = new Set((conn.prepare(`SELECT doi_tuong_id AS s FROM yeu_cau_duyet WHERE ${DE_XUAT_CHO} AND doi_tuong_id IN (${DS_JSON})`).all(JSON.stringify(dx.map(([d]) => d.doi_tuong_id))) as Dong[]).map((r) => r.s));
      const tra = dx.filter(([d]) => !moi.has(d.doi_tuong_id));
      for (const [d, s] of tra) traVe('yeu_cau_duyet', d, s);
      if (tra.length) goTinDeXuat(tra.map(([d]) => d));
    }
    conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ?').run(nowIso(), p.userId, g.id);
    return { lopId };
  });
}

/** Đề xuất vừa chờ lại → gỡ tin "Tự đóng" đã gửi người đề xuất (duyệt sau đó còn gửi được tin mới — cùng khoá); hạn duyệt đã qua thì tính lại từ hôm nay. */
export function goTinDeXuat(the: readonly Dong[]): void {
  for (const y of the) db().prepare('DELETE FROM notifications WHERE user_id = ? AND dedup_key = ?').run(y.nguoi_xin, `duyet_ket_qua:${y.id}`);
  moiHanThe(the.map((y) => y.id as number));
}

/** Trả từng cột lượt lưu đã đổi mà hiện tại còn y bản vừa lưu (cột người khác đã ghi tiếp thì giữ). */
function traVe(bang: string, truoc: Dong, sau: Dong, nay?: Dong, them: Dong = {}): void {
  const l = nay ?? (db().prepare(`SELECT * FROM ${bang} WHERE id = ?`).get(truoc.id) as Dong | undefined);
  if (!l) return;
  const doi: Dong = { ...Object.fromEntries(Object.keys(truoc).filter((c) => c !== '__r' && truoc[c] !== sau[c] && l[c] === sau[c]).map((c) => [c, truoc[c]])), ...them };
  const cot = Object.keys(doi);
  if (cot.length) db().prepare(`UPDATE ${bang} SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...cot.map((c) => doi[c]), truoc.id);
}

/** Quyết định trước lượt cũng là Cuối khoá → Lộ trình tiếp theo + MT0 theo quyết định đó (như `dongBoCuoiKhoa`, một lần cho cả lô). */
function theoQuyetDinhCu(p: Principal, nguon: Dong, ds: readonly (CuaHv & { doiTuan: boolean })[]): void {
  if (!ds.length) return;
  const huongNay = new Map((db().prepare(`SELECT student_id AS s, huong FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${DS_JSON})`).all(nguon.id, JSON.stringify(ds.map((x) => x.sid))) as Dong[]).map((r) => [r.s, r.huong as Huong]));
  dongBoTuLenh(p, ds.map(({ sid, truoc, doiTuan }) => ({ studentId: sid, classId: nguon.id, ma: (nguon.programme_code ?? null) as ProgrammeCode | null, huong: truoc!.huong as Huong, lopDuKienId: truoc!.lop_dich_id ?? null,
    mucTieu: truoc!.muc_tieu ?? null, ngayXemLai: truoc!.ngay_xem_lai ?? null, huongCu: huongNay.get(sid) ?? null, cuLaQl: false, doiTuan })));
}

function traLoTrinhTiep(p: Principal, nguon: Dong, ds: readonly CuaHv[]): void {
  if (!ds.length) return;
  for (const { ltt } of ds) if (ltt) traVe('lo_trinh_tiep_theo', ...ltt);
  const moi = ds.filter((x) => !x.ltt).map((x) => x.sid);
  if (moi.length) db().prepare(`DELETE FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${DS_JSON})`).run(nguon.id, JSON.stringify(moi));
  if (nguon.programme_code) dongBoMt0(p.userId, ds.map(({ sid, ltt }) => ({ studentId: sid, classId: nguon.id, ma: nguon.programme_code as ProgrammeCode, huong: ltt?.[0].huong ?? 'chua_quyet', mucTieu: ltt?.[0].muc_tieu ?? null })));
}
