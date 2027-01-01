/**
 * Đợt 77d (N585 ý 3, N587 ý 1) — DÁN BẢNG TỪ EXCEL vào lưới Thêm HV và Sửa cả lớp: đọc chữ Excel, gợi ý cột, đọc từng ô, ghép dòng với HV.
 * Web dùng để hiện bảng chọn cột, máy chủ chạy lại đúng các hàm này trên bản đồ cột người dùng đã chọn. Không hàm nào ở đây ghi dữ liệu.
 * Nguyên tắc: không chắc thì `chac: false` (web tô vàng); ô trống là `null`, không bao giờ thành "xoá".
 */
import { chuTargetKck, chuanTieuDe, cotLuoiNhap, docEmail, docNgayNhap, canNamGan, maLoTrinhNhap, nhanCotNhap, NGAY_SINH_TOI_THIEU, tachKck, TIEU_DE_COT, type CotNhap } from './nhapHocVien.ts';
import { fmtBand, ngayTheoGioVN } from './display.ts';
import { tuanLich, docTuanLich } from './hienThiNgay.ts';
import { docTargetKyThi, type KyThi } from './kyThi.ts';
import { docSoDienThoai, HIEN_PH, NHAN_LIEN_HE } from './lienHe.ts';
import { ENTRY_SKILLS, ENTRY_SKILL_SHORT } from './skills.ts';
import { mondayOfDate } from './week.ts';

export type LoaiCot = CotNhap | 'monDangKy' | 'phone' | 'parentName' | 'parentRelation' | 'parentPhone';
/** Một cột của lưới nhận được khi dán: `key` = khoá ô của lưới, `loai` = trường (hai lưới gọi tên ô khác nhau). */
export type CotBang = { key: string; loai: LoaiCot; nhan: string };
export type BoiCanhDan = {
  homNay: string; luoi: 'them' | 'sua'; cot: CotBang[]; tvv: readonly { id: number; ten: string }[];
  /** Môn của chương trình (lớp thường); null = FT L R W1 W2 S. */ mon: readonly { k: string; nhan: string }[] | null; kyThi: KyThi | null;
};
/** `v` = giá trị đưa vào ô của lưới, `chu` = chữ hiện, `loi` = lý do ô sai (ô vẫn vào lưới, màu đỏ). */
export type ODan = { v: string; chu: string; loi: string | null };
export type CotDoan = { f: string | null; chac: boolean };

export const TOI_DA_DONG_DAN = 200, TOI_DA_COT_DAN = 60;
export const CAU_DAN_QUA_LON = 'Vùng dán quá lớn, tối đa {dong} dòng và {cot} cột.';

/* ------------------------------------------------------------------ Cột của hai lưới */
/** `nhapLienHe` (Đợt 80b, N596): người này nhập được liên hệ ở chi nhánh lớp (`coONhapLienHe`, như Sửa cả lớp) → có cột SĐT HV. Không rõ quyền thì không có cột. */
export const cotDanThem = (lopThuong: boolean, coLoTrinh: boolean, nhapLienHe = false): CotBang[] => [
  ...cotLuoiNhap(lopThuong).map((c) => ({ key: c.key as string, loai: c.key as LoaiCot, nhan: c.nhan })),
  ...(coLoTrinh ? [{ key: 'route', loai: 'route' as const, nhan: nhanCotNhap('route') }] : []),
  ...(nhapLienHe ? [{ key: 'phone', loai: 'phone' as const, nhan: NHAN_LIEN_HE.phone }] : []),
  { key: 'consultant', loai: 'consultant', nhan: 'TVV' },
];
const COT_SUA: [string, LoaiCot, string][] = [
  ['fullName', 'fullName', 'Họ và tên'], ['monDangKy', 'monDangKy', 'Môn học'], ['dob', 'dob', 'Ngày sinh'], ['email', 'email', 'Email'], ['consultantUserId', 'consultant', 'TVV'],
  ['phone', 'phone', NHAN_LIEN_HE.phone], ['parentName', 'parentName', NHAN_LIEN_HE.parentName], ['parentRelation', 'parentRelation', NHAN_LIEN_HE.parentRelation], ['parentPhone', 'parentPhone', NHAN_LIEN_HE.parentPhone],
  ['startWeek', 'startWeek', 'Tuần bắt đầu LT'], ['examDate', 'examDate', 'Dự kiến thi'], ['target', 'target', 'Target'],
  ['baseline', 'baselineScore', 'Overall'], ['dvL', 'entryListening', 'L'], ['dvR', 'entryReading', 'R'], ['dvW1', 'entryWriting1', 'W1'], ['dvW2', 'entryWriting2', 'W2'],
  ['dvW', 'entryWriting', 'W'], ['dvS', 'entrySpeaking', 'S'], ['dvGrammar', 'entryGrammar', 'Grammar'],
];
export type QuyenCotSua = { lopThuong: boolean; coMonHoc?: boolean; coTheDoiMon?: boolean; coTheDoiTuan: boolean; coTheSuaTarget: boolean; nhapLienHe: boolean };
/** Cột Sửa cả lớp nhận khi dán = đúng các cột lưới đang hiện mà người này sửa được. */
export const cotDanSua = (d: QuyenCotSua): CotBang[] => COT_SUA.filter(([k]) =>
  !(k === 'baseline' && d.lopThuong) && !(k === 'monDangKy' && !(d.coMonHoc && d.coTheDoiMon)) && !(k === 'startWeek' && !d.coTheDoiTuan) && !(k === 'target' && !d.coTheSuaTarget)
  && !((k === 'phone' || k.startsWith('parent')) && !d.nhapLienHe) && !(k.startsWith('parent') && !HIEN_PH)).map(([key, loai, nhan]) => ({ key, loai, nhan }));

/* ------------------------------------------------------------------ Chữ Excel → bảng */
/**
 * Vùng chép từ Excel / Google Sheets: cột cách nhau bằng tab, ô có xuống dòng hay ngoặc kép được bọc `"…"`. Dòng trống ở GIỮA giữ nguyên (dán theo thứ tự
 * mà bỏ thì lệch dòng), chỉ bỏ dòng trống cuối. Có dòng tiêu đề thì dòng đó luôn là dòng 0 (`gonTieuDe`). Dấu phẩy chỉ là dấu ngăn khi không có tab nào và dòng đầu có cột Họ và tên (CSV) — "6,5" là một ô.
 */
export function tachBang(text: string): string[][] {
  const bang = tachO(text).map((d) => d.map((o) => o.chu));
  const rong = (d: string[]) => d.every((o) => /^[\s,;]*$/.test(o));
  while (bang.length && rong(bang[bang.length - 1])) bang.pop();
  const deu = (ds: string[][]) => {
    const n = Math.max(0, ...ds.map((d) => { let k = d.length; while (k > 0 && !d[k - 1]) k -= 1; return k; }));
    return ds.map((d) => Array.from({ length: n }, (_, j) => (rong(d) ? '' : d[j] ?? '')));
  };
  return deu(gonTieuDe(deu(bang)));
}
/** Từng ô của vùng dán, kèm vị trí hết ô trong chữ gốc (đã đổi xuống dòng thành \n). */
function tachO(text: string): { chu: string; het: number }[][] {
  const s = text.replace(/\r\n?/g, '\n');
  const csv = !s.includes('\t') && s.split('\n', 1)[0].split(',').some((h) => cotCuaTieuDe(h) === 'fullName') && s.split('\n', 1)[0].includes(',');
  const ngan = csv ? ',' : '\t';
  const boc = csv ? /"((?:[^"]|"")*)"(?=,|\n|$)/y : /"((?:[^"]|"")*)"(?=\t|\n|$)/y;
  const tho = csv ? /[^,\n]*/y : /[^\t\n]*/y;
  const bang: { chu: string; het: number }[][] = [];
  let dong: { chu: string; het: number }[] = [];
  for (let i = 0; ;) {
    boc.lastIndex = i; tho.lastIndex = i;
    const m = boc.exec(s);
    const o = m ? m[1].replace(/""/g, '"') : tho.exec(s)![0];
    i = m ? boc.lastIndex : tho.lastIndex;
    dong.push({ chu: o.replace(/\s+/g, ' ').trim(), het: i });
    if (s[i] === ngan) { i += 1; continue; }
    bang.push(dong); dong = [];
    if (i >= s.length) break;
    i += 1;
  }
  return bang;
}

/* ------------------------------------------------------------------ Ngày: tháng trước hay ngày trước */
/** Dấu kiểu ngày `ghiKieuNgay` thêm sau chữ của ô: "3/5/2010 (m/d)". Máy chủ đọc lại đúng chữ đó nên hiểu y như web. */
const DAU_NGAY = / \((m\/d|d\/m|\?)\)$/;
export const boDauNgay = (o: string) => o.replace(DAU_NGAY, '');
const NGAY_SO = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:[ T]\d{1,2}:\d{2}.*)?$/;
/** Định dạng ô của Excel → thứ tự ngày tháng. "Short Date" theo máy của người chép: '?' (chưa rõ). */
function thuTuNgay(dinhDang: string): 'm/d' | 'd/m' | '?' | null {
  if (/^(short|general) date$/i.test(dinhDang)) return '?';
  const f = dinhDang.replace(/\\/g, '').split(';')[0].replace(/\[[^\]]*\]|"[^"]*"|h+:m+(:s+)?/gi, '').toLowerCase(), d = f.indexOf('d'), m = f.indexOf('m');
  return d < 0 || m < 0 ? null : m < d ? 'm/d' : 'd/m';
}
/**
 * Excel gửi kèm HTML có định dạng từng ô. Ô ngày toàn số (3/5/2010) mà định dạng ghi tháng trước thì thêm dấu vào chữ; HTML không khớp từng ô với chữ thì
 * trả nguyên. "Short Date" không có số 0 đứng trước (máy kiểu Mỹ, Úc…) thì đánh dấu chưa rõ.
 */
export function ghiKieuNgay(text: string, html: string): string {
  if (!html.includes('mso-number-format')) return text;
  const lop = new Map([...html.matchAll(/\.(xl\d+)\s*\{([^}]*)\}/g)].flatMap(([, ten, css]) => { const f = /mso-number-format:\s*(?:"((?:\\.|[^"\\])*)"|([^;"]+))/.exec(css); return f ? [[ten, thuTuNgay(f[1] ?? f[2])] as const] : []; }));
  if (![...lop.values()].some((x) => x === 'm/d' || x === '?')) return text;
  const bang = tachO(text), dau: ({ chu: string; kieu: string | null } | undefined)[][] = [];
  [...html.matchAll(/<tr[\s>][\s\S]*?<\/tr>/gi)].forEach(([tr], i) => {
    dau[i] ??= [];
    let j = 0;
    for (const [, tt, trong] of tr.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/gi)) {
      while (dau[i][j]) j += 1;
      const so = (k: string) => Number(new RegExp(`${k}=["']?(\\d+)`, 'i').exec(tt)?.[1] ?? 1), o = { chu: trong.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(), kieu: lop.get(/class=["']?(xl\d+)/i.exec(tt)?.[1] ?? '') ?? null };
      for (let a = 0; a < so('rowspan'); a++) for (let b = 0; b < so('colspan'); b++) (dau[i + a] ??= [])[j + b] = o;
      j += so('colspan');
    }
  });
  if (dau.length !== bang.length - (/\n$/.test(text) ? 1 : 0)) return text;   // Excel luôn thêm một xuống dòng ở cuối
  const s = text.replace(/\r\n?/g, '\n');
  let ra = '', tu = 0;
  bang.forEach((d, i) => d.forEach((o, j) => {
    const h = dau[i]?.[j], m = NGAY_SO.exec(o.chu);
    if (!m || !h?.kieu || h.chu !== o.chu || (h.kieu === '?' && !/^\d[/.-]|^\d+[/.-]\d[/.-]/.test(o.chu))) return;
    ra += `${s.slice(tu, o.het)} (${h.kieu})`; tu = o.het;
  }));
  return ra ? ra + s.slice(tu) : text;
}
/**
 * Một cột ngày → chữ `docO` đọc được theo ngày trước. Cột có ô chỉ hợp lệ khi tháng trước (hoặc Excel ghi vậy) mà không ô nào ngày trước → đọc cả cột tháng
 * trước, `chac: false`. Lẫn hai kiểu → ô không phải ngày trước thành ô sai (thêm " ?"), không đoán.
 */
function cotNgay(v: readonly string[]): { v: string[]; chac: boolean } {
  const ds = v.map((o) => { const s = boDauNgay(o), m = NGAY_SO.exec(s), a = m ? +m[1] : 0, b = m ? +m[2] : 0, dau = DAU_NGAY.exec(o)?.[1]; return { s, m, a, b, chuaRo: dau === '?', thang: !!m && a <= 12 && (b > 12 || dau === 'm/d'), ngay: !!m && b <= 12 && (a > 12 || dau === 'd/m') }; });
  const thang = ds.some((x) => x.thang), lan = thang && ds.some((x) => x.ngay);
  return {
    v: ds.map(({ s, m, a, b, ngay }) => (!m || !thang || a === b || (lan && ngay) ? s : lan ? `${s} ?` : `${m[2]}/${m[1]}/${m[3]}`)),
    chac: lan || (!thang && !ds.some((x) => x.chuaRo && x.a !== x.b && x.b <= 12)),
  };
}
const LOAI_NGAY = new Set<LoaiCot>(['dob', 'examDate', 'startWeek']);
export const danQuaLon = (raw: string[][]) => raw.length > TOI_DA_DONG_DAN + 1 || (raw[0]?.length ?? 0) > TOI_DA_COT_DAN;

/* ------------------------------------------------------------------ Tiêu đề */
const THEM_TEN: Partial<Record<LoaiCot, string[]>> = {
  phone: ['sdt', 'so dien thoai', 'dien thoai', 'so dt', 'phone'], monDangKy: ['mon hoc', 'mon', 'mon dang ky', 'ky nang'],
  parentName: ['ten ph', 'phu huynh', 'ten phu huynh', 'ho ten ph', 'ho ten phu huynh'], parentRelation: ['quan he'], parentPhone: ['sdt ph', 'sdt phu huynh', 'so dien thoai phu huynh'],
};
const TEN_COT = new Map<string, LoaiCot>([...Object.entries(TIEU_DE_COT), ...Object.entries(THEM_TEN)].flatMap(([k, ds]) => ds!.map((a) => [a, k as LoaiCot] as const)));
/** Cột hay có trong file mà lưới không dùng: "Bỏ qua" mà không tô vàng. */
const COT_THUA = new Set(['stt', 'tt', 'so thu tu', 'no', 'tinh trang', 'trang thai', 'lop', 'ma lop', 'class', 'ma hv', 'ma hoc vien', 'ghi chu', 'note', 'truong', 'dia chi', 'chi nhanh', 'gioi tinh']);
function cotCuaTieuDe(h: string): LoaiCot | null {
  const c = chuanTieuDe(h);
  for (const x of [c, c.replace(/^(diem )?dau vao |^diem /, ''), c.replace(/ (hv|hs|hoc vien|hoc sinh|dau vao)$/, '')]) {
    const k = x ? TEN_COT.get(x) : undefined;
    if (k && k !== 'classCode') return k;
  }
  return null;
}
/* Họ và Tên ở hai cột, đúng thứ tự Họ trước. */
const HO_DEM = new Set(['ho', 'ho dem', 'ho va dem', 'ho ten dem', 'ho va ten dem', 'ho lot', 'ho va lot', 'ho ten lot', 'ho va ten lot', 'last name', 'surname', 'family name']);
const TEN_GOI = new Set(['ten', 'ten goi', 'ten hv', 'ten hoc vien', 'ten hs', 'ten hoc sinh', 'first name', 'given name']);
/** Ô gộp là tên một nhóm điểm (Đầu vào, Đầu ra, MT 1…), không phải tên bảng. */
const nhuNhomDiem = (o: string) => !!cotCuaTieuDe(o) || /\b(dau ra|cuoi|giua|thi|mt|test|mock|progress|final|ky vong|muc tieu|cam ket|diem|ket qua|band)\b/.test(chuanTieuDe(o));
const nhuDuLieu = (o: string) => !!o && (!!docEmail(o).email || !!docNgay(o) || /^[\d.,/\s-]+$/.test(boDauNgay(o)));
/** Hai ô cùng dáng "họ và tên": chữ, có khoảng trắng, không số. */
const nhuTen = (o: string) => /^[^\d@,]+ [^\d@,]+$/.test(o);
/** Dòng chắc là tiêu đề: có Họ và tên, hoặc từ hai tên cột đã biết. */
function tieuDeRo(d: string[]): boolean {
  if (d.some(nhuDuLieu)) return false;
  const biet = d.map(cotCuaTieuDe);
  return biet.includes('fullName') || (biet.filter(Boolean).length >= 2 && !(biet.every((k, j) => !k || laMonLe(d[j])) && d.some((h, j) => !biet[j] && nhuTen(h))));
}
/** Tên cột khi tiêu đề có hai dòng: `a` = ô trên (`keo` = kéo từ ô gộp bên trái), `b` = ô dưới. Ghép ra chữ không biết thì cột đó để người dùng chọn. */
function ghepTieuDe(a: string, b: string, keo: boolean): string {
  if (!b) return keo ? '' : a;
  const kA = cotCuaTieuDe(a), kB = cotCuaTieuDe(b), cb = chuanTieuDe(b);
  if (!a || HO_DEM.has(cb) || TEN_GOI.has(cb) || (kA === 'entryWriting' && (kB === 'entryWriting1' || kB === 'entryWriting2'))) return b;
  return b.startsWith('(') && !keo ? a : `${a} ${b}`;
}
/**
 * Vùng có dòng tiêu đề nằm dưới tên bảng / dòng trống, tiêu đề hai dòng (ô gộp), hoặc Họ và Tên ở hai cột → một dòng tiêu đề ở dòng 0, một cột Họ và tên.
 * Không thấy tiêu đề chắc chắn thì trả nguyên. Dòng có dữ liệu (ngày, số, email) không bao giờ bị bỏ.
 */
function gonTieuDe(raw: string[][]): string[][] {
  const co = (d: string[]) => d.filter(Boolean).length;
  const h = raw.slice(0, 6).findIndex((d) => tieuDeRo(d) && d.every((x, _j, ds) => !x || !!cotCuaTieuDe(x) || ds.some((y) => cotCuaTieuDe(y) === 'fullName')));   // không có Họ và tên thì mọi ô phải là tên cột đã biết
  if (h < 0 || raw.slice(0, h).some((d) => co(d) > 1 && d.some(nhuDuLieu))) return raw;
  let dau = raw[h], sau = raw.slice(h + 1);
  const jTen = dau.findIndex((x) => cotCuaTieuDe(x) === 'fullName');
  const keo = (d: string[], j: number) => { let k = j; while (k >= 0 && !d[k]) k -= 1; return k; };
  const phu = sau[0], tren = raw[h - 1];
  if (phu && !phu.some(nhuDuLieu) && phu.some(cotCuaTieuDe) && phu.some((x, j) => j !== jTen && !!x)
    && (jTen >= 0 ? !phu[jTen] || HO_DEM.has(chuanTieuDe(phu[jTen])) || TEN_GOI.has(chuanTieuDe(phu[jTen])) : phu.every((x, j) => !x || !!cotCuaTieuDe(x) || !!dau[j]) && phu.some((x, j) => !!x && !dau[j]))) {
    const d0 = dau;
    dau = d0.map((x, j) => ghepTieuDe(x || d0[keo(d0, j)] || '', phu[j], !x)); sau = sau.slice(1);
  } else if (tren && co(tren)) {
    /* Dòng trên là tên nhóm điểm: ghép vào các cột nằm dưới nó. Ô ở bên trái hoặc ngay trên cột tên là tên bảng, bỏ. */
    const d1 = dau;
    dau = d1.map((x, j) => { const k = keo(tren, j); return x && k > jTen && nhuNhomDiem(tren[k]) ? ghepTieuDe(tren[k], x, true) : x; });
  }
  const ds = [dau, ...sau], jHo = dau.findIndex((x, j) => HO_DEM.has(chuanTieuDe(x)) && TEN_GOI.has(chuanTieuDe(dau[j + 1] ?? '')));
  return jHo < 0 ? ds : ds.map((d, i) => [...d.slice(0, jHo), i ? `${d[jHo]} ${d[jHo + 1]}`.trim() : 'Họ và tên', ...d.slice(jHo + 2)]);
}
/**
 * Dòng đầu có phải tiêu đề không. Nghiêng về "là HV": nuốt một HV làm tiêu đề thì người dùng khó thấy hơn thừa một dòng. `soHv` = số HV sẽ nhận khi dán một
 * cột theo thứ tự: số dòng bằng số HV thì dòng đầu là HV. `tai` = đang đứng ở một ô của lưới: chỉ tên cột đã biết mới là tiêu đề.
 */
export function coDongTieuDe(raw: string[][], soHv?: number, tai?: string | null): boolean {
  const [dau, ...con] = raw;
  if (!dau || !con.length || dau.some(nhuDuLieu)) return false;
  const biet = dau.map(cotCuaTieuDe), cot = (j: number) => con.map((d) => d[j]).filter(Boolean);
  if (biet.includes('fullName') || biet.filter(Boolean).length >= 2) return tieuDeRo(dau);
  if (!biet.some(Boolean) && dau.some((o) => !!o && (laTrong(o) || tachKck(o).kck))) return false;   // KCK, N/A là giá trị của HV đầu tiên
  const cungDang = dau.some((h, j) => !!h && ((!biet[j] && nhuTen(h) && cot(j).some(nhuTen) && !cot(j).some(nhuDuLieu)) || (laMonLe(h) && (!cot(j).length || cot(j).some((o) => tachMon(o).every(laMonLe))))));
  if (cungDang) return false;
  if (biet.some(Boolean)) return true;
  return !tai && raw.length !== soHv && dau.some((h, j) => !!h && cot(j).length >= 1 && cot(j).every(nhuDuLieu));
}
const tachMon = (o: string) => o.split(/[^A-Za-z0-9+]+/).filter(Boolean);
const laMonLe = (o: string) => /^(l|r|w1|w2|s)$/i.test(o.trim());

/* ------------------------------------------------------------------ Gợi ý cột */
const THU_TU_DIEM: Record<number, LoaiCot[]> = {
  4: ['entryListening', 'entryReading', 'entryWriting', 'entrySpeaking'],
  5: ['entryListening', 'entryReading', 'entryWriting1', 'entryWriting2', 'entrySpeaking'],
};
const thuTuDiem = (n: number, thuong: boolean): LoaiCot[] | undefined => (n === 6 ? (thuong ? [...THU_TU_DIEM[5], 'target'] : ['baselineScore', ...THU_TU_DIEM[5]])
  : n === 7 && !thuong ? ['baselineScore', ...THU_TU_DIEM[5], 'target'] : THU_TU_DIEM[n]);
/** Mẫu Excel chung (chủ SP 04/10), không tiêu đề: chỉ gợi ý khi kiểu dữ liệu các cột mốc khớp hết. */
const MAU_CHUNG: LoaiCot[] = ['fullName', 'dob', 'email', 'baselineScore', 'entryListening', 'entryReading', 'entryWriting', 'entrySpeaking', 'target', 'examDate', 'daThiToiMt', 'startWeek'];
const laBand = (o: string) => { const n = Number(o.replace(',', '.')); return n >= 0 && n <= 9 && n * 2 === Math.round(n * 2); };
const nua = (ds: string[], f: (o: string) => boolean) => ds.length > 0 && ds.filter(f).length * 2 > ds.length;

/** Kiểu dữ liệu của cột, chỉ cho trường mà giá trị tự nói lên. Điểm thì KHÔNG: 6 5.5 5 6 thuộc kỹ năng nào không suy được từ con số. Số năm chữ số (ngày của
 *  Excel hay mã HV) không đoán; điểm thô 32/40 (Grammar hay bài nghe) chỉ gợi ý, không chắc. */
function kieuCot(v: string[], bc: BoiCanhDan): { loai: LoaiCot | 'thua' | null; chac: boolean } {
  const la = (loai: LoaiCot | 'thua', f: (o: string) => boolean, chac = true) => (nua(v, f) ? { loai, chac: chac && v.filter(f).length * 4 >= v.length * 3 } : null);   // một vài ô gõ sai thì cột vẫn rõ, ô sai tự báo đỏ
  const nam = (o: string) => { const d = /^\d{5}$/.test(o) ? null : docNgay(o); return d && d.length === 10 ? +d.slice(0, 4) : 0; }, nay = +bc.homNay.slice(0, 4);
  return la('email', (o) => !!docEmail(o).email) ?? la('startWeek', (o) => !!docTuanLich(o, bc.homNay)) ?? la('consultant', (o) => !!timTvv(o, bc))
    ?? (v.some((o) => tachKck(o).kck && !/^[-–—]$/.test(o)) ? la('target', (o) => tachKck(o).kck || laBand(o)) : null)
    ?? la('phone', (o) => /^(\+?84|0)?[35789]\d{8}$/.test(o.replace(/[ .-]/g, ''))) ?? la('route', (o) => /^(LT\d|RF)$/i.test(o))
    ?? la('examDate', (o) => docNgay(o)?.length === 7) ?? la('dob', (o) => nam(o) > 1900 && nam(o) <= nay - 4) ?? la('examDate', (o) => (docNgay(o) ?? '') > bc.homNay, false)
    ?? la('entryGrammar', (o) => /^\d{1,3}\/(1[3-9]|[2-9]\d|\d{3})$/.test(o), false)
    ?? (v.some((o) => tachMon(o).length > 1) ? la('monDangKy', (o) => docMon(o, bc) !== null) : null) ?? la('fullName', nhuTen)
    ?? (v.length > 1 && v.every((o, i) => o === String(i + 1)) ? { loai: 'thua', chac: true } : null) ?? { loai: null, chac: false };
}

/** Gợi ý trường cho từng cột; cột ngày đọc theo tháng trước, hoặc chưa rõ thứ tự, thì luôn vàng. */
export function doanCot(raw: string[][], tieuDe: boolean, bc: BoiCanhDan, o: { tai?: string | null; truoc?: (string | null)[] | null } = {}): CotDoan[] {
  const dl = raw.slice(tieuDe ? 1 : 0), ngay = (raw[0] ?? []).map((_, j) => cotNgay(dl.map((d) => d[j])));
  const doc = [...(tieuDe ? [raw[0]] : []), ...dl.map((d, i) => d.map((_, j) => ngay[j].v[i]))];
  return doanTheoChu(doc, tieuDe, bc, o).map((c, j) => (c.f && !ngay[j].chac && LOAI_NGAY.has(bc.cot.find((x) => x.key === c.f)!.loai) ? { ...c, chac: false } : c));
}
/** `tai` = ô đang đứng lúc dán, `truoc` = các cột của lần dán ngay trước ở cùng lưới. */
function doanTheoChu(raw: string[][], tieuDe: boolean, bc: BoiCanhDan, o: { tai?: string | null; truoc?: (string | null)[] | null }): CotDoan[] {
  const dl = raw.slice(tieuDe ? 1 : 0), n = raw[0]?.length ?? 0, cot = Array.from({ length: n }, (_, j) => dl.map((d) => d[j]).filter(Boolean));
  const kq: CotDoan[] = cot.map((v) => ({ f: null, chac: !v.length })), daCo = new Map<string, number>();
  const keyCua = (loai: LoaiCot) => bc.cot.find((c) => c.loai === loai)?.key ?? null;
  /** Hai cột cùng một trường: giữ cột đầu, vàng cả hai — không biết cột nào mới đúng. */
  const dat = (j: number, f: string | null, chac: boolean) => {
    const truoc = f ? daCo.get(f) : undefined;
    if (truoc !== undefined) { kq[truoc].chac = false; kq[j] = { f: null, chac: false }; return; }
    if (f) daCo.set(f, j);
    kq[j] = { f, chac };
  };
  const kieu = cot.map((v) => kieuCot(v, bc));
  const theoKieu = (j: number, chacToiDa = true) => { const k = kieu[j]; if (!cot[j].length || !k.loai) return; if (k.loai === 'thua') { kq[j] = { f: null, chac: true }; return; } dat(j, keyCua(k.loai), keyCua(k.loai) ? k.chac && chacToiDa : true); };
  if (tieuDe) {
    const loai = raw[0].map(cotCuaTieuDe);
    loai.forEach((k, j) => { if (k) dat(j, keyCua(k), true); else if (COT_THUA.has(chuanTieuDe(raw[0][j]))) kq[j] = { f: null, chac: true }; });
    /* Ô Họ và tên gộp trên hai cột (Họ | Tên): cột trống tiêu đề ngay sau, toàn chữ, là phần sau của tên. Chỉ khi một trong hai cột đa số là một chữ: giới tính, trường, ghi chú không tiêu đề thì không ghép. */
    const kTen = keyCua('fullName'), tenNoi = (j: number) => !!kTen && kq[j - 1]?.f === kTen && cot[j].length > 0 && cot[j].every((o) => /^[^\d@]+$/.test(o)) && [null, 'fullName'].includes(kieu[j].loai)
      && [cot[j - 1], cot[j]].some((c) => nua(c, (o) => !/\s/.test(o.trim()))) && !cot[j].every((o) => /^(nam|nữ|nu)$/i.test(o.trim()));
    raw[0].forEach((h, j) => { if (h.trim()) return; if (tenNoi(j)) kq[j] = { f: kTen, chac: false }; else theoKieu(j, false); });
    /* Ô gộp (tiêu đề, rồi ô trống mà dưới có dữ liệu): cột đầu nhóm cũng không chắc. Họ đứng riêng một cột thì cột Tên chưa phải họ tên đủ. */
    raw[0].forEach((h, j) => { if (h && raw[0][j + 1] === '' && cot[j + 1]?.length) kq[j].chac = false; });
    if (raw[0].some((h) => HO_DEM.has(chuanTieuDe(h)))) { const j = daCo.get(keyCua('fullName') ?? ''); if (j !== undefined) kq[j].chac = false; }
    return kq;
  }
  const hop = (f: string | null, j: number) => !f || !cot[j].length || nua(cot[j], (x) => { const r = docO(bc.cot.find((c) => c.key === f)!, x, bc); return !r || !r.loi; });
  const theo = (fs: (string | null)[]) => fs.length === n && fs.every((f, j) => (f === null || bc.cot.some((c) => c.key === f)) && hop(f, j));
  const nhan = (fs: (string | null)[]) => { fs.forEach((f, j) => (f && f === fs[j - 1] && f === keyCua('fullName')) ? void (kq[j] = { f, chac: false }) : dat(j, f, !cot[j].length || (!!f && keyCua(kieu[j].loai as LoaiCot) === f && kieu[j].chac))); return kq; };
  const viTri = o.tai && o.tai !== 'fullName' ? bc.cot.findIndex((c) => c.key === o.tai) : -1;
  if (viTri >= 0 && !kieu.some((k, j) => k.loai && k.chac && keyCua(k.loai as LoaiCot) !== bc.cot[viTri + j]?.key)) {
    const fs = bc.cot.slice(viTri, viTri + n).map((c) => c.key);
    if (theo(fs)) { if (n === 1) { dat(0, fs[0], true); return kq; } return nhan(fs); }
  }
  if (o.truoc && theo(o.truoc)) return nhan(o.truoc);
  const moc = (j: number, ...l: LoaiCot[]) => l.includes(kieu[j]?.loai as LoaiCot);
  if (n >= 12 && moc(0, 'fullName') && moc(1, 'dob') && moc(2, 'email') && moc(9, 'examDate') && moc(11, 'startWeek', 'examDate')) return nhan(Array.from({ length: n }, (_, j) => (MAU_CHUNG[j] ? keyCua(MAU_CHUNG[j]) : null)));
  for (let j = 0; j < n; j++) theoKieu(j);
  /* Dãy cột điểm liền nhau: điền sẵn thứ tự hay gặp theo SỐ cột, luôn tô vàng để người dùng soát. */
  const diem = (j: number) => j < n && !kq[j].f && !kieu[j].loai && cot[j].length > 0 && cot[j].every((x) => laTrong(x) || /^\d+([.,]\d+)?$/.test(x)) && cot[j].filter(laBand).length * 2 >= cot[j].length;   // vài ô gõ sai (65) không làm hỏng gợi ý cả dãy
  for (let j = 0; j < n;) {
    let k = j; while (diem(k)) k += 1;
    const fs = thuTuDiem(k - j, !keyCua('baselineScore'));
    if (fs) fs.forEach((l, i) => dat(j + i, keyCua(l), false));
    j = Math.max(k, j + 1);
  }
  return kq;
}

/* ------------------------------------------------------------------ Đọc từng ô */
const laTrong = (o: string) => ['', '-', '–', '—', 'n/a', '#n/a'].includes(o.toLowerCase());
const THANG = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const p2 = (n: number | string) => String(n).padStart(2, '0');
/** Ngày / tháng như Excel hiện ra (05-Mar-10, May 14, 2010, Friday, 14 May 2010, May-27, Thg5-27, số ngày 40242, kèm giờ 00:00) → dạng `docNgayNhap` đọc được; không nhận ra thì trả nguyên. */
function ngayExcel(o: string): string {
  const s = boDauNgay(o).replace(/[ T]\d{1,2}:\d{2}(:\d{2})?( ?[AP]M)?$/i, '').replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*,? (?=.*\d)/i, '').replace(/^([a-z]{3}[a-z]*) (\d{1,2}),? (\d{4})$/i, '$2 $1 $3');
  if (/^[1-6]\d{4}$/.test(s)) return new Date(Date.UTC(1899, 11, 30) + Number(s) * 86_400_000).toISOString().slice(0, 10);
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) return `${m[1]}-${p2(m[2])}-${p2(m[3])}`;
  m = /^(?:(\d{1,2})[-/ ])?(?:th(?:á)?ng? ?(\d{1,2})|thg ?(\d{1,2})|([a-z]{3})[a-z]*)(?:[-/]|,? )(\d{2}|\d{4})$/i.exec(s);
  if (!m) return s;
  const thang = m[2] ?? m[3] ?? String(THANG.indexOf((m[4] ?? '').toLowerCase()) + 1);
  if (+thang < 1 || +thang > 12) return s;
  return m[1] ? `${p2(m[1])}/${p2(thang)}/${m[5]}` : `${p2(thang)}/${m[5].length === 2 ? `20${m[5]}` : m[5]}`;
}
/** ISO ngày (`yyyy-mm-dd`) hoặc tháng (`yyyy-mm`), không xét khoảng năm. */
const docNgay = (o: string) => docNgayNhap(ngayExcel(o), '2100-12-31', { choThang: true }).iso;
export const ngayGon = (iso: string) => (iso.length === 7 ? `${iso.slice(5)}/${iso.slice(0, 4)}` : `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`);
const gonTen = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
const timTvv = (o: string, bc: BoiCanhDan) => { const ds = bc.tvv.filter((x) => gonTen(x.ten) === gonTen(o)); const k = ds.length ? ds : bc.tvv.filter((x) => khongDau(x.ten) === khongDau(o)); return k.length === 1 ? k[0] : null; };
/** Chữ Môn học → khoá môn; "Đủ môn" → cả bộ; có chữ lạ → null. */
function docMon(o: string, bc: BoiCanhDan): string[] | null {
  const bo = bc.mon ?? ENTRY_SKILLS.map((k) => ({ k: k as string, nhan: ENTRY_SKILL_SHORT[k] })), c = chuanTieuDe(o);
  if (['du mon', 'du', 'tat ca'].includes(c)) return bo.map((m) => m.k);
  const tung = o.split(/[·,;/]+/).map((x) => x.trim()).filter(Boolean), ds = tung.length > 1 ? tung.flatMap((x) => (bo.some((m) => gonTen(m.nhan) === gonTen(x)) ? [x] : x.split(/\s+/))) : bo.some((m) => gonTen(m.nhan) === gonTen(o)) ? [o] : o.split(/\s+/);
  const k = ds.map((x) => bo.find((m) => gonTen(m.nhan) === gonTen(x) || gonTen(m.k) === gonTen(x))?.k);
  return ds.length && k.every(Boolean) ? bo.map((m) => m.k).filter((x) => k.includes(x)) : null;
}
const LOI_BAND = 'Band 0–9, bước 0,5';

/** Một ô: null = trống (giữ giá trị cũ). Ô sai giữ nguyên chữ đã dán. */
function docO(c: CotBang, tho: string, bc: BoiCanhDan): ODan | null {
  const o = tho.replace(/\s+/g, ' ').trim();
  if (laTrong(o) && !(c.loai === 'target' && /^[-–—]$/.test(o) && !bc.kyThi)) return null;
  const sai = (loi: string): ODan => ({ v: o, chu: o, loi }), dung = (v: string, chu = v): ODan => ({ v, chu, loi: null });
  const band = (x: string) => (laBand(x) ? fmtBand(Number(x.replace(',', '.'))) : null);
  switch (c.loai) {
    case 'email': { const e = docEmail(o); return e.email ? dung(e.email) : sai(e.loi!); }
    case 'dob': { const d = docNgayNhap(ngayExcel(o), bc.homNay, { toiThieu: NGAY_SINH_TOI_THIEU, toiDa: bc.homNay }); return d.iso ? dung(d.iso, ngayGon(d.iso)) : sai(d.loi!); }
    case 'examDate': {
      const d = docNgayNhap(ngayExcel(o), bc.homNay, { choThang: true, ...canNamGan(bc.homNay), ...(bc.luoi === 'them' ? { toiThieu: bc.homNay } : {}) });   // như máy chủ: Sửa nhận lùi 3 năm (`docDuKienThi`)
      /* Ô Dự kiến thi của Thêm HV là ô chữ (dd/mm/yy hoặc mm/yyyy), của Sửa cả lớp là ô ngày (ISO). */
      return d.iso ? dung(bc.luoi === 'sua' ? d.iso : ngayGon(d.iso), ngayGon(d.iso)) : sai(d.loi!);
    }
    case 'startWeek': {
      const t = docTuanLich(o, bc.homNay), d = t ? { iso: t, loi: null } : docNgayNhap(ngayExcel(o), bc.homNay, canNamGan(ngayTheoGioVN(bc.homNay) || bc.homNay));
      if (!d.iso) return sai(d.loi === null ? 'Gõ mã tuần như W4 SEP' : d.loi);
      const w = mondayOfDate(d.iso); return dung(w, tuanLich(w));
    }
    case 'target': {
      if (bc.kyThi) { const d = docTargetKyThi(bc.kyThi, o); return 'loi' in d ? sai(d.loi) : dung(o); }
      const t = tachKck(o), so = String(t.so ?? '').trim(), b = so ? band(so) : null;
      return so && !b ? sai(LOI_BAND) : dung(t.kck ? chuTargetKck(b, true) : b!);
    }
    case 'baselineScore': case 'entryListening': case 'entryReading': case 'entryWriting': case 'entryWriting1': case 'entryWriting2': case 'entrySpeaking': {
      const b = band(o); return b ? dung(b) : { ...sai(LOI_BAND), v: o.replace(',', '.'), chu: o.replace(',', '.') };
    }
    case 'entryGrammar': return o.length > 20 ? sai('Tối đa 20 ký tự') : dung(o);
    case 'daThiToiMt': return /^[0-8]$/.test(o) ? dung(o) : sai('Số MT đã thi, 0–8');
    case 'soMt': return /^\d{1,2}$/.test(o) && +o >= 1 && +o <= 20 ? dung(o) : sai('Số MT, 1–20');
    case 'phone': case 'parentPhone': { const s = /^[35789]\d{8}$/.test(o.replace(/[ .-]/g, '')) ? `0${o}` : o, d = docSoDienThoai(s); return d.loi ? sai('SĐT gồm 8–15 chữ số') : dung(s); }   // Excel bỏ số 0 đầu
    case 'monDangKy': {
      const m = docMon(o, bc), bo = bc.mon ?? ENTRY_SKILLS.map((k) => ({ k: k as string, nhan: ENTRY_SKILL_SHORT[k] }));
      return m ? dung(m.length === bo.length ? '' : JSON.stringify(m), bo.filter((x) => m.includes(x.k)).map((x) => x.nhan).join(' ')) : { ...sai('Không có môn này'), v: JSON.stringify([o]) };
    }
    case 'consultant': { const x = timTvv(o, bc); return x ? dung(bc.luoi === 'sua' ? String(x.id) : x.ten, x.ten) : sai('Không có TVV này'); }
    case 'route': return dung(maLoTrinhNhap(o));
    default: return dung(o);
  }
}

/**
 * Đọc cả vùng dán theo cột đã chọn → [dòng dữ liệu][cột]; cột "Bỏ qua" và ô trống = null.
 * Nhiều cột cùng chọn Họ và tên (Họ | Tên): ghép chữ vào cột đầu, các cột sau null.
 * Cột ngày qua `cotNgay`: tháng trước hay ngày trước quyết cho CẢ cột, lẫn hai kiểu thì ô lệch là ô sai.
 */
export function docBang(raw: string[][], tieuDe: boolean, cot: readonly (string | null)[], bc: BoiCanhDan): (ODan | null)[][] {
  const dl = raw.slice(tieuDe ? 1 : 0), cb = cot.map((f) => (f ? bc.cot.find((c) => c.key === f) ?? null : null));
  const ngay = cb.map((c, j) => (c && LOAI_NGAY.has(c.loai) ? cotNgay(dl.map((d) => d[j] ?? '')).v : null));
  const ten = cb.flatMap((c, j) => (c?.loai === 'fullName' ? [j] : []));
  return dl.map((d, i) => cb.map((c, j) => {
    if (!c) return null;
    if (c.loai === 'fullName') return j === ten[0] ? docO(c, ten.map((k) => (laTrong(d[k] ?? '') ? '' : d[k])).join(' '), bc) : null;
    const o = ngay[j]?.[i] ?? boDauNgay(d[j] ?? '');
    return ngay[j] && o.endsWith(' ?') && NGAY_SO.test(o.slice(0, -2)) ? { v: o, chu: o, loi: 'Lẫn hai kiểu ngày' } : docO(c, o, bc);
  }));
}

/** Bản đồ cột gửi lên máy chủ: đủ cột, đúng trường của lưới, không trùng, có gì để dán. null = được. */
export function loiBanDo(cot: unknown, soCot: number, bc: BoiCanhDan): string | null {
  if (!Array.isArray(cot) || cot.length !== soCot) return 'Chọn cột cho từng cột của vùng dán.';
  const co = cot.filter((f) => f !== null);
  if (co.some((f) => !bc.cot.some((c) => c.key === f))) return 'Có cột không dán được vào lưới này.';
  const mot = cot.filter((f, j) => f !== null && !(f === 'fullName' && cot[j - 1] === f));   // Họ | Tên ở hai cột liền nhau: `docBang` ghép lại
  if (new Set(mot).size !== mot.length) return 'Hai cột chọn cùng một trường.';
  return co.some((f) => bc.luoi === 'them' || f !== 'fullName') ? null : 'Chọn ít nhất một cột để dán.';
}

/* ------------------------------------------------------------------ Ghép dòng dán với HV */
const DAU_THANH = /[\u0300\u0301\u0303\u0309\u0323]/g;
/** Tên để so: không phân biệt hoa thường, khoảng trắng, chỗ đặt dấu thanh ("Hoà" = "Hòa"); vẫn phân biệt An với Ân. */
const khoaTen = (s: string) => gonTen(s).normalize('NFD').split(' ').map((w) => w.replace(DAU_THANH, '').normalize('NFC') + (w.match(DAU_THANH) ?? []).join('')).join(' ');
const khongDau = (s: string) => gonTen(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

/** HV / dòng của lưới. */
export type HvDan = { id: number; ten: string; dob: string | null; email?: string | null };
/** Dòng dán vào đâu: `id` = HV, 'moi' = dòng mới (Thêm HV), null = không dán (`ly` = vì sao; `trong` = dòng trống, không báo). */
export type KhopDan = { id: number | 'moi' | null; ly?: string; trong?: true };
export type DongKhop = { ten?: string; dob: string | null; email: string | null; trong: boolean; goc: string };

export function khopDong({ dong, coTen, hv, them, tu = 0, gan = {} }: { dong: DongKhop[]; coTen: boolean; hv: readonly HvDan[]; them: boolean; tu?: number; gan?: Record<number, number | 'moi'> }): KhopDan[] {
  const khac = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && a !== b;
  const tay = (k: number): KhopDan | null => (gan[k] === undefined ? null : { id: gan[k] });
  if (!coTen) return dong.map((d, k) => (d.trong ? { id: null, trong: true } : tay(k) ?? (them && tu >= hv.length ? { id: 'moi' } : hv[tu + k] ? { id: hv[tu + k].id } : { id: null, ly: 'Thừa dòng' })));
  /* Tên trùng hẳn thắng. Không có thì mới ghép kiểu MỘT bên gõ không dấu, và ngày sinh không được khác. Hai tên khác dấu là hai người. */
  const khoa = (ten: string) => ({ du: khoaTen(ten), khong: khongDau(ten), laKhong: gonTen(ten) === khongDau(ten) }), kHv = hv.map((h) => khoa(h.ten));
  const ung = dong.map((d) => {
    if (!d.ten) return [];
    const k = khoa(d.ten), dung = hv.filter((_, i) => kHv[i].du === k.du);
    const ds = dung.length ? dung : hv.filter((h, i) => kHv[i].khong === k.khong && (k.laKhong || kHv[i].laKhong) && !khac(h.dob, d.dob));
    return them ? ds.filter((h) => !khac(h.dob, d.dob) && !khac(h.email, d.email)) : ds;
  });
  const mot = ung.map((ds, k) => { if (ds.length < 2) return ds[0] ?? null; const v = ds.filter((h) => !!dong[k].dob && h.dob === dong[k].dob); return v.length === 1 ? v[0] : null; });
  const kq = dong.map((d, k): KhopDan => {
    if (d.trong) return { id: null, trong: true };
    const t = tay(k);
    if (t) return t;
    if (!d.ten) return { id: null, ly: 'Thiếu tên' };
    const h = mot[k];
    if (!h) return ung[k].length ? { id: null, ly: 'Trùng tên, cần Ngày sinh' } : them ? { id: 'moi' } : { id: null, ly: 'Không có trong lớp' };
    /* Nhiều dòng cùng trỏ một HV: giống hệt thì lấy dòng đầu; khác nhau thì chỉ dòng đúng ngày sinh, không có thì để người dùng chọn. */
    const cung = dong.flatMap((_, i) => (mot[i] === h && !dong[i].trong && gan[i] === undefined ? [i] : []));
    if (cung.length > 1) {
      const dungNgay = cung.filter((i) => !!h.dob && dong[i].dob === h.dob), lay = cung.every((i) => dong[i].goc === dong[cung[0]].goc) ? cung[0] : dungNgay.length === 1 ? dungNgay[0] : -1;
      if (k !== lay) return { id: null, ly: 'Dòng lặp' };
    }
    return { id: h.id };
  });
  /* Ghép tay thắng ghép tự động vào cùng HV. */
  const cam = new Set(Object.values(gan));
  return kq.map((x, k) => (typeof x.id === 'number' && gan[k] === undefined && cam.has(x.id) ? { id: null, ly: 'Dòng lặp' } : x));
}
/** Ghép vùng dán (theo cột đã chọn) với danh sách HV của lưới. */
export function khopBang(raw: string[][], tieuDe: boolean, cot: readonly (string | null)[], bc: BoiCanhDan, hv: readonly HvDan[], tu = 0, gan: Record<number, number | 'moi'> = {}): KhopDan[] {
  const o = docBang(raw, tieuDe, cot, bc), dl = raw.slice(tieuDe ? 1 : 0), viTri = (l: LoaiCot) => cot.findIndex((f) => !!f && bc.cot.find((c) => c.key === f)?.loai === l);
  const [jT, jD, jE] = [viTri('fullName'), viTri('dob'), viTri('email')], lay = (k: number, j: number) => (j < 0 || o[k][j]?.loi ? null : o[k][j]?.v ?? null);
  return khopDong({ coTen: jT >= 0, hv, them: bc.luoi === 'them', tu, gan,
    dong: o.map((d, k) => ({ ...(jT >= 0 ? { ten: d[jT]?.v ?? '' } : {}), dob: lay(k, jD), email: lay(k, jE), trong: d.every((x) => x === null), goc: JSON.stringify(cot.map((f, j) => (f ? dl[k][j] : null))) })) });
}

const O_LO_TRINH = new Set(['startWeek', 'examDate', 'target', 'baseline', 'monDangKy', 'dvL', 'dvR', 'dvW1', 'dvW2', 'dvW', 'dvS', 'dvGrammar']);
/** Sửa cả lớp: ô của HV này không dán vào được (lưới đang khoá đúng ô đó) → lý do; null = được. Web hiện lý do ở bảng dán, máy chủ bỏ ô. */
export function khoaODan(d: { monLop?: unknown }, r: { coLoTrinh: boolean; laFt?: boolean; nhapLienHe: boolean }, key: string): string | null {
  if (O_LO_TRINH.has(key) && !r.coLoTrinh) return 'Chưa có lộ trình';
  if (key === 'monDangKy' && !!r.laFt === !!d.monLop) return d.monLop ? 'Chưa có lộ trình lớp thường' : 'Chỉ lộ trình FT';
  if ((key === 'phone' || key.startsWith('parent')) && !r.nhapLienHe) return 'Không sửa được liên hệ HV này';
  return null;
}
