/**
 * XUẤT EXCEL BÁO CÁO PH (đặc tả BAO-CAO-PH mục 5.3, 5.4, 12): ba mức — một em · một lớp (hồ sơ lớp, việc Admin) · nhiều lớp theo tháng (Học viên & Lớp › Xuất Excel).
 * Đúng mẫu CP FT 131: mỗi lớp một sheet (tên = mã lớp), cột A nhãn song ngữ, mỗi cột sau một em (hàng 1 họ tên); khối theo thứ tự mẫu
 * GVCN → Nhận xét chung → tiêu chí; mỗi kỹ năng "Giáo viên … (… Teacher)" → Điểm → Đề xuất cải thiện → tiêu chí. Ô mức "Khá (Sound)".
 * File = ảnh lúc bấm xuất (điểm sống đọc lúc đó). Không đánh dấu "đã xuất". Quyền: QL · Admin · TVV (+ QT) ở chi nhánh lớp.
 * Turso: một lớp ≈ 5 + số phần có điểm câu; nhiều lớp đọc theo lô (em, bản ghi, GV một câu mỗi loại; điểm FT một câu mỗi kỹ năng, lớp thường mỗi lớp).
 */
import { DS_JSON, db, docGoi, docNho, docTruoc, theoLoJson } from '../db.ts';
import { soTenViet } from '../../../shared/domain/tenViet.ts';
import { demoToday } from '../demoConfig.ts';
import { lopConViec, lopDayDu, type Principal } from '../permissions.ts';
import { writeAudit, writeAuditLo } from '../platform/audit.ts';
import { nho, nhoTheoId } from '../platform/nguCanhRequest.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { badRequest, forbidden, notFound } from '../util.ts';
import { dichLo } from '../dich/dich.ts';
import { boPhanCua, CO_NHAP_SQL, COT_BAI_ROI, COT_BO_EM, COT_KET_THUC, COT_MOI_FT, COT_MON_EM, diemGoc, docNguoiVietCua, docTuyChinhDot, dongPcBc, dotCuaLop, emTrongDot, kemLopCu, khongCuaEm, lopFt, lopHvSang, nguoiVietDot, phanCuaNguoi, quyenBc, type LopBc } from './baoCaoPh.ts';
import { classProgressMany } from './schedule.ts';
import {
  addDaysIso, chuMucExcel, chuDiem, chuDiemPdf, emDuDot, kieuLopBc, nhanDotBc, phanCanLam, tenBaoCaoPh, type BanGhiBc, type BaoCaoPdf, type DiemGocBc, type DotBc, type KhongCan,
  type MucBc, type PhanBc,
} from '../../../shared/domain/index.ts';

export type SheetXuat = { ten: string; aoa: (string | number | null)[][] };
/** `khong`: phần em không cần làm (BC-PH-KY-NANG — `khongCuaEm`). */
type Em = { id: number; ten: string; khong: KhongCan };

/** Một phần của một em: GV phụ trách (lúc hạn đợt), ô chữ, điểm sửa tay / điểm gốc, mức từng tiêu chí. `can` = false: em không cần phần này → ô trống, PDF bỏ khối. */
type PhanEm = { p: PhanBc; can: boolean; gv: string; chu: string; sua: number | string | null; goc: DiemGocBc | null; muc: Record<string, MucBc> };
/** NỘI DUNG một (lớp, đợt) — MỘT nguồn cho Excel (`dungSheet`) và PDF (`baoCaoPdf`), BCPH-PDF. */
type NoiDung = { em: Em; phan: PhanEm[] }[];
function noiDung(bo: readonly PhanBc[], em: readonly Em[], ghi: Map<string, BanGhiBc>, gv: (phan: string, hv: number) => readonly { ten: string }[], goc: Map<string, Map<number, DiemGocBc>>,
  khongDiem = false): NoiDung {
  return em.map((e) => ({
    em: e,
    phan: bo.map((p) => {
      const gvP = gv(p.khoa, e.id).map((x) => x.ten).join(', ');
      if (e.khong[p.khoa]) return { p, can: false, gv: gvP, chu: '', sua: null, goc: null, muc: {} };
      const b = ghi.get(`${e.id}:${p.khoa}`) ?? null;
      /* BC-PH-KY-NANG: GV chọn "Không ghi điểm" → ô điểm trống (Excel, PDF). */
      const coDiem = p.coDiem && !b?.boDiem && !khongDiem;
      return { p, can: true, gv: gvP, chu: b?.chu ?? '', sua: coDiem ? b?.diemSua ?? null : null, goc: coDiem ? goc.get(p.khoa)?.get(e.id) ?? null : null, muc: b?.muc ?? {} };
    }),
  }));
}

/** Một sheet = một lớp × một đợt × các em (đúng thứ tự mẫu). */
function dungSheet(ten: string, ma: string, bo: readonly PhanBc[], nd: NoiDung): SheetXuat {
  const aoa: (string | number | null)[][] = [[ma, ...nd.map((x) => x.em.ten)]];
  bo.forEach((p, i) => {
    const o = nd.map((x) => x.phan[i]);
    /* Đợt 61 ý 53 (N529): cả lớp chung một GV → một tên như mẫu; HV đổi lớp giữa tháng có GV khác → tên theo từng cột HV. */
    const viet = o.filter((x) => x.can), chungGv = new Set(viet.map((x) => x.gv)).size < 2;
    const tenGv = chungGv ? [(viet[0] ?? o[0])?.gv ?? ''] : o.map((x) => (x.can ? x.gv || null : null));
    if (p.khoa === 'chung') {
      aoa.push(['Giáo viên chủ nhiệm (Core teacher):', ...tenGv]);
      aoa.push(['Nhận xét chung (General comment):', ...o.map((x) => x.chu || null)]);
    } else {
      aoa.push([`${p.excelVi} (${p.excelEn}) :`, ...tenGv]);
      aoa.push(['Điểm:\nScore:', ...o.map((x) => {
        if (typeof x.sua === 'string') return x.sua;   // FT sửa thành chữ ("6.5 - 7.0")
        const so = x.sua ?? x.goc?.so ?? null;
        if (so == null) return null;
        return x.goc?.tong != null ? `${so}/${x.goc.tong}` : Number(chuDiem(so));
      })]);
      aoa.push(['Đề xuất cải thiện (Suggestion):', ...o.map((x) => x.chu || null)]);
    }
    for (const n of p.nhom) {
      n.ds.forEach((tc, j) => {
        const nhan = p.khoa === 'chung' ? `${j + 1}. ${tc.vi}\n${tc.en}` : `${tc.vi}\n${tc.en}`;
        aoa.push([nhan, ...o.map((x) => { const m = x.muc[tc.khoa]; return m ? chuMucExcel(m) : null; })]);
      });
    }
  });
  return { ten, aoa };
}

/** Báo cáo PDF từng em (BCPH-PDF) — cùng nội dung Excel + đầu trang chi nhánh. */
function baoCaoPdf(c: LopBc, nd: NoiDung, cn: { dia_chi: string | null; so_dien_thoai: string | null } | undefined): BaoCaoPdf[] {
  return nd.map((x) => ({
    ft: lopFt(c), diaChi: cn?.dia_chi ?? null, soDienThoai: cn?.so_dien_thoai ?? null, hocVien: x.em.ten, lop: c.code,
    phan: x.phan.filter((o) => o.can).map((o) => ({
      khoa: o.p.khoa, ngan: o.p.ngan, gv: o.gv, chu: o.chu, diem: o.p.coDiem ? chuDiemPdf(o.sua, o.goc) : null,
      nhom: o.p.nhom.map((n) => ({ vi: n.vi, en: n.en, ds: n.ds.map((tc) => ({ vi: tc.vi, en: tc.en, muc: o.muc[tc.khoa] ?? null })) })),
    })),
  }));
}

/** Tên sheet Excel: ≤ 31 ký tự, bỏ ký tự cấm, trùng thì thêm số (đặc tả §10). */
function tenSheet(goc: string, daDung: Set<string>): string {
  const sach = goc.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Sheet';
  let ten = sach;
  for (let i = 2; daDung.has(ten.toLowerCase()); i++) ten = `${sach.slice(0, 31 - String(i).length - 1)} ${i}`;
  daDung.add(ten.toLowerCase());
  return ten;
}

/** `khongDiem` (chủ SP 28/11): người xuất chọn bỏ điểm cả tệp — mọi ô điểm trống. */
type Viec = { c: LopBc; d: DotBc; bo: readonly PhanBc[]; em: Em[]; tenSheet: string; khongDiem?: boolean };

/** Ghi danh của em cần Báo cáo PH ở các lớp.
 *  TOC-DO-2511c: nhớ trong request — Tổng quan kèm "Của tôi" (Admin) gọi hai lượt Công việc cùng câu (dòng chỉ đọc). Đợt 48 lượt 2: nhớ theo LỚP — một màn hỏi hai tập
 *  lớp gần trùng nhau (Công việc "Tất cả", Hồ sơ Lớp) thì lần sau chỉ đọc lớp còn thiếu. */
const docEmBc = (classIds: readonly number[]) => nhoTheoId<any>('em-dot-bc:', [...classIds], (thieu) => {
  const m = new Map<number, any[]>();
  theoLoJson(thieu, (json) => { for (const r of docGoi(
    `SELECT e.class_id, substr(e.started_at, 1, 10) AS tu, substr(e.ended_at, 1, 10) AS den, ${COT_BAI_ROI('e')} AS bai, ${COT_KET_THUC('s', 'e')} AS kt, ${COT_BO_EM('s', 'e')} AS bo, ${COT_MON_EM('e')} AS mon, ${COT_MOI_FT('e')},
            s.id, s.full_name
       FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.class_id IN (${DS_JSON}) AND ${HV_DANG_HOC_SQL('s')} AND e.status != 'withdrawn' ORDER BY s.id`,
    ['class_id', 'tu', 'den', 'bai', 'kt', 'bo', 'mon', 'ft', 'nghi', 'ghi', 'id', 'full_name'], json)) (m.get(r.class_id) ?? m.set(r.class_id, []).get(r.class_id)!).push(r); });
  return m;
});
/** Em của nhiều (lớp, đợt) — MỘT câu ghi danh; cùng luật `emCuaDot` (phủ ngày mốc, em đang học; BO-BAO-CAO-PH: em đã bỏ đợt đó không có). */
function emTheoLo(ds: readonly { c: LopBc; d: DotBc }[], homNay: string): Map<string, Em[]> {
  const out = new Map<string, Em[]>();
  const theoLop = docEmBc(ds.map((x) => x.c.id));
  for (const rows of theoLop.values()) rows.sort((x, y) => soTenViet(x.full_name, y.full_name));   // L41 (N123): cùng thứ tự tab Báo cáo PH (`docGhiDanhBc`)
  for (const { c, d } of ds) {
    const thay = new Set<number>();
    const bo = boPhanCua(c) ?? [];
    out.set(`${c.id}|${d.ma}`, (theoLop.get(c.id) ?? []).filter((r) => emTrongDot(r, d, homNay) && !thay.has(r.id) && thay.add(r.id))
      .map((r) => ({ id: r.id, ten: r.full_name, khong: khongCuaEm(r, c, bo, d, homNay) })));
  }
  return out;
}

/** Bản ghi + GV (phân công LÚC HẠN đợt) + điểm gốc cho các việc → nội dung từng việc (cùng thứ tự). */
function dungNoiDung(viec: readonly Viec[]): NoiDung[] {
  if (!viec.length) return [];
  const ghi = new Map<string, Map<string, BanGhiBc>>();
  const dots = [...new Set(viec.map((v) => v.d.ma))];
  const sids = [...new Set(viec.flatMap((v) => v.em.map((e) => e.id)))];
  theoLoJson(sids, (json) => {
    for (const r of db().prepare(`SELECT dot, student_id, phan, muc, chu, diem_sua, bo_diem FROM bao_cao_ph WHERE dot IN (SELECT value FROM json_each(?)) AND student_id IN (${DS_JSON})`)
      .all(JSON.stringify(dots), json) as any[]) {
      const m = ghi.get(r.dot) ?? new Map<string, BanGhiBc>();
      m.set(`${r.student_id}:${r.phan}`, { muc: r.muc ? JSON.parse(r.muc) : {}, datSan: [], chu: r.chu ?? '', diemSua: r.diem_sua ?? null, boDiem: !!r.bo_diem });
      ghi.set(r.dot, m);
    }
  });
  /* N83 (chủ SP 30/11): GV in trên báo cáo = NGƯỜI NHẬP phần của đợt (`nguoiPhanDot` — cùng hàm tab / việc GV); thay luật "phân công lúc hạn" (PTA 07/11).
     Một câu phân công cho mọi lớp (nhớ theo request). Đợt 56 (N529): HV đổi lớp trong tháng → người theo luật của chính HV; người đổi TAY không in, như Đợt 32b (`doi` rỗng: cả cột đổi tay ở lớp cũ cũng không tính). */
  const homNay = demoToday();
  const lopNay = kemLopCu([...new Set(viec.map((v) => v.c.id))]), san = { dong: dongPcBc(lopNay), doi: new Map() };
  const gvLuc = (v: Viec) => nguoiVietDot(v.c.id, v.d, homNay, san).nguoi;
  /* Điểm gốc: lớp FT cùng đợt tháng → một câu mỗi kỹ năng cho mọi em; lớp thường theo lớp (lượt của chính lớp). ponytail: lớp thường mỗi lớp ≤ 4 câu — chi nhánh vài lớp có đợt trong tháng. */
  const goc = new Map<string, Map<string, Map<number, DiemGocBc>>>();   // khoá nhóm → phần → em
  const nhomGoc = (v: Viec) => (v.d.loai === 'thang' && lopFt(v.c) ? `ft|${v.d.ma}` : `${v.c.id}|${v.d.ma}`);   // KET-PET-BC: tháng lớp liên tục theo lớp
  const theoNhom = new Map<string, Viec[]>();
  for (const v of viec) theoNhom.set(nhomGoc(v), [...(theoNhom.get(nhomGoc(v)) ?? []), v]);
  for (const [k, ds] of theoNhom) {
    const m = new Map<string, Map<number, DiemGocBc>>();
    const em = [...new Set(ds.flatMap((v) => v.em.map((e) => e.id)))];
    /* xuất không điểm cả nhóm → không đọc điểm gốc (PTA rà #2335: đỡ compute) */
    if (!ds.every((v) => v.khongDiem)) for (const p of ds[0].bo) if (p.coDiem) m.set(p.khoa, diemGoc(ds[0].c, ds[0].d, p.khoa, em));
    goc.set(k, m);
  }
  return viec.map((v) => noiDung(v.bo, v.em, ghi.get(v.d.ma) ?? new Map(), gvLuc(v), v.khongDiem ? new Map() : goc.get(nhomGoc(v)) ?? new Map(), v.khongDiem));
}

/** Sheets Excel của các việc (nội dung đã dựng — có thể đã dịch). */
const dungSheets = (viec: readonly Viec[], nds: readonly NoiDung[]): SheetXuat[] => nds.map((nd, i) => dungSheet(viec[i].tenSheet, viec[i].c.code, viec[i].bo, nd));

const tep = (...phan: string[]) => `PISA_BaoCaoPH_${phan.join('_').replace(/[^\p{L}\p{N}_-]+/gu, '-')}_${demoToday()}.xlsx`;

/**
 * GET /classes/:id/bao-cao-ph/xuat?dot=&em=&kieu= — một lớp (mọi em của đợt) hoặc một em. Excel: một sheet một cột / em.
 * `kieu=pdf` (BCPH-PDF): nội dung từng em (`BaoCaoPdf`) — web dựng PDF; + 1 câu địa chỉ / SĐT chi nhánh lớp (1 dòng).
 */
function chuanBiLop(p: Principal, classId: number, dotMa: string | null, emId: number | null, kieu: 'xlsx' | 'pdf' = 'xlsx', coDiem = true) {
  const c = lopDayDu().get(classId) as LopBc | undefined;
  if (!c) throw notFound('Không tìm thấy lớp');
  if (!quyenBc(p, c).xuat) throw forbidden('Xuất báo cáo PH: chỉ Head, Admin, Tư vấn viên.');
  const homNay = demoToday();
  const dl = dotCuaLop(c, homNay);
  if (!dl) throw badRequest('Chương trình của lớp chưa có mẫu báo cáo PH');
  const d = dl.ds.find((x) => x.ma === dotMa) ?? (dotMa ? null : dl.ds[0]);
  if (!d) throw notFound('Đợt báo cáo không có ở lớp này');
  let em = emTheoLo([{ c, d }], homNay).get(`${c.id}|${d.ma}`) ?? [];
  if (emId != null) {
    em = em.filter((e) => e.id === emId);
    if (!em.length) throw badRequest('Học viên không có trong đợt báo cáo này');
  }
  const nhan = nhanDotBc(d, homNay);
  const viec: Viec[] = [{ c, d, bo: dl.bo, em, tenSheet: tenSheet(c.code, new Set()), khongDiem: !coDiem }];
  writeAudit({ actorUserId: p.userId, action: 'bao_cao_ph.xuat', entityType: emId ? 'student' : 'class', entityId: emId ?? c.id, entityLabel: c.code,
    after: { dot: d.ma, soHv: em.length, ...(kieu === 'pdf' ? { kieu } : {}), ...(coDiem ? {} : { khongDiem: true }) } });
  const nds = dungNoiDung(viec);
  if (kieu === 'pdf') {
    const cn = db().prepare('SELECT dia_chi, so_dien_thoai FROM branches WHERE id = ?').get(c.branch_id) as any;
    return { nds, dung: () => ({ ds: baoCaoPdf(c, nds[0], cn), lop: c.code, nhanDot: nhan, dem: { hocVien: em.length, lop: 1 } }) };
  }
  return { nds, dung: () => ({ sheets: dungSheets(viec, nds), tenTep: emId ? tep(c.code, nhan, em[0].ten) : tep(c.code, nhan), dem: { hocVien: em.length, lop: 1 } }) };
}

/**
 * N120 (chủ SP 02/12) + N232 (chủ SP 15/12 đêm): ô chữ của báo cáo → chữ gốc tiếng Anh, MỘT dòng trống, rồi bản dịch tiếng Việt (`dichLo`: che tên HV, nhớ,
 * theo lô, có dấu — N228). Sửa tại chỗ nội dung đã dựng — Excel và PDF cùng một nguồn. Không bao giờ ném lỗi: đoạn chưa dịch được (`dichLo` trả lại
 * chữ gốc) → chỉ bản Anh, đếm vào số trả về để web báo; chữ gốc đã là tiếng Việt (bản dịch = gốc) → không lặp.
 */
async function dichNoiDung(p: Principal, nds: readonly NoiDung[]): Promise<number> {
  const o = nds.flatMap((nd) => nd.flatMap((x) => x.phan.filter((ph) => ph.can && ph.chu.trim()).map((ph) => ({ ph, studentId: x.em.id }))));
  if (!o.length) return 0;
  const r = await dichLo(p, o.map((x) => ({ chu: x.ph.chu, studentId: x.studentId })), 'vi', true);   // PR-67: giọng PH
  o.forEach((x, i) => { if (r.ban[i].trim() !== x.ph.chu.trim()) x.ph.chu = `${x.ph.chu.trim()}\n\n${r.ban[i].trim()}`; });
  return r.chuaDich;
}

/** Xuất một lớp / một em — bản gốc tiếng Anh (phép kiểm cũ, `banGoc`). */
export const xuatLopBaoCaoPh = (...a: Parameters<typeof chuanBiLop>) => chuanBiLop(...a).dung();
/** GET /classes/:id/bao-cao-ph/xuat — N232: MẶC ĐỊNH Anh + Việt; `banGoc` = chỉ tiếng Anh. `chuaDich` = số đoạn chỉ có bản Anh. */
export async function xuatLopBaoCaoPhDich(p: Principal, classId: number, dotMa: string | null, emId: number | null, kieu: 'xlsx' | 'pdf', coDiem: boolean, banGoc: boolean) {
  const x = chuanBiLop(p, classId, dotMa, emId, kieu, coDiem);
  const chuaDich = banGoc ? 0 : await dichNoiDung(p, x.nds);
  return { ...x.dung(), chuaDich };
}

/**
 * Các (lớp, đợt) của tháng `thang` (YYYY-MM) cho tập em (đặc tả §5.3, ghi chú L1): FT = đợt tháng đó (đã mở); lớp thường = đợt Progress / Final
 * CÓ HẠN trong tháng đó (hai đợt cùng tháng: hai sheet, sheet sau "{mã} · Final"). Em = em của tập đang học lớp đó; lớp không có đợt → `khongDot`.
 * Lớp ngoài quyền xuất của người xem bị bỏ (máy chủ kiểm từng lớp).
 */
function viecTheoThang(p: Principal, ids: readonly number[], thang: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(thang)) throw badRequest('Tháng không hợp lệ');
  const homNay = demoToday();
  /* RA-LOI-0611 (PTA 06/11): em của lớp LÚC HẠN (đặc tả §4) — cùng hàm `emTheoLo` với tab lớp, không lọc theo ghi danh đang chạy: em chuyển lớp sau hạn
     vẫn nằm trong file tháng của lớp cũ. Ở đây chỉ lấy lớp ứng viên: ghi danh của tập em có phủ tháng đó (lọc rẻ; mốc chính xác ở `emTheoLo`). */
  const dauThang = `${thang}-01`, cuoiThang = `${thang}-31`;
  const lopCua = new Map<number, Set<number>>();
  theoLoJson([...new Set(ids)], (json) => {
    for (const r of db().prepare(
      `SELECT DISTINCT e.class_id, e.student_id FROM enrollments e JOIN students s ON s.id = e.student_id
        WHERE e.student_id IN (${DS_JSON}) AND e.status != 'withdrawn' AND ${HV_DANG_HOC_SQL('s')}
          AND substr(e.started_at, 1, 10) <= ? AND (e.ended_at IS NULL OR substr(e.ended_at, 1, 10) > ?)`,
    ).all(json, cuoiThang, dauThang) as any[]) lopCua.set(r.class_id, (lopCua.get(r.class_id) ?? new Set()).add(r.student_id));
  });
  const lop = [...lopCua.keys()].map((id) => lopDayDu().get(id) as LopBc).filter((c) => c && quyenBc(p, c, homNay).xuat)
    .sort((a, b) => a.code.localeCompare(b.code));
  const cap: { c: LopBc; d: DotBc; bo: readonly PhanBc[] }[] = [];
  const khongDot: string[] = [];
  const tuyChinh = docTuyChinhDot(lop.map((c) => c.id));   // BC-DOT-QL: đợt QL / Admin bỏ hoặc thêm — một câu cho cả lô lớp
  const tienDo = classProgressMany(lop.map((c) => c.id));   // BC-PH-MOC: tuần khai giảng / mốc thi — một lô, không đọc từng lớp
  for (const c of lop) {
    const dl = dotCuaLop(c, homNay, tienDo, tuyChinh);
    if (!dl) { khongDot.push(c.code); continue; }
    const ds = dl.ds.filter((d) => (d.loai === 'thang' ? d.mo.slice(0, 7) === thang : (d.hanGoc ?? d.han).slice(0, 7) === thang));   // N281: sửa hạn không đẩy báo cáo sang tháng khác
    if (!ds.length) khongDot.push(c.code);
    for (const d of ds.sort((a, b) => a.mo.localeCompare(b.mo))) cap.push({ c, d, bo: dl.bo });
  }
  const emDot = emTheoLo(cap, homNay);
  const daDung = new Set<string>();
  const viec: Viec[] = cap.map(({ c, d, bo }) => ({
    c, d, bo, em: (emDot.get(`${c.id}|${d.ma}`) ?? []).filter((e) => lopCua.get(c.id)!.has(e.id)),
    tenSheet: tenSheet(cap.filter((x) => x.c.id === c.id).length > 1 && d.loai === 'final' ? `${c.code} · Final` : c.code, daDung),
  })).filter((v) => v.em.length);
  return { viec, khongDot, homNay };
}

/**
 * POST /hoc-vien-lop/xuat-bao-cao-ph { ids, thang, xemTruoc } — Học viên & Lớp › Xuất Excel › mẫu "Báo cáo PH".
 * `xemTruoc`: chỉ đếm (lớp FT / lớp thường có đợt, không đợt, em đủ mọi phần) — không đọc điểm, không ghi nhật ký.
 */
export const xuatBaoCaoPhNhieu = (p: Principal, body: { ids?: unknown; thang?: unknown; xemTruoc?: unknown; ghiDiem?: unknown }) => chuanBiNhieu(p, body).dung();
/** POST /hoc-vien-lop/xuat-bao-cao-ph — N232: MẶC ĐỊNH Anh + Việt; `banGoc: true` = chỉ tiếng Anh. Xem trước không dịch. */
export async function xuatBaoCaoPhNhieuDich(p: Principal, body: { ids?: unknown; thang?: unknown; xemTruoc?: unknown; ghiDiem?: unknown; banGoc?: unknown }) {
  const x = chuanBiNhieu(p, body);
  if (body.xemTruoc) return x.dung();
  const chuaDich = body.banGoc === true ? 0 : await dichNoiDung(p, x.nds);
  return { ...x.dung(), chuaDich };
}
function chuanBiNhieu(p: Principal, body: { ids?: unknown; thang?: unknown; xemTruoc?: unknown; ghiDiem?: unknown }): { nds: NoiDung[]; dung: () => any } {
  const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0) : [];
  const { viec, khongDot, homNay } = viecTheoThang(p, ids, String(body.thang ?? ''));
  const demLop = (ft: boolean) => {
    const v = viec.filter((x) => lopFt(x.c) === ft);
    return { lop: new Set(v.map((x) => x.c.id)).size, hocVien: new Set(v.flatMap((x) => x.em.map((e) => e.id))).size };
  };
  const tong = new Set(viec.flatMap((x) => x.em.map((e) => e.id))).size;
  if (body.xemTruoc) {
    /* Em đủ mọi phần CẦN LÀM (BC-PH-KY-NANG `emDuDot`): một câu bản ghi `du` theo (đợt, em, phần). */
    const du = new Set<string>();
    const sids = [...new Set(viec.flatMap((v) => v.em.map((e) => e.id)))];
    theoLoJson(sids, (json) => {
      for (const r of db().prepare(`SELECT dot, student_id, phan FROM bao_cao_ph WHERE du = 1 AND student_id IN (${DS_JSON}) AND dot IN (SELECT value FROM json_each(?))`)
        .all(json, JSON.stringify([...new Set(viec.map((v) => v.d.ma))])) as any[]) du.add(`${r.dot}|${r.student_id}|${r.phan}`);
    });
    const emDu = new Set(viec.flatMap((v) => v.em.filter((e) => emDuDot(v.bo, e.khong, (k) => du.has(`${v.d.ma}|${e.id}|${k}`))).map((e) => e.id))).size;
    const dem = { ft: demLop(true), thuong: demLop(false), khongDot, emDu, tong };
    return { nds: [], dung: () => dem };
  }
  if (!viec.length) throw badRequest('Không có lớp nào có đợt báo cáo PH trong tháng này');
  /* BC-PH-KY-NANG: `ghiDiem: false` — không ghi điểm cả tệp (như `?diem=0` của xuất một lớp). */
  const viecXuat = body.ghiDiem === false ? viec.map((v) => ({ ...v, khongDiem: true })) : viec;
  const nds = dungNoiDung(viecXuat);
  writeAudit({ actorUserId: p.userId, action: 'bao_cao_ph.xuat', entityType: 'xuat_hoc_vien', entityLabel: `${tong} học viên · ${viec.length} lớp`,
    after: { thang: body.thang, soLop: viec.length, soHv: tong } });
  /* PTA 30/11: xuất theo tháng cũng ghi nhật ký lần xuất của từng lớp × đợt trong tệp (một câu ghi nhiều dòng; N108 bỏ việc Admin, nhật ký lớp giữ). */
  writeAuditLo(viec.map((v) => ({ actorUserId: p.userId, action: 'bao_cao_ph.xuat', entityType: 'class', entityId: v.c.id, entityLabel: v.c.code, after: { dot: v.d.ma, soHv: v.em.length, thang: body.thang } })));
  return { nds, dung: () => ({ sheets: dungSheets(viecXuat, nds), tenTep: tep(String(body.thang), `${viec.length}-lop`), dem: { hocVien: tong, lop: viec.length }, khongDot, homNay }) };
}

/**
 * N234 PR-C: lớp × đợt trong cửa sổ theo dõi của Admin (`theoDoiBcPh.ts`) — đợt đã mở, hạn ≥ mốc bật và ≥ hôm nay − 30 (N203: quá hạn > 30 ngày rời Công việc), kèm số em
 * còn thiếu + `luc` = lần sửa cuối của lớp × đợt. "Đủ" = `emDuDot`. Đợt 47 (N500): bỏ việc "Báo cáo PH quá hạn" của Head từng dùng chung hàm này.
 * Turso: một câu ghi danh + một câu đếm bản ghi cho mọi lớp đó (+ tiến độ lớp thường); nhớ theo request.
 */
export function dotBcTheoDoi(cns: readonly number[], homNay: string, batTu: string) {
  const cn = new Set<number | null>(cns);
  return nho(`bc-ph-cua-so:${cns.join(',')}:${batTu}`, () => {
    const cap: { c: LopBc; d: DotBc; bo: readonly PhanBc[] }[] = [];
    /* N71 (N49): + lớp đã kết thúc — như việc GV, tới khi xong (`lopBcConViec`). */
    const lop = ([...lopDayDu().values()] as LopBc[]).filter((c) => lopBcConViec(c, batTu) && cn.has(c.branch_id) && boPhanCua(c));
    const tienDo = classProgressMany(lop.map((c) => c.id));   // một lô cho mọi lớp (FT: tuần khai giảng — BC-PH-MOC)
    const tuyChinh = docTuyChinhDot(lop.map((c) => c.id));   // BC-DOT-QL: đợt bỏ không thành việc, không tính "thiếu n em"; đợt thêm như đợt thường
    for (const c of lop) {
      const dl = dotCuaLop(c, homNay, tienDo, tuyChinh);
      /* RA-LOI-0711e: lọc theo cửa sổ, không lấy "2 đợt mới nhất" — đợt QL thêm (BC-DOT-QL) mở sau đợt tháng từng đẩy đợt tháng ra khỏi 2 đợt đầu. */
      for (const d of dl?.ds ?? []) {
        if (dl && d.han >= batTu && d.mo <= homNay && d.han >= addDaysIso(homNay, -30)) cap.push({ c, d, bo: dl.bo });
      }
    }
    if (!cap.length) return [];
    const emDot = emTheoLo(cap, homNay);
    const sids = [...new Set([...emDot.values()].flatMap((ds) => ds.map((e) => e.id)))];
    /* BC-PH-KY-NANG: phần đã đủ của từng (đợt, em) — em đủ = mọi phần cần làm đủ (`emDuDot`). */
    const dem = new Map<string, { du: Set<string>; luc: string }>();
    theoLoJson(sids, (json) => {
      for (const r of docNho(`SELECT dot, student_id, group_concat(CASE WHEN du = 1 THEN phan END) du, MAX(sua_luc) luc FROM bao_cao_ph
          WHERE student_id IN (${DS_JSON}) AND dot IN (SELECT value FROM json_each(?)) GROUP BY dot, student_id`,
        json, JSON.stringify([...new Set(cap.map((x) => x.d.ma))]))) dem.set(`${r.dot}|${r.student_id}`, { du: new Set(r.du ? String(r.du).split(',') : []), luc: r.luc });
    });
    const ket = cap.flatMap(({ c, d, bo }) => {
      const em = emDot.get(`${c.id}|${d.ma}`) ?? [];
      if (!em.length) return [];
      const duCua = (e: Em) => (k: string) => !!dem.get(`${d.ma}|${e.id}`)?.du.has(k);
      const thieu = em.filter((e) => !emDuDot(bo, e.khong, duCua(e))).length;
      const luc = em.reduce((a, e) => { const l = dem.get(`${d.ma}|${e.id}`)?.luc ?? ''; return l > a ? l : a; }, '');
      /* N234 PR-C panel đợt: mỗi phần — số em cần viết / còn thiếu (cùng luật `phanCanLam`, tính trên dữ liệu đã đọc, 0 câu thêm). */
      const phan = bo.map((x) => {
        const can = em.filter((e) => phanCanLam([x], e.khong).length);
        const hvThieu = can.filter((e) => !duCua(e)(x.khoa)).map((e) => e.id);   // Đợt 32b: người còn thiếu tính theo từng HV
        return { khoa: x.khoa, ngan: x.ngan, ten: x.ten, can: can.length, thieu: hvThieu.length, hvThieu };
      });
      return [{ c, d, soEm: em.length, thieu, luc, phan }];
    });
    return ket;
  });
}

/**
 * LG-3 VIỆC GV "Báo cáo PH" (chủ SP 13–14/11 — lời 12, 13, 16): mỗi lớp × đợt một việc cho người có phần phải viết theo phân công HÔM NAY
 * (GV kỹ năng: phần mình · GVCN: Chung · GVCN kiêm kỹ năng: MỘT dòng mọi phần của mình). Đợt: đang mở hoặc quá hạn — N40 sửa theo N71 (chủ SP 25/11 "Giữ tới khi
 * xong"): quá hạn GIỮ tới khi viết xong (bỏ "hiện thêm 7 ngày rồi rời"); lớp đã kết thúc (em cuối chuyển đi) vẫn tính;
 * mọi loại đợt (tháng FT, Progress / Final lớp thường, đợt QL thêm). Xong = mọi em trong đợt đủ mọi phần của mình — tính theo bản ghi em × phần nên hai GV
 * cùng phần: một người viết đủ thì cả hai cùng xong. `batTu`: không sinh việc cho đợt có hạn trước ngày này (ngày bật tính năng).
 * Turso: 0 câu khi không có phân công lớp có mẫu báo cáo; còn lại tiến độ lớp + tuỳ chỉnh đợt (lớp của GV, nhớ theo request) và — chỉ khi có đợt trong
 * cửa sổ — em (1 câu) + bản ghi đủ của phần mình (1 câu, ≤ em × phần dòng).
 */
/** `nhanDot`: TÊN báo cáo theo loại lớp (N234 A2 — `tenBaoCaoPh`). */
export type ViecBcGv = { userId: number; ten: string; classId: number; code: string; dot: string; nhanDot: string; han: string; soEm: number; thieu: number;
  /** PTA 30/11: trong `thieu`, số em đã có NHÁP (bản ghi chưa đủ) ở phần của người này — nháp / đủ phần GV / đủ cả lớp là ba trạng thái, nháp vẫn tính thiếu. */
  nhap: number; phan: string[]; /** Tên ngắn của `phan` ("Chung", "R", "W1") — chip của dòng việc. */ nganPhan: string[];
  /** Đợt 32b: ai đã đổi ô sang người này (null = giữ theo luật). */ giaoBoi: string | null;
  /** Đợt 56: người chỉ giữ ô của vài HV (GV lớp cũ, đổi riêng HV) → tên các HV còn thiếu, dòng việc không ghi "Cả lớp". */ tenHv?: string[] };
/** Người giữ phần: GV (chính người xem) hoặc mọi GV trong phạm vi khi QL / QT xem "Tất cả" — cùng câu đọc cho cả nhóm. */
export type NguoiBc = { userId: number; assignments: readonly Pick<Principal['assignments'][number], 'classId' | 'skill' | 'isCore' | 'effectiveFrom' | 'effectiveTo'>[];
  /** N83: lớp người này đã hết phân công (`Principal.lopPcHet`) — việc Báo cáo PH tồn ở lớp cũ. */
  lopCu?: readonly number[] };
/**
 * N71: lớp còn sinh việc Báo cáo PH tới khi xong — đang chạy, hoặc đã kết thúc từ sau (ngày bật − 31) (đợt có hạn trước ngày bật không sinh việc: lớp xong trước
 * đó không thể còn đợt nào). ponytail: đợt QL thêm cho lớp ĐÃ kết thúc lâu trước ngày bật thì không tính — cần thì đọc theo `bao_cao_ph_dot`.
 */
const lopBcConViec = (c: Pick<LopBc, 'status'> & { finished_at?: string | null }, batTu: string): boolean =>
  c.status === 'active' || (c.status === 'finished' && (!batTu || (c.finished_at ?? '').slice(0, 10) >= addDaysIso(batTu, -31)));
/**
 * N83 (chủ SP 30/11): (người, lớp, đợt, phần) — người là NGƯỜI NHẬP phần của đợt (`nguoiPhanDot`), không theo phân công hôm nay: GV đã rời lớp / chuyển
 * lớp khác vẫn có việc phần mình (lớp từ `lopCu`); GV mới không có việc phần đợt GV cũ nhập. `tatCa`: lớp mà MỌI người nhập đều tính (QL / QT "Tất cả").
 * Đợt 32b (N459): người của TỪNG Ô (`nguoiVietO`) — + lớp mà người trong `nguoi` được đổi sang viết (ở "Tất cả": chỉ của người xem = `nguoi[0]`); `giu(phần, HV)` = người của dòng
 * giữ đúng ô đó. Đợt 56 (N529): + lớp HV cũ của người xem vừa sang (`lopHvSang`), chỉ tính người xem ở đó. `viecBaoCaoPhGv` và `dotBcSapMoGv` dùng chung. Turso: một câu người viết (`docNguoiVietCua`) + tiến độ + tuỳ chỉnh đợt + phân công (đang / đã hết) các lớp, nhớ theo request.
 */
function capNguoiDot(nguoi: readonly NguoiBc[], ngayDot: string, homNay: string, batTu: string, chonDot: (d: DotBc) => boolean, tatCa?: ReadonlySet<number>) {
  const lop = lopDayDu();
  const coMau = (id: number) => {
    const c = lop.get(id) as LopBc | undefined;
    return !!c && lopBcConViec(c, batTu) && !!boPhanCua(c);
  };
  const lopPc = [...new Set(nguoi.flatMap((n) => [...n.assignments.map((a) => a.classId), ...(n.lopCu ?? [])]))].filter(coMau);
  const uids = (tatCa ? nguoi.slice(0, 1) : nguoi).map((n) => n.userId).filter(Boolean);
  if (!lopPc.length && !uids.length) return [];
  const cua = [...new Set((tatCa ? nguoi.slice(0, 1) : nguoi).flatMap((n) => (n.userId ? [...n.assignments.map((a) => a.classId), ...(n.lopCu ?? [])] : [])))];
  const tapLop = () => {
    const doi = docNguoiVietCua(lopPc, uids);
    const doiSang = [...doi].filter(([, ds]) => ds.some((x) => uids.includes(x.id))).map(([id]) => id);
    return { doi, ids: [...new Set([...lopPc, ...[...doiSang, ...lopHvSang([...cua, ...doiSang])].filter(coMau)])] };
  };
  /* Đợt 86: lớp đang dạy đã biết trước nên tuỳ chỉnh đợt đi cùng lượt với người viết; rồi tiến độ, phân công và em của các lớp có đợt đang cần (`emTheoLo` hỏi tiếp) một lượt. */
  docTruoc([() => lopPc.length && docTuyChinhDot(lopPc), () => dongPcBc(kemLopCu(tapLop().ids)), () => docTuyChinhDot(tapLop().ids), () => {
    const { ids } = tapLop(), tienDo = classProgressMany(ids), tuyChinh = docTuyChinhDot(ids);
    const coDot = ids.filter((id) => dotCuaLop(lop.get(id) as LopBc, ngayDot, tienDo, tuyChinh)?.ds.some(chonDot));
    if (coDot.length) docEmBc(coDot);
  }]);
  const { doi, ids } = tapLop();
  if (!ids.length) return [];
  const tienDo = classProgressMany(ids), tuyChinh = docTuyChinhDot(ids), dong = dongPcBc(kemLopCu(ids));
  const ai = new Set(nguoi.map((n) => n.userId)), trongPc = new Set(lopPc);
  const out: { userId: number; ten: string; c: LopBc; d: DotBc; phan: PhanBc[]; giu: (phan: string, hv: number) => boolean; rieng: ReadonlySet<string>; /** Không giữ cả cột nào: chỉ vài HV. */ vaiHv: boolean; giaoBoi: string | null }[] = [];
  for (const id of ids) {
    const c = lop.get(id) as LopBc;
    const bo = boPhanCua(c)!;
    for (const d of (dotCuaLop(c, ngayDot, tienDo, tuyChinh)?.ds ?? []).filter(chonDot)) {
      const nv = nguoiVietDot(id, d, homNay, { dong, doi });
      const ten = new Map<number, string>();
      for (const ph of bo) for (const x of [...nv.nguoi(ph.khoa, null), ...nv.rieng.filter((r) => r.phan === ph.khoa)]) if ((trongPc.has(id) ? ai.has(x.id) : uids.includes(x.id)) || tatCa?.has(id)) ten.set(x.id, ten.get(x.id) ?? x.ten);
      const rieng = new Set(nv.rieng.map((r) => r.phan));
      for (const [userId, t] of ten) {
        const co = phanCuaNguoi(nv, userId);
        out.push({ userId, ten: t, c, d, phan: bo.filter((ph) => co.includes(ph.khoa)), giu: (phan, hv) => nv.nguoi(phan, hv).some((x) => x.id === userId), rieng,
          vaiHv: !bo.some((ph) => nv.nguoi(ph.khoa, null).some((x) => x.id === userId)),
          giaoBoi: [...nv.doi, ...nv.rieng].find((r) => r.id === userId && r.giaoBoi)?.giaoBoi ?? null });
      }
    }
  }
  /* Thứ tự như trước N83 (người theo `nguoi`, lớp theo phân công của người đó, rồi đợt) — Công việc không đổi chỗ dòng khi không đổi người. */
  const hang = new Map<string, number>();
  nguoi.forEach((n, i) => [...n.assignments.map((a) => a.classId), ...(n.lopCu ?? [])].forEach((id, j) => { if (!hang.has(`${n.userId}|${id}`)) hang.set(`${n.userId}|${id}`, i * 1e6 + j); }));
  const thu = (x: { userId: number; c: LopBc }) => hang.get(`${x.userId}|${x.c.id}`) ?? Number.MAX_SAFE_INTEGER;
  return out.map((x, i) => ({ x, i })).sort((a, b) => thu(a.x) - thu(b.x) || a.i - b.i).map(({ x }) => x);
}

/**
 * Đếm phần của từng (người, lớp, đợt): em CẦN phần (BC-PH-KY-NANG — không học / Head bỏ → không tính), số em thiếu, số em có nháp. `kemXong` (N231, sổ nghĩa vụ):
 * + ngày xong (giờ VN) = lần ĐẦU mỗi ô (em × phần cần) đủ, lấy ô đủ muộn nhất — lịch sử `bao_cao_ph_ls` (N172), ô chưa có lịch sử: `sua_luc`. Cùng MỘT câu bản ghi.
 * ponytail: lịch sử gộp lần lưu liên tiếp 10 phút của cùng người (`GOP_LS_MS`) → ngày xong lệch tối đa 10 phút (chỉ đổi ngày nếu sát nửa đêm).
 */
function demPhanCap(cap: ReturnType<typeof capNguoiDot>, homNay: string, kemXong = false) {
  const emDot = emTheoLo(cap, homNay);
  const sids = [...new Set([...emDot.values()].flatMap((ds) => ds.map((e) => e.id)))];
  const du = new Map<string, string>(), nhap = new Set<string>();
  const dots = JSON.stringify([...new Set(cap.map((x) => x.d.ma))]), phans = JSON.stringify([...new Set(cap.flatMap((x) => x.phan.map((ph) => ph.khoa)))]);
  const luc = kemXong ? `, CASE WHEN b.du = 1 THEN COALESCE((SELECT MIN(l.luc) FROM bao_cao_ph_ls l WHERE l.dot = b.dot AND l.student_id = b.student_id AND l.phan = b.phan
      AND json_extract(l.sau, '$.du') = 1), b.sua_luc) END AS luc` : '';
  theoLoJson(sids, (json) => {
    for (const r of db().prepare(`SELECT b.dot, b.student_id, b.phan, b.du${luc} FROM bao_cao_ph b WHERE b.student_id IN (${DS_JSON})
        AND b.dot IN (SELECT value FROM json_each(?)) AND +b.phan IN (SELECT value FROM json_each(?)) AND (b.du = 1 OR ${CO_NHAP_SQL('b')})`).all(json, dots, phans) as any[]) {
      const k = `${r.dot}|${r.student_id}|${r.phan}`;
      if (r.du) du.set(k, r.luc ?? ''); else nhap.add(k);
    }
  });
  return cap.map((x) => {
    const { c, d, giu } = x;
    const lop = emDot.get(`${c.id}|${d.ma}`) ?? [];
    /* Đợt 32b: phần có HV đổi riêng — người không còn HV nào ở phần đó thì phần rời dòng. */
    const phan = x.phan.filter((ph) => !x.rieng.has(ph.khoa) || lop.some((e) => giu(ph.khoa, e.id)));
    const em = lop.filter((e) => phan.some((ph) => !e.khong[ph.khoa] && giu(ph.khoa, e.id)));
    const o = (e: Em) => phan.filter((ph) => !e.khong[ph.khoa] && giu(ph.khoa, e.id)).map((ph) => `${d.ma}|${e.id}|${ph.khoa}`);
    const emThieu = em.filter((e) => o(e).some((k) => !du.has(k))), thieu = emThieu.length;
    const coNhap = em.filter((e) => o(e).some((k) => !du.has(k)) && phan.some((ph) => giu(ph.khoa, e.id) && nhap.has(`${d.ma}|${e.id}|${ph.khoa}`))).length;
    const xong = kemXong && em.length && !thieu ? ngayVn(em.flatMap(o).map((k) => du.get(k)!).reduce((a, b) => (b > a ? b : a))) : null;
    return { ...x, phan, em, emThieu, thieu, nhap: coNhap, xong };
  });
}

export function viecBaoCaoPhGv(nguoi: readonly NguoiBc[], homNay: string, batTu = '', o: { tatCa?: ReadonlySet<number> } = {}): ViecBcGv[] {
  const cap = capNguoiDot(nguoi, homNay, homNay, batTu, (d) => d.mo <= homNay && d.han >= batTu, o.tatCa);   // N40 / N71: quá hạn giữ tới khi xong
  if (!cap.length) return [];
  return demPhanCap(cap, homNay).filter((x) => x.thieu).map(({ userId, ten, c, d, phan, em, emThieu, vaiHv, thieu, nhap, giaoBoi }) => (
    { userId, ten, classId: c.id, code: c.code, dot: d.ma, nhanDot: tenBaoCaoPh(d, kieuLopBc(c), homNay), han: d.han, soEm: em.length, thieu, nhap, phan: phan.map((ph) => ph.khoa), nganPhan: phan.map((ph) => ph.ngan), giaoBoi, ...(vaiHv ? { tenHv: emThieu.map((e) => e.ten) } : {}) }));
}

/**
 * N231 (chủ SP 15/12 đêm): NGHĨA VỤ Báo cáo PH của các chi nhánh — mỗi (người nhập, lớp, đợt) như việc GV (`viecBaoCaoPhGv`, CÙNG `capNguoiDot` + cách đếm): hạn = hạn đợt;
 * xong = ngày phần của người đó đủ mọi em cần (em bỏ / không học / chuyển đi không tính — `emTheoLo`, `khongCuaEm`); đợt N124 (hạn < mốc bật) không có.
 * Lớp của chi nhánh = chi nhánh LỚP (như việc Báo cáo PH ở Công việc). Đợt chưa mở không có; lớp không em cần phần của người đó → không nghĩa vụ.
 * Turso: tiến độ + tuỳ chỉnh đợt + phân công (nhớ theo request, chung với Công việc) + em (1 câu) + bản ghi kèm ngày xong (1 câu).
 */
export type NghiaVuBc = { userId: number; classId: number; cn: number; dot: string; han: string; xong: string | null };
export function nghiaVuBcPh(cns: readonly number[], homNay: string, batTu: string): NghiaVuBc[] {
  const lop = [...(lopDayDu().values() as Iterable<LopBc>)].filter((c) => cns.includes(c.branch_id)).map((c) => c.id);
  if (!lop.length) return [];
  const cap = capNguoiDot([{ userId: 0, assignments: [], lopCu: lop }], homNay, homNay, batTu, (d) => d.mo <= homNay && d.han >= batTu, new Set(lop));
  if (!cap.length) return [];
  return demPhanCap(cap, homNay, true).filter((x) => x.em.length)
    .map(({ userId, c, d, xong }) => ({ userId, classId: c.id, cn: c.branch_id, dot: d.ma, han: d.han, xong }));
}

/**
 * Đợt 63d ② (N251, N278 ①): việc Báo cáo PH đã xong trong [tu, den] của `ai`, cho Đã xong — CÙNG cặp (người, lớp, đợt) và cách đếm với việc đang mở nên một việc chỉ ở một nơi;
 * sửa làm thiếu lại thì dòng tự về Đang làm. `lop` (nhiều người, hồ sơ lớp): lấy mọi người viết ở các lớp đó rồi lọc `ai`; không có = lớp của `nguoi`.
 * Turso: một câu tìm lớp × đợt có lần lưu từ `tu` (lớp của mình, lớp được đổi sang viết, lớp mới của HV cũ); không có thì dừng ở đó. Có thì + các câu của `viecBaoCaoPhGv`.
 * ponytail: tìm theo lớp của trang đã lưu — HV đổi lớp sau khi đủ mà lớp mới không lưu gì thêm thì đợt ở lớp mới không có dòng.
 */
export type BcPhXong = Omit<ViecBcGv, 'thieu' | 'nhap' | 'phan'> & { xong: string };
export function viecBcPhXong(nguoi: NguoiBc, ai: readonly number[], homNay: string, docBatTu: () => string, w: { tu: string; den: string }, lop?: readonly number[]): BcPhXong[] {
  const cua = JSON.stringify(lop ?? [...new Set([...nguoi.assignments.map((a) => a.classId), ...(nguoi.lopCu ?? [])])]);
  const trong = lop ? DS_JSON : `${DS_JSON} UNION SELECT class_id FROM bao_cao_ph_nguoi WHERE user_id = ?3
      UNION SELECT s_.class_id FROM enrollments e_ JOIN enrollments s_ ON s_.student_id = e_.student_id WHERE e_.class_id IN (${DS_JSON})`;
  const co = new Set((db().prepare(`SELECT DISTINCT class_id, dot FROM bao_cao_ph WHERE class_id IN (${trong.replaceAll('?)', '?1)')}) AND sua_luc >= ?2`)
    .all(cua, addDaysIso(w.tu, -1), ...(lop ? [] : [nguoi.userId])) as { class_id: number; dot: string }[]).map((r) => `${r.class_id}|${r.dot}`));
  if (!co.size) return [];
  const batTu = docBatTu();
  const con = capNguoiDot([lop ? { userId: 0, assignments: [], lopCu: lop } : nguoi], homNay, homNay, batTu, (d) => d.mo <= homNay && d.han >= batTu, lop && new Set(lop))
    .filter((x) => ai.includes(x.userId) && co.has(`${x.c.id}|${x.d.ma}`));
  if (!con.length) return [];
  return demPhanCap(con, homNay, true).filter((x) => x.xong && x.xong >= w.tu && x.xong <= w.den).map(({ userId, ten, c, d, phan, em, vaiHv, giaoBoi, xong }) => (
    { userId, ten, classId: c.id, code: c.code, dot: d.ma, nhanDot: tenBaoCaoPh(d, kieuLopBc(c), homNay), han: d.han, soEm: em.length, nganPhan: phan.map((ph) => ph.ngan), giaoBoi, ...(vaiHv ? { tenHv: em.map((e) => e.ten) } : {}), xong: xong! }));
}

/**
 * LG-13 (H7 "Sắp tới"): đợt Báo cáo PH của người giữ phần MỞ trong 7 ngày tới (mở > hôm nay, ≤ hôm nay + 7) — ngày đó `viecBaoCaoPhGv` sinh việc
 * (cùng phân công, cùng `dotCuaLop`, cùng mốc bật `batTu`, lớp có em trong đợt). Turso: tiến độ + tuỳ chỉnh đợt cùng tập lớp với `viecBaoCaoPhGv` (nhớ theo request) → 0 câu;
 * có đợt sắp mở thì + 1 câu em. ponytail: tính theo phân công + lịch HÔM NAY (đổi phân công / dời tuần thi trong tuần thì ngày đổi theo).
 */
export type DotBcSapMo = { classId: number; code: string; dot: string; nhanDot: string; mo: string };
export function dotBcSapMoGv(n: NguoiBc, homNay: string, batTu = ''): DotBcSapMo[] {
  const den = addDaysIso(homNay, 7);
  const cap = capNguoiDot([n], den, homNay, batTu, (d) => d.mo > homNay && d.han >= batTu);
  if (!cap.length) return [];
  /* Lớp không em nào CẦN phần của người giữ trong đợt (BC-PH-KY-NANG — như `viecBaoCaoPhGv`) thì không sinh việc — một câu em, chỉ những ngày có đợt sắp mở. */
  const emDot = emTheoLo(cap, den);
  return cap.filter(({ c, d, phan, giu }) => emDot.get(`${c.id}|${d.ma}`)?.some((e) => phan.some((ph) => !e.khong[ph.khoa] && giu(ph.khoa, e.id))))
    .map(({ c, d }) => ({ classId: c.id, code: c.code, dot: d.ma, nhanDot: nhanDotBc(d, homNay), mo: d.mo }))
    .sort((a, b) => a.mo.localeCompare(b.mo) || a.classId - b.classId);
}

/** Ngày (giờ VN) của một mốc ISO. */
export const ngayVn = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);
