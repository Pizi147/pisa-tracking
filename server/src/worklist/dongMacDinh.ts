/**
 * PR-C (N293, N280): MỘT dòng Mô tả mặc định cho từng loại việc tự giao — tính khi đọc (`dungKhoi` → `moTaTuDong`), không lưu; mọi lối mở và nút Dịch ra cùng chữ.
 * N509 (chủ SP 26/12): câu ghi ai làm gì với ai — chủ ngữ = vai người đang giữ việc (`chuNgu`), giao tay cho người không giữ vai đó thì ghi tên người.
 * Xử lý vi phạm / Đã thực hiện giữ câu lập sẵn (N174), Tình hình học tập (hỏi GVCN) giữ câu hỏi → null.
 */
import { db } from '../db.ts';
import { bacNgan, laChonBuoc, laMeetingCx, loaiBaoPh, tenMon, tenViec, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { CON_DONG } from '../classes/lienPhongBan.ts';
import { coVai } from './nguoiNhan.ts';

const sosMt = (sos: number | null | undefined, mt: number | null | undefined) => `SOS${sos ? ` ${sos}` : ''}${mt ? ` sau MT${mt}` : ''}`;
const maLop = (id: number | null | undefined): string | null => (id ? (db().prepare('SELECT code FROM classes WHERE id = ?').get(id) as { code: string } | undefined)?.code ?? null : null);
/** Lớp đích của các lệnh chuyển lớp còn chờ bàn giao ở lớp nguồn. */
const lopDichCua = (lopNguon: number): string => ((db().prepare(`SELECT group_concat(code, ', ') AS c FROM (SELECT DISTINCT c.code FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_dich_id
  WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND l.xac_nhan_luc IS NULL ORDER BY c.code)`).get(lopNguon) as any)?.c ?? '');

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
/** Chủ ngữ của câu Mô tả. HV chưa có TVV: Head giữ việc Trao đổi với PH chỉ để gán TVV (Đợt 36c) → vẫn ghi TVV. */
function chuNgu(v: NguonDong): string {
  const { loai, row: r, giu: u, cn, giaoTay } = v;
  if (loai === 'ban_giao_gv') return (giaoTay || r.nguoi_lam ? v.tenGiu : null) ?? 'Head';
  const vai = !u ? undefined
    : loai === 'phoi_hop' || loai === 'ban_giao' ? (u === v.gvcn ? 'GVCN' : undefined)
    : loai === 'tra_lai' ? (u === v.gvcn ? 'GVCN' : giaoTay ? undefined : vaiCua(u, cn, ['consultant', 'cx', 'manager']) ?? 'GV')
    : loai === 'ban_giao_mon' ? (giaoTay || coVai(u, 'manager', cn) ? undefined : u === v.gvcn ? 'GVCN' : `GV ${tenMon(r.ct, r.mon)}`)
    : loai === 'nhan_tin' || (loai === 'meeting' && r.phan === 'xep_lich') ? (coVai(u, 'scheduler') ? 'BPXL' : !giaoTay && u === v.tvv ? 'TVV' : undefined)
    : loai === 'meeting' ? vaiCua(u, cn, r.xu_ly_id != null ? ['cx', 'branch_director'] : ['branch_director', 'cx'])
    : loai === 'xep_lich_mt' || loai === 'chot_lo_trinh' ? (coVai(u, 'manager', cn) ? 'Head' : coVai(u, 'scheduler') ? 'BPXL' : undefined)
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
      if (r.kind === 'gvcn_meeting') return `${ai} gặp HV về ${s}.`;
      if (laMeetingCx(r.kind)) return `GĐCN/CX gặp HV về ${s}.`;   // dòng khung của hai phần họp
      const ten = r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null);
      if (r.kind === 'talk_student' || laChonBuoc(r.kind)) return `${ai} ${thuong(ten)} về ${s}.`;
      return `${ai}: ${ten}${/về kết quả/i.test(ten) ? '' : ` về ${s}`}.`;
    }
    case 'bao_ph': {
      const k = loaiBaoPh({ phoiHopId: r.phoi_hop_id, phKind: r.ph_kind, lenhChuyenId: r.lenh_chuyen_id, tinhHinhId: r.tinh_hinh_id, nhacNhoId: r.nhac_nho_id });
      if (k === 'nhac_nho') return `${ai} trao đổi với PH về nhắc nhở.`;
      if (k === 'sos' || k === 'meeting') return `${ai} trao đổi với PH về ${s}.`;
      if (k === 'test') return `${ai} trao đổi với PH về ${r.ph_luot && !/final/i.test(r.nhan ?? '') ? `kết quả MT${r.ph_luot}` : /^kết quả/i.test(r.nhan ?? '') ? `kết quả${r.nhan.slice('kết quả'.length)}` : r.nhan || 'kết quả Test'}.`;
      if (k === 'tinh_hinh') return `${ai} trao đổi với PH về tình hình học tập.`;
      if (k === 'chuyen_lop') { const m = maLop(JSON.parse(r.md_lenh ?? '[]')?.[1]); return `${ai} trao đổi với PH về ${m ? `chuyển sang lớp ${m}` : 'chuyển lớp'}.`; }
      if (r.bao_lai_cua && !r.vi_pham_them) return `${ai} báo lại PH: xử lý ${bacNgan(r.nhan ?? 'vi phạm')}.`;   // nhãn đã có "… đã thu hồi"
      if (r.vi_pham_them) return `${ai} trao đổi với PH về vi phạm bổ sung.`;
      return `${ai} trao đổi với PH về ${viPham}${v.bac ? `, xử lý ${bacNgan(v.bac)}` : ''}.`;
    }
    case 'meeting': {
      const vp = r.xu_ly_id != null;
      if (r.phan === 'xep_lich') return `${ai} xếp lịch để ${vp ? 'CX/GĐCN gặp PH về vi phạm' : `GĐCN/CX gặp HV về SOS${sauMt}`}.`;   // BPXL không nhận bậc / số vi phạm
      return `${ai} gặp ${vp ? `PH về ${viPham}${v.bac ? `, xử lý ${bacNgan(v.bac)}` : ''}` : `HV về ${s}`}, ghi kết quả họp.`;
    }
    case 'tra_lai': {
      const tra = r.nguoi_tra === v.gvcn ? 'GVCN' : vaiCua(r.nguoi_tra, v.cn) ?? 'người trả';   // N504: TVV, GVCN, CX, Head đều trả lại được
      return `${ai} sửa ${r.measure_id ? 'lần xử lý' : 'vi phạm'} bị trả lại, gửi lại ${tra}.`;
    }
    case 'nhan_tin': return cauNhanTin(v.id, r, ai);
    case 'ban_giao': { const d = lopDichCua(v.id); return `${ai} bàn giao HV lớp ${v.tenEm} cho GVCN lớp ${d || 'mới'}.`; }
    case 'ban_giao_mon': { const d = lopDichCua(r.class_id); return `${ai} bàn giao phần ${tenMon(r.ct, r.mon)} lớp ${v.tenEm} cho GV lớp ${d || 'mới'}.`; }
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
