/**
 * PR-84 (N291, chủ SP 20/12): Hoàn tác ngay sau khi lưu quyết định "Từ tuần …" (một HV hay nhiều HV — mỗi HV một bản ghi `dao`). Chỉ chụp dòng quyết định và phần đi
 * kèm của chính nó (không chụp cả chục bảng như "Ngay hôm nay"). Người khác đã sửa / huỷ, hoặc HV đã sang lớp → 409 nói ai, không đụng dữ liệu.
 */
import { db, ghiGop, tx } from '../db.ts';
import { loi, conflict, forbidden, nowIso } from '../util.ts';
import { type Principal } from '../permissions.ts';
import { GhiDao, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { dongBoMt0 } from '../fasttrack/mt0.ts';
import { dongBoCheTaiFinal } from '../normal/cuoiKhoa.ts';
import type { ProgrammeCode } from '../../../shared/domain/index.ts';
import { LOI_LENH_HEAD, duocChuyenLop, khoaLenhNguoiKhac } from './quyenChuyenLop.ts';
import { dongBoLienPhongLenh } from './lienPhongBan.ts';
import { moiHanThe } from '../duyet/yeuCau.ts';
import { boDongLuot } from './tinLuotChuyen.ts';
import { DE_XUAT_CHO, KHOA_TIN_DOI, chanChuyenLop, demLaiSapNhan, doiTuanVao, dongBoCuoiKhoa, huyMotLenh, mt0GiuaKhoa, thongBaoSapNhan } from './lenhChuyen.ts';

export const LOAI_TUAN_SAU = 'lenh.tuan_sau';
type Dong = Record<string, any>;
type Muc = { k: 'sua' | 'tao' | 'xoa'; bang: string; truoc: Dong[]; sau: Dong[] };

/** Cột của QUYẾT ĐỊNH — còn y bản vừa lưu thì Hoàn tác được. Xác nhận bàn giao, hạn, lỗi quét… không tính (GVCN vào làm bàn giao không chặn Hoàn tác). */
export const COT_QD = ['lop_dich_id', 'huong', 'boi_canh', 'tuan_bat_dau', 'muc_tieu', 'khong_cam_ket', 'ngay_thi', 'ngay_xem_lai', 'ly_do', 'reset_bac', 'nguoi_ra_lenh'] as const;
export const khacQuyetDinh = (a: Dong, b: Dong, boCot: readonly string[] = []): boolean =>
  COT_QD.some((c) => !boCot.includes(c) && (a[c] ?? null) !== (b[c] ?? null)) || (a.han_gvcn == null) !== (b.han_gvcn == null);

/** Chạy `ra` (ra / sửa quyết định của MỘT HV) có chụp để Hoàn tác — trả thêm `dao`. */
export function raLenhCoHoanTac<T extends { ok: number[] }>(p: Principal, sid: number, lopNguonId: number, ra: () => T): T & { dao?: number } {
  return ghiGop(() => tx(() => {   // Đợt 21 (N399): giao dịch gộp (db.ts)
    const conn = db();
    const g = new GhiDao(conn);
    g.sua('lenh_chuyen_lop', `student_id = ? AND trang_thai = 'cho'`, sid);
    const cu = g.muc[0]?.truoc[0] as Dong | undefined;
    if (cu?.boi_canh === 'cuoi-khoa') g.sua('ban_giao_mon', 'lenh_id = ?', cu.id);
    /* Lớp thường: quyết định Cuối khoá ghi đè Lộ trình tiếp theo và xoá nháp của GVCN → chụp để trả lại. */
    g.sua('lo_trinh_tiep_theo', 'student_id = ? AND class_id = ?', sid, lopNguonId);
    g.xoa('lo_trinh_nhap', 'student_id = ? AND class_id = ?', sid, lopNguonId);
    g.sua('yeu_cau_duyet', `${DE_XUAT_CHO} AND doi_tuong_id = ?`, sid);   // đề xuất của GVCN đóng theo lượt lưu (`dongDeXuatCho`)
    const kq = cu ? ra() : g.theoDoi('lenh_chuyen_lop', `student_id = ? AND trang_thai = 'cho'`, [sid], ra);
    if (!kq.ok.includes(sid)) return kq;
    return { ...kq, dao: luuGhiDao(conn, { loai: LOAI_TUAN_SAU, bang: 'students', id: sid, nguoi: p.userId, ghi: g }) };
  }));
}

const tenNguoi = (id: number | null | undefined) => (id ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? 'Người khác' : 'Hệ thống');

/** Trả quyết định của lượt lưu `g` về đúng trước đó: lượt TẠO → huỷ; lượt SỬA → về bản cũ. */
export function hoanTacLenhTuanSau(p: Principal, sid: number, g: BanGhiDao): { lopId: number } {
  const muc = JSON.parse(g.du_lieu) as Muc[];
  const m = muc.find((x) => x.bang === 'lenh_chuyen_lop')!;
  const sau = m.sau[0], truoc = m.k === 'sua' ? m.truoc[0] : null;
  const lopId = sau.lop_nguon_id as number;
  if (!duocChuyenLop(p, lopId)) throw chanChuyenLop();
  if (g.dao_luc) throw conflict('Thao tác này đã được hoàn tác.');
  const conn = db();
  return tx(() => {
    const l = conn.prepare('SELECT * FROM lenh_chuyen_lop WHERE id = ?').get(sau.id) as Dong | undefined;
    const hv = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(sid) as any)?.full_name ?? 'Học viên';
    if (!l || l.trang_thai === 'da_chuyen') throw loi(409, 'Không hoàn tác được: {hv} đã sang lớp mới.', { hv });
    if (l.trang_thai !== 'cho') throw loi(409, 'Không hoàn tác được: {ten} đã huỷ quyết định của {hv} sau đó.', { ten: tenNguoi(l.huy_boi), hv });
    if (khacQuyetDinh(l, sau)) throw loi(409, 'Không hoàn tác được: {ten} đã sửa quyết định của {hv} sau đó.', { ten: tenNguoi(l.nguoi_ra_lenh), hv });
    if (khoaLenhNguoiKhac(p, l)) throw forbidden(LOI_LENH_HEAD);
    const nguon = conn.prepare('SELECT * FROM classes WHERE id = ?').get(lopId) as Dong;
    const homNay = demoToday();
    if (!truoc) huyMotLenh(p, l, 'Hoàn tác');
    else {
      traVe('lenh_chuyen_lop', truoc, sau, l, { sua_luc: nowIso() });
      for (const b of muc.filter((x) => x.bang === 'ban_giao_mon')) b.truoc.forEach((d, i) => traVe('ban_giao_mon', d, b.sau[i]));
      const nhuCu = { sid, len: truoc.huong === 'fast_track', tuLen: l.huong === 'fast_track', mucTieu: truoc.muc_tieu ?? null, doiTuan: doiTuanVao(l as any, truoc.tuan_bat_dau), mo: true };
      if (truoc.boi_canh === 'cuoi-khoa') dongBoCuoiKhoa(p, { ...l, ...truoc }, nhuCu.doiTuan);
      else if (l.boi_canh === 'cuoi-khoa') dongBoCheTaiFinal(p, lopId, [sid]);
      if (truoc.boi_canh === 'giua-khoa') mt0GiuaKhoa(p, lopId, [nhuCu]);
      /* Tin "đã đổi quyết định" của lượt vừa hoàn tác: quyết định về như cũ thì gỡ. */
      conn.prepare('DELETE FROM notifications WHERE user_id = ? AND dedup_key GLOB ? AND created_at >= ?').run(truoc.nguoi_ra_lenh, KHOA_TIN_DOI(l.id, '*'), truoc.sua_luc);
      writeAudit({ actorUserId: p.userId, action: 'lenh_chuyen.sua', entityType: 'student', entityId: sid, entityLabel: hv,
        before: { huong: l.huong, tuan: l.tuan_bat_dau }, after: { huong: truoc.huong, tuan: truoc.tuan_bat_dau, _hoan: true } });
    }
    /* Lượt vừa hoàn tác là quyết định Cuối khoá → Lộ trình tiếp theo, nháp của GVCN và MT0 về như trước. */
    if (sau.boi_canh === 'cuoi-khoa' && truoc?.boi_canh !== 'cuoi-khoa' && !nguon.is_fast_track) traLoTrinhTiep(p, sid, nguon, muc);
    for (const n of muc.filter((x) => x.bang === 'lo_trinh_nhap').flatMap((x) => x.truoc)) {
      const cot = Object.keys(n).filter((c) => c !== '__r' && c !== 'id');
      conn.prepare(`INSERT OR IGNORE INTO lo_trinh_nhap (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((c) => n[c]));
    }
    boDongLuot({ sid, tu: sau.sua_luc });   // N295 ㉕
    dongBoLienPhongLenh([l.id], p.userId, { hoanTac: true });
    if (truoc?.lop_dich_id !== l.lop_dich_id && l.lop_dich_id) demLaiSapNhan(p, nguon as { id: number; code: string }, [{ lop: l.lop_dich_id, lenh: l.id, sid }], homNay);
    if (truoc?.lop_dich_id) {
      const d = conn.prepare('SELECT id, code, branch_id FROM classes WHERE id = ?').get(truoc.lop_dich_id) as Dong;
      thongBaoSapNhan(p, nguon, [d.id], new Map([[d.id, d]]), homNay, true);
    }
    const dx = muc.find((x) => x.bang === 'yeu_cau_duyet');
    /* GVCN đã gửi đề xuất mới trong lúc đó → giữ cái mới (mỗi HV một đề xuất chờ). */
    if (dx && !conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE ${DE_XUAT_CHO} AND doi_tuong_id = ?`).get(sid)) { traVe('yeu_cau_duyet', dx.truoc[0], dx.sau[0]); goTinDeXuat(dx.truoc); }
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

function traLoTrinhTiep(p: Principal, sid: number, nguon: Dong, muc: Muc[]): void {
  const conn = db();
  const ltt = muc.find((x) => x.bang === 'lo_trinh_tiep_theo');
  if (ltt) traVe('lo_trinh_tiep_theo', ltt.truoc[0], ltt.sau[0]);
  else conn.prepare('DELETE FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?').run(sid, nguon.id);
  if (nguon.programme_code) dongBoMt0(p.userId, [{ studentId: sid, classId: nguon.id, ma: nguon.programme_code as ProgrammeCode, huong: ltt?.truoc[0].huong ?? 'chua_quyet', mucTieu: ltt?.truoc[0].muc_tieu ?? null }]);
}
