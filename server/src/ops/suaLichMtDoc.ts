/**
 * N348: đọc hai tệp nguồn của `npm run sua-lich-mt` — DSHS (tuần gốc, chuẩn) và pisa_students (tuần thi thật, điểm L / R). Hàm thuần, không đụng DB.
 * Hai tệp có tên, ngày sinh, số điện thoại HV: chỉ đọc tại chỗ, không chép vào repo.
 */
import * as XLSX from 'xlsx';
import { mondayOf } from '../platform/week.ts';
import { addDays } from '../util.ts';
import { boDau } from '../../../shared/huongDan/kieu.ts';

export type OMt = { cot: number; tuan: string /* Thứ Hai ISO */; kyNang: string[] | null; hetLuot: boolean; chu: string };
export type DongDshs = {
  dong: number; ten: string; sinh: string[] /* ISO; ô mơ hồ ngày / tháng thì hai giá trị */; lop: string; loTrinh: string; mt: OMt[];
  oLa: string[] /* ô có chữ mà không đọc ra tuần */;
};
export type LuotThi = { tuan: string; lop: string; duoiNgay: string | null /* 'dd/mm' ở đuôi tên */; listening: number | null; reading: number | null };

const THANG = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** 'JUNE' / 'JNUE' / '6' → 6; 0 = không đọc ra. */
const docThang = (s: string) => (/^\d+$/.test(s) ? Number(s) : THANG.indexOf(s.toLowerCase().slice(0, 3).replace('jnu', 'jun')) + 1);

/** Thứ Hai của tuần thứ `n` tháng `thang` (tuần thuộc tháng chứa thứ Năm → tuần chứa ngày 4 là W1). W5 của tháng chỉ có 4 tuần = tuần ngay sau W4 (như bảng chủ SP đã duyệt). */
function thuHaiCua(n: number, thang: number, nam: number): string | null {
  if (n < 1 || n > 5 || thang < 1 || thang > 12) return null;
  return addDays(mondayOf(`${nam}-${String(thang).padStart(2, '0')}-04`), (n - 1) * 7);
}

const MA_TUAN = /W\s*(\d)\s*([A-Za-z]+)\s*(\d{4})/i;
export function docTuan(chu: string): string | null {
  const m = MA_TUAN.exec(chu);
  return m ? thuHaiCua(Number(m[1]), docThang(m[2]), Number(m[3])) : null;
}

/** Khoá so tên: bỏ dấu, ngoặc kép, đuôi ghi chú, chữ trong ngoặc; chữ thường, một dấu cách. */
export function khoaTen(ten: string): string {
  return boDau(ten).toLowerCase()
    .replace(/\b(refire|retake|tam dung|dung hoc|quay lai|hs da coc)\b[\s\S]*$/, '')
    .replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}

const KY_NANG: Record<string, string> = { L: 'listening', R: 'reading', W: 'writing', S: 'speaking' };
const HET_LUOT = /(het|khong co|chua co) so lan test|hoc kck/;

/** Ngày sinh: đọc tháng/ngày/năm trước (cách tệp đang ghi), rồi ngày/tháng/năm nếu cũng ra ngày thật. */
function docSinh(v: unknown): string[] {
  let a: number, b: number, nam: number;
  if (typeof v === 'number') [nam, a, b] = addDays('1899-12-30', Math.floor(v)).split('-').map(Number);   // số ngày của Excel
  else {
    const m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(String(v ?? ''));
    if (!m) return [];
    [a, b, nam] = [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  const ra = ([[a, b], [b, a]] as const).filter(([th, ng]) => th >= 1 && th <= 12 && ng >= 1 && ng <= 31)
    .map(([th, ng]) => `${nam}-${String(th).padStart(2, '0')}-${String(ng).padStart(2, '0')}`);
  return [...new Set(ra)];
}

const DONG_DAU = 11;
const COT_MT = XLSX.utils.decode_col('AQ');
export function docDshs(buf: Uint8Array, trang: string): DongDshs[] {
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[trang];
  if (!ws) throw new Error(`Không có trang "${trang}" trong DSHS. Các trang có: ${wb.SheetNames.join(' · ')}.`);
  const cuoi = XLSX.utils.decode_range(ws['!ref'] ?? 'A1').e;
  const chu = (cot: string, r: number) => String(ws[cot + r]?.v ?? '').trim();
  /* Mỗi chi nhánh xếp cột một kiểu: tìm theo tiêu đề, lấy cột đầu tiên (Monbay có thêm "LỘ TRÌNH ĐỀ XUẤT" ở BA). */
  const timCot = (ten: string, mau: RegExp): number => {
    for (let c = 0; c <= cuoi.c; c++) for (let r = 1; r < DONG_DAU; r++) if (mau.test(boDau(chu(XLSX.utils.encode_col(c), r)).toLowerCase())) return c;
    throw new Error(`Trang "${trang}" không có cột ${ten}.`);
  };
  const cotTen = XLSX.utils.encode_col(timCot('HỌ VÀ TÊN', /^ho va ten$/)), cotSinh = XLSX.utils.encode_col(timCot('NGÀY SINH', /^ngay sinh$/));
  const soLop = timCot('LINK DSHS', /^link dshs/), cotLop = XLSX.utils.encode_col(soLop), cotTrai = XLSX.utils.encode_col(Math.max(soLop - 1, 0));
  const cotLoTrinh = XLSX.utils.encode_col(timCot('LỘ TRÌNH', /^lo trinh/));
  const ra: DongDshs[] = [];
  for (let r = DONG_DAU; r <= cuoi.r + 1 && !/link dshs/i.test(chu(cotTrai, r)); r++) {
    const ten = chu(cotTen, r);
    if (!ten) continue;
    const mt: OMt[] = [], oLa: string[] = [];
    for (let k = 0; k < 10; k++) {
      const o = chu(XLSX.utils.encode_col(COT_MT + k), r);
      if (!o) continue;
      const tuan = docTuan(o);
      if (!tuan) { oLa.push(o); continue; }
      const con = o.replace(MA_TUAN, ' ');
      const kn = /(?<![\p{L}\d])[LRWS](?:\s*\+\s*[LRWS])*(?![\p{L}\d])/u.exec(con);
      mt.push({ cot: k + 1, tuan, kyNang: kn ? kn[0].split('+').map((x) => KY_NANG[x.trim()]) : null, hetLuot: HET_LUOT.test(boDau(con).toLowerCase()), chu: o });
    }
    ra.push({ dong: r, ten, sinh: docSinh(ws[cotSinh + r]?.v), lop: (chu(cotLop, r) || chu(cotTrai, r)).split(/\r?\n/)[0].trim(), loTrinh: chu(cotLoTrinh, r), mt, oLa });
  }
  return ra;
}

/** Lượt thi của lớp FT / REFIRE, theo khoá tên, cũ → mới. */
export function docLuotThi(csv: string): Map<string, LuotThi[]> {
  const wb = XLSX.read(csv.replace(/^\ufeff/, ''), { type: 'string', raw: true });
  const hang = XLSX.utils.sheet_to_json<Record<string, string>>(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true });
  for (const c of ['Name', 'Mock Test', 'School', 'L Band', 'R Band', 'Registered']) if (hang.length && !(c in hang[0])) throw new Error(`Tệp pisa_students thiếu cột ${c}.`);
  const diem = (v: string) => (String(v).trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  const ra = new Map<string, (LuotThi & { luc: number })[]>();
  for (const h of hang) {
    const luc = Date.parse(h.Registered);
    if (/placement/i.test(h['Mock Test']) || !/FT|REFIRE/i.test(h.School) || Number.isNaN(luc)) continue;
    const duoi = /\s(\d{1,2})\/(\d{1,2})\s*$/.exec(h.Name);
    const khoa = khoaTen(duoi ? h.Name.slice(0, duoi.index) : h.Name);
    if (!ra.has(khoa)) ra.set(khoa, []);
    ra.get(khoa)!.push({ luc, tuan: mondayOf(new Date(luc + 7 * 3_600_000).toISOString().slice(0, 10)), lop: h.School.trim(),
      duoiNgay: duoi ? `${duoi[1].padStart(2, '0')}/${duoi[2].padStart(2, '0')}` : null, listening: diem(h['L Band']), reading: diem(h['R Band']) });
  }
  return new Map([...ra].map(([k, ds]) => [k, ds.sort((a, b) => a.luc - b.luc).map(({ luc: _luc, ...x }) => x)]));
}

const TUAN_THANG = /\b(?:tuan|w)\s*0?(\d)\s*[/\-, ]*\s*(?:(?:thang\s*|t\s*)?0?(\d{1,2})|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b(?:\s*\/\s*(\d{4}))?/;
/** Luật 11: tuần bắt đầu trên web là đầu đoạn Normal / Pre Found (lệch ≤ 1 tuần) → tuần đầu đoạn FT ngay sau; không thì null. */
export function tuanVaoFt(loTrinh: string, tuanWeb: string): string | null {
  /* Mỗi đoạn lấy mã tuần đầu tiên. DSHS hay gõ thiếu: "Nomal", "Normal  Tuần 5 Tháng 10" (không có "từ"). */
  const doan = boDau(loTrinh).toLowerCase().split(/(?=pre\s*found|nor?mal|ft)/)
    .flatMap((d) => { const loai = /^(pre|nor?mal|ft)/.exec(d), m = TUAN_THANG.exec(d); return loai && m ? [{ ft: loai[1] === 'ft', tuan: Number(m[1]), thang: docThang(m[2] ?? m[3]), nam: m[4] }] : []; });
  const ft = doan.findIndex((d) => d.ft);
  if (ft < 1) return null;
  const nam = Number(tuanWeb.slice(0, 4));
  /** Không ghi năm thì thử ba năm quanh tuần web. */
  const cac = (d: (typeof doan)[number]) => (d.nam ? [Number(d.nam)] : [nam - 1, nam, nam + 1]).map((y) => thuHaiCua(d.tuan, d.thang, y)).filter((x): x is string => !!x);
  if (!doan.slice(0, ft).some((d) => cac(d).some((t) => t >= addDays(tuanWeb, -7) && t <= addDays(tuanWeb, 7)))) return null;
  return cac(doan[ft]).find((t) => t > tuanWeb) ?? null;
}
