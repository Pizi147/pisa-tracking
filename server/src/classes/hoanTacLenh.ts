/**
 * PR-84 (N291, chủ SP 20/12): Hoàn tác ngay sau khi lưu quyết định "Từ tuần …" (panel: mỗi HV một bản ghi `dao`; Đợt 22b: chốt Cuối khoá — cả lô một bản ghi). Chỉ chụp dòng quyết định và phần đi
 * kèm của chính nó (không chụp cả chục bảng như "Ngay hôm nay"). Người khác đã sửa / huỷ, hoặc HV đã sang lớp → 409 nói ai, không đụng dữ liệu.
 */
import { DS_JSON, chenNhieuDong, db, ghiGop, tx } from '../db.ts';
import { loi, conflict, forbidden, nowIso } from '../util.ts';
import { type Principal } from '../permissions.ts';
import { GhiDao, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAuditLo } from '../platform/audit.ts';
import { dongBoMt0 } from '../fasttrack/mt0.ts';
import { dongBoCheTaiFinal } from '../normal/cuoiKhoa.ts';
import type { Huong, ProgrammeCode } from '../../../shared/domain/index.ts';
import { dongBoTuLenh } from './loTrinhTiep.ts';
import { LOI_LENH_HEAD, duocChuyenLop, khoaLenhNguoiKhac } from './quyenChuyenLop.ts';
import { dongBoLienPhongLenh, gomHanCu, traHanNhanTin } from './lienPhongBan.ts';
import { tinLenhMoViecChinh } from '../worklist/tuyenChinh.ts';
import { moiHanThe } from '../duyet/yeuCau.ts';
import { boDongLuot } from './tinLuotChuyen.ts';
import { DE_XUAT_CHO, KHOA_TIN_DOI, chanChuyenLop, demLaiSapNhan, doiTuanVao, huyCacLenh, mt0GiuaKhoa, thongBaoSapNhan } from './lenhChuyen.ts';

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
  const sids = [vao].flat(), ds = JSON.stringify(sids), em = `student_id IN (${DS_JSON})`, CHO = `${em} AND trang_thai = 'cho'`;
  return ghiGop(() => tx(() => {   // Đợt 21 (N399): giao dịch gộp (db.ts)
    const conn = db();
    const g = new GhiDao(conn);
    g.sua('lenh_chuyen_lop', CHO, ds);
    const cu = (g.muc[0]?.truoc ?? []) as Dong[], ck = cu.filter((l) => l.boi_canh === 'cuoi-khoa').map((l) => l.id);
    if (ck.length) g.sua('ban_giao_mon', `lenh_id IN (${DS_JSON})`, JSON.stringify(ck));
    /* Lớp thường: quyết định Cuối khoá ghi đè Lộ trình tiếp theo và xoá nháp của GVCN → chụp để trả lại. */
    g.sua('lo_trinh_tiep_theo', `${em} AND class_id = ?`, ds, lopNguonId);
    g.xoa('lo_trinh_nhap', `${em} AND class_id = ?`, ds, lopNguonId);
    g.sua('yeu_cau_duyet', `${DE_XUAT_CHO} AND doi_tuong_id IN (${DS_JSON})`, ds);   // đề xuất của GVCN đóng theo lượt lưu (`dongDeXuatCho`)
    const han = new Map<number, string>(), chay = () => gomHanCu(han, ra);   // D27-10: việc BPXL đang mở nhận thêm HV thì hạn tính lại (N430)
    const kq = cu.length === sids.length ? chay() : g.theoDoi('lenh_chuyen_lop', CHO, [ds], chay);
    if (!kq.ok.length) return kq;
    /* HV của lô không lưu được: quyết định cũ của HV đó không thuộc lượt này. */
    const ok = new Set<unknown>(kq.ok);
    for (const m of g.muc) if (m.k === 'sua' && m.bang === 'lenh_chuyen_lop') m.truoc = m.truoc.filter((l) => ok.has(l.student_id));
    g.suaDong('viec_nhan_tin', [...han].map(([id, h]) => ({ __r: id, id, han: h })));   // `traHanNhanTin` chỉ cần hạn
    return { ...kq, dao: luuGhiDao(conn, { loai: LOAI_TUAN_SAU, ...(typeof vao === 'number' ? { bang: 'students', id: vao } : { bang: 'classes', id: lopNguonId }), nguoi: p.userId, ghi: g }) };
  }));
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
    traHanNhanTin(g);
    huyCacLenh(p, ds.filter((x) => !x.truoc).map((x) => x.l), 'Hoàn tác');
    const sua = ds.flatMap((x) => (x.truoc ? [{ ...x, truoc: x.truoc }] : []));
    if (sua.length) {
      traVe('lenh_chuyen_lop', sua.map((x) => [x.truoc, x.sau]), sua.map((x) => x.l), { sua_luc: nowIso() });
      traVe('ban_giao_mon', sua.flatMap((x) => x.banGiao));
      /* Tin "đã đổi quyết định" của lượt vừa hoàn tác: quyết định về như cũ thì gỡ (khoá `KHOA_TIN_DOI`, khoảng [đầu:, đầu;) đi chỉ mục khoá). */
      conn.prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM json_each(?) j CROSS JOIN notifications n WHERE n.dedup_key >= json_extract(j.value, '$[1]') AND n.dedup_key < json_extract(j.value, '$[2]')
        AND n.user_id = json_extract(j.value, '$[0]') AND n.created_at >= json_extract(j.value, '$[3]'))`)
        .run(JSON.stringify(sua.map((x) => [x.truoc.nguoi_ra_lenh, KHOA_TIN_DOI(x.l.id, ''), KHOA_TIN_DOI(x.l.id, '').replace(/:$/, ';'), x.truoc.sua_luc])));
      writeAuditLo(sua.map((x) => ({ actorUserId: p.userId, action: 'lenh_chuyen.sua', entityType: 'student', entityId: x.sid, entityLabel: x.hv,
        before: { huong: x.l.huong, tuan: x.l.tuan_bat_dau }, after: { huong: x.truoc.huong, tuan: x.truoc.tuan_bat_dau, _hoan: true } })));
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
    const nhap = ds.flatMap((x) => x.nhap);
    if (nhap.length) {
      const cot = Object.keys(nhap[0]).filter((c) => c !== '__r' && c !== 'id');
      chenNhieuDong(`INSERT OR IGNORE INTO lo_trinh_nhap (${cot.join(', ')})`, nhap.map((n) => cot.map((c) => n[c])));
    }
    boDongLuot({ hv: ds.map((x) => ({ sid: x.sid, tu: x.sau.sua_luc })) });   // N295 ㉕
    dongBoLienPhongLenh(ds.map((x) => x.l.id as number), p.userId, { hoanTac: true, giuHan: true, tinSau: true });
    demLaiSapNhan(p, nguon as { id: number; code: string }, ds.flatMap((x) => (x.l.lop_dich_id && x.truoc?.lop_dich_id !== x.l.lop_dich_id ? [{ lop: x.l.lop_dich_id, lenh: x.l.id, sid: x.sid }] : [])), homNay, false);
    const lopCu = [...new Set(ds.map((x) => x.truoc?.lop_dich_id as number | null | undefined).filter((x): x is number => !!x))];
    if (lopCu.length) thongBaoSapNhan(p, nguon, ds.flatMap((x) => (x.truoc?.lop_dich_id ? [{ lop: x.truoc.lop_dich_id as number, sid: x.sid }] : [])), new Map((conn.prepare(`SELECT id, code, branch_id FROM classes WHERE id IN (${DS_JSON})`).all(JSON.stringify(lopCu)) as Dong[]).map((d) => [d.id, d])), homNay, { hoanTac: true });
    tinLenhMoViecChinh(ds.map((x) => x.l.id as number));
    const dx = ds.flatMap((x) => (x.deXuat ? [x.deXuat] : []));
    if (dx.length) {
      /* GVCN đã gửi đề xuất mới trong lúc đó → giữ cái mới (mỗi HV một đề xuất chờ). */
      const moi = new Set((conn.prepare(`SELECT doi_tuong_id AS s FROM yeu_cau_duyet WHERE ${DE_XUAT_CHO} AND doi_tuong_id IN (${DS_JSON})`).all(JSON.stringify(dx.map(([d]) => d.doi_tuong_id))) as Dong[]).map((r) => r.s));
      const tra = dx.filter(([d]) => !moi.has(d.doi_tuong_id));
      traVe('yeu_cau_duyet', tra);
      if (tra.length) goTinDeXuat(tra.map(([d]) => d));
    }
    conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ?').run(nowIso(), p.userId, g.id);
    return { lopId };
  });
}

/** Đề xuất vừa chờ lại → gỡ tin "Tự đóng" đã gửi người đề xuất (duyệt sau đó còn gửi được tin mới — cùng khoá); hạn duyệt đã qua thì tính lại từ hôm nay. */
export function goTinDeXuat(the: readonly Dong[]): void {
  if (!the.length) return;
  db().prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM json_each(?) j CROSS JOIN notifications n WHERE n.dedup_key = json_extract(j.value, '$[1]') AND n.user_id = json_extract(j.value, '$[0]'))`)
    .run(JSON.stringify(the.map((y) => [y.nguoi_xin, `duyet_ket_qua:${y.id}`])));
  moiHanThe(the.map((y) => y.id as number));
}

/** Trả từng cột lượt lưu đã đổi mà hiện tại còn y bản vừa lưu (cột người khác đã ghi tiếp thì giữ). Mỗi nhóm dòng cùng cột đổi một câu ghi, không theo số dòng. */
function traVe(bang: string, cap: readonly [Dong, Dong][], nay?: readonly Dong[], them: Dong = {}): void {
  if (!cap.length) return;
  const hienTai = new Map((nay ?? (db().prepare(`SELECT * FROM ${bang} WHERE id IN (${DS_JSON})`).all(JSON.stringify(cap.map(([d]) => d.id))) as Dong[])).map((l) => [l.id, l]));
  const nhom = new Map<string, { cot: string[]; dong: unknown[][] }>();
  for (const [truoc, sau] of cap) {
    const l = hienTai.get(truoc.id);
    if (!l) continue;
    const cot = Object.keys(truoc).filter((c) => c !== '__r' && !(c in them) && truoc[c] !== sau[c] && l[c] === sau[c]);
    if (!cot.length && !Object.keys(them).length) continue;
    const k = cot.join();
    (nhom.get(k) ?? nhom.set(k, { cot, dong: [] }).get(k)!).dong.push([truoc.id, ...cot.map((c) => truoc[c]), ...Object.values(them)]);
  }
  for (const { cot, dong } of nhom.values()) db().prepare(`UPDATE ${bang} SET ${[...cot, ...Object.keys(them)].map((c, i) => `${c} = json_extract(j.value, '$[${i + 1}]')`).join(', ')}
    FROM json_each(?) j WHERE ${bang}.id = json_extract(j.value, '$[0]')`).run(JSON.stringify(dong));
}

/** Quyết định trước lượt cũng là Cuối khoá → Lộ trình tiếp theo + MT0 theo quyết định đó (như `dongBoCuoiKhoa`, một lần cho cả lô). */
function theoQuyetDinhCu(p: Principal, nguon: Dong, ds: readonly (CuaHv & { doiTuan: boolean })[]): void {
  if (!ds.length) return;
  const huongNay = new Map((db().prepare(`SELECT student_id AS s, huong FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${DS_JSON})`).all(nguon.id, JSON.stringify(ds.map((x) => x.sid))) as Dong[]).map((r) => [r.s, r.huong as Huong]));
  dongBoTuLenh(p, ds.map(({ sid, truoc, doiTuan }) => ({ studentId: sid, classId: nguon.id, ma: (nguon.programme_code ?? null) as ProgrammeCode | null, huong: truoc!.huong as Huong, lopDuKienId: truoc!.lop_dich_id ?? null,
    mucTieu: truoc!.muc_tieu ?? null, ngayXemLai: truoc!.ngay_xem_lai ?? null, huongCu: huongNay.get(sid) ?? null, cuLaQl: false, doiTuan })));
  /* `dongBoTuLenh` giữ cột quyết định cũ để trống (ngày xem lại, Target…) → trả nốt cột còn y bản lượt vừa hoàn tác ghi. */
  traVe('lo_trinh_tiep_theo', ds.flatMap((x) => (x.ltt ? [x.ltt] : [])));
}

function traLoTrinhTiep(p: Principal, nguon: Dong, ds: readonly CuaHv[]): void {
  if (!ds.length) return;
  traVe('lo_trinh_tiep_theo', ds.flatMap((x) => (x.ltt ? [x.ltt] : [])));
  const moi = ds.filter((x) => !x.ltt).map((x) => x.sid);
  if (moi.length) db().prepare(`DELETE FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${DS_JSON})`).run(nguon.id, JSON.stringify(moi));
  if (nguon.programme_code) dongBoMt0(p.userId, ds.map(({ sid, ltt }) => ({ studentId: sid, classId: nguon.id, ma: nguon.programme_code as ProgrammeCode, huong: ltt?.[0].huong ?? 'chua_quyet', mucTieu: ltt?.[0].muc_tieu ?? null })));
}
