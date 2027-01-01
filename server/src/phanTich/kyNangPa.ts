/**
 * KỸ NĂNG VÀ PHƯƠNG ÁN (39c, màn 9 Phân tích › SOS) — mỗi kỹ năng: nhóm nguyên nhân và loại PA, bao nhiêu HV tăng điểm / đạt kỳ vọng ở MT sau.
 * Đếm HỌC VIÊN từ cặp điểm của `capDiemPa`. Khuôn như `hieuQuaPa.ts`: `tinh()` giữ tập cặp của từng ô, bảng đọc độ dài, `oKyNangPa()` mở danh sách bằng
 * chính `tinh()`. Quyền: `docLoc` (`analysis.view`, đúng chi nhánh) — Chuyên viên Xếp lịch, GV, TVV 403.
 */
import { chuPhanTram,
  PERMISSIONS, fmtBand, INTERVENTION_KIND_LABEL, KN_LUOT_CUA, NHOM_CHUA, baiId, caseCategoryLabel, khongCoTest, kyNangTheoCt, paTotNhat, xepLoaiPa,
  type DongCap, type InterventionKind, type KyNangPaKq,
} from '../../../shared/domain/index.ts';
import { can, lopDayDu, moXemCaCnRieng, napTruocPhamVi, type Principal } from '../permissions.ts';
import { addDays, badRequest } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { historicStudentsOf, inAttribution } from '../cases/effectiveness.ts';
import { rowsFor, type MetricRow } from '../worklist/metrics.ts';
import { KHONG_PA, capDiemPa, coMtSau, demCap, laTang, moiHvMotCap, type CapDiem } from './capDiemPa.ts';
import { ganTangGiam, kieuBang } from './giaoVien.ts';
import { demChuaGhi, docLoc, type FilterHieuQuaPa } from './hieuQuaPa.ts';
import { dongBaiThuongCua, oTongHop, tinhTongHop } from './tongHop.ts';

/**
 * PTA 26/12 (39c [XM] 1): người xem mở được hồ sơ những HV nào — cùng quyền trang Hồ sơ HV (GV xem HV cùng chi nhánh, N368 ④; quyền xem tạm của TVV cũ N579 không tính, chỉ cho hồ sơ HV). Không mở được: tên không là link,
 * điểm thi ở lớp khác lớp làm PA không trả về.
 */
export function hvXemDuoc(p: Principal, hv: readonly number[]): Set<number> {
  const xem = moXemCaCnRieng(p);
  napTruocPhamVi(hv);
  return new Set(hv.filter((studentId) => can(xem, PERMISSIONS.STUDENT_VIEW, { studentId })));
}
export const nhanPa = (loai: string): string => (loai === KHONG_PA ? 'Không có PA' : INTERVENTION_KIND_LABEL[loai as InterventionKind] ?? loai);

/** Tập cặp (đã gọn mỗi HV một cặp) của từng ô: `<kỹ năng>|<dòng>`. */
function tinh(p: Principal, f: FilterHieuQuaPa) {
  const d = docLoc(p, f);
  const { l } = d;
  const pv = { classId: l.classId, branchIds: l.branchIds, ratio: l.ct === 'thuong' };
  const rong = d.rong || (Array.isArray(l.branchIds) && !l.branchIds.length && !l.classId);
  const cap = rong ? [] : capDiemPa({ hv: historicStudentsOf(pv), tu: l.tu, den: l.den ? addDays(l.den, 6) : demoToday(), gv: l.gv })
    .filter((c) => inAttribution({ classId: c.classId, branchId: c.branchId, ratio: c.thuong }, pv) && !khongCoTest(lopDayDu().get(c.classId)));   // Đợt 53c: lớp không có Test không có MT để đo
  const co = cap.filter((c) => c.ivId !== null);
  const o = new Map([
    ...moiHvMotCap(co, (c) => `${c.kn}|`),
    ...moiHvMotCap(co, (c) => `${c.kn}|pa:${c.loai}`),
    ...moiHvMotCap(co, (c) => `${c.kn}|nhom:${c.nhomMa ?? NHOM_CHUA}`),
    ...moiHvMotCap(cap.filter((c) => c.ivId === null), (c) => `${c.kn}|${KHONG_PA}`),
  ]);
  return { ...d, rong, o };
}

export function kyNangPa(p: Principal, f: FilterHieuQuaPa): KyNangPaKq {
  const r = tinh(p, f);
  const thuTu: readonly string[] = kyNangTheoCt(r.l.ct);
  const coSo = [...new Set([...r.o.keys()].map((k) => k.split('|')[0]))];
  const kns = r.l.ct === 'ft' ? thuTu : [...thuTu.filter((k) => coSo.includes(k)), ...coSo.filter((k) => !thuTu.includes(k)).sort()];
  const con = (kn: string, dau: string, nhan: (c: CapDiem, ma: string) => string): DongCap[] => [...r.o].filter(([k]) => k.startsWith(`${kn}|${dau}`))
    .map(([k, ds]) => { const ma = k.slice(kn.length + 1 + dau.length); return { ma, nhan: nhan(ds[0], ma), ...demCap(ds) }; });
  return {
    hang: kns.map((kn) => {
      const pa = xepLoaiPa(con(kn, 'pa:', (_, ma) => nhanPa(ma)));
      const khong = r.o.get(`${kn}|${KHONG_PA}`);
      return {
        kn, ...demCap(r.o.get(`${kn}|`) ?? []), pa, khongPa: khong ? demCap(khong) : null, totNhat: paTotNhat(pa),
        nhom: con(kn, 'nhom:', (c, ma) => (ma === NHOM_CHUA ? 'Chưa chọn nhóm' : c.nhomNhan ?? ma))
          .sort((a, b) => Number(a.ma === NHOM_CHUA) - Number(b.ma === NHOM_CHUA) || b.hv - a.hv || a.nhan.localeCompare(b.nhan)),
      };
    }),
    chuaGhi: r.rong ? 0 : demChuaGhi(r.l),
    loc: r.loc, scopeEmpty: r.scopeEmpty,
  };
}

const NHAN_COT: Record<string, string> = { hv: 'có PA', sau: 'có MT sau', tang: 'tăng điểm', dat: 'đạt kỳ vọng', duoi: 'dưới kỳ vọng' };
const LOC_COT: Record<string, (c: CapDiem) => boolean> = { hv: () => true, sau: coMtSau, tang: laTang, dat: (c) => coMtSau(c) && c.dat === true };
export const chuDiem = (d: { lan: string; v: number }, thuong: boolean) => `${d.lan} ${thuong ? chuPhanTram(d.v) : fmtBand(d.v)}`;

/** Danh sách HV của MỘT ô. `dong`: '' · `pa:<loại>` · `nhom:<mã>` · `khong-pa`; `cot`: hv · sau · tang · dat · duoi (chỉ dòng kỹ năng). */
export function oKyNangPa(p: Principal, f: FilterHieuQuaPa & { kn: string; dong: string; cot: string }):
  { n: number; tieuDe: string; unit?: 'hoc-vien'; rows: MetricRow[] } & Partial<ReturnType<typeof kieuBang>> {
  if (!Object.hasOwn(NHAN_COT, f.cot)) throw badRequest(`Cột "${f.cot}" không hợp lệ.`);
  if (f.cot === 'duoi') {
    const d = docLoc(p, f);   // 403 trước khi đọc bảng con số
    const loc = { branchId: f.branchId ?? null, ct: f.ct, soTuan: f.soTuan, classId: f.classId ?? null, theo: 'tuan' as const, tu: d.loc.theoKhoang ? d.l.tu : null, den: d.loc.theoKhoang ? d.l.den ?? demoToday() : null };
    const tieuDe = (n: number) => `${n} HV · ${caseCategoryLabel(f.kn)} · ${NHAN_COT.duoi}`;
    if (f.ct === 'ft') { const r = oTongHop(p, { ...loc, khoa: 'tong', cot: `kn:${f.kn}` }); return { ...r, tieuDe: tieuDe(r.n) } as ReturnType<typeof oKyNangPa>; }
    const r = tinhTongHop(p, loc);
    const ids = [...(r.tongTap.get(`kn:${f.kn}`) ?? [])].sort((a, b) => a - b);
    const luot = new Map(ids.map((id) => [id, r.tongLuotEm.get(`kn:${f.kn}`)?.get(id)?.id ?? 0]));
    const bai = dongBaiThuongCua([...luot.values()]);
    const rows = rowsFor('hoc-vien', ids, undefined, p, false, false).map((x) => { const b = bai.get(luot.get(x.id)!); return b ? { ...x, baiThuong: b } as MetricRow : x; });
    return { n: ids.length, tieuDe: tieuDe(ids.length), rows, ...kieuBang(rows) };
  }
  const r = tinh(p, f);
  const o = r.o.get(`${f.kn}|${f.dong}`);
  if (!o && !(f.dong === '' && ([...kyNangTheoCt(f.ct)] as string[]).concat([...r.o.keys()].map((k) => k.split('|')[0])).includes(f.kn))) throw badRequest('Không tìm thấy dòng này trong bảng — có thể bộ lọc vừa đổi.');
  const ds = new Map((o ?? []).filter(LOC_COT[f.cot]).sort((a, b) => a.hv - b.hv).map((c) => [c.hv, c]));
  const dau = f.dong.startsWith('nhom:') ? (f.dong === `nhom:${NHOM_CHUA}` ? 'Chưa chọn nhóm' : o?.[0]?.nhomNhan) : f.dong ? nhanPa(f.dong.replace('pa:', '')) : null;
  const tieuDe = [`${ds.size} HV`, caseCategoryLabel(f.kn), dau, NHAN_COT[f.cot]].filter(Boolean).join(' · ');
  const xem = hvXemDuoc(p, [...ds.keys()]);
  const an = (c: CapDiem) => !xem.has(c.hv) && !!c.sau && c.sau.lop !== c.classId;
  const hv = rowsFor('hoc-vien', [...ds.keys()], undefined, p, false, false).map((x) => (xem.has(x.id) ? x : { ...x, href: '' }));
  /* ponytail: có một HV phải giấu điểm thì cả danh sách về dòng thường (vẫn đủ HV); khung Trước · Sau cần ô trống riêng nếu hay gặp. */
  if (f.ct === 'ft' && f.cot !== 'hv' && KN_LUOT_CUA[f.kn] && ![...ds.values()].some(an)) {
    /* Khung Trước · Sau · Chênh có sẵn: dòng = bài của lượt sau. */
    const id = (c: CapDiem) => baiId(c.sau!.luot, f.kn);
    const doi = new Map([...ds.values()].map((c) => [id(c), { truoc: { luot: c.truoc!.lan, v: c.truoc!.v, mt: Number(c.truoc!.lan.slice(2)), id: c.truoc!.luot }, sau: { luot: c.sau!.lan, v: c.sau!.v } }]));
    const rows = ganTangGiam(p, hv.map((x) => ({ ...x, id: id(ds.get(x.id)!) })), doi)
      .map((x: any) => (x.href === '' && x.tangGiam ? { ...x, tangGiam: { ...x.tangGiam, xemHoSo: false } } : x)) as MetricRow[];
    return { n: ds.size, tieuDe, rows, ...kieuBang(rows) };
  }
  const rows = hv.map((x) => {
    const c = ds.get(x.id)!;
    if (an(c)) return { ...x, sub: c.tenRieng ?? nhanPa(c.loai) };
    return { ...x, sub: `${x.sub && !f.classId && xem.has(x.id) ? `${x.sub} · ` : ''}${c.tenRieng ?? nhanPa(c.loai)} · ${coMtSau(c) ? `${chuDiem(c.truoc!, c.thuong)} → ${chuDiem(c.sau!, c.thuong)}` : c.chuaChay ? 'Chưa bắt đầu' : c.thuong ? 'Chưa có điểm sau' : 'Chưa có MT sau'}` };
  });
  return { n: ds.size, tieuDe, unit: 'hoc-vien', rows };
}
