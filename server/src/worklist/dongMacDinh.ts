/**
 * PR-C (N293, N280), N509 "ai làm gì với ai, về chuyện gì": MỘT dòng Mô tả mặc định cho từng loại việc tự giao — tính khi đọc (`dungKhoi` → `moTaTuDong`), không lưu; mọi lối mở và nút Dịch ra cùng chữ.
 * Xử lý vi phạm / Đã thực hiện giữ câu lập sẵn (N174), Tình hình học tập (hỏi GVCN) giữ câu hỏi → null.
 */
import { db } from '../db.ts';
import { bacNgan, laMeetingCx, loaiBaoPh, tenMon, tenViec, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { CON_DONG } from '../classes/lienPhongBan.ts';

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
  /** Chủ ngữ: vai đang giữ việc, hoặc tên người được giao (`chuNguViec`). */ ai: string;
  /** Việc chính SOS của lượt (khi việc gắn lượt). */ sos?: { sos: number | null; attemptNo: number | null } | null;
  /** Số vi phạm của lần xử lý (null = người xem không đọc được Ý thức HV) · tên bậc. */ soVp?: number | null; bac?: string | null;
};
export function dongMacDinh(v: NguonDong): string | null {
  const r = v.row, ai = v.ai;
  const s = sosMt(v.sos?.sos, v.sos?.attemptNo);
  const sauMt = v.sos?.attemptNo ? ` sau MT${v.sos.attemptNo}` : '';
  const viPham = `${v.soVp ? `${v.soVp} vi phạm` : 'vi phạm'}`;
  switch (v.loai) {
    case 'phoi_hop': {
      if (r.kind === 'gvcn_meeting') return `${ai} gặp HV về ${s}.`;
      if (laMeetingCx(r.kind)) return `GĐCN/CX gặp HV về ${s}.`;   // dòng nguồn của họp (việc thật ở `meeting`)
      if (r.kind === 'talk_student') return `${ai} trao đổi ngắn với HV về ${s}.`;
      const ten = r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null);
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
      const vp = r.xu_ly_id != null;   // N509: họp SOS gặp HV · họp vi phạm gặp PH, ưu tiên CX
      if (r.phan === 'xep_lich') return `${ai} xếp lịch để ${vp ? 'CX/GĐCN gặp PH về vi phạm' : `GĐCN/CX gặp HV về SOS${sauMt}`}.`;   // BPXL không nhận bậc / số vi phạm
      return `${ai} gặp ${vp ? `PH về ${viPham}${v.bac ? `, xử lý ${bacNgan(v.bac)}` : ''}` : `HV về ${s}`}, ghi kết quả họp.`;
    }
    case 'tra_lai': return `${ai} sửa ${r.measure_id ? 'lần xử lý' : 'vi phạm'} bị trả lại, gửi lại ${r.vai_tra}.`;
    case 'nhan_tin': return cauNhanTin(v.id, r, ai);
    case 'ban_giao': { const d = lopDichCua(v.id); return `${ai} bàn giao HV lớp ${v.tenEm} cho GVCN lớp ${d || 'mới'}.`; }
    case 'ban_giao_mon': { const d = lopDichCua(r.class_id); return `${ai} bàn giao phần ${tenMon(r.ct ?? null, r.mon)} lớp ${v.tenEm} cho GV lớp ${d || 'mới'}.`; }
    case 'ban_giao_gv': {
      const moi = (db().prepare(`SELECT group_concat(full_name, ', ') AS t FROM (SELECT DISTINCT u.full_name FROM ban_giao_gv_mon m JOIN users u ON u.id = m.nguoi_moi WHERE m.ban_giao_id = ? AND m.trang_thai != 'huy' ORDER BY u.full_name)`).get(v.id) as any)?.t;
      return `${ai} bàn giao lớp ${v.tenEm} cho ${moi || 'GV mới'}.`;
    }
    case 'buoc_tiep': return `${ai} chốt bước tiếp với HV sau thi thật.`;
    case 'thi_that': return `${ai} ghi kết quả thi thật của HV.`;
    case 'chot_lo_trinh': return `${ai} chốt lộ trình lớp ${v.tenEm}.`;
    case 'xep_lich_mt': return `${ai} ${v.tieuDe.replace(/ (cho|·) .*$/, '').replace(/^./, (c) => c.toLowerCase())} cho HV.`;
    case 'bo_sung_ho_so': return `${ai} bổ sung thông tin còn thiếu của HV.`;
    default: return null;
  }
}
