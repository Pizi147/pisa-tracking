import { ngayTheoGioVN, hanThemPa, mocHetPa, planDueDate, urgencyFromSos } from '../../../shared/domain/index.ts';

/**
 * Đợt 62b (N539 ③ ④, sửa sau rà): các lần Thêm PA ĐÃ XONG của một Case — MỘT chỗ cho Đã xong, sổ nghĩa vụ và Phân tích (đều đọc `viecXongCn`).
 *   · Lần đầu: PA đầu tiên. Case có PA quy chế thì không có lần này (PA có sẵn từ lúc mở).
 *   · Lần sau: PA người thêm vào lúc mọi PA trước đó đã khép (việc "Hết PA", `HET_PA_SQL`). Thay PA trong một lần ghi, PA máy tạo, PA bổ trợ đã chạy hết khoá,
 *     HV đã đạt lại, hoặc thêm trước ngày lên bản thì lúc đó không có việc → không tính.
 * Hạn = hạn đang có lúc PA đó được thêm; đặt lại hạn sau này không đổi các lần cũ.
 * ponytail: không xét Case tạm / đã chọn theo dõi / HV nghỉ TẠI LÚC đó (dữ liệu chỉ có trạng thái nay); cần thì đọc `sos_case_history`.
 */
/** Cột cho câu có `sos_cases sc`: PA của Case (chỉ Case có PA người thêm và PA đã khép) và các lần đặt lại hạn Thêm PA (chỉ Case có hạn đặt lại). */
export const COT_LAN_THEM_PA = `CASE WHEN EXISTS (SELECT 1 FROM case_interventions ik WHERE ik.case_id = sc.id AND ik.preset = 0) AND EXISTS (SELECT 1 FROM case_interventions ik WHERE ik.case_id = sc.id AND ik.status IN ('completed', 'cancelled')) THEN (
      SELECT json_group_array(json_object('id', ip.id, 'tao', ip.created_at, 'may', ip.preset, 'thay', ip.superseded_by, 'sua', ip.updated_at,
        'het', CASE WHEN ip.status IN ('completed', 'cancelled') THEN COALESCE(ip.completed_date, date(ip.updated_at, '+7 hours'), date(ip.created_at, '+7 hours')) END,
        'ghi', CASE WHEN ip.closed_reason IN ('done', 'het_moc') THEN (SELECT MAX(f.created_at) FROM case_followups f WHERE f.intervention_id = ip.id) END,
        'cuoi_khoa', ip.closed_reason IS 'het_moc' AND COALESCE(ip.moc_quy_che, '') IN ('den_cuoi_khoa', 'mini_test'),
        'dat', COALESCE((SELECT m.kind FROM case_milestones m WHERE m.case_id = sc.id AND m.kind IN ('opened', 'repeat', 'passed', 'overall_dat') AND m.created_at <= ip.created_at ORDER BY m.id DESC LIMIT 1), '') IN ('passed', 'overall_dat')))
      FROM case_interventions ip WHERE ip.case_id = sc.id) END AS cac_pa,
    CASE WHEN sc.han_them_pa IS NOT NULL THEN (SELECT json_group_array(json_array(h.luc, h.han_moi)) FROM viec_han_lan h
      WHERE h.loai IN ('chuyen_lop:han_them_pa', 'reset_case:han_them_pa', 'hoc_tiep:han_them_pa', 'dat_lai:han_them_pa') AND h.viec_id = sc.id AND h.luc >= sc.created_at) END AS dat_han`;

type Pa = { id: number; tao: string; may: number; thay: number | null; sua: string | null; het: string | null; ghi: string | null; cuoi_khoa: number; dat: number };
type DongCase = { created_at: string; detected_at: string | null; urgency: string | null; sos_level: number | null; kck: number; han_them_pa: string | null; co_qc: boolean; pa_dau: string | null; cac_pa: string | null; dat_han: string | null };

/** `han_them_pa` đang có lúc `luc`: hạn nay nếu có thể đã đặt từ lúc đó, không thì lần đặt gần nhất trước đó. */
function hanDatLuc(r: DongCase, luc: string): string | null {
  if (!r.han_them_pa || r.han_them_pa <= planDueDate(ngayTheoGioVN(luc)!, r.urgency ?? urgencyFromSos(r.sos_level))) return r.han_them_pa;
  return (JSON.parse(r.dat_han ?? '[]') as [string, string][]).filter(([l]) => l <= luc).sort((a, b) => a[0].localeCompare(b[0])).at(-1)?.[1] ?? null;
}
const daHetKhi = (e: Pa, p: Pa, ngay: string): boolean =>
  !!e.het && e.het <= ngay && e.thay !== p.id && !e.cuoi_khoa && !(e.ghi && e.ghi > p.tao) && (e.het < ngay || !!e.ghi || !e.sua || e.sua <= p.tao);

export function lanThemPa(r: DongCase): { han: string | null; xong: string | null }[] {
  const mot = (luc: string, hetPa: string | null) => ({ han: hanThemPa({ ...r, han_them_pa: hanDatLuc(r, luc), het_pa: hetPa }), xong: ngayTheoGioVN(luc) });
  const ra = r.co_qc || !r.pa_dau ? [] : [mot(r.pa_dau, null)];
  const ds = (JSON.parse(r.cac_pa ?? '[]') as Pa[]).sort((a, b) => a.tao.localeCompare(b.tao) || a.id - b.id);
  for (const [i, p] of ds.entries()) {
    const truoc = ds.slice(0, i), ngay = ngayTheoGioVN(p.tao)!;
    if (i && !p.may && !p.dat && ngay >= mocHetPa('') && truoc.every((e) => daHetKhi(e, p, ngay))) ra.push(mot(p.tao, truoc.map((e) => e.het!).sort().at(-1)!));
  }
  return ra;
}
/** Khoá lần thứ `i` (từ 0): lần đầu giữ khoá việc như ở Công việc. */
export const khoaLanThemPa = (caseId: number, i: number): string => `support:${caseId}${i ? `:${i + 1}` : ''}`;
