/**
 * DỰNG PDF BÁO CÁO PH. Thuần: nhận thư viện (`pdf-lib` + `@pdf-lib/fontkit`, nạp lười ở nơi gọi — `web/src/modules/classes/xuatPdfBaoCaoPh.ts`) + phông Quicksand
 * (`web/src/assets/quicksand`, OFL) + logo (`web/src/assets/logo-pisa-hong.png`) + nội dung một HV (`BaoCaoPdf`, máy chủ dựng) → byte PDF.
 * Chạy được cả ở Node (phép kiểm `prBaoCaoPhPdf`). KHÔNG xuất ở `index.ts` (chỉ nơi xuất PDF nạp).
 *
 * N318 / N319 (chủ SP 21/12, mockup `thiet-ke/v47/bao-cao-ph-doc.html` đã duyệt): lớp thường và FT cùng MỘT kiểu — A4 dọc, lề 9 mm, đầu trang xanh có logo,
 * chữ 7,4 pt; số đo lấy từ CSS mockup (mm × 72 / 25,4). Nội dung từng hàng giữ như bản trước (chủ SP 07/11 chép mẫu Google Sheets), trừ "II. THÁI ĐỘ…" và "Lớp / Class".
 * Báo cáo chia KHỐI (Nhận xét, mỗi kỹ năng một khối); `xepTrang` đẩy khối không vừa sang trang sau nguyên khối, chỉ cắt giữa các hàng tiêu chí khi chỗ trống
 * còn ≥ 30 % trang hoặc khối dài hơn trang — phần sau lặp hàng tên "(tiếp)" + hàng mức.
 * Chữ nghiêng: Quicksand không có bản nghiêng — nghiêng giả bằng ma trận chữ (0,25 như trình duyệt).
 */
import type * as PdfLib from 'pdf-lib';
import { MUC_BC as MUC, MUC_BC_EN, MUC_BC_VI, type BaoCaoPdf, type MucBc } from './baoCaoPh.ts';

type Mau = [number, number, number];
const MM = 72 / 25.4;
const A4: [number, number] = [595.28, 841.89];
const LE = 9 * MM, CO = 7.4, LH = 1.3, BUOC = CO * LH, NGHIENG = 0.25;
const VIEN = 0.25 * MM, DEM_D = 0.9 * MM, DEM_N = 1.4 * MM, CACH = 3.5 * MM;
const RONG = A4[0] - 2 * LE;
const COT = [0.4, 0.12, 0.12, 0.12, 0.12, 0.12].map((x) => x * RONG);
/** Đầu trang: khối xanh cao tối thiểu 24 mm, đệm 3,2 × 4 mm, ba cột 1,15 : 1,25 : 0,6 cách 4 mm; logo cao 9,5 mm. */
const DAU = { caoMin: 24 * MM, demD: 3.2 * MM, demN: 4 * MM, cach: 4 * MM, ti: [1.15, 1.25, 0.6], logo: 9.5 * MM };
/* Ngưỡng chia một hàng rất cao (nhận xét dài) thành mảnh `SO_DONG_MANH` dòng để `xepTrang` cắt được giữa các mảnh; mảnh cùng trang vẽ liền một hàng. */
const SO_DONG_MANH = 8;

const XANH: Mau = [0x29 / 255, 0x3a / 255, 0x91 / 255];
const HONG: Mau = [0xf2 / 255, 0x5a / 255, 0x98 / 255];
const KE: Mau = [0xb7 / 255, 0xb7 / 255, 0xb7 / 255];
const XAM_O: Mau = [0x80 / 255, 0x80 / 255, 0x80 / 255];
const TRANG: Mau = [1, 1, 1];
const DEN: Mau = [0, 0, 0];
/** Tiêu đề khối kỹ năng (VN / EN); lớp thường W = "PREP - WRITING TASK" một dòng. */
const TEN_PHAN: Record<string, [string, string | null]> = {
  L: ['NGHE', 'LISTENING'], R: ['ĐỌC', 'READING'], W1: ['VIẾT 1', 'WRITING 1'], W2: ['VIẾT 2', 'WRITING 2'],
  W: ['PREP - WRITING TASK', null], 'G+V': ['PREP - WRITING TASK', null], S: ['NÓI', 'SPEAKING'], P: ['PHÁT ÂM', 'PRONUNCIATION'],
};
/** Hai nhóm phần chung: chữ in hoa như mẫu (dữ liệu tiêu chí giữ chữ thường cho web). */
const NHOM_CHUNG: [string, string][] = [['I. TRÁCH NHIỆM HỌC TẬP CỦA HỌC VIÊN', 'LEARNING PROFILE'], ['II. THÁI ĐỘ HỌC TẬP', 'LEARNING ATTITUDE']];

type Chu = { t: string; b?: boolean; i?: boolean };
type Doan = Chu[];
/** Ô từ cột `tu` tới `den`. `giua`: canh giữa ngang + dọc. `dong`: dòng đã ngắt sẵn (mảnh của hàng rất cao). */
type O = { tu: number; den: number; doan?: Doan[]; dong?: Doan[]; giua?: boolean; tick?: boolean | null };
/** `nen`: hàng tên khối (hồng) / hàng mức (xanh) — chữ trắng, canh giữa dọc. `goc` + `chia`: mảnh của một hàng rất cao, ô thứ `chia` mang chữ. */
type Hang = { o: O[]; nen?: Mau; goc?: number; chia?: number };
type Khoi = { hang: Hang[]; dau: number; lap: Hang[]; iMuc: number };

/** Bỏ ký tự cấm trong tên tệp (Windows / macOS). */
export const sachTenTep = (s: string) => s.replace(/[\\/:*?"<>|·]+/g, '-').replace(/\s+/g, ' ').trim();

/** Tên PDF một em: "{Lớp} - {Tên HV} - {Đợt}.pdf" (U05: gửi PH không lẫn tháng); trùng tên trong `daCo` → thêm " (2)", " (3)". */
export function tenTepPdf(bc: { lop: string; hocVien: string }, nhanDot: string, daCo: Record<string, unknown>): string {
  const goc = sachTenTep(`${bc.lop} - ${bc.hocVien} - ${nhanDot}`);
  let ten = `${goc}.pdf`;
  for (let i = 2; ten in daCo; i++) ten = `${goc} (${i}).pdf`;
  return ten;
}

/** N318 / N319: khối không vừa chỗ còn lại thì sang trang sau nguyên khối; chỉ cắt khi chỗ trống còn ≥ 30 % trang (hoặc khối dài hơn một trang). */
export const CHO_TRONG_CAT = 0.3;
/** Một khối báo cáo: `cao` chiều cao từng hàng; `dau` số hàng đầu khối phải đi liền (phần đầu có thêm ≥ 2 hàng tiêu chí); `lap` hai hàng lặp khi sang trang. */
export type KhoiXep = { cao: number[]; dau: number; lap: number[] };
/** Hàng `tu` … `den - 1` của khối `khoi` in trên một trang; `lap` = phần sau của khối bị cắt, in trước hàng tên "(tiếp)" + hàng mức. */
export type PhanTrang = { khoi: number; tu: number; den: number; lap: boolean };

/**
 * Xếp các khối vào trang (thuật toán `xep()` của mockup v47). `cao` chiều cao vùng in một trang, `cach` khoảng giữa hai khối,
 * `dauTrang1` chiều cao đầu trang (chỉ trang 1). Cắt giữa các hàng: phần đầu ≥ `dau` + 2 hàng, phần sau ≥ 2 hàng (cộng hàng lặp) — không trang
 * nào kết thúc bằng hàng tên khối hay hàng mức. Trang trống mà vẫn không cắt đúng luật được (hàng rất cao): lấy mọi hàng vừa, ít nhất một.
 */
export function xepTrang(khoi: KhoiXep[], o: { cao: number; cach: number; dauTrang1: number }): PhanTrang[][] {
  const tong = (a: number[], tu = 0, den = a.length) => a.slice(tu, den).reduce((x, y) => x + y, 0);
  const trang: PhanTrang[][] = [[]];
  let dung = o.dauTrang1;
  khoi.forEach((k, ik) => {
    const n = k.cao.length;
    for (let tu = 0, lap = false; tu < n;) {
      const cach = dung > 0 ? o.cach : 0;
      const con = o.cao - dung - cach, caoLap = lap ? tong(k.lap) : 0;
      const can = caoLap + tong(k.cao, tu);
      let den = n;
      if (can > con) {
        den = -1;
        if (con >= CHO_TRONG_CAT * o.cao || can > o.cao) {
          for (let i = tu + (lap ? 2 : k.dau + 2), s = caoLap + tong(k.cao, tu, i); i <= n - 2 && s <= con; s += k.cao[i], i++) den = i;
        }
        if (den < 0 && dung === 0) {
          den = tu + 1;
          for (let s = caoLap + k.cao[tu]; den < n && s + k.cao[den] <= con; s += k.cao[den], den++);
        }
      }
      if (den > tu) {
        trang[trang.length - 1].push({ khoi: ik, tu, den, lap });
        dung += cach + caoLap + tong(k.cao, tu, den);
        if (den < n) lap = true;
        tu = den;
      }
      if (tu < n) { trang.push([]); dung = 0; }
    }
  });
  return trang;
}


export async function dungPdfBaoCao(lib: typeof PdfLib, fontkit: unknown, phong: { r: Uint8Array; b: Uint8Array }, bc: BaoCaoPdf, logo: Uint8Array): Promise<Uint8Array> {
  const pdf = await lib.PDFDocument.create();
  pdf.registerFontkit(fontkit as any);
  const fR = await pdf.embedFont(phong.r, { subset: true });
  const fB = await pdf.embedFont(phong.b, { subset: true });
  const anh = await pdf.embedPng(logo);
  pdf.setTitle(`${bc.lop} - ${bc.hocVien}`);
  pdf.setCreator('PISA Tracking');
  const rong = (c: Chu, co = CO) => (c.b ? fB : fR).widthOfTextAtSize(c.t, co);
  const xCot = (i: number) => LE + COT.slice(0, i).reduce((a, b) => a + b, 0);
  /** Đường chân chữ trong một dòng cao `co × 1,3` (Quicksand: trên 1,0 em, dưới 0,25 em — như trình duyệt dàn dòng). */
  const chan = (co: number) => (co * LH - 1.25 * co) / 2 + co;

  /** Ngắt dòng một đoạn (nhiều kiểu chữ) theo bề rộng `toiDa` pt; trả các dòng. Từ dài hơn cả dòng: cắt theo ký tự. */
  function ngat(d: Doan, toiDa: number, co = CO): Doan[] {
    const w0 = (c: Chu) => rong(c, co);
    const dong: Doan[] = [];
    let cur: Doan = []; let w = 0;
    const day = () => { dong.push(cur); cur = []; w = 0; };
    for (const c of d) {
      for (const phan of c.t.split(/(\s+)/)) {
        if (!phan) continue;
        if (/^\s+$/.test(phan)) {
          if (phan.includes('\n')) { for (const _ of phan.match(/\n/g)!) day(); continue; }   // N232: "\n\n" = một dòng trống (Anh / Việt)
          if (cur.length) { const sp = { ...c, t: ' ' }; cur.push(sp); w += w0(sp); }
          continue;
        }
        let tu = { ...c, t: phan };
        while (w0(tu) > toiDa) {   // từ quá dài: cắt
          let n = tu.t.length;
          while (n > 1 && w0({ ...tu, t: tu.t.slice(0, n) }) > toiDa - (cur.length ? w : 0)) n--;
          if (cur.length && n <= 1) { day(); continue; }
          cur.push({ ...tu, t: tu.t.slice(0, n) }); day(); tu = { ...tu, t: tu.t.slice(n) };
        }
        if (cur.length && w + w0(tu) > toiDa) {
          while (cur.length && /^\s+$/.test(cur[cur.length - 1].t)) cur.pop();
          day();
        }
        cur.push(tu); w += w0(tu);
      }
    }
    while (cur.length && /^\s+$/.test(cur[cur.length - 1].t)) cur.pop();
    if (cur.length || !dong.length) dong.push(cur);
    return dong;
  }
  const rongChu = (o: O) => COT.slice(o.tu, o.den + 1).reduce((a, b) => a + b, 0) - 2 * DEM_N - VIEN;
  const dongO = (o: O) => o.dong ?? (o.doan ?? []).flatMap((d) => ngat(d, rongChu(o)));
  /* Đường kẻ chung cho hai hàng (bảng gộp viền) → mỗi hàng cộng nửa viền. Đo trên mockup (Chrome ~0,6 pt / hàng): FT vừa khít trang 1 (789,8 / 790,9 pt),
     lớp thường khối Đọc sang trang 2 — nửa viền giữ đúng hai chỗ ngắt này (khoảng hợp lệ 0,23–0,62 pt). */
  const caoHang = (h: Hang) => Math.max(1, ...h.o.map((o) => dongO(o).length)) * BUOC + 2 * DEM_D + VIEN / 2;

  /* ---------------- dựng các khối ---------------- */
  const tieuDe = (vi: string, en: string | null): Doan[] => [[{ t: vi, b: true }], ...(en ? [[{ t: en, b: true, i: true }]] : [])];
  const nhanChu = (vi: string, en: string, cach = ''): Doan => [{ t: `${vi} `, b: true }, { t: `(${en})`, b: true, i: true }, { t: `${cach}:`, b: true }];
  const hangTen = (vi: string, en: string | null, nhanGv: Doan, gv: string, tiep = false): Hang => ({
    nen: HONG, o: [{ tu: 0, den: 0, doan: tieuDe(tiep ? `${vi} (tiếp)` : vi, en) }, { tu: 1, den: MUC.length, doan: [[...nhanGv, { t: ` ${gv}`, b: true }]] }],
  });
  const hangMuc = (vi: string, en: string): Hang => ({
    nen: XANH, o: [{ tu: 0, den: 0, doan: tieuDe(vi, en) }, ...MUC.map((m, i) => ({ tu: i + 1, den: i + 1, giua: true, doan: tieuDe(MUC_BC_VI[m], MUC_BC_EN[m]) }))],
  });
  const hangChu = (nhan: Doan[], chu: Doan[]): Hang => ({ o: [{ tu: 0, den: 0, doan: nhan }, { tu: 1, den: MUC.length, doan: chu }] });
  const hangTc = (vi: string, en: string, muc: MucBc | null): Hang => ({
    o: [{ tu: 0, den: 0, doan: [[{ t: vi }], [{ t: en, i: true }]] }, ...MUC.map((m, i) => ({ tu: i + 1, den: i + 1, tick: muc === m }))],
  });
  const khoi: Khoi[] = bc.phan.map((p) => {
    let hang: Hang[], ten: [string, string | null, Doan], lapMuc: [string, string];
    if (p.khoa === 'chung') {
      ten = ['NHẬN XÉT', null, nhanChu('Giáo viên chủ nhiệm', 'Core teacher')];
      lapMuc = ['Mức', 'Level'];
      hang = [hangTen(...ten, p.gv), hangChu([nhanChu('Nhận xét chung', 'General comment')], [[{ t: p.chu }]])];
      p.nhom.forEach((n, i) => {
        const [vi, en] = NHOM_CHUNG[i] ?? [n.vi ?? '', n.en ?? ''];
        hang.push(i === 0 ? hangMuc(vi, en) : hangChu(tieuDe(vi, en), []));
        n.ds.forEach((x, j) => hang.push(hangTc(`${j + 1}. ${x.vi}`, x.en, x.muc)));
      });
    } else {
      const [vi, en] = TEN_PHAN[p.ngan] ?? [p.ngan.toUpperCase(), null];
      ten = [vi, en, nhanChu('Giáo viên', 'Teacher', ' ')];
      lapMuc = ['Cấp độ đạt được', 'Level achieved'];
      hang = [hangTen(...ten, p.gv),
        hangChu([[{ t: 'Điểm:', b: true }], [{ t: 'Score:', b: true, i: true }]], p.diem ? [[{ t: p.diem, b: true }]] : []),
        hangChu([nhanChu('Đề xuất cải thiện', 'Suggestion')], [[{ t: p.chu }]])];
      const ds = p.nhom.flatMap((n) => n.ds);
      if (ds.length) hang.push(hangMuc(...lapMuc), ...ds.map((x) => hangTc(x.vi, x.en, x.muc)));
    }
    const iMuc = hang.findIndex((h) => h.nen === XANH);
    return { hang, dau: iMuc < 0 ? hang.length : iMuc + 1, lap: [hangTen(...ten, p.gv, true), ...(iMuc < 0 ? [] : [hangMuc(...lapMuc)])], iMuc };
  });

  /* Hàng cao hơn nửa trang (nhận xét rất dài) → mảnh 8 dòng; đầu khối chỉ cần tới mảnh đầu. */
  const cao = A4[1] - 2 * LE;
  let soGoc = 0;
  for (const k of khoi) {
    const moi: Hang[] = [];
    k.hang.forEach((h, r) => {
      if (caoHang(h) <= cao / 2) { moi.push(h); return; }
      const chia = h.o.reduce((m, o, j) => (dongO(o).length > dongO(h.o[m]).length ? j : m), 0);
      const dong = dongO(h.o[chia]), goc = ++soGoc;
      if (r < k.dau) k.dau = Math.max(0, moi.length - 1);
      for (let i = 0; i < dong.length; i += SO_DONG_MANH) {
        moi.push({ ...h, goc, chia, o: h.o.map((o, j) => (j === chia ? { ...o, dong: dong.slice(i, i + SO_DONG_MANH) } : i ? { ...o, doan: [] } : o)) });
      }
    });
    k.hang = moi;
    k.iMuc = moi.findIndex((h) => h.nen === XANH);
  }

  /* ---------------- đầu trang: đo ---------------- */
  type Dong = { d: Doan; co: number; giua?: boolean; tren?: number };
  const rongDau = (RONG - 2 * DAU.demN - 2 * DAU.cach) / DAU.ti.reduce((a, b) => a + b, 0);
  const [w1, w2] = DAU.ti.map((x) => x * rongDau);
  const dongDau = (t: string, w: number, co: number, b: boolean, giua?: boolean, tren?: number): Dong[] =>
    ngat([{ t, b }], w, co).map((d, i) => ({ d, co, giua, tren: i ? 0 : tren }));
  const cot1 = [...dongDau('PISA INTERNATIONAL LANGUAGES CONSULTANCY', w1, 8, true),
    ...dongDau(`Địa chỉ: ${bc.diaChi ?? ''}`, w1, CO, false, false, 0.6 * MM), ...dongDau(`Số điện thoại: ${bc.soDienThoai ?? ''}`, w1, CO, false)];
  const tieu = bc.ft ? ['NHẬN XÉT ĐỊNH KỲ FT', 'STUDENTS MONTHLY REPORTS'] : ['NHẬN XÉT GIỮA KỲ/CUỐI KỲ LỚP THƯỜNG', 'STUDENTS REPORTS FOR NORMAL CLASS'];
  const cot2 = [...tieu.flatMap((t) => dongDau(t, w2, 8.4, true, true)),
    ...dongDau(`Học sinh / Student name: ${bc.hocVien}`, w2, CO, true, true, 1 * MM), ...dongDau(`Lớp / Class: ${bc.lop}`, w2, CO, true, true)];
  const caoCot = (c: Dong[]) => c.reduce((a, x) => a + (x.tren ?? 0) + x.co * LH, 0);
  const wLogo = DAU.logo * anh.width / anh.height;
  const caoDau = Math.max(DAU.caoMin, 2 * DAU.demD + Math.max(caoCot(cot1), caoCot(cot2), DAU.logo));

  /* ---------------- xếp trang, vẽ ---------------- */
  const ds = xepTrang(khoi.map((k) => ({ cao: k.hang.map(caoHang), dau: k.dau, lap: k.lap.map(caoHang) })), { cao, cach: CACH, dauTrang1: caoDau });
  let trang!: PdfLib.PDFPage;
  const Y = (y: number) => A4[1] - y;   // toạ độ PDF tính từ dưới
  const rgb = (c: Mau) => lib.rgb(c[0], c[1], c[2]);
  const veDong = (d: Doan, x: number, yChan: number, mau: Mau, co = CO) => {
    for (const c of d) {
      trang.drawText(c.t, { x, y: Y(yChan), size: co, font: c.b ? fB : fR, color: rgb(mau), ...(c.i ? { ySkew: lib.radians(Math.atan(NGHIENG)) } : {}) });
      x += rong(c, co);
    }
  };
  const rongDong = (d: Doan, co = CO) => d.reduce((a, c) => a + rong(c, co), 0);

  function veDau() {
    trang.drawRectangle({ x: LE, y: Y(LE + caoDau), width: RONG, height: caoDau, color: rgb(XANH) });
    const veCot = (c: Dong[], x: number, w: number) => {
      let y = LE + (caoDau - caoCot(c)) / 2;
      for (const d of c) {
        y += d.tren ?? 0;
        veDong(d.d, d.giua ? x + (w - rongDong(d.d, d.co)) / 2 : x, y + chan(d.co), TRANG, d.co);
        y += d.co * LH;
      }
    };
    const x1 = LE + DAU.demN;
    veCot(cot1, x1, w1);
    veCot(cot2, x1 + w1 + DAU.cach, w2);
    trang.drawImage(anh, { x: LE + RONG - DAU.demN - wLogo, y: Y(LE + (caoDau + DAU.logo) / 2), width: wLogo, height: DAU.logo });
  }

  function veHang(h: Hang, y: number): number {
    const c = caoHang(h);
    if (h.nen) trang.drawRectangle({ x: LE, y: Y(y + c), width: RONG, height: c, color: rgb(h.nen), borderColor: rgb(h.nen), borderWidth: VIEN });
    for (const o of h.o) {
      const x1 = xCot(o.tu), x2 = xCot(o.den + 1);
      if (!h.nen) trang.drawRectangle({ x: x1, y: Y(y + c), width: x2 - x1, height: c, borderColor: rgb(KE), borderWidth: VIEN });
      if (o.tick != null) { veO(o.tick, (x1 + x2) / 2, y + c / 2); continue; }
      const dong = dongO(o);
      const yDau = h.nen || o.giua ? y + (c - dong.length * BUOC) / 2 : y + DEM_D;
      dong.forEach((d, j) => veDong(d, o.giua ? (x1 + x2 - rongDong(d)) / 2 : x1 + VIEN / 2 + DEM_N, yDau + j * BUOC + chan(CO), h.nen ? TRANG : DEN));
    }
    return c;
  }

  /** Ô tích 3,3 mm, viền 0,35 mm xám, bo 0,6 mm; chọn = nền xám + dấu ✓ trắng (nét như mockup). `x`, `y`: tâm ô. */
  function veO(chon: boolean, x: number, y: number) {
    const c = 3.3 * MM, v = 0.35 * MM, s = c - v, r = 0.6 * MM - v / 2;
    trang.drawSvgPath(`M${r},0 H${s - r} Q${s},0 ${s},${r} V${s - r} Q${s},${s} ${s - r},${s} H${r} Q0,${s} 0,${s - r} V${r} Q0,0 ${r},0 Z`,
      { x: x - s / 2, y: Y(y - s / 2), borderColor: rgb(XAM_O), borderWidth: v, ...(chon ? { color: rgb(XAM_O) } : {}) });
    if (chon) {
      const p = [[0.903, 1.734], [1.592, 2.424], [2.847, 1.168]].map(([a, b]) => `${a * MM},${b * MM}`);
      trang.drawSvgPath(`M${p.join(' L')}`, { x: x - c / 2, y: Y(y - c / 2), borderColor: rgb(TRANG), borderWidth: v });
    }
  }

  ds.forEach((phan, it) => {
    trang = pdf.addPage(A4);
    let y = LE;
    if (it === 0) { veDau(); y += caoDau; }
    for (const p of phan) {
      if (y > LE) y += CACH;
      const k = khoi[p.khoi];
      const hang = [...(p.lap ? [k.lap[0], ...(k.lap[1] && p.tu > k.iMuc ? [k.lap[1]] : [])] : []), ...k.hang.slice(p.tu, p.den)];
      /* Mảnh cùng một hàng rất cao nằm liền trên trang → vẽ một hàng. */
      const gop: Hang[] = [];
      for (const h of hang) {
        const tr = gop[gop.length - 1];
        if (h.goc && tr?.goc === h.goc) gop[gop.length - 1] = { ...tr, o: tr.o.map((o, j) => (j === tr.chia ? { ...o, dong: [...o.dong!, ...h.o[j].dong!] } : o)) };
        else gop.push(h);
      }
      for (const h of gop) y += veHang(h, y);
    }
  });

  return pdf.save();
}
