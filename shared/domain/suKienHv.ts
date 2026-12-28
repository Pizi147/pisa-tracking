/** ĐẦU HỒ SƠ HV (Đợt 43a, N477 mục 6): luật thuần, máy chủ gọi, web chỉ vẽ. */
import { MON_GOP, oChuanMon } from './normal.ts';

/** Một dòng người dạy ở đầu hồ sơ: `nhan` = các môn ("L R", "W"; GVCN không dạy môn nào thì rỗng), `ten` null = chưa có. */
export type GvKyNang = { nhan: string; ten: string | null; gvcn: boolean };

/* Phân công cũ ghi `writing`, `reading_writing` thì tính cho từng môn con. */
const monCon = (k: string): readonly string[] => MON_GOP[oChuanMon(k)] ?? [oChuanMon(k)];
const dayMon = (skill: string, ma: string) => monCon(skill).some((k) => monCon(ma).some((m) => m === k || (k === 'writing' && m.startsWith('writing'))));

/** GVCN đứng đầu, rồi theo thứ tự môn của lớp; một người nhiều môn gộp một dòng, các môn chưa có GV cũng gộp một dòng. */
export function gopGvKyNang(pc: readonly { userId: number; ten: string; skill: string | null; isCore: boolean }[], mon: readonly { ma: string; ngan: string }[]): GvKyNang[] {
  const cn = pc.find((x) => x.isCore);
  const nhom = new Map<number | null, { ten: string | null; mon: { ma: string; ngan: string }[] }>();
  if (cn) nhom.set(cn.userId, { ten: cn.ten, mon: [] });
  for (const m of mon) {
    const day = pc.filter((x) => x.skill && dayMon(x.skill, m.ma));
    for (const x of new Map(day.length ? day.map((y) => [y.userId, y.ten]) : [[null, null]] as [number | null, string | null][])) {
      if (!nhom.has(x[0])) nhom.set(x[0], { ten: x[1], mon: [] });
      nhom.get(x[0])!.mon.push(m);
    }
  }
  const nhan = (ds: { ma: string; ngan: string }[]) => {
    const caW = ['writing1', 'writing2'].every((k) => ds.some((m) => m.ma === k));
    return ds.flatMap((m) => (!caW || !m.ma.startsWith('writing') ? [m.ngan] : m.ma === 'writing1' ? ['W'] : [])).join(' ');
  };
  return [...(cn ? [] : [{ nhan: '', ten: null, gvcn: true }]), ...[...nhom].map(([id, x]) => ({ nhan: nhan(x.mon), ten: x.ten, gvcn: !!cn && id === cn.userId }))];
}
