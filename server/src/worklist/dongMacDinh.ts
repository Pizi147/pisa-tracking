/**
 * PR-C (N293, N280): MỘT dòng Mô tả mặc định cho từng loại việc tự giao — tính khi đọc (`dungKhoi` → `moTaTuDong`), không lưu; mọi lối mở và nút Dịch ra cùng chữ.
 * Xử lý vi phạm / Đã thực hiện giữ câu lập sẵn (N174), Tình hình học tập (hỏi GVCN) giữ câu hỏi → null.
 */
import { db } from '../db.ts';
import { loaiBaoPh, tenViec, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { CON_DONG } from '../classes/lienPhongBan.ts';

const gon = (bac: string) => bac.replace(/^Report (\d+)/, 'RP$1');
const sosMt = (sos: number | null | undefined, mt: number | null | undefined) => `SOS${sos ? ` ${sos}` : ''}${mt ? ` sau MT${mt}` : ''}`;
const maLop = (id: number | null | undefined): string | null => (id ? (db().prepare('SELECT code FROM classes WHERE id = ?').get(id) as { code: string } | undefined)?.code ?? null : null);
/** Lớp đích của các lệnh chuyển lớp còn chờ bàn giao ở lớp nguồn. */
const lopDichCua = (lopNguon: number): string => ((db().prepare(`SELECT group_concat(code, ', ') AS c FROM (SELECT DISTINCT c.code FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_dich_id
  WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND l.xac_nhan_luc IS NULL ORDER BY c.code)`).get(lopNguon) as any)?.c ?? '');

/** Câu "Nhận thông tin" (N137) — chữ như trước, nay dựng ở máy chủ. */
function cauNhanTin(id: number, r: any): string {
  const homNay = demoToday();
  if (r.loai === 'doi_gv') {
    const x = db().prepare(`SELECT COUNT(*) AS n, MIN(p.hieu_luc) AS tu FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id WHERE d.viec_id = ?`).get(id) as any;
    return `Nắm thông tin đổi GV của **${r.lop_code}**: ${[`${x.n} môn`, x.tu ? `từ ${tuanLich(x.tu, homNay)}` : null].filter(Boolean).join(' · ')}.`;
  }
  const ds = db().prepare(`SELECT c.code, l.tuan_bat_dau AS tuan, l.trang_thai AS tt FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id JOIN students s ON s.id = l.student_id AND s.archived_at IS NULL
      JOIN classes c ON c.id = l.lop_nguon_id WHERE d.viec_id = ? AND ${r.trang_thai === 'bo' ? 'true' : CON_DONG('d')} ORDER BY s.full_name, d.id`).all(id) as { code: string; tuan: string; tt: string }[];
  const tuan = [...new Set(ds.filter((x) => x.tt !== 'huy').map((x) => x.tuan))];
  return `Nắm thông tin chuyển lớp của **${r.lop_code}**: ${[ds.length ? `từ ${[...new Set(ds.map((x) => x.code))].join(', ')}` : null, `${ds.length} HV`, tuan.length === 1 ? `vào ${tuanLich(tuan[0], homNay)}` : null].filter(Boolean).join(' · ')}.`;
}

export type NguonDong = {
  loai: string; id: number; row: any; tieuDe: string; tenEm: string;
  /** Việc chính SOS của lượt (khi việc gắn lượt). */ sos?: { sos: number | null; attemptNo: number | null } | null;
  /** Số vi phạm của lần xử lý (null = người xem không đọc được Ý thức HV) · tên bậc. */ soVp?: number | null; bac?: string | null;
};
export function dongMacDinh(v: NguonDong): string | null {
  const r = v.row;
  const s = sosMt(v.sos?.sos, v.sos?.attemptNo);
  const sauMt = v.sos?.attemptNo ? ` sau MT${v.sos.attemptNo}` : '';
  const viPham = `${v.soVp ? `${v.soVp} vi phạm` : 'vi phạm'}`;
  switch (v.loai) {
    case 'phoi_hop': {
      if (r.kind === 'gvcn_meeting') return `Họp với HV về ${s}.`;
      const ten = r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null);
      return /về kết quả/i.test(ten) ? `${ten}.` : `${ten} về ${s}.`;
    }
    case 'bao_ph': {
      const k = loaiBaoPh({ phoiHopId: r.phoi_hop_id, phKind: r.ph_kind, lenhChuyenId: r.lenh_chuyen_id, tinhHinhId: r.tinh_hinh_id });
      if (k === 'sos' || k === 'meeting') return `Trao đổi với PH về ${s}.`;
      if (k === 'test') return `Trao đổi với PH về ${r.ph_luot && !/final/i.test(r.nhan ?? '') ? `kết quả MT${r.ph_luot}` : /^kết quả/i.test(r.nhan ?? '') ? `kết quả${r.nhan.slice('kết quả'.length)}` : r.nhan || 'kết quả Test'}.`;
      if (k === 'tinh_hinh') return 'Trao đổi với PH về tình hình học tập.';
      if (k === 'chuyen_lop') { const m = maLop(JSON.parse(r.md_lenh ?? '[]')?.[1]); return m ? `Trao đổi với PH về chuyển sang lớp ${m}.` : 'Trao đổi với PH về chuyển lớp.'; }
      if (r.bao_lai_cua && !r.vi_pham_them) return `Báo lại PH: xử lý ${gon(r.nhan ?? 'vi phạm')}.`;   // nhãn đã có "… đã thu hồi"
      if (r.vi_pham_them) return 'Trao đổi với PH về vi phạm bổ sung.';
      return `Trao đổi với PH về ${viPham}${v.bac ? `, xử lý ${gon(v.bac)}` : ''}.`;
    }
    case 'meeting': {
      const voi = r.xu_ly_id != null || r.kind === 'cx_meeting_family' ? 'với HV và PH' : 'với HV';
      if (r.phan === 'xep_lich') return `Xếp lịch họp CX/GĐCN ${voi}${r.xu_ly_id != null ? ' về vi phạm' : sauMt}.`;   // BPXL không nhận bậc / số vi phạm
      return `Họp ${voi} về ${r.xu_ly_id != null ? viPham + (v.bac ? `, xử lý ${gon(v.bac)}` : '') : s}, ghi kết quả họp.`;
    }
    case 'tra_lai': return r.measure_id ? 'Sửa lần xử lý bị trả lại, gửi lại TVV.' : 'Sửa vi phạm bị trả lại, gửi lại TVV.';
    case 'nhan_tin': return cauNhanTin(v.id, r);
    case 'ban_giao': { const d = lopDichCua(v.id); return `Bàn giao HV lớp ${v.tenEm} cho GVCN lớp ${d || 'mới'}.`; }
    case 'ban_giao_mon': { const d = lopDichCua(r.class_id); return `${v.tieuDe.split(' · ')[0]} lớp ${v.tenEm} cho GV lớp ${d || 'mới'}.`; }
    case 'ban_giao_gv': {
      const ai = (db().prepare(`SELECT group_concat(full_name, ', ') AS t FROM (SELECT DISTINCT u.full_name FROM ban_giao_gv_mon m JOIN users u ON u.id = m.nguoi_moi WHERE m.ban_giao_id = ? AND m.trang_thai != 'huy' ORDER BY u.full_name)`).get(v.id) as any)?.t;
      return `Bàn giao lớp ${v.tenEm} cho ${ai || 'GV mới'}.`;
    }
    case 'buoc_tiep': return 'Chốt bước tiếp theo sau thi thật.';
    case 'thi_that': return 'Ghi kết quả thi thật.';
    case 'chot_lo_trinh': return `Chốt lộ trình lớp ${v.tenEm}.`;
    case 'xep_lich_mt': return `${v.tieuDe.replace(/ (cho|·) .*$/, '')}.`;
    case 'bo_sung_ho_so': return 'Bổ sung thông tin còn thiếu của HV.';
    default: return null;
  }
}
/** Phép kiểm: mọi loại việc giao được đều có dòng (hoặc cố ý null). */
export const LOAI_KHONG_DONG: ReadonlySet<string> = new Set(['xu_ly', 'da_thuc_hien', 'tinh_hinh']);
