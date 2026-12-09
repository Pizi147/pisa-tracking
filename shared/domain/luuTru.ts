/**
 * L24 (XM-10, mockup `thiet-ke/v35/cong-viec.html` #mk=f0–f4, `v35-cong-viec.js` `GOP_LT`): Lưu trữ › Công việc — trong mỗi mục (`chiaMucTab`) gộp tầng 2
 * theo cách người dùng nhớ việc. Hàm thuần trên dòng `/my-work/da-xong?cu=1` đã tải, không gọi máy chủ.
 *   Chấm bài: MT# / Progress / Final / Checkpoint · Case: HV (trong nhóm xếp theo kỹ năng) · Ý thức: HV (SOS xếp theo MT#) · Hồ sơ: lớp · Vận hành: tháng xong.
 * Thứ tự nhóm = thứ tự xuất hiện (máy chủ đã xếp ngày xong ↓), riêng đợt MT xếp đợt mới trước; trong nhóm: khoá phụ rồi ngày xong ↓.
 */
import { chiaMucTab, nhomCuaViec } from './tongQuan.ts';
import { ATTEMPT_KIND_SHORT, type AttemptKind } from './normal.ts';
import { t } from '../i18n/index.ts';
import type { ViecGopDuoc } from './gopViec.ts';

type DongLt = ViecGopDuoc & { xong?: string; kind?: string | null; attemptNo?: number | null; hangMuc?: string | null; kyNang?: readonly string[] | null };
export type NhomLt<T> = { khoa: string; items: T[] };
export type MucLt<T> = { key: string; label: string; nhom: NhomLt<T>[] };

const mt = (s: string | null | undefined) => s?.match(/MT\d+/)?.[0] ?? '';
/** [nhãn nhóm, khoá xếp trong nhóm] của một dòng. */
export function khoaGopLuuTru(v: DongLt): [string, string] {
  const hv = v.studentName || v.classCode || '';
  switch (nhomCuaViec(v)) {
    case 'cham-diem':
      if (v.kind && v.kind !== 'mock') return [ATTEMPT_KIND_SHORT[v.kind as AttemptKind] ?? t('Khác'), ''];
      return [v.attemptNo ? `MT${v.attemptNo}` : mt(v.contextLabel) || mt(v.tieuDe) || t('Khác'), ''];
    case 'case-hoc-thuat': return [hv, (v.kyNang ?? []).join(',')];
    case 'y-thuc': return [hv, v.group === 'phoi_hop_sos' ? mt(v.contextLabel) || mt(v.tieuDe) : ''];
    case 'ho-so': return [v.classCode || hv, ''];
    default: {
      const x = v.xong ?? '';
      return [x.length >= 7 ? t('Tháng {m}/{y}', { m: Number(x.slice(5, 7)), y: x.slice(0, 4) }) : t('Khác'), ''];
    }
  }
}

export function gopLuuTru<T extends DongLt>(ds: readonly T[]): MucLt<T>[] {
  const thuTu = new Map(ds.map((v, i) => [v, i]));
  return chiaMucTab(ds).map((m) => {
    const items = [...m.items].sort((a, b) => thuTu.get(a)! - thuTu.get(b)!);
    const nhom = new Map<string, { k2: string; v: T }[]>();
    for (const v of items) { const [k, k2] = khoaGopLuuTru(v); (nhom.get(k) ?? nhom.set(k, []).get(k)!).push({ k2, v }); }
    /* Đợt MT: đợt mới trước (MT3 · MT2 · MT1, mockup f0); nhóm khác giữ thứ tự xuất hiện. */
    const soMt = (k: string) => Number(/^MT(\d+)$/.exec(k)?.[1] ?? -1);
    return {
      key: m.key, label: m.label,
      nhom: [...nhom].sort(([a], [b]) => (soMt(a) < 0 || soMt(b) < 0 ? 0 : soMt(b) - soMt(a))).map(([khoa, g]) => ({ khoa, items: g.sort((a, b) => a.k2.localeCompare(b.k2, 'vi') || (b.v.xong ?? '').localeCompare(a.v.xong ?? '')).map((x) => x.v) })),
    };
  });
}
