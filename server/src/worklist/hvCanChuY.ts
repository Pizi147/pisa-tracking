import { chuaCoPhuongAn, nhanVaiNguoi, thieuCuaHv, xepHvChuY, type BuocThieu, type ChuongTrinh } from '../../../shared/domain/index.ts';
import { dangSos } from '../classes/hocVienSos.ts';
import { db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { type Principal } from '../permissions.ts';
import { forbidden } from '../util.ts';
import { viecBaoPhCuaToi } from '../yThuc/baoPhTvv.ts';
import { sos23ChiNhanh } from './bangChiNhanh.ts';
import { viecGiaoChoToi } from './giaoViec.ts';
import { tenVaVai } from './hvCuaToi.ts';
import { nhinNhuQl, phamViXemViec } from './xemViec.ts';

const TOI_DA = 8;
export type HvChuY = { id: number; ten: string; lop: string | null; sos: { muc: number; tam: boolean }; /** Tuần của lượt SOS ("Từ tuần" ở Đang SOS). */ tuan: string | null; thieu: BuocThieu[] };
/**
 * Đợt 77e (mẫu v80/tong-quan, trang CX): bảng "HV cần chú ý" — HV SOS 2, 3 của phạm vi (cùng tập ô "HV SOS 2–3"), mỗi HV còn thiếu gì, ai phải làm.
 * Gọi lại hàm có sẵn: tập và mức `sos23ChiNhanh` · Case, tuần `dangSos` · Trao đổi với PH, họp như Công việc "Tất cả" của CX. Số câu không theo số HV. Trả 8 dòng đầu + số đếm.
 */
export function hvCanChuY(p: Principal, f: { branchId: number | null; ct: ChuongTrinh }): { n: number; /** HV SOS 3 chưa có phương án. */ chuaPa: number; rows: HvChuY[] } {
  if (phamViXemViec(p) !== 'het') throw forbidden('Bạn không xem được chi nhánh này.');
  const { n, rows } = sos23ChiNhanh(p, { branchId: f.branchId, ids: [], tong: f.ct });
  if (!n) return { n, chuaPa: 0, rows: [] };
  const sos = new Map(dangSos(p, { branchId: f.branchId, phamVi: f.branchId ? 'chi-nhanh' : 'tat-ca' }).rows.map((r) => [r.studentId, r]));
  /* Case tạm (lượt chưa chấm đủ) và Case của HV đã có ngày thi thật (N46) không nằm trong Đang SOS: HV còn Case như vậy không phải chưa có phương án. */
  const khongCase = [...sos.values()].filter((r) => !r.cases.length).map((r) => r.studentId);
  const conCase = new Set((db().prepare(`SELECT DISTINCT student_id AS s FROM sos_cases WHERE status != 'done' AND student_id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(khongCase)) as { s: number }[]).map((r) => r.s));
  const o = { today: demoToday(), tatCa: true, branchId: f.branchId }, em = new Set(rows.map((r) => r.id));
  const viec = [...viecBaoPhCuaToi(nhinNhuQl(p), o), ...viecGiaoChoToi(p, o)].filter((x) => x.studentId !== null && em.has(x.studentId))
    .sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9') || a.key.localeCompare(b.key));
  const nguoi = tenVaVai(viec.map((x) => x.ownerId)), theoHv = new Map<number, typeof viec>();
  for (const x of viec) (theoHv.get(x.studentId!) ?? theoHv.set(x.studentId!, []).get(x.studentId!)!).push(x);
  const ds = rows.map((r): HvChuY => {
    const s = sos.get(r.id);
    return { id: r.id, ten: r.title, lop: s?.classCode ?? r.lop ?? null, sos: r.sos!, tuan: s?.tuan || null,
      thieu: thieuCuaHv(!s || conCase.has(r.id) ? null : s.cases, (theoHv.get(r.id) ?? []).map((x) => { const u = x.ownerId === null ? null : nguoi.get(x.ownerId); return { ...x, ai: u?.ten ?? null, vai: nhanVaiNguoi(u?.vai) }; })) };
  }).sort(xepHvChuY);
  return { n, chuaPa: ds.filter((h) => h.sos.muc === 3 && chuaCoPhuongAn(h)).length, rows: ds.slice(0, TOI_DA) };
}
