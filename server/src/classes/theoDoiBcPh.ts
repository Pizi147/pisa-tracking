/**
 * N234 ④ (chủ SP 16/12, mockup v40-b): Admin THEO DÕI Báo cáo PH — tính khi đọc, không lưu. Một dòng = (chi nhánh, tên báo cáo, hạn): gom cả đợt mọi lớp;
 * lớp FT / Checkpoint có hạn sửa riêng → dòng riêng `hanRieng`; lớp thường gom theo tuần, hạn = ngày muộn nhất. Không nút Hoàn thành: dòng tự xong khi mọi lớp đủ (CÙNG luật "đủ" `emDuDot` với tab Báo cáo / việc GV).
 * Lớp đợt "Không cần báo cáo" (`dotCuaLop` đã bỏ) / không còn em trong đợt → không vào dòng.
 */
import { tiSo, kieuLopBc, tenBaoCaoPh, tenDotBcPh, type DotBc } from '../../../shared/domain/index.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { forbidden, notFound } from '../util.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { bangChiNhanhNho, nhoTheoGhi, tenChiNhanhNho } from '../platform/mocHeThong.ts';
import { notifyLo, nguoiVaiCuaChiNhanh, type TinMoi } from '../platform/audit.ts';
import type { Principal } from '../permissions.ts';
import { dotBcTheoDoi, ngayVn } from './xuatBaoCaoPh.ts';
import { docNguoiViet, dongPcBc, kemLopCu, nguoiVietDot, trangBaoCaoPh } from './baoCaoPh.ts';

/** Phần của báo cáo ở một lớp × đợt: số em cần viết / còn thiếu (panel đợt). */
export type PhanTheoDoiBc = { khoa: string; ngan: string; ten: string; can: number; thieu: number; hvThieu: number[] };
/** `ft`: lớp FT — hạn sửa được cả dòng (PR-89). */
export type LopTheoDoiBc = { id: number; ma: string; du: boolean; ft?: boolean; dot?: Pick<DotBc, 'loai' | 'ma' | 'mo' | 'han' | 'hanGoc'>; phan?: PhanTheoDoiBc[] };
/** `xong`: ngày (giờ VN) lớp cuối đủ — null khi còn lớp thiếu. */
export type DongBcPh = { key: string; chiNhanh: number; ten: string; han: string; hanRieng: boolean; lop: LopTheoDoiBc[]; thieu: number; xong: string | null };

/** Chi nhánh theo dõi của người xem theo vai (`office_admin` · "Tất cả": + Head / GĐCN / Quản trị); grant toàn hệ thống → mọi chi nhánh. */
export function cnTheoDoiBc(p: Principal, vai: readonly string[]): number[] {
  const gr = p.grants.filter((g) => vai.includes(g.roleKey));
  return gr.some((g) => g.branchId == null) ? bangChiNhanhNho().map((b) => b.id) : [...new Set(gr.map((g) => g.branchId as number))];
}
/**
 * Trường chung của dòng ở Công việc và Đã hoàn thành (N307, N551): một lớp → ô Lớp = mã lớp (`studentName`), ô HV "Thiếu báo cáo"; nhiều lớp → `studentName` trống,
 * "Thiếu 8 / 12 lớp" / "Đủ 12 / 12 lớp" (`statusLabel`) chiếm cả hai ô, mã lớp thiếu (`contextLabel`) chỉ ở title; ô Việc = tên đợt gọn.
 */
export function truongDongBc(d: DongBcPh) {
  const thieu = d.lop.filter((l) => !l.du).map((l) => l.ma);
  const mot = d.lop.length === 1;
  return {
    key: d.key, group: 'bc_ph_dot' as const, urgency: 'normal' as const, studentId: null, studentName: mot ? d.lop[0].ma : '', classId: null, classCode: null,
    tieuDe: tenDotBcPh(d.ten), href: '', actionLabel: '', cn: d.chiNhanh, due: d.han, count: d.lop.length,
    statusLabel: !d.thieu ? `Đủ ${tiSo(d.lop.length, d.lop.length)} lớp` : mot ? 'Thiếu báo cáo' : `Thiếu ${tiSo(d.thieu, d.lop.length)} lớp`,
    contextLabel: thieu.length && !mot ? thieu.join(', ') : null,
    ...(d.hanRieng ? { hanRieng: true as const } : {}),
  };
}

/**
 * Turso: tiến độ + tuỳ chỉnh đợt + em + bản ghi của lớp chi nhánh (`dotBcTheoDoi`); nhớ tới lần ghi kế tiếp (`nhoTheoGhi`) → badge / chuông gọi lại 0 câu.
 * ponytail: hạn chung của (chi nhánh, tên) = hạn nhiều lớp nhất (hoà: sớm nhất) — QL sửa hạn cho nửa số lớp thì dòng "chung" là nửa sớm hơn.
 * ponytail: `xong` = lần sửa cuối của lớp đủ muộn nhất (cả nháp sửa sau khi đủ) — lệch ngày chỉ khi GV sửa lại bài đã đủ.
 */
export function dongTheoDoiBcPh(cns: readonly number[], homNay: string): DongBcPh[] {
  if (!cns.length) return [];
  const batTu = getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay;
  return nhoTheoGhi(`bc-ph-td:${[...cns].sort((a, b) => a - b).join(',')}:${batTu}`, homNay, () => {
    const nhom = new Map<string, { cn: number; ten: string; khoaTen: string; theoHan: Map<string, (LopTheoDoiBc & { luc: string; han: string; sua: boolean })[]> }>();
    for (const { c, d, thieu, luc, phan } of dotBcTheoDoi(cns, homNay, batTu)) {
      const kieu = kieuLopBc(c);
      const khoaTen = tenBaoCaoPh(d, kieu, d.hanGoc ?? d.han);   // khoá không đổi theo năm hôm nay ("Tháng 12" → "Tháng 12/2026" sang năm); N281: hạn sửa sang năm sau không tách tên
      const g = nhom.get(`${c.branch_id}|${khoaTen}`) ?? { cn: c.branch_id, ten: tenBaoCaoPh(d, kieu, homNay), khoaTen, theoHan: new Map() };
      nhom.set(`${c.branch_id}|${khoaTen}`, g);
      /* Lớp thường: gom theo tuần (tên), hạn dòng = ngày muộn nhất nhóm (kế hoạch PR-C C1); FT / Checkpoint: hạn khác → dòng riêng.
         N281: lớp thường đã SỬA hạn → cũng dòng riêng (không kéo hạn cả nhóm). */
      const ngan = kieu === 'thuong' && !d.hanGoc ? '' : d.han;
      g.theoHan.set(ngan, [...(g.theoHan.get(ngan) ?? []), { id: c.id, ma: c.code, du: !thieu, ft: kieu === 'ft', luc, han: d.han, sua: !!d.hanGoc, dot: { loai: d.loai, ma: d.ma, mo: d.mo, han: d.han, hanGoc: d.hanGoc }, phan }]);
    }
    const out: DongBcPh[] = [];
    for (const g of nhom.values()) {
      const coSua = [...g.theoHan.values()].some((ds) => ds.some((l) => l.sua));   // N281: nhãn "hạn sửa riêng" theo lớp đã sửa, không theo dòng ít lớp hơn
      [...g.theoHan].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).forEach(([ngan, ds], i) => {
        const han = ngan || ds.reduce((a, l) => (l.han > a ? l.han : a), '');
        const thieu = ds.filter((l) => !l.du).length;
        out.push({
          key: `bc-dot:${g.cn}:${han}:${encodeURIComponent(g.khoaTen)}`, chiNhanh: g.cn, ten: g.ten, han, hanRieng: coSua ? ds.some((l) => l.sua) : i > 0, thieu,
          lop: ds.sort((a, b) => Number(a.du) - Number(b.du) || a.ma.localeCompare(b.ma, 'vi', { numeric: true })).map(({ id, ma, du, ft, dot, phan }) => ({ id, ma, du, ft, dot, phan })),
          xong: thieu ? null : ngayVn(ds.reduce((a, l) => (l.luc > a ? l.luc : a), '') || `${han}T00:00:00Z`),
        });
      });
    }
    return out.sort((a, b) => a.han.localeCompare(b.han) || a.ten.localeCompare(b.ten, 'vi'));
  });
}

/** Vai xem panel theo dõi: Admin chi nhánh + Head / GĐCN / Quản trị (như "Tất cả"). GV, TVV… → 403. */
export const VAI_XEM_TD = ['office_admin', 'manager', 'branch_director', 'system_admin'] as const;
/** Khoá dòng `bc-dot:{cn}:{hạn}:{tên}` → dòng đang có (cửa sổ theo dõi) của chi nhánh người xem được; ngoài phạm vi → 403, không còn → 404. */
function dongCuaKhoa(p: Principal, key: string): DongBcPh {
  const cn = Number(/^bc-dot:(\d+):/.exec(key)?.[1]);
  if (!cn) throw notFound('Không tìm thấy đợt báo cáo');
  if (!cnTheoDoiBc(p, VAI_XEM_TD).includes(cn)) throw forbidden('Đợt báo cáo này nằm ngoài chi nhánh bạn theo dõi.');
  const d = dongTheoDoiBcPh([cn], demoToday()).find((x) => x.key === key);
  if (!d) throw notFound('Đợt báo cáo không còn trong danh sách theo dõi');
  return d;
}

/** PR-89 (N298 ⑧): dòng sửa hạn được cả lượt = mọi lớp FT, đợt tháng / đợt thêm (người xem panel = người quyết đợt: `VAI_XEM_TD` ≡ `quyenBc().quyetDot`). `hanGoc`: hạn tính chung khi cả dòng đang ở hạn đã sửa. */
function suaHanCua(d: DongBcPh): { toiThieu: string; hanGoc: string | null } | null {
  if (!d.lop.every((l) => l.ft && l.dot && (l.dot.loai === 'thang' || l.dot.loai === 'them'))) return null;
  const goc = d.lop[0].dot!.hanGoc ?? null;
  return { toiThieu: d.lop.reduce((a, l) => (l.dot!.mo > a ? l.dot!.mo : a), ''), hanGoc: d.lop.every((l) => (l.dot!.hanGoc ?? null) === goc) ? goc : null };
}
/** PR-89: panel của dòng đang chứa (lớp, đợt) — sau khi đổi hạn khoá dòng đổi; không còn trong cửa sổ theo dõi → null. */
export function panelCuaLop(p: Principal, cn: number, classId: number, ma: string) {
  const d = dongTheoDoiBcPh([cn], demoToday()).find((x) => x.lop.some((l) => l.id === classId && l.dot?.ma === ma));
  return d ? panelDotBc(p, d.key) : null;
}

/**
 * N234 PR-C (mockup v40-b b2 / b4 / b5): `GET /bao-cao-ph/theo-doi/:key` — panel đợt: lớp thiếu trước, mỗi lớp "đủ n / m phần", phần thiếu + người giữ +
 * "thiếu k HV". Turso: dòng đã nhớ tới lần ghi kế tiếp (0 câu) + MỘT câu phân công (`dongPcBc`) + MỘT câu người viết (`docNguoiViet`) cho mọi lớp.
 */
export function panelDotBc(p: Principal, key: string) {
  const d = dongCuaKhoa(p, key);
  const homNay = demoToday();
  const ids = kemLopCu(d.lop.map((l) => l.id)), san = { dong: dongPcBc(ids), doi: docNguoiViet(ids) };
  return {
    key: d.key, ten: tenDotBcPh(d.ten), chiNhanh: tenChiNhanhNho(d.chiNhanh), han: d.han, hanRieng: d.hanRieng, xong: d.xong, thieu: d.thieu, homNay, suaHan: suaHanCua(d),
    lop: d.lop.map((l) => {
      const nv = l.dot ? nguoiVietDot(l.id, l.dot, homNay, san) : null;
      /* Đợt 32b: người còn thiếu = người viết của đúng các ô chưa đủ. */
      const ai = (phan: string, hv: readonly number[]) => [...new Map(hv.flatMap((e) => nv?.nguoi(phan, e) ?? []).map((g) => [g.id, g.ten])).values()];
      const phan = (l.phan ?? []).filter((x) => x.can > 0);
      return {
        id: l.id, ma: l.ma, du: l.du, dot: l.dot?.ma ?? null, han: l.dot?.han ?? d.han, gvcn: nv?.nguoi('chung', null).map((x) => x.ten).join(', ') || null,
        duPhan: phan.filter((x) => !x.thieu).length, tongPhan: phan.length,
        thieu: phan.filter((x) => x.thieu).map((x) => ({ khoa: x.khoa, ngan: x.ngan, hv: x.thieu, ai: ai(x.khoa, x.hvThieu) })),
      };
    }),
  };
}

/**
 * `GET /bao-cao-ph/theo-doi/:key/lop/:classId` — bảng phần × HV của một lớp trong đợt (CÙNG `trangBaoCaoPh` của tab Báo cáo), nạp khi bấm lớp.
 * Lớp phải thuộc dòng đó; người xem ngoài chi nhánh / không có vai theo dõi → 403 (không lộ tên HV).
 */
export function chiTietLopDotBc(p: Principal, key: string, classId: number) {
  const d = dongCuaKhoa(p, key);
  const l = d.lop.find((x) => x.id === classId);
  if (!l?.dot) throw notFound('Lớp không thuộc đợt báo cáo này');
  return trangBaoCaoPh(p, classId, l.dot.ma);
}

/**
 * N234 PR-C C3 (spec 01 mục ④): tin chuông của Admin chi nhánh, trong lượt đêm `doi-chieu-so` (mỗi chi nhánh một lần, không hàm hẹn giờ mới) — để biết, không đẩy.
 * Dòng qua hạn còn thiếu → MỘT tin / dòng / ngày (khoá `bc_ph_dot:{key}:{ngày}`); dòng đủ hết → MỘT tin "đủ n / n lớp" theo khoá dòng (thiếu lại rồi đủ lại: cùng khoá, không tin mới).
 * Turso: dòng đã nhớ / một lượt `dotBcTheoDoi` + một câu người nhận + một câu ghi gộp (`notifyLo`), chỉ khi có tin.
 */
export function tinTheoDoiBcPh(cn: number, homNay: string): number {
  const tin = dongTheoDoiBcPh([cn], homNay).filter((d) => d.thieu === 0 || d.han < homNay);
  if (!tin.length) return 0;
  const ai = nguoiVaiCuaChiNhanh(cn, 'office_admin');
  const ds: TinMoi[] = tin.flatMap((d) => {
    const ten = tenDotBcPh(d.ten), ma = d.lop.length > 1 ? d.lop.filter((l) => !l.du).map((l) => l.ma) : [];
    const mau = {
      nhom: 'biet' as const, kind: 'bc_ph_dot', duong: `/cong-viec?viec=${encodeURIComponent(d.key)}`, han: d.han,
      ...(d.thieu ? { title: `${ten}: ${d.thieu} lớp thiếu`, body: ma.length ? ma.slice(0, 3).join(', ') + (ma.length > 3 ? ` +${ma.length - 3}` : '') : null, dedupKey: `bc_ph_dot:${d.key}:${homNay}` }
        : { title: `${ten}: đủ ${tiSo(d.lop.length, d.lop.length)} lớp`, body: null, dedupKey: `bc_ph_dot:xong:${d.key}` }),
    };
    return ai.map((userId) => ({ ...mau, userId }));
  });
  notifyLo(ds);
  return ds.length;
}
