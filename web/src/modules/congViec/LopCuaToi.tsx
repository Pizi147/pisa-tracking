import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useSession, type Assignment } from '../../lib/session.tsx';
import { Skeleton } from '../../ui/ui.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { donViDem, dongTab, laViecChamCheo, nhanTabCv, tabCuaViec, tenLoaiBai, tuanLich, laMtFt } from '@shared/domain/index.ts';
import { fmtDate } from '../../lib/format.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** LG-8: "Test sắp tới" từng lớp GV đang dạy hôm nay (`/my-work`, chỉ vai GV) — cũng là danh sách lớp còn hiệu lực. */
export type TestSapToi = { classId: number; testKeTiep: string | null; testTuanNay: boolean };
/** N71 (`/my-work` `lopKetThuc`): lớp đã kết thúc GV còn phân công — `conXem` = còn trong hạn xem N68. */
export type LopKetThuc = { classId: number; code: string; ketThuc: string; conXem: boolean };

/** Chủ SP 14/11 (lời 17, 20): chip "Việc cần làm" theo LOẠI việc, thứ tự cố định; không có Chấm Speaking (chỉ ở tab của nó); Báo cáo PH nằm trong Vận hành. */
const LOAI_CHIP = [
  ['case-hoc-thuat', t('Học thuật')], ['y-thuc', t('Ý thức & PH')], /* K2-04: tab có thì chip có */ ['ho-so', t('Hồ sơ')], ['van-hanh', t('Vận hành')],
] as const;
/** Lỗi cẩm nang 03/12 (#2606 lệch 13, N63 ⑤): BPXL chỉ có Xếp lịch họp — chip gọi đúng tên việc, không tên hạng mục. */
const nhanChip = (nhan: string, ds: readonly WorkItem[]) => (ds.length && ds.every((x) => x.group === 'meeting_xep_lich') ? t('Xếp lịch họp') : nhan);
const TEN_BAI: Record<string, string> = { mock: 'MT', mt0: 'MT0', progress: 'Progress', final: 'Final', checkpoint: 'Checkpoint' };
const nang = (u: WorkItem['urgency']) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
const xepHan = (a: WorkItem, b: WorkItem) => nang(a.urgency) - nang(b.urgency) || (a.due ?? '9999').localeCompare(b.due ?? '9999');

/** `so` = chỉ số trên nút; `doc` = nghĩa đủ cho tooltip / trình đọc màn hình. */
/** `ds` = mọi việc (lá) của loại đó ở lớp, quá hạn trước — panel mở từ chip đi hết `ds` bằng "Việc tiếp ›" (hồ sơ lớp, GD-6). */
export type ChipViec = { tab: string; nhan: string; so: number; viec: number; doc: string; quaHan: boolean; dau: WorkItem; ds: WorkItem[] };
type Chip = ChipViec;
type Dong = { classId: number; code: string; mon: string[]; chuNhiem: boolean; test: { chu: string; han: WorkItem | null } | null; chip: Chip[];
  /** N71: lớp đã kết thúc (ngày) — dòng mờ "Đã kết thúc", đứng sau lớp đang chạy. */ ketThuc?: string;
  /** N273 24: lớp tôi không còn phân công mà còn việc của tôi (Case cũ…) — dòng mờ, đứng sau lớp đang chạy. */ lopCu?: true;
  /** N550: từng dạy (đã kết thúc, đã bị đổi) → mục "Lớp từng dạy" cuối bảng; lớp mới của HV cũ, Báo cáo PH viết hộ thì không phải. */ tungDay?: true };

/**
 * Dựng dòng "Lớp của tôi" — dữ liệu ĐÃ NẠP (phiên + `/my-work`), không request thêm (`04-thiet-ke.md` 11.2). Một lớp một dòng; lớp có việc lên trên.
 * Chip đếm DÒNG việc của hạng mục có lớp đó (`donViDem`, cùng đơn vị badge).
 */
export function dungLopCuaToi(phanCong: readonly Assignment[], viec: readonly WorkItem[], testSapToi: readonly TestSapToi[] | undefined,
  caDong: (it: WorkItem) => boolean, lopKetThuc: readonly LopKetThuc[] = [], lopTungDay: readonly number[] = []): Dong[] {
  const conHieuLuc = testSapToi ? new Set(testSapToi.map((x) => x.classId)) : null;
  const ketThuc = new Map(lopKetThuc.map((x) => [x.classId, x]));
  const lop = new Map<number, Dong>();
  for (const a of phanCong) {
    const kt = ketThuc.get(a.classId);
    if (conHieuLuc && !conHieuLuc.has(a.classId) && !kt) continue;
    const d = lop.get(a.classId) ?? { classId: a.classId, code: a.classCode ?? kt?.code ?? `#${a.classId}`, mon: [], chuNhiem: false, test: null, chip: [],
      ...(kt && !conHieuLuc?.has(a.classId) ? { ketThuc: kt.ketThuc, tungDay: true as const } : {}) };
    if (a.isCore) d.chuNhiem = true;
    const mon = a.nhanMon ?? a.skill;
    if (mon && !d.mon.includes(mon)) d.mon.push(mon);
    lop.set(a.classId, d);
  }
  const cuaToi = viec.filter((x) => !laViecChamCheo(x));
  const la = cuaToi.flatMap((x) => (x.con?.length ? x.con : [x]));
  /* N273 24: lớp có việc CỦA TÔI mà không còn trong phân công (chuyển lớp / đổi GV — N140 Case cũ ở GV cũ) → thêm dòng mờ. */
  for (const x of la) {
    if (!x.mine || x.classId == null || lop.has(x.classId) || x.giaoBoi || x.giaoToi) continue;   // N287: việc người khác giao ở lớp tôi không dạy — không phải "Lớp cũ"
    const kt = ketThuc.get(x.classId);
    lop.set(x.classId, { classId: x.classId, code: x.classCode ?? kt?.code ?? `#${x.classId}`, mon: [], chuNhiem: false, test: null, chip: [],
      ...(kt ? { ketThuc: kt.ketThuc, tungDay: true as const } : { lopCu: true as const, ...(lopTungDay.includes(x.classId) ? { tungDay: true as const } : {}) }) });
  }
  for (const d of lop.values()) {
    const cuaLop = (x: WorkItem) => x.classId === d.classId;
    d.chip = chipViecLop(viec, d.classId, caDong);
    /* Cột Test: có bài của tôi → bài gần hạn nhất (loại · tuần + chip hạn); không có → Test sắp tới của lớp (LG-8), chữ mờ. */
    const bai = la.filter((x) => cuaLop(x) && x.group === 'score').sort(xepHan)[0];
    const sapToi = testSapToi?.find((x) => x.classId === d.classId)?.testKeTiep ?? null;
    /* A1-07: MỘT tên ngắn cho cột Test — bài của tôi và Test sắp tới đều bỏ chữ "Test" sau Progress / Final. */
    const ngan = (x: string) => x.replace(/^(Progress|Final) Test/, '$1');
    d.test = bai ? { chu: ngan([bai.tenBai ?? (laMtFt(bai) && bai.attemptNo ? `MT${bai.attemptNo}` : (bai.kind === 'checkpoint' ? tenLoaiBai(bai.kind, bai.attemptNo) : TEN_BAI[bai.kind ?? '']) ?? bai.contextLabel), bai.tuanThi ? tuanLich(bai.tuanThi) : null].filter(Boolean).join(' · ')), han: bai }
      : sapToi ? { chu: ngan(sapToi), han: null } : null;
  }
  const hanSom = (d: Dong) => d.chip.map((c) => c.dau).sort(xepHan)[0];
  /* N71 (chủ SP 25/11): lớp đã kết thúc ở lại khi GV còn việc ở đó hoặc còn hạn xem (N68); hết cả hai → rời (vẫn tìm được ở Lưu trữ / ô tìm). Đứng sau lớp đang chạy. */
  const giu = [...lop.values()].filter((d) => !d.ketThuc || d.chip.length > 0 || ketThuc.get(d.classId)?.conXem);
  return giu.sort((a, b) => {
    const bac = (d: Dong) => (d.tungDay ? 2 : d.lopCu ? 1 : 0);
    if (bac(a) !== bac(b)) return bac(a) - bac(b);
    const x = hanSom(a), y = hanSom(b);
    if (!!x !== !!y) return x ? -1 : 1;
    if (x && y) { const k = xepHan(x, y); if (k) return k; }
    if (!!a.test !== !!b.test) return a.test ? -1 : 1;
    return a.code.localeCompare(b.code, 'vi', { numeric: true });
  });
}

/**
 * Chip "Việc cần làm" của MỘT lớp (bốn hạng mục của cây; việc chấm cộng vào Học thuật; không đếm Speaking chung) — dùng chung "Lớp của tôi" (Công việc) và đầu hồ sơ lớp.
 * Mọi chip đếm DÒNG của tab có lớp đó (`dongTab`, cùng đơn vị badge). Dữ liệu đã nạp, không request.
 */
export function chipViecLop(viec: readonly WorkItem[], classId: number, caDong: (it: WorkItem) => boolean = () => false): ChipViec[] {
  const cuaToi = viec.filter((x) => !laViecChamCheo(x));
  const cuaLop = (x: WorkItem) => x.classId === classId;
  const la = cuaToi.flatMap((x) => (x.con?.length ? x.con : [x])).filter(cuaLop);
  return LOAI_CHIP.flatMap(([tab, nhan]) => {
    const laTab = la.filter((x) => tabCuaViec(x) === tab).sort(xepHan);
    if (!laTab.length) return [];
    const so = donViDem(dongTab(cuaToi.filter((x) => tabCuaViec(x) === tab), caDong).filter((x) => cuaLop(x) || !!x.con?.some(cuaLop))).length;   // CV-M1: đơn vị đếm như badge
    return [{ tab, nhan: nhanChip(nhan, laTab), so, viec: so, doc: t('{n} việc', { n: so }), quaHan: laTab.some((x) => x.urgency === 'overdue'), dau: laTab[0], ds: laTab }];
  });
}

/**
 * GD-13a (⑥ R6.3): chip "Việc cần làm" của MỘT em (Học viên & Lớp) — việc (lá) CỦA TÔI gắn em, gom theo tab Công việc; số = số việc. Thứ tự như chip lớp,
 * tab ngoài bốn loại (Chấm Speaking, tab TVV) theo sau với tên tab — không mất việc nào của ô "Việc của tôi" cũ. Dữ liệu đã nạp.
 */
export function chipViecEm(viec: readonly WorkItem[]): ChipViec[] {
  const m = new Map<string, WorkItem[]>();
  for (const x of viec) { const k = tabCuaViec(x); m.set(k, [...(m.get(k) ?? []), x]); }
  const thu = (k: string) => { const i = LOAI_CHIP.findIndex(([tab]) => tab === k); return i < 0 ? LOAI_CHIP.length : i; };
  return [...m].sort(([a], [b]) => thu(a) - thu(b)).map(([tab, ds]) => {
    const laTab = [...ds].sort(xepHan);
    return { tab, nhan: nhanChip(LOAI_CHIP.find(([k]) => k === tab)?.[1] ?? nhanTabCv(tab), laTab), so: laTab.length, viec: laTab.length, doc: t('{n} việc', { n: laTab.length }),
      quaHan: laTab.some((x) => x.urgency === 'overdue'), dau: laTab[0], ds: laTab };
  });
}

/** Nút-chip "{loại} · {số}" (GD-4b, ⑤ C): đỏ khi có việc quá hạn (V22 chỉ màu), "›" khi bấm là đổi trang. `ngu` = lớp cho trình đọc màn. */
/** AUDIT-1611 A1-06 (mockup ① XM-5): nút-chip không có "›" — bấm mở việc đầu, việc đó tự đổi trang nếu cần. */
export function NutChipViec({ c, ngu, onBam }: { c: ChipViec; ngu?: string; onBam: () => void }) {
  return (
    <button type="button" onClick={onBam}
      title={c.doc} aria-label={[`${c.quaHan ? `${t('Quá hạn')}: ` : ''}${c.nhan} · ${c.so}`, ngu, c.doc].filter(Boolean).join(' · ')}
      className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-[13px] font-semibold max-sm:h-11 max-sm:px-3 max-sm:text-sm ${c.quaHan
        ? 'border-late-line bg-late-bg text-late hover:brightness-110' : 'surface-2 text-[color:var(--text)] hover:border-[color:var(--accent)] hover:bg-[color:var(--accent-soft)]'}`}
      style={c.quaHan ? undefined : { borderColor: 'var(--line-strong)' }}>
      {c.nhan} · <span className="tabular-nums">{c.so}</span>
    </button>
  );
}

type DangLoc = { tab: string; lop: number | null };
/** Đợt 39a-2 (khung v75): bấm chip = lọc danh sách theo hạng mục + lớp; bấm lại chip đang chọn = bỏ cả hai. */
export const bamChipLop = (dang: DangLoc | undefined, tab: string, classId: number): [tab: string, classId: number | null] =>
  (dang?.tab === tab && dang.lop === classId ? ['tat-ca', null] : [tab, classId]);

/* N428 (B2, thay bốn cột của mockup v30 a1): ba cột Lớp · Dạy (Test ngay dưới) · Việc cần làm; bề rộng cột và chip ở `.lct` (`index.css`). Khung < 360 px (375): mỗi lớp hai hàng.
 * THẲNG CỘT (chủ SP 08/12): MỘT lưới cho cả bảng — `.lct` trên khung, tiêu đề + mọi dòng là subgrid, nên mép trái mỗi cột thẳng mọi dòng. */
const LUOI_CON = 'col-span-full grid grid-cols-subgrid';
const COT = `${LUOI_CON} items-center px-[var(--ben-dem,16px)]`;
/* Khung < 360 px: lớp viết THẲNG trong chuỗi (Tailwind không sinh lớp ghép động — `${HEP}:flex` cũ không có CSS, 375 ra mỗi ô một dòng). */
/**
 * LỚP CỦA TÔI — khung phải trang Công việc khi chưa chọn việc (GD-1; CV-1 mockup v30 a1 thay NH9 "một số" — chủ SP duyệt v30 01/12).
 * Cột: Lớp (link hồ sơ lớp) · Dạy ("GVCN · L R") · Test (bài gần hạn nhất của tôi, không thì Test kế) · Việc cần làm (chip "{loại} {số}" mỗi loại một chip, đỏ khi quá hạn).
 * Bấm chip = việc đầu (hạn sớm nhất) của loại đó ở lớp đó: mở panel tại chỗ, hoặc sang trang khi việc không làm tại chỗ (`onMo`).
 */
export function LopCuaToi({ dong, onLoc, dangLoc, dangTai, loi }: {
  dong: Dong[]; onLoc: (tab: string, classId: number | null) => void; dangLoc?: DangLoc; dangTai: boolean; loi: React.ReactNode;
}) {
  const { session } = useSession();
  const chuaPhanCong = !dangTai && !loi && !dong.length;
  return (
    <section className="card overflow-clip p-0 [container-type:inline-size]" aria-labelledby="lop-cua-toi" data-hd="cv-lop-cua-toi">
      <h2 id="lop-cua-toi" className="m-0 flex min-h-[46px] items-center gap-2 border-b border-l-[3px] pl-[13px] pr-4 text-[16px] font-bold leading-snug text-[color:var(--text)] bg-[color:var(--surface-2)]"
        style={{ borderBottomColor: 'var(--line)', borderLeftColor: 'var(--accent)' }}>{t('Lớp của tôi')}</h2>
      {loi ? <div className="p-4">{loi}</div>
        : dangTai ? <div className="p-4"><Skeleton rows={4} /></div>
          : chuaPhanCong ? <p className="m-0 px-4 py-6 text-[14px] text-dim">{session?.assignments?.length ? t('Không có lớp nào đang mở.') : t('Chưa được phân công lớp nào')}</p>
            : <div className="lct">
              <div className={`${COT} min-h-[32px] border-b text-xs font-semibold text-faint [@container(max-width:359px)]:hidden`} style={{ borderColor: 'var(--line)' }} aria-hidden>
                <span>{t('Lớp')}</span><span>{t('Dạy')} · {t('Test')}</span><span className="text-right">{t('Việc cần làm')}</span>
              </div>
              <ul className={`${LUOI_CON} m-0 list-none p-0 max-lg:[@container(max-width:359px)]:block`}>
                {dong.map((d, i) => {
                  const dauMuc = !!d.tungDay && !dong[i - 1]?.tungDay;
                  return <Fragment key={d.classId}>
                    {dauMuc && <li className={`col-span-full ${i ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)' }}><h3 className="nhan-cu m-0 !px-[var(--ben-dem,16px)]">{t('Lớp từng dạy')}</h3></li>}
                    <DongLop d={d} dau={i === 0 || dauMuc} onLoc={onLoc} dangLoc={dangLoc} />
                  </Fragment>;
                })}
              </ul>
            </div>}
    </section>
  );
}

function DongLop({ d, dau, onLoc, dangLoc }: { d: Dong; dau: boolean; onLoc: (tab: string, classId: number | null) => void; dangLoc?: DangLoc }) {
  const nhat = !d.chip.length && !d.test;
  const day = [d.chuNhiem ? t('GVCN') : null, d.mon.map((m) => dich(m)).join(d.mon.some((m) => /\p{Ll}/u.test(m)) ? ' · ' : ' ')].filter(Boolean) as string[];
  return (
    <li className={`${COT} min-h-[44px] py-2 text-[13px] ${dau ? '' : 'border-t'} max-lg:[@container(max-width:359px)]:flex max-lg:[@container(max-width:359px)]:flex-wrap max-lg:[@container(max-width:359px)]:gap-x-2 max-lg:[@container(max-width:359px)]:gap-y-1 max-lg:[@container(max-width:359px)]:px-4`} style={{ borderColor: 'var(--line)' }}>
      <span className={`flex min-w-0 flex-col max-lg:[@container(max-width:359px)]:flex-row max-lg:[@container(max-width:359px)]:items-baseline max-lg:[@container(max-width:359px)]:gap-2`}>
        <Link to={`/hoc-vien/lop/${d.classId}`} className={`whitespace-nowrap font-semibold tabular-nums leading-snug di-trang no-underline hover:!text-[color:var(--accent)] ${nhat || d.ketThuc || d.lopCu ? '!text-[color:var(--text-dim)]' : '!text-[color:var(--text)]'}`}>{d.code}</Link>
        {/* N71: nhãn mờ dưới mã lớp. */}
        {d.ketThuc && <span className="whitespace-nowrap text-xs text-faint" title={t('Kết thúc {ngay}', { ngay: fmtDate(d.ketThuc) })}>{t('Đã kết thúc')}</span>}
      </span>
      {/* PTA 08/12: không cắt vai dạy — chật thì xuống dòng giữa các phần ("GVCN ·" / "Tổng hợp"), mỗi phần nguyên một khối. */}
      <span className={`min-w-0 text-[color:var(--text)] ${nhat || d.tungDay ? '!text-dim' : ''}`}>{day.map((p, i) => <Fragment key={p}>{i > 0 && ' '}<span className={p.length > 16 ? '' : 'whitespace-nowrap'}>{p}{i < day.length - 1 && ' ·'}</span></Fragment>)}</span>
      <span className={`min-w-0 ${d.test?.han && !d.tungDay ? 'text-[color:var(--text)]' : 'text-dim'} max-lg:[@container(max-width:359px)]:order-1 max-lg:[@container(max-width:359px)]:basis-full max-lg:[@container(max-width:359px)]:empty:hidden`}>{d.test?.chu.replace(/(W\d) /g, '$1\u00a0')}</span>
      {/* 375: chip thành hàng ngang dưới Test (máy tính, cột 320: chip vẫn dọc bên phải, `.lct` ở index.css), mép trái thẳng mã lớp (trước: chip xếp dọc bên phải, hàng cao 160 px). */}
      <span className={`lct-chip max-lg:[@container(max-width:359px)]:order-2 max-lg:[@container(max-width:359px)]:flex max-lg:[@container(max-width:359px)]:basis-full max-lg:[@container(max-width:359px)]:flex-wrap max-lg:[@container(max-width:359px)]:items-start max-lg:[@container(max-width:359px)]:gap-2 max-lg:[@container(max-width:359px)]:pt-1 max-lg:[@container(max-width:359px)]:empty:hidden`}>
        {d.chip.map((c) => <NutChipLop key={c.tab} c={c} ngu={d.code} dang={dangLoc?.tab === c.tab && dangLoc.lop === d.classId} onBam={() => onLoc(...bamChipLop(dangLoc, c.tab, d.classId))} />)}
      </span>
    </li>
  );
}

/** Chip "Nhập điểm 11" (mockup v30 `.viec-c .chip`): viền nhạt, số đậm; quá hạn → đỏ (chỉ màu + tên đọc màn "Quá hạn"). */
function NutChipLop({ c, ngu, dang, onBam }: { c: ChipViec; ngu: string; dang: boolean; onBam: () => void }) {
  return (
    <button type="button" onClick={onBam} aria-pressed={dang} title={c.doc} aria-label={[`${c.quaHan ? `${t('Quá hạn')}: ` : ''}${c.nhan} · ${c.so}`, ngu, c.doc].join(' · ')}
      className={`inline-flex h-6 items-center justify-between gap-1.5 whitespace-nowrap rounded border px-2 text-[12px] font-semibold max-sm:h-11 max-sm:px-3 ${c.quaHan
        ? 'border-late-line bg-late-bg text-late hover:brightness-110' : 'bg-transparent text-dim hover:border-[color:var(--accent)] hover:bg-[color:var(--accent-soft)]'} aria-pressed:border-[color:var(--accent)] aria-pressed:shadow-[inset_0_0_0_1px_var(--accent)]`}
      style={c.quaHan || dang ? undefined : { borderColor: 'var(--line-strong)' }}>
      {c.nhan}<b className={`tabular-nums ${c.quaHan ? '' : 'text-[color:var(--text)]'}`}>{c.so}</b>
    </button>
  );
}
