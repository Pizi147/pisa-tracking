/**
 * PR-C (N293, N280): MỘT dòng Mô tả mặc định cho từng loại việc tự giao — tính khi đọc (`dungKhoi` → `moTaTuDong`), không lưu; mọi lối mở và nút Dịch ra cùng chữ.
 * N509 (chủ SP 26/12): câu ghi ai làm gì với ai — chủ ngữ = vai người đang giữ việc (`chuNgu`), giao tay cho người không giữ vai đó thì ghi tên người.
 * Xử lý vi phạm / Đã thực hiện giữ câu lập sẵn (N174), Tình hình học tập (hỏi GVCN) giữ câu hỏi → null.
 */
import { db } from '../db.ts';
import { PHIEU_BAN_GIAO_MO_SQL, bacNgan, cauBaoPh, laChonBuoc, laMeetingCx, soTenViet, tenMon, tenViec, tuanLich, type CauPh } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { CON_DONG } from '../classes/lienPhongBan.ts';
import { monBanGiaoCua } from '../classes/banGiao.ts';
import { coVai } from './nguoiNhan.ts';

const sosMt = (sos: number | null | undefined, mt: number | null | undefined) => `SOS${sos ? ` ${sos}` : ''}${mt ? ` sau MT${mt}` : ''}`;
const maLop = (id: number | null | undefined): string | null => (id ? (db().prepare('SELECT code FROM classes WHERE id = ?').get(id) as { code: string } | undefined)?.code ?? null : null);
/** Lớp mới của các phiếu Bàn giao còn là việc ở lớp nguồn: HV đã tạm dừng thì không tính (N539 ①), cùng tập với panel và việc. */
const lopDichCua = (lopNguon: number): string => ((db().prepare(`SELECT group_concat(code, ', ') AS c FROM (SELECT DISTINCT c.code FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_dich_id
  WHERE l.lop_nguon_id = ? AND ${PHIEU_BAN_GIAO_MO_SQL('l')} ORDER BY c.code)`).get(lopNguon) as any)?.c ?? '');

/** N619: HV của việc Trao đổi với PH `v` (`viec_bao_ph`, HV `s`) và các HV cùng lần chuyển ở lớp cũ do cùng người giữ việc báo PH: [HV, tên, lớp cũ, lớp mới, tuần vào]. */
export const LO_BAO_PH_SQL = `(SELECT json_group_array(json_array(y_.student_id, sy_.full_name, n_.code, d_.code, y_.tuan_bat_dau)) FROM lenh_chuyen_lop x_
  JOIN lenh_chuyen_lop y_ ON y_.lop_nguon_id = x_.lop_nguon_id AND y_.ngay_ra_lenh = x_.ngay_ra_lenh JOIN viec_bao_ph b_ ON b_.lenh_chuyen_id = y_.id JOIN students sy_ ON sy_.id = y_.student_id
  JOIN classes n_ ON n_.id = y_.lop_nguon_id JOIN classes d_ ON d_.id = y_.lop_dich_id
  WHERE x_.id = v.lenh_chuyen_id AND (b_.id = v.id OR (y_.trang_thai != 'huy' AND b_.trang_thai != 'bo' AND COALESCE(b_.phu_trach_id, sy_.consultant_user_id) = COALESCE(v.phu_trach_id, s.consultant_user_id))))`;
/** N619 (chủ SP 02/01): Mô tả nói rõ HV nào sang lớp nào, như Mô tả của việc chính Chuyển lớp. Báo lại là chuyện riêng một HV: chỉ HV đó. */
function cauChuyenLop(c: CauPh, sid: number, lo: [number, string, string, string, string][], homNay: string, ai: string): string | null {
  const toi = lo.find((x) => x[0] === sid);
  if (!toi) return null;
  const lai = /^Báo lại/.test(c.nhan ?? ''), dau = `${ai} ${lai ? 'báo lại' : 'báo'} PH: **${toi[1]}**`;
  if (/Huỷ chuyển lớp$/.test(c.nhan ?? '')) return `${dau} không chuyển lớp nữa.`;
  const ds = lai ? [toi] : [toi, ...[...new Map(lo.filter((x) => x[0] !== sid).map((x) => [x[0], x])).values()].sort((a, b) => soTenViet(a[1], b[1]))];
  if (c.loai === 'chuyen_lop' && ds.length === 1) return `${dau} chuyển ${toi[2]} → ${toi[3]} từ ${tuanLich(toi[4], homNay)}.`;
  if (ds.length === 1) return null;   // Kết quả Final + chuyển lớp của một HV: câu cũ đã đủ
  return [c.loai === 'chuyen_lop' ? `${ai} báo PH việc chuyển lớp.` : cauBaoPh(c, homNay, ai), `**${toi[2]} · ${ds.length} HV**`, ...ds.map((x) => `- ${x[0] === sid ? `**${x[1]}**` : x[1]} → ${x[3]} · ${tuanLich(x[4], homNay)}`)].join('\n');
}

/** Câu "Nhận thông tin" (N137) — chữ như trước, nay dựng ở máy chủ. */
function cauNhanTin(id: number, r: any, ai: string): string {
  const homNay = demoToday();
  if (r.loai === 'doi_gv') {
    const x = db().prepare(`SELECT COUNT(*) AS n, MIN(p.hieu_luc) AS tu FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id WHERE d.viec_id = ?`).get(id) as any;
    return `${ai} nắm thông tin đổi GV của **${r.lop_code}**: ${[`${x.n} môn`, x.tu ? `từ ${tuanLich(x.tu, homNay)}` : null].filter(Boolean).join(' · ')}.`;
  }
  const ds = db().prepare(`SELECT c.code, l.tuan_bat_dau AS tuan, l.trang_thai AS tt FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id JOIN students s ON s.id = l.student_id AND s.archived_at IS NULL
      JOIN classes c ON c.id = l.lop_nguon_id WHERE d.viec_id = ? AND ${r.trang_thai === 'bo' ? 'true' : CON_DONG('d')} ORDER BY s.full_name, d.id`).all(id) as { code: string; tuan: string; tt: string }[];
  const tuan = [...new Set(ds.filter((x) => x.tt !== 'huy').map((x) => x.tuan))];
  return `${ai} nắm thông tin chuyển lớp của **${r.lop_code}**: ${[ds.length ? `từ ${[...new Set(ds.map((x) => x.code))].join(', ')}` : null, `${ds.length} HV`, tuan.length === 1 ? `vào ${tuanLich(tuan[0], homNay)}` : null].filter(Boolean).join(' · ')}.`;
}

export type NguonDong = {
  loai: string; id: number; row: any; tieuDe: string; tenEm: string;
  /** Việc chính SOS của lượt (khi việc gắn lượt). */ sos?: { sos: number | null; attemptNo: number | null } | null;
  /** Số vi phạm của lần xử lý (null = người xem không đọc được Ý thức HV) · tên bậc. */ soVp?: number | null; bac?: string | null;
  /** Người đang giữ việc · được giao tay (không phải theo luật) · tên người đó. */ giu: number | null; giaoTay: boolean; tenGiu: string | null;
  gvcn: number | null; tvv: number | null; /** Chi nhánh của việc. */ cn: number | null;
};
const TEN_VAI: readonly (readonly [string, string])[] = [['consultant', 'TVV'], ['lead_consultant', 'Lead TVV'], ['cx', 'CX'], ['manager', 'Head'], ['branch_director', 'GĐCN'], ['system_admin', 'Quản trị']];
/** Vai đầu tiên trong `khoa` (không truyền: mọi vai) mà `u` còn giữ ở chi nhánh `cn`. */
const vaiCua = (u: number, cn: number | null, khoa?: readonly string[]) => (khoa ? khoa.map((k) => TEN_VAI.find(([x]) => x === k)!) : TEN_VAI).find(([k]) => coVai(u, k, cn))?.[1];
const thuong = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** Đợt 79b: vai thật của người đang giữ việc (khối Công việc ở Hồ sơ HV) — vai đầu trong `khoa` mà người đó còn giữ; không giữ vai nào (GV) → undefined. */
const VAI_HIEN: readonly (readonly [string, string])[] = [...TEN_VAI.slice(0, 2), ['scheduler', 'CVXL'], ['office_admin', 'Admin'], ...TEN_VAI.slice(2)];
export const vaiThat = (u: number, cn: number | null | undefined, khoa?: readonly string[]): string | undefined =>
  (khoa ? khoa.map((k) => VAI_HIEN.find(([x]) => x === k)!) : VAI_HIEN).find(([k]) => coVai(u, k, cn))?.[1];
/** Chủ ngữ của câu Mô tả. HV chưa có TVV: Head giữ việc Trao đổi với PH chỉ để gán TVV (Đợt 36c) → vẫn ghi TVV. */
function chuNgu(v: NguonDong): string {
  const { loai, row: r, giu: u, cn, giaoTay } = v;
  if (loai === 'ban_giao_gv') return (giaoTay || r.nguoi_lam ? v.tenGiu : null) ?? 'Head';
  const vai = !u ? undefined
    : loai === 'phoi_hop' || loai === 'ban_giao' ? (u === v.gvcn ? 'GVCN' : undefined)
    : loai === 'tra_lai' ? (u === v.gvcn ? 'GVCN' : giaoTay ? undefined : vaiCua(u, cn, ['consultant', 'cx', 'manager']) ?? 'GV')
    : loai === 'ban_giao_mon' ? (giaoTay || coVai(u, 'manager', cn) ? undefined : u === v.gvcn ? 'GVCN' : `GV ${tenMon(r.ct, r.mon)}`)
    : loai === 'nhan_tin' || (loai === 'meeting' && r.phan === 'xep_lich') ? (coVai(u, 'scheduler') ? 'CVXL' : !giaoTay && u === v.tvv ? 'TVV' : undefined)
    : loai === 'meeting' ? vaiCua(u, cn, r.xu_ly_id != null ? ['cx', 'branch_director'] : ['branch_director', 'cx'])
    : loai === 'xep_lich_mt' || loai === 'chot_lo_trinh' ? (coVai(u, 'manager', cn) ? 'Head' : coVai(u, 'scheduler') ? 'CVXL' : undefined)
    : u === v.tvv ? 'TVV' : vaiCua(u, cn, ['consultant', 'lead_consultant']);
  return vai ?? (giaoTay && v.tenGiu ? v.tenGiu : loai === 'bao_ph' ? 'TVV' : 'Head');
}
export function dongMacDinh(v: NguonDong): string | null {
  const r = v.row;
  const s = sosMt(v.sos?.sos, v.sos?.attemptNo);
  const sauMt = v.sos?.attemptNo ? ` sau MT${v.sos.attemptNo}` : '';
  const viPham = `${v.soVp ? `${v.soVp} vi phạm` : 'vi phạm'}`;
  const ai = chuNgu(v);
  switch (v.loai) {
    case 'phoi_hop': {
      if (r.kind === 'gvcn_meeting') return `${ai} meeting với HV về ${s}.`;
      if (laMeetingCx(r.kind)) return `GĐCN/CX meeting với HV về ${s}.`;   // dòng khung của hai phần họp
      const ten = r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null);
      if (r.kind === 'talk_student' || laChonBuoc(r.kind)) return `${ai} ${thuong(ten)} về ${s}.`;
      return `${ai}: ${ten}${/về kết quả/i.test(ten) ? '' : ` về ${s}`}.`;
    }
    case 'bao_ph': {   // N524 ②: câu chung với danh sách, Tuyến, chuông; người xem không đọc được Ý thức HV thì không thấy cách xử lý
      const c = JSON.parse(r.md_cau) as CauPh;
      const cl = r.md_lo && (c.loai === 'chuyen_lop' || c.loai === 'test') ? cauChuyenLop(c, r.student_id, JSON.parse(r.md_lo), demoToday(), ai) : null;
      if (cl) return cl;
      return cauBaoPh(c.loai === 'vi_pham' && !v.soVp ? { loai: 'vi_pham', lai: c.lai, them: c.them } : c, demoToday(), ai);
    }
    case 'meeting': {
      const vp = r.xu_ly_id != null;
      if (r.phan === 'xep_lich') return `${ai} xếp lịch để ${vp ? 'CX/GĐCN meeting với PH về vi phạm' : `GĐCN/CX meeting với HV về SOS${sauMt}`}.`;   // BPXL không nhận bậc / số vi phạm
      return `${ai} meeting với ${vp ? `PH về ${viPham}${v.bac ? `, xử lý ${bacNgan(v.bac)}` : ''}` : `HV về ${s}`}, ghi kết quả meeting.`;
    }
    case 'tra_lai': {
      const tra = r.nguoi_tra === v.gvcn ? 'GVCN' : vaiCua(r.nguoi_tra, v.cn) ?? 'người trả';   // N504: TVV, GVCN, CX, Head đều trả lại được
      return `${ai} sửa ${r.measure_id ? 'lần xử lý' : 'vi phạm'} bị trả lại, gửi lại ${tra}.`;
    }
    case 'nhan_tin': return cauNhanTin(v.id, r, ai);
    case 'ban_giao': { const d = lopDichCua(v.id); return `${ai} bàn giao HV lớp ${v.tenEm} cho GVCN lớp ${d || 'mới'}.`; }
    case 'ban_giao_mon': {   // một GV nhiều môn = một việc: kể đủ môn, lớp nào nhận môn nào
      const cua = v.giu ? monBanGiaoCua(v.giu, r.class_id) : [], ds = (cua.some((m) => m.mon === r.mon) ? cua : [{ mon: r.mon, dich: lopDichCua(r.class_id) }])
        .map((m) => ({ ten: tenMon(r.ct, m.mon), den: `cho GV lớp ${m.dich || 'mới'}` }));
      const nguoi = ds.length > 1 && ai.startsWith('GV ') ? 'GV' : ai;
      return ds.every((m) => m.den === ds[0].den) ? `${nguoi} bàn giao phần ${ds.map((m) => m.ten).join(', ')} lớp ${v.tenEm} ${ds[0].den}.`
        : `${nguoi} bàn giao lớp ${v.tenEm}: ${ds.map((m) => `${m.ten} ${m.den}`).join('; ')}.`;
    }
    case 'ban_giao_gv': {
      const gvMoi = (db().prepare(`SELECT group_concat(full_name, ', ') AS t FROM (SELECT DISTINCT u.full_name FROM ban_giao_gv_mon m JOIN users u ON u.id = m.nguoi_moi WHERE m.ban_giao_id = ? AND m.trang_thai != 'huy' ORDER BY u.full_name)`).get(v.id) as any)?.t;
      return `${ai} bàn giao lớp ${v.tenEm} cho ${gvMoi || 'GV mới'}.`;
    }
    case 'buoc_tiep': return `${ai} chốt bước tiếp với HV sau thi thật.`;
    case 'thi_that': return `${ai} ghi kết quả thi thật của HV.`;
    case 'chot_lo_trinh': return `${ai} chốt lộ trình lớp ${v.tenEm}.`;
    case 'xep_lich_mt': { const viec = v.tieuDe.replace(/ (cho|·) .*$/, ''); return `${ai} ${thuong(viec)} ${/^Nhập/.test(viec) ? 'của' : 'cho'} HV.`; }
    case 'bo_sung_ho_so': return `${ai} bổ sung thông tin còn thiếu của HV.`;
    default: return null;
  }
}
