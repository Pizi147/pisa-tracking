/**
 * Đợt 42d-1 (N496 ⑤, N501 ③) · GHI TIẾN ĐỘ TRÊN LỚP TỪ LƯỚI: một đường ghi theo lô (một HV hay cả lớp đều một request, số câu không theo số HV), một đường Hoàn tác.
 *  · Mỗi HV × kỹ năng × tuần có MỘT nhận xét và 0, 1 hoặc nhiều bài. Bài của cả lớp = `bai_chung` + một dòng `bai_tren_lop` mỗi HV có điểm; bài riêng = dòng không gắn bài chung.
 *  · Nhận xét ghi vào dòng đang mang nhận xét, chưa có thì một dòng không bài. Bỏ điểm hoặc xoá bài mà dòng còn nhận xét: chỉ bỏ phần bài, giữ dòng.
 *  · N265 đụng độ: mỗi ô gửi kèm mốc. Một ô lệch mốc → 409; cả lô thì ô lệch vào `bo`, ô khác vẫn ghi.
 *  · Mỗi lần ghi là một LƯỢT: nhật ký `tien_do_lop.luot` giữ dòng trước và sau (đủ người, giờ); Hoàn tác lấy từ đó, không tin web, và chỉ khi mọi dòng còn đúng như lúc ghi xong.
 * Quyền = `cotCua` như ô của lớp. Không sinh việc, không báo tin.
 */
import { DS_JSON, chenNhieuDong, db, tx } from '../db.ts';
import {
  BAI_LOP_NHAN_XET_TOI_DA, BAI_LOP_TEN_TOI_DA, BAI_LOP_THANG_TOI_DA, PERMISSIONS, THANG_BAND_TRONG, gioVnHm, gopNhanXet, kieuBai, kiemBand, mocO, tuanLich, type KieuBai,
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, chuTuDo, isIsoDate, loi, nowIso, toInt } from '../util.ts';
import { require_, type Principal } from '../permissions.ts';
import { writeAudit, writeAuditLo } from '../platform/audit.ts';
import { mondayOf } from '../platform/week.ts';
import { anhBai } from '../students/baiTrenLop.ts';
import { cotCua, docLop } from './gopYTuan.ts';
import { cauBaiChung, cauBaiLop, traBaiChung, traBaiLop } from './tienDoLop.ts';

const COT = ['id', 'student_id', 'class_id', 'skill', 'ten_bai', 'diem', 'thang', 'band', 'tuan', 'nhan_xet', 'ghi_boi', 'ghi_luc', 'sua_boi', 'sua_luc', 'bai_chung_id', 'khong_lam'] as const;
type Dong = {
  id: number | null; student_id: number; class_id: number; skill: string; ten_bai: string | null; diem: number | null; thang: number | null; band: number | null; tuan: string;
  nhan_xet: string | null; ghi_boi: number | null; ghi_luc: string; sua_boi: number | null; sua_luc: string | null; bai_chung_id: number | null; khong_lam: number;
};
const COT_BC = ['id', 'class_id', 'skill', 'tuan', 'ten', 'kieu', 'thang', 'ghi_boi', 'ghi_luc', 'sua_boi', 'sua_luc'] as const;
type BaiChung = {
  id: number | null; class_id: number; skill: string; tuan: string; ten: string; kieu: KieuBai; thang: number | null; ghi_boi: number | null; ghi_luc: string; sua_boi: number | null; sua_luc: string | null;
};
type Doi = { truoc: Dong | null; sau: Dong | null };
type DoiBc = { truoc: BaiChung | null; sau: BaiChung | null };
/** Điểm của một ô: số · '-' không làm · true đã làm (bài không điểm) · null trống. */
type Gt = number | '-' | true | null;

const chi = <T extends object>(r: any, cot: readonly string[]): T => Object.fromEntries(cot.map((c) => [c, r[c] ?? null])) as T;
const nhuNhau = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const moc = (d: { ghi_luc: string; sua_luc: string | null } | null | undefined) => (d ? d.sua_luc ?? d.ghi_luc : null);
/** Bỏ phần bài của một dòng: còn nhận xét thì giữ dòng, không thì xoá. */
const boBai = (d: Dong): Dong | null => (!d.nhan_xet ? null : { ...d, ten_bai: null, diem: null, thang: null, band: null, bai_chung_id: null, khong_lam: 0 });
const gtCua = (d: Dong | null | undefined, kieu: KieuBai): Gt => (!d ? null : d.khong_lam ? '-' : kieu === 'khong' ? true : d.diem ?? d.band);
const ketQua = (kieu: KieuBai, thang: number | null, gt: Gt) => ({
  diem: kieu === 'diem' && typeof gt === 'number' ? gt : null,
  thang: kieu === 'diem' ? thang : kieu === 'band' && typeof gt !== 'number' ? THANG_BAND_TRONG : null,
  band: kieu === 'band' && typeof gt === 'number' ? gt : null, khong_lam: gt === '-' ? 1 : 0,
});

/** Lớp, tuần, kỹ năng, quyền ghi cột — phạm vi lớp trước, đầu vào sau (như ô của lớp). */
function cua(p: Principal, classId: number, skill: unknown, tuanVao: unknown) {
  const today = demoToday(), c = docLop(classId);
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  if (!isIsoDate(tuanVao)) throw badRequest('Tuần không hợp lệ.');
  const tuan = mondayOf(tuanVao);
  if (tuan > mondayOf(today)) throw badRequest('Chưa tới tuần này — chỉ ghi từ tuần này trở về trước.');
  if (typeof skill !== 'string') throw badRequest('Thiếu kỹ năng.');
  const k = cotCua(p, c, today, true).find((x) => x.skill === skill);
  if (!k) throw badRequest('Kỹ năng không thuộc lớp này.');
  if (!k.ghiDuoc) throw loi(403, 'Bạn không ghi được tiến độ {nhan} của lớp {code} — chỉ GV dạy {nhan2}, GVCN hoặc Head.', { nhan: k.nhan, code: c.code, nhan2: k.nhan });
  const nhanTuan = `${tuanLich(tuan, today)} · ${k.nhan}`;
  return { classId, skill, tuan, kn: k.nhan, nhanTuan, nhanHv: `${c.code} · ${nhanTuan}`, uid: p.userId };
}
type Cua = ReturnType<typeof cua>;

function docBai(ten: unknown, kieu: unknown, thang: unknown) {
  const t = chuTuDo(ten ?? null, 'Tên bài', BAI_LOP_TEN_TOI_DA);
  if (!t) throw badRequest('Ghi tên bài.');
  if (kieu !== 'diem' && kieu !== 'band' && kieu !== 'khong') throw badRequest('Cách chấm không hợp lệ.');
  if (kieu === 'diem' && (typeof thang !== 'number' || !Number.isFinite(thang) || thang <= 0 || thang > BAI_LOP_THANG_TOI_DA)) {
    throw loi(400, 'Thang điểm phải lớn hơn 0 và không quá {BAI_LOP_THANG_TOI_DA}.', { BAI_LOP_THANG_TOI_DA });
  }
  return { ten: t, kieu: kieu as KieuBai, thang: kieu === 'diem' ? thang as number : null };
}
function kiemGt(gt: unknown, kieu: KieuBai, thang: number | null): Gt {
  if (gt === null || gt === undefined) return null;
  if (kieu === 'khong') { if (gt === true) return true; throw badRequest('Bài không điểm chỉ đánh dấu đã làm.'); }
  if (gt === '-') return '-';
  if (typeof gt !== 'number' || !Number.isFinite(gt)) throw loi(400, '{ten} phải là số.', { ten: kieu === 'diem' ? 'Điểm' : 'Band' });
  if (kieu === 'diem') { if (gt < 0 || gt > thang!) throw loi(400, 'Điểm phải từ 0 tới {thang}.', { thang: thang! }); } else { const sai = kiemBand(gt); if (sai) throw badRequest(sai); }
  return gt;
}
/** Danh sách ô của một lô: mỗi HV một ô, mọi HV thuộc lớp (một câu cho cả lô). */
function docO(o: unknown, classId: number): { hv: number; moc?: string | null; [k: string]: unknown }[] {
  if (!Array.isArray(o) || !o.length || o.length > 500) throw badRequest('Danh sách học viên không hợp lệ.');
  const ds = o.map((x) => (x && typeof x === 'object' ? { ...x, hv: toInt((x as any).hv) } : { hv: null })) as { hv: number; moc?: any }[];
  if (ds.some((x) => !x.hv || (x.moc !== undefined && x.moc !== null && typeof x.moc !== 'string')) || new Set(ds.map((x) => x.hv)).size !== ds.length) throw badRequest('Danh sách học viên không hợp lệ.');
  const n = (db().prepare(`SELECT COUNT(DISTINCT student_id) AS n FROM enrollments WHERE class_id = ? AND student_id IN (${DS_JSON})`).get(classId, JSON.stringify(ds.map((x) => x.hv))) as { n: number }).n;
  if (n !== ds.length) throw badRequest('Học viên không học lớp này.');
  return ds;
}

/** POST /classes/:id/tien-do/ghi { skill, tuan, viec, … } — xem kế hoạch 42d Việc 3. Trả lượt, HV đã ghi, HV bị bỏ vì người khác vừa sửa, và bản mới của kỹ năng × tuần đó. */
export function ghiLoTienDo(p: Principal, classId: number, body: Record<string, unknown>) {
  const ct = cua(p, classId, body.skill, body.tuan);
  /* Đọc và so mốc TRONG giao dịch (BEGIN IMMEDIATE): hai GV ghi cùng lúc thì lượt sau thấy bản của lượt trước. */
  return tx(() => {
    const tho = cauBaiLop(classId, [ct.tuan], ct.skill), ds = tho.map((r) => chi<Dong>(r, COT)), dsBc = cauBaiChung(classId, ct.tuan, ct.skill).map((r) => chi<BaiChung>(r, COT_BC));
    const luc = nowIso(), sua = { sua_boi: p.userId, sua_luc: luc };
    const dongMoi = (hv: number, them: Partial<Dong>): Dong => ({
      id: null, student_id: hv, class_id: classId, skill: ct.skill, ten_bai: null, diem: null, thang: null, band: null, tuan: ct.tuan, nhan_xet: null,
      ghi_boi: p.userId, ghi_luc: luc, sua_boi: null, sua_luc: null, bai_chung_id: null, khong_lam: 0, ...them,
    });
    const boDong = (d: Dong) => { const m = boBai(d); return m && { ...m, ...sua }; };
    const doi: Doi[] = [], bo: { hv: number; nguoi: string | null; luc: string | null; toi: boolean }[] = [];
    let bc: DoiBc | null = null;
    const lech = (hv: number, cu: Dong[]) => {
      const l = mocO(cu.map((d) => ({ ghiLuc: d.ghi_luc, suaLuc: d.sua_luc }))), r = tho.find((x) => cu.some((d) => d.id === x.id) && moc(x) === l);
      bo.push({ hv, nguoi: r ? r.sua_ten ?? r.ghi_ten : null, luc: l, toi: !!r && (r.sua_boi ?? r.ghi_boi) === p.userId });
    };
    const timBc = (id: unknown) => {
      const b = dsBc.find((x) => x.id === toInt(id));
      if (!b) throw loi(409, 'Bài này vừa bị xoá.', undefined, { matBai: true, ...traLai(ct) });
      return b;
    };
    const timRieng = (id: unknown, mocGui: unknown) => {
      const r = ds.find((x) => x.id === toInt(id) && x.bai_chung_id === null);
      if (!r) throw loi(409, 'Bài này vừa bị xoá.', undefined, { matBai: true, ...traLai(ct) });
      if (mocGui !== undefined && mocGui !== moc(r)) lech(r.student_id, [r]);
      return r;
    };

    switch (body.viec) {
      case 'diem': {
        const o = docO(body.o, classId), b = body.bai !== undefined ? timBc(body.bai) : null;
        const r = b ? null : timRieng(body.dong, undefined);
        if (r && (o.length !== 1 || o[0].hv !== r.student_id)) throw badRequest('Danh sách học viên không hợp lệ.');
        const kieu = b ? b.kieu : kieuBai(r!), thang = b ? b.thang : r!.thang;
        /* Bài vừa đổi thang ở máy khác: số GV gõ theo thang cũ không được ghi vào thang mới. */
        if (b && ((body.kieu !== undefined && body.kieu !== kieu) || (body.thang !== undefined && (body.thang ?? null) !== thang))) throw loi(409, 'Bài vừa đổi cách chấm. Xem lại rồi gõ lại.', undefined, { matBai: true, ...traLai(ct) });
        for (const x of o) {
          const gt = kiemGt(x.gt, kieu, thang), cu = r ?? ds.find((d) => d.bai_chung_id === b!.id && d.student_id === x.hv) ?? null;
          if (gtCua(cu, kieu) === gt) continue;
          if (x.moc !== undefined && (x.moc ?? null) !== moc(cu)) { lech(x.hv, cu ? [cu] : []); continue; }
          if (gt === null && b) doi.push({ truoc: cu, sau: boDong(cu!) });
          else doi.push({ truoc: cu, sau: cu ? { ...cu, ...ketQua(kieu, thang, gt), ...sua } : dongMoi(x.hv, { ten_bai: b!.ten, bai_chung_id: b!.id, ...ketQua(kieu, thang, gt) }) });
        }
        break;
      }
      case 'nhan-xet': {
        for (const x of docO(body.o, classId)) {
          const co = ds.filter((d) => d.student_id === x.hv && d.nhan_xet), cu = gopNhanXet(co.map((d) => ({ nhanXet: d.nhan_xet })));
          const chu = chuTuDo(x.chu ?? null, 'Nhận xét', BAI_LOP_NHAN_XET_TOI_DA, cu);
          if ((chu ?? '') === cu) continue;
          if (x.moc !== undefined && (x.moc ?? null) !== mocO(co.map((d) => ({ ghiLuc: d.ghi_luc, suaLuc: d.sua_luc })))) { lech(x.hv, co); continue; }
          if (!co.length) { doi.push({ truoc: null, sau: dongMoi(x.hv, { nhan_xet: chu }) }); continue; }
          /* Ô cũ có nhiều nhận xét: chữ mới gộp vào dòng đầu, dòng kia để trống (dòng chỉ có nhận xét thì xoá). */
          co.forEach((d, i) => { const m = i ? null : chu, coBai = d.ten_bai !== null || d.diem !== null || d.band !== null; doi.push({ truoc: d, sau: m || coBai ? { ...d, nhan_xet: m, ...sua } : null }); });
        }
        break;
      }
      case 'bai': {
        const x = docBai(body.ten, body.kieu, body.thang);
        if (body.dong !== undefined) {
          const r = timRieng(body.dong, body.moc);
          if (bo.length) break;
          const m = { ...r, ten_bai: x.ten, ...ketQua(x.kieu, x.thang, x.kieu === 'khong' ? true : kiemGt(body.gt, x.kieu, x.thang)) };
          if (!nhuNhau(m, r)) doi.push({ truoc: r, sau: { ...m, ...sua } });
        } else if (body.id !== undefined) {
          const b = timBc(body.id), cuaB = ds.filter((d) => d.bai_chung_id === b.id);
          if (body.moc !== undefined && body.moc !== moc(b)) throw loi(409, 'Bài vừa đổi cách chấm. Xem lại rồi gõ lại.', undefined, { matBai: true, ...traLai(ct) });
          if (b.ten === x.ten && b.kieu === x.kieu && b.thang === x.thang) break;
          const qua = x.kieu === 'diem' && b.kieu === 'diem' ? cuaB.filter((d) => d.diem !== null && d.diem > x.thang!).length : 0;
          if (qua) throw loi(400, '{n} HV có điểm trên {thang}', { n: qua, thang: x.thang! });
          bc = { truoc: b, sau: { ...b, ...x, ...sua } };
          /* Đổi cách chấm: điểm cũ không quy sang được → bỏ (giữ "không làm" và nhận xét), Hoàn tác trả lại hết. */
          for (const d of cuaB) {
            const giu = b.kieu === x.kieu ? gtCua(d, b.kieu) : d.khong_lam && x.kieu !== 'khong' ? '-' as const : null;
            const m = giu === null ? boBai(d) : { ...d, ten_bai: x.ten, ...ketQua(x.kieu, x.thang, giu) };
            doi.push({ truoc: d, sau: m && { ...m, ...sua } });
          }
        } else if (body.hv !== undefined) {
          const o = docO(Array.isArray(body.hv) ? body.hv.map((hv) => ({ hv })) : null, classId);
          if (body.gt !== undefined && body.gt !== null && o.length !== 1) throw badRequest('Danh sách học viên không hợp lệ.');
          for (const { hv } of o) doi.push({ truoc: null, sau: dongMoi(hv, { ten_bai: x.ten, ...ketQua(x.kieu, x.thang, x.kieu === 'khong' ? true : kiemGt(body.gt, x.kieu, x.thang)) }) });
        } else bc = { truoc: null, sau: { id: null, class_id: classId, skill: ct.skill, tuan: ct.tuan, ...x, ghi_boi: p.userId, ghi_luc: luc, sua_boi: null, sua_luc: null } };
        break;
      }
      case 'xoa-bai': {
        const b = timBc(body.id);
        bc = { truoc: b, sau: null };
        for (const d of ds) if (d.bai_chung_id === b.id) doi.push({ truoc: d, sau: boDong(d) });
        break;
      }
      case 'xoa-rieng': {
        const r = timRieng(body.dong, body.moc);
        if (!bo.length) doi.push({ truoc: r, sau: boDong(r) });
        break;
      }
      default: throw badRequest('Việc không hợp lệ.');
    }

    if (!doi.length && !bc) {
      if (bo.length === 1 && (!Array.isArray(body.o) || body.o.length === 1)) {
        const x = bo[0], gio = gioVnHm(x.luc), bao = !x.luc ? '{nguoi} vừa xoá' : x.toi ? 'Bạn vừa sửa lúc {luc}' : '{nguoi} vừa sửa lúc {luc}';
        throw loi(409, bao, { nguoi: x.nguoi ?? 'Người khác', luc: gio }, { xungDot: true, nguoi: x.nguoi, luc: x.luc, o: tho.filter((r) => r.student_id === x.hv).map((r) => traBaiLop(r, true)), ...traLai(ct) });
      }
      return { luot: null, ghi: [] as number[], bo, ...traLai(ct) };
    }
    const { baiChung } = apDung(doi, bc);
    const sau = cauBaiLop(classId, [ct.tuan], ct.skill), daXoa = new Set(doi.flatMap((d) => (d.truoc && !d.sau ? [d.truoc.id] : [])));
    /* Dòng vừa thêm chưa có id trong `doi`: mỗi HV thêm nhiều nhất một dòng mỗi lô. Id của dòng vừa xoá có thể được dùng lại ngay cho dòng thêm. */
    const cu = new Set(ds.flatMap((d) => (daXoa.has(d.id) ? [] : [d.id])));
    const moiCua = new Map(sau.filter((r) => !cu.has(r.id)).map((r) => [r.student_id as number, r]));
    const xong: Doi[] = doi.map((d) => ({ truoc: d.truoc, sau: d.sau && chi<Dong>(d.sau.id ? sau.find((r) => r.id === d.sau!.id) : moiCua.get(d.sau.student_id), COT) }));
    nhatKyHv(ct, xong);
    const luot = writeAudit({
      actorUserId: p.userId, action: 'tien_do_lop.luot', entityType: 'class', entityId: classId, entityLabel: ct.nhanTuan,
      before: { ds: xong.map((d) => d.truoc), bc: bc?.truoc ?? null }, after: { skill: ct.skill, tuan: ct.tuan, ds: xong.map((d) => d.sau), bc: baiChung },
    });
    return { luot, ghi: [...new Set(doi.map((d) => (d.truoc ?? d.sau)!.student_id))], bo, baiMoi: bc && !bc.truoc ? baiChung!.id : null, ...traLai(ct, sau) };
  });
}

/** POST /classes/:id/tien-do/hoan-tac { luot } — trả mọi ô của một lượt về đúng bản trước (số, người ghi, giờ). Có ô đã đổi sau lượt đó → 409, không trả ô nào. */
export function hoanTacLuotTienDo(p: Principal, classId: number, body: Record<string, unknown>) {
  const a = db().prepare(`SELECT actor_user_id, before_json, after_json FROM audit_logs WHERE id = ? AND action = 'tien_do_lop.luot' AND entity_type = 'class' AND entity_id = ?`)
    .get(toInt(body.luot) ?? 0, classId) as { actor_user_id: number; before_json: string; after_json: string } | undefined;
  if (!a) throw badRequest('Không còn gì để hoàn tác.');
  const truoc = JSON.parse(a.before_json) as { ds: (Dong | null)[]; bc: BaiChung | null }, sau = JSON.parse(a.after_json) as { skill: string; tuan: string; ds: (Dong | null)[]; bc: BaiChung | null };
  const ct = cua(p, classId, sau.skill, sau.tuan);
  if (a.actor_user_id !== p.userId) throw loi(403, 'Chỉ người vừa ghi mới hoàn tác được.');
  return tx(() => {
    const nay = cauBaiLop(classId, [ct.tuan], ct.skill).map((r) => chi<Dong>(r, COT)), bcNay = cauBaiChung(classId, ct.tuan, ct.skill).map((r) => chi<BaiChung>(r, COT_BC));
    const theoId = new Map(nay.map((d) => [d.id, d])), cuaLuot = new Set(sau.ds.flatMap((d) => (d ? [d.id] : [])));
    const doiSau = truoc.ds.some((t) => {
      /* Bài chung của dòng sắp trả lại phải còn và chưa đổi tên, thang (trừ khi chính lượt này đổi / xoá bài). */
      if (!t || t.bai_chung_id === null || truoc.bc) return false;
      const b = bcNay.find((x) => x.id === t.bai_chung_id);
      return !b || b.ten !== t.ten_bai || b.kieu !== kieuBai(t) || (b.kieu === 'diem' && b.thang !== t.thang);
    }) || sau.ds.some((d, i) => {
      if (d) return !nhuNhau(theoId.get(d.id), d);
      /* Lượt đã xoá dòng này: nay ô đó có dòng mới (điểm cùng bài, hoặc nhận xét) là đã có người ghi tiếp. */
      const t = truoc.ds[i]!;
      return nay.some((x) => x.student_id === t.student_id && !cuaLuot.has(x.id) && ((t.bai_chung_id !== null && x.bai_chung_id === t.bai_chung_id) || (!!t.nhan_xet && !!x.nhan_xet)));
    }) || (!!sau.bc && !nhuNhau(bcNay.find((b) => b.id === sau.bc!.id), sau.bc)) || (!!(sau.bc ?? truoc.bc) && nay.some((x) => x.bai_chung_id === (sau.bc ?? truoc.bc)!.id && !cuaLuot.has(x.id)))
      || (!sau.bc && !!truoc.bc && bcNay.some((b) => b.id === truoc.bc!.id && nhuNhau(b, truoc.bc)));
    if (doiSau) throw loi(409, 'Có ô đã đổi sau lần ghi này nên không hoàn tác.', undefined, { xungDot: true, ...traLai(ct) });
    const doi: Doi[] = sau.ds.map((d, i) => ({ truoc: d, sau: truoc.ds[i] }));
    apDung(doi, sau.bc || truoc.bc ? { truoc: sau.bc, sau: truoc.bc } : null);
    nhatKyHv(ct, doi);
    writeAudit({ actorUserId: p.userId, action: 'tien_do_lop.hoan_tac', entityType: 'class', entityId: classId, entityLabel: ct.nhanTuan, after: { luot: toInt(body.luot) } });
    return { ghi: [...new Set(doi.map((d) => (d.truoc ?? d.sau)!.student_id))], ...traLai(ct) };
  });
}

/** Bản mới của kỹ năng × tuần vừa ghi (web vẽ lại từ đây, không GET). */
const traLai = (ct: Cua, bai = cauBaiLop(ct.classId, [ct.tuan], ct.skill)) =>
  ({ bai: bai.map((r) => traBaiLop(r, true)), baiChung: cauBaiChung(ct.classId, ct.tuan, ct.skill).map((r) => traBaiChung(r, true)) });

/** Ghi mọi thay đổi bằng số câu cố định: bài chung, xoá, thêm + sửa. Dòng khôi phục giữ id cũ, trừ khi id đó đã được dòng khác dùng lại. */
function apDung(doi: Doi[], bc: DoiBc | null): { baiChung: BaiChung | null } {
  const conn = db();
  const biDung = (bang: string, ids: number[]) => new Set(ids.length ? (conn.prepare(`SELECT id FROM ${bang} WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids)) as { id: number }[]).map((r) => r.id) : []);
  let baiChung = bc?.sau ?? null;
  if (bc?.sau && bc.truoc) conn.prepare('UPDATE bai_chung SET ten = ?, kieu = ?, thang = ?, sua_boi = ?, sua_luc = ? WHERE id = ?').run(bc.sau.ten, bc.sau.kieu, bc.sau.thang, bc.sau.sua_boi, bc.sau.sua_luc, bc.sau.id);
  else if (bc?.sau) {
    const x = bc.sau, id = x.id !== null && !biDung('bai_chung', [x.id]).size ? x.id : null;
    baiChung = { ...x, id: Number(conn.prepare(`INSERT INTO bai_chung (${COT_BC.join(', ')}) VALUES (${COT_BC.map(() => '?').join(',')})`).run(...COT_BC.map((c) => (c === 'id' ? id : x[c]))).lastInsertRowid) };
  }
  const xoa = doi.filter((d) => d.truoc && !d.sau).map((d) => d.truoc!.id);
  if (xoa.length) conn.prepare(`DELETE FROM bai_tren_lop WHERE id IN (${DS_JSON})`).run(JSON.stringify(xoa));
  const khoiPhuc = biDung('bai_tren_lop', doi.flatMap((d) => (!d.truoc && d.sau?.id ? [d.sau.id] : [])));
  chenNhieuDong(`INSERT INTO bai_tren_lop (${COT.join(', ')})`, doi.flatMap((d) => (d.sau ? [COT.map((c) => {
    if (c === 'id') return !d.truoc && d.sau!.id && khoiPhuc.has(d.sau!.id) ? null : d.sau!.id;
    return c === 'bai_chung_id' && bc?.sau && !bc.truoc && d.sau!.bai_chung_id === bc.sau.id ? baiChung!.id : d.sau![c];
  })] : [])), ` ON CONFLICT(id) DO UPDATE SET ${COT.slice(1).map((c) => `${c} = excluded.${c}`).join(', ')}`);
  if (bc && !bc.sau) conn.prepare('DELETE FROM bai_chung WHERE id = ?').run(bc.truoc!.id);
  return { baiChung };
}

/** Lịch sử từng HV như khi ghi ở Hồ sơ HV (một câu cho cả lô). */
function nhatKyHv(ct: Cua, doi: Doi[]): void {
  const anh = (d: Dong | null) => (d ? { id: d.id, ...anhBai(d as any, ct.kn) } : null);
  writeAuditLo(doi.map((d) => ({
    actorUserId: ct.uid, action: !d.truoc ? 'bai_tren_lop.them' : !d.sau ? 'bai_tren_lop.xoa' : 'bai_tren_lop.sua', entityType: 'student', entityId: (d.truoc ?? d.sau)!.student_id,
    entityLabel: ct.nhanHv, before: anh(d.truoc), after: anh(d.sau),
  })));
}
