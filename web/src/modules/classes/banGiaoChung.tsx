import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { BadgeMo, Nhan, type ToneNhan } from '../../ui/Nhan.tsx';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import type { useToast } from '../../ui/Toast.tsx';
import { ngayNgan, tuanLich, viecDoNgoaiLe, type TuDien } from '@shared/domain/index.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { XungDotCase } from '../cases/TaiCho.tsx';
import { taoHangLuu, type HangLuu, type TrangThaiO } from '../../lib/luuChac.ts';

/** PTA rà #2449 (ghi chú v30 mục 7): HV còn thiếu lên đầu — xếp MỘT lần khi mở, không nhảy hàng khi vừa lưu / xác nhận. */
export function useXepThieuDau<T>(ds: T[], id: (x: T) => number, hang: (x: T) => number): T[] {
  const thuTu = useRef<Map<number, number> | null>(null);
  if (!thuTu.current) thuTu.current = new Map([...ds].sort((a, b) => hang(a) - hang(b)).map((x, i) => [id(x), i]));
  const m = thuTu.current;
  return [...ds].sort((a, b) => (m.get(id(a)) ?? ds.length) - (m.get(id(b)) ?? ds.length));
}

/**
 * KHUNG BÀN GIAO DÙNG CHUNG (PR-B, đặc tả phân công GV mục 2.8): bàn giao chuyển lớp (`BanGiaoPanel`, mẫu F) và bàn giao khi đổi GV
 * (`BanGiaoGvPanel`) cùng ba thành phần: hàng HV gập mở, phần tự điền chỉ đọc, ô góp ý lưu khi rời ô (không mất chữ).
 */

/** `khac`: chờ NGƯỜI KHÁC xác nhận (phiếu Chuyển lớp: người xem không xác nhận được, hoặc phần của GVCN cũ). */
export type NhomBg = 'thieu' | 'cho' | 'khac' | 'xong';
const BAC: Record<NhomBg, number> = { thieu: 0, cho: 1, khac: 2, xong: 3 };
/** Khung cuộn chứa `el`. */
const khungCuon = (el: Element | null): HTMLElement | null => {
  for (let x = el?.parentElement ?? null; x; x = x.parentElement) if (x.scrollHeight > x.clientHeight && /auto|scroll/.test(getComputedStyle(x).overflowY)) return x;
  return null;
};
/**
 * Đợt 77c (mẫu `thiet-ke/v80/ban-giao.html`): xếp HV theo ba nhóm Thiếu nhận xét · Chờ xác nhận · Đã xác nhận. HV chỉ sang nhóm khác khi con trỏ đã rời ô chữ
 * của HV đó: không nhảy lúc đang gõ, không nhảy giữa cú bấm. HV đang mở đổi nhóm thì vẫn đứng nguyên chỗ trên màn.
 */
export function useNhomBg<T>(ds: readonly T[], id: (x: T) => number, nhom: (x: T) => NhomBg, mo: number | null) {
  const hien = useRef(new Map<number, NhomBg>()).current;
  const giu = useRef({ go: null as number | null, chuot: false, treo: false, neo: null as number | null }).current;
  const [, ve] = useState(0);
  giu.treo = false;
  const doi = ds.filter((x) => {
    const moi = nhom(x), cu = hien.get(id(x));
    if (cu === moi) return false;
    if (cu && moi !== 'xong' && cu !== 'xong' && (giu.chuot || giu.go === id(x))) { giu.treo = true; return false; }
    return true;
  });
  const dau = mo === null ? null : () => document.querySelector(`#${idHvBg(mo)}`);
  if (hien.size && doi.length && dau) giu.neo = dau()?.getBoundingClientRect().top ?? null;
  for (const x of doi) hien.set(id(x), nhom(x));
  useLayoutEffect(() => {
    const cu = giu.neo, el = cu === null ? null : dau?.();
    giu.neo = null;
    const khung = el && khungCuon(el);
    if (khung) khung.scrollTop += el.getBoundingClientRect().top - cu!;
  });
  useEffect(() => {
    const xuong = () => { giu.chuot = true; };
    const len = () => { setTimeout(() => { giu.chuot = false; if (giu.treo) ve((n) => n + 1); }); };   // sau cú bấm
    document.addEventListener('pointerdown', xuong, true);
    document.addEventListener('pointerup', len, true);
    document.addEventListener('pointercancel', len, true);
    return () => { document.removeEventListener('pointerdown', xuong, true); document.removeEventListener('pointerup', len, true); document.removeEventListener('pointercancel', len, true); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const nhomCua = (x: T) => hien.get(id(x))!;
  return {
    nhomCua, xep: [...ds].sort((x, y) => BAC[nhomCua(x)] - BAC[nhomCua(y)]),
    /** Con trỏ vào / rời ô chữ của một HV. */
    onGo: (k: number, dangGo: boolean) => { giu.go = dangGo ? k : null; if (giu.treo && !giu.chuot) ve((n) => n + 1); },
  };
}

/** Đầu một nhóm HV. `onGap`: nhóm "Đã xác nhận" gập mở được. */
export function DauNhomBg({ nhom, chu, n, mo = true, onGap }: { nhom: NhomBg; chu: string; n: number; mo?: boolean; onGap?: () => void }) {
  const ruot = <><span>{chu}</span><b>{n}</b></>;
  return <h3 className="bn-dau" data-nhom={nhom}>{onGap ? <button type="button" aria-expanded={mo} onClick={onGap}><MuiChev noi mo={mo} />{ruot}</button> : ruot}</h3>;
}

const TICK = <svg aria-hidden viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.4" /></svg>;
/** Đủ phần bắt buộc: ✓ xanh (K6: dấu nhìn trước, chữ sau). */
export const DuBg = ({ chu }: { chu?: string }) => <span className="du">{TICK}{chu ?? t('Đủ nhận xét')}</span>;
/** Ô của HV lưu lỗi (mất mạng…): chữ còn trong ô, chưa vào máy chủ. */
export const LoiBg = () => <span className="text-late">{t('Không lưu được')}</span>;
/** Các mục nối bằng "·", bỏ mục trống. */
export const NoiBg = ({ ds }: { ds: readonly ReactNode[] }) => <>{ds.filter(Boolean).map((x, i) => <span key={i} className="muc">{x}</span>)}</>;

/** Kết quả lần lưu, ngay tại ô (và ở hàng của HV vừa ghi khi đã sang HV kế). */
export const LuuBg = ({ onLui }: { onLui?: (() => void) | null }) => (
  <span className="nx-luu" role="status"><span className="text-ok">{t('✓ Đã lưu')}</span>{onLui && <button type="button" className="link-nho" onClick={onLui}>{t('Hoàn tác')}</button>}</span>
);

/** Một HV một hàng, bấm tên thì mở phiếu ngay dưới. `mot` = phiếu một HV: luôn mở, không nút. */
export function HangHvBanGiao({ id, ten, ngaySinh, tt, dau, nhom, vua, mo, mot, onMo, chon, onGo, children }: {
  id: number; ten: string; ngaySinh?: string | null; tt?: ReactNode; /** Đợt 89: dấu từng môn thẳng cột ({@link DauO}), thay `tt`; `vua` đứng chỗ ngày sinh. */ dau?: ReactNode; nhom: NhomBg; /** Vừa lưu ở HV này, đã sang HV khác. */ vua?: ReactNode; mo: boolean; mot: boolean; onMo: () => void; /** N577: ô chọn HV ({@link OChonBg}). */ chon?: ReactNode;
  onGo?: (id: number, dangGo: boolean) => void; children: ReactNode;
}) {
  const tenEl = <><b className="ten-hv">{ten}</b>{ngaySinh && !(dau && !mo && vua) && <span className="ns" title={t('Ngày sinh')}>{ngayNgan(ngaySinh)}</span>}</>;
  const laO = (x: EventTarget | null) => (x as HTMLElement | null)?.tagName === 'TEXTAREA';
  return (
    <section className={`bg-hv${dau ? ' co-dau' : ''}`} data-nhom={nhom} aria-label={ten} onFocus={(e) => { if (laO(e.target)) onGo?.(id, true); }}
      onBlur={(e) => { if (laO(e.target) && !(laO(e.relatedTarget) && e.currentTarget.contains(e.relatedTarget as Node))) onGo?.(id, false); }}>
      <div className="bg-hv-dau">
        {chon}
        {mot ? <span id={idHvBg(id)} tabIndex={-1} className="bg-hv-ten">{tenEl}</span>
          : <button type="button" id={idHvBg(id)} className="bg-hv-ten" aria-expanded={mo} onClick={onMo}><MuiChev noi mo={mo} />{tenEl}</button>}
        {dau ? <>{!mo && vua}<span className="ds-d">{dau}</span></> : <span className="bg-hv-tt">{!mo && vua}{tt}</span>}
      </div>
      {mo && <div className="bg-hv-than">{children}</div>}
    </section>
  );
}

/**
 * Đợt 89 (mẫu `thiet-ke/v81/ban-giao.html`): một ô dấu của HV. `co` ✓ đã viết · `toi` vòng vàng, người xem chưa viết · `cho` vòng xám, người khác chưa viết · `cung` "–" cùng GV ở lớp mới ·
 * `loi` chưa lưu được · `trong` HV không có môn này. Bấm thì mở đúng ô đó; không nằm trong chuỗi Tab (ô chữ Tab thẳng sang nhau), vẫn có tên đọc được.
 */
export type KieuDau = 'co' | 'toi' | 'cho' | 'cung' | 'loi' | 'trong';
export const DauO = ({ k, ten, mon, noi, onDen }: { k: KieuDau; ten: string; mon: string; noi: string; onDen: () => void }) => (k === 'trong' ? <span className="d" />
  : <button type="button" tabIndex={-1} className="d" data-k={k} title={`${mon} · ${noi}`} aria-label={t('{mon} của {ten}: {noi}', { mon, ten, noi })} onClick={onDen}>{k === 'co' ? TICK : k === 'cung' ? '–' : k === 'loi' ? '!' : <i />}</button>);
/** HV đã xác nhận: ✓ tròn ở chỗ ô chọn. */
export const DaXnBg = ({ chu }: { chu: string }) => <span className="bg-hv-chon da" role="img" aria-label={chu} title={chu}><i>{TICK}</i></span>;

/** Một phần của phiếu HV: tiêu đề + các trường. */
export const KhoiBg = ({ ten, phu, an, children }: { ten: string; phu?: ReactNode; /** Tên chỉ cho trình đọc màn hình. */ an?: boolean; children: ReactNode }) => (
  <section className="bg-kh" aria-label={ten}>{!an && <h4>{ten}{phu && <span>{phu}</span>}</h4>}<dl>{children}</dl></section>
);
/** Một trường: nhãn nhạt · nội dung đậm · (ai viết, ngày). */
export const TruongBg = ({ nhan, ai, bo, o, children }: { nhan: string; ai?: ReactNode; /** Ô mà dấu ở hàng HV mở tới ({@link denOBg}). */ o?: string; /** Môn đã bỏ khỏi bàn giao. */ bo?: boolean; children: ReactNode }) => (
  <div className={`bg-tr${ai ? ' co-ai' : ''}${bo ? ' bo' : ''}`} data-o={o}><dt>{nhan}</dt><dd>{children}</dd>{ai && <dd className="bg-ai">{ai}</dd>}</div>
);
const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Kết quả khoá: hệ thống tự điền, chỉ đọc. Lượt test đứng ở nhãn ("Final Test | Chờ điểm"); Việc dở và Case chỉ hiện khi có (`luonCase`: phiếu Đổi GV luôn nói). */
export function KetQuaBg({ tuDien, daChup, ten, an, luonCase }: { tuDien: TuDien | null; daChup: boolean; ten: string; an?: boolean; luonCase?: boolean }) {
  if (!tuDien) return null;
  const kq = dich(tuDien.ketQua), tach = /^((?:Final|Progress) Test|MT\d+)(?: · |: )(.+)$/.exec(kq);
  const yt = tuDien.yThuc.replace(/^Chưa có xử lý · /, ''), dang = viecDoNgoaiLe(tuDien.viecConDo);
  return (
    <KhoiBg ten={ten} an={an} phu={daChup && t('chụp lúc xác nhận')}>
      <TruongBg nhan={tach ? tach[1] : t('Kết quả')}>{hoaDau(tach ? tach[2] : kq)}</TruongBg>
      {(luonCase || tuDien.caseMo.length > 0) && <TruongBg nhan={t('Case đang mở')}>
        {tuDien.caseMo.length ? <ul>{tuDien.caseMo.map((c) => <li key={c.id}>{dich(c.ten)}{c.nguoiNhan && <span>{t('người nhận gợi ý: {ten}', { ten: c.nguoiNhan })}</span>}</li>)}</ul> : t('Không có')}
      </TruongBg>}
      <TruongBg nhan={t('Ý thức')}>{hoaDau(dich(yt))}</TruongBg>
      {dang && <TruongBg nhan={t('Việc dở')}>{hoaDau(dich(dang))}</TruongBg>}
    </KhoiBg>
  );
}
/** N577: ô chọn đầu hàng (kiểu ô chọn của việc nhiều HV). HV chưa xác nhận được thì để trống chỗ, tên vẫn thẳng cột. */
export const OChonBg = ({ ten, co, chon, khoa, onDoi }: { ten: string; co: boolean; chon: boolean; khoa: boolean; onDoi: () => void }) => (co
  ? <label className="bg-hv-chon"><input type="checkbox" className="lo-chon" checked={chon} disabled={khoa} onChange={onDoi} aria-label={t('Chọn {ten}', { ten })} /></label>
  : <span className="bg-hv-chon" aria-hidden="true" />);
/** N577: câu báo sau khi xác nhận cả nhóm (đã xác nhận mấy HV, còn mấy HV thiếu) + một Hoàn tác cho cả lần bấm. */
export function baoXacNhanNhom(toast: ReturnType<typeof useToast>, r: { xacNhan: readonly number[]; daXong: number }, thieu: string | null, lui: () => Promise<{ traLai: number; giu: number }>) {
  const duoi = [thieu, r.daXong ? t('{n} HV đã được xác nhận trước đó', { n: r.daXong }) : null].filter(Boolean).map((x) => ` · ${x}`).join('');
  if (!r.xacNhan.length) { toast.push('info', `${t('Chưa xác nhận HV nào')}${duoi}`); return; }
  toast.hoanTac(`${t('Đã xác nhận {n} HV', { n: r.xacNhan.length })}${duoi}`, async () => {
    try {
      const { traLai, giu } = await lui();
      toast.push(giu ? 'info' : 'ok', giu ? t('Đã hoàn tác {a} HV · {b} HV vừa có thay đổi nên giữ nguyên', { a: traLai, b: giu }) : t('Đã hoàn tác'));
    } catch (e: any) { toast.push('error', e.message); }
  });
}
/** N577: HV người dùng đã bấm đổi ô chọn so với lúc mở phiếu (mặc định: tick sẵn). */
export function useDoiChon() {
  const [doi, dat] = useState<ReadonlySet<number>>(new Set());
  return { doi, bam: (id: number) => dat((x) => { const m = new Set(x); if (!m.delete(id)) m.add(id); return m; }) };
}
const idHvBg = (id: number) => `bg-hv-${id}`;
/** Sang HV khác bằng nút (Xác nhận, "Còn n HV…"): tên HV vừa mở nằm đầu khung, con trỏ vào ô còn trống đầu tiên. Nơi gọi chạy sau khi hàng cũ đã gập. */
export const denHvBg = (id: number) => requestAnimationFrame(() => {
  const dau = document.getElementById(idHvBg(id)), hang = dau?.closest('.bg-hv'), dangGo = document.activeElement;
  if (dangGo?.tagName === 'TEXTAREA' && hang?.contains(dangGo)) return;   // đã tự sang gõ ở HV này trong lúc danh sách tải lại
  /* Ô Nhận xét trước, rồi ô môn còn trống. */
  const trong = [...(hang?.querySelectorAll('textarea') ?? [])].filter((x) => !x.readOnly && !x.disabled && !x.value.trim()), o = trong.find((x) => x.dataset.nx !== undefined) ?? trong[0];
  (o ?? dau)?.focus({ preventScroll: true });
  const truoc = hang?.previousElementSibling;   // thấy cả HV vừa ghi ("✓ Đã lưu"); đầu khối lớp mới thì ghim sẵn, cuộn thẳng tới HV
  (truoc && !truoc.closest('.bn-lop > .bn-dau') ? truoc : hang)?.scrollIntoView({ block: 'start' });
  o?.scrollIntoView({ block: 'nearest' });
});
/** Bấm một dấu ở hàng HV: tới đúng ô đó (`o` = mã môn, hoặc 'nx'); chỉ đọc thì cuộn tới chữ. */
export const denOBg = (id: number, o: string) => requestAnimationFrame(() => {
  const dau = document.getElementById(idHvBg(id)), cho = dau?.closest('.bg-hv')?.querySelector(`[data-o~="${o}"]`);
  (cho?.querySelector('textarea') ?? dau)?.focus({ preventScroll: true });
  cho?.scrollIntoView({ block: 'nearest' });
});

/** Nút chính ở chân phiếu: Tab ở ô Nhận xét của HV cuối thì tới đây. */
export const ID_NUT_BG = 'bg-nut-chinh';
/** Hoàn tác xong thì nút vừa bấm biến mất: con trỏ về tên HV. */
export const toiHvBg = (id: number) => requestAnimationFrame(() => document.getElementById(idHvBg(id))?.focus({ preventScroll: true }));
export const toiNutBg = () => requestAnimationFrame(() => document.getElementById(ID_NUT_BG)?.focus());
/** Tab ở ô Nhận xét: sang ô của HV thiếu kế. Shift + Tab như thường. */
export const phimTabBg = (sang: () => void) => (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); sang(); } };
/** HV thiếu kế sau `nay` theo thứ tự đang hiện, hết thì vòng về đầu. */
export const hvThieuKe = <T,>(xep: readonly T[], nay: T, thieu: (x: T) => boolean): T | undefined => { const i = xep.indexOf(nay); return [...xep.slice(i + 1), ...xep.slice(0, Math.max(i, 0))].find(thieu); };

/** 43b: bàn giao quá hạn mà Case của HV đã sang GV mới (`tu` = ngày chuyển của HV). */
export function DongQuaHan({ ds, homNay }: { ds: readonly { tuDien: TuDien | null; tu: string }[]; homNay: string }) {
  const sang = ds.flatMap((e) => (e.tuDien?.caseMo ?? []).flatMap((c) => (c.sang && c.sang.tu >= e.tu ? [c.sang] : [])));
  if (!sang.length) return null;
  return <p className="cs-dong canh"><b className="text-late">{t('Quá hạn')}</b>
    <span>{t('Case đã sang {ten} từ {tuan}', { ten: [...new Set(sang.map((x) => x.ten))].join(', '), tuan: tuanLich(sang.map((x) => x.tu).sort()[0], homNay) })}</span></p>;
}

const TONE: Record<'du' | 'thieu' | 'chua' | 'muted', ToneNhan> = { du: 'ok', thieu: 'muted', chua: 'muted', muted: 'muted' };

/**
 * Danh sách em bên trái (mockup v30 `.ds-hv`, việc Bổ sung hồ sơ): hộp có đầu "HV · n"; mỗi em một dòng tên + chip `trangThai`. ↑ / ↓ đi từng em, focus theo em đang chọn.
 */
export function DsEmBanGiao<T extends { id: number; ten: string }>({ ds, chon, onChon, trangThai, nhanPhai, nhan, dau }: {
  ds: T[]; chon: number; onChon: (id: number) => void;
  trangThai?: (e: T) => { khoa: 'du' | 'thieu' | 'chua' | 'muted'; nhan: string } | null;
  /** d26: chữ mờ căn phải cùng dòng tên (trường còn thiếu) — ẩn khi đã ✓. */
  nhanPhai?: (e: T) => string | null;
  nhan: string;
  /** GD-20b (mockup ⑫ B3): nút / dải ngay trên danh sách ("Chèn cho n em", "✓ Đã chèn n em · Hoàn tác"). */
  dau?: ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const phim = (ev: KeyboardEvent<HTMLUListElement>) => {
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    ev.preventDefault();
    const i = ds.findIndex((x) => x.id === chon);
    const j = Math.max(0, Math.min(ds.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)));
    onChon(ds[j].id);
    ref.current?.querySelectorAll<HTMLElement>('[role="option"]')[j]?.focus();
  };
  return (
    <div className="min-w-0">
      {dau && <div className="mb-2 grid gap-2">{dau}</div>}
      <ul ref={ref} role="listbox" aria-label={nhan} onKeyDown={phim} className="bg-ds m-0 list-none p-0">
        <li role="presentation" className="bg-ds-dau gap-2">{t('HV')} <BadgeMo so={ds.length} /></li>
        {ds.map((e) => {
          const tt = trangThai?.(e) ?? null;
          return (
            <li key={e.id} role="option" aria-selected={e.id === chon} tabIndex={e.id === chon ? 0 : -1}
              onClick={() => onChon(e.id)} onFocus={() => onChon(e.id)}
              className={`bg-ds-hv${e.id === chon ? ' dang' : ''}`}>
              <span className="flex items-center justify-between gap-2">
                <span className="ten-hv min-w-0">{e.ten}</span>
                {nhanPhai?.(e) && <span className="shrink-0 text-right text-[12px] font-semibold text-faint">{nhanPhai(e)}</span>}
                {tt && <Nhan tone={TONE[tt.khoa]}>{tt.nhan}</Nhan>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Chữ vừa lưu ở phiếu đang mở (phiếu không tải lại sau mỗi ô, DOC-THUA). `nay(ô, bản đang có của phiếu)` trả chữ vừa lưu khi bản đó còn cũ hơn lần lưu; phiếu tải lại có chữ
 * NGƯỜI KHÁC vừa sửa thì trả `undefined`: bản của phiếu thắng. `luc` = lúc ghi của bản đó, nếu có.
 * ponytail: so theo chữ, nên người khác gõ lại đúng một câu cũ của mình ở ô không có `luc` thì chưa thấy tới khi mở lại; muốn đúng cả ca đó phải có số bản ở máy chủ.
 */
export function taoDaLuu() {
  const kho = new Map<string, { goc: string; luc: string | null | undefined; cua: Set<string>; moi: string }>();
  return {
    dat(o: string, moi: string, goc: string, luc?: string | null) {
      const x = kho.get(o);
      if (x) { x.cua.add(x.moi); x.moi = moi; } else kho.set(o, { goc, luc, cua: new Set(), moi });
    },
    nay(o: string, chu: string, luc?: string | null): string | undefined {
      const x = kho.get(o);
      if (!x || (chu === x.goc && luc === x.luc) || (chu !== x.moi && x.cua.has(chu))) return x?.moi;
      kho.delete(o);
      return undefined;
    },
  };
}
export const useDaLuu = () => useState(taoDaLuu)[0];

/** F01 (audit 03/11): hàng lưu của MỘT phiếu (`taoHangLuu`) — nơi dùng vẽ lại khi có ô lưu lỗi / hết lỗi. */
export function useHangLuu(): HangLuu {
  const [, ve] = useState(0);
  return useState(() => taoHangLuu(() => ve((x) => x + 1)))[0];
}

const LOI_LUU = () => t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.');

/**
 * MỘT Ô GÓP Ý — lưu khi rời ô: "Đang lưu…" → "✓ Đã lưu · Hoàn tác" (`onLui`: nơi gọi nhớ chữ cũ); lỗi giữ nguyên chữ + câu lỗi, rời ô lần sau thử lại.
 * F01: lưu xếp lượt theo ô (`taoOLuu`) — gõ tiếp khi đang lưu thì phản hồi bản cũ KHÔNG báo "Đã lưu" cho chữ mới; rời ô lần nữa lưu tiếp bản mới.
 * `hang` + `khoa`: ô thuộc phiếu nhiều ô (xem `useHangLuu`). `docThoi`: chỉ đọc. `onTab`: Tab sang HV kế (ô cuối của HV). `nut`: nút dưới ô. Ô 44 px chữ 16 ở 375 do `.field` chung (index.css OV-14b).
 */
export function OGopY({ id, nhan, batBuoc, giaTri, docThoi, aiGhi, placeholder, rows = 5, hang, khoa = '', onLuu, onGo, onLui, onTab, nut, onLayMoi }: {
  id?: string; nhan: string; batBuoc: boolean; giaTri: string; docThoi?: boolean; aiGhi?: string | null; placeholder?: string; rows?: number;
  hang?: HangLuu; khoa?: string;
  /** `vuaLuu`: chữ đã lưu mà ô đang dựa vào (`taoNen`). */ onLuu: (chu: string, vuaLuu: string) => Promise<void>; /** Mỗi lần gõ. */ onGo?: (chu: string) => void; onLui?: (() => void) | null; onTab?: () => void; nut?: ReactNode; /** Bấm "Lấy bản mới": nơi gọi tải lại phiếu. */ onLayMoi?: () => void;
}) {
  const rieng = useHangLuu();
  const h = hang ?? rieng;
  const conLai = h.chuaLuu.get(khoa);   // ô này lưu lỗi lúc đã gỡ (đổi em) → mở lại với chữ chưa lưu
  const [chu, setChu] = useState(conLai ?? giaTri);
  const [tt, setTt] = useState<TrangThaiO>(conLai !== undefined ? 'loi' : 'idle');
  const [loi, setLoi] = useState<string | null>(conLai !== undefined ? LOI_LUU() : null);
  const goiLuu = useRef(onLuu);
  goiLuu.current = onLuu;
  const gocRef = useRef(giaTri);
  gocRef.current = giaTri;
  const [o] = useState(() => {
    let san = false;
    const x = h.o(khoa, giaTri, (v) => h.nen.gui(khoa, gocRef.current, v ?? '', (vuaLuu) => goiLuu.current(v ?? '', vuaLuu)).then(() => null, (e: any) => e?.message ?? ''), (moi, lyDo) => {
      if (!san) return;
      setTt(moi);
      setLoi(moi === 'loi' ? lyDo || LOI_LUU() : null);
    });
    if (conLai !== undefined) x.go(conLai);
    san = true;
    return x;
  });
  /* Bản máy chủ đổi (vừa lưu / tải lại / người khác sửa) → nhận khi chưa gõ dở; đang gõ dở hoặc lưu lỗi thì giữ chữ. Đổi em: nơi gọi đặt `key`. */
  useEffect(() => { const moi = o.nhanGoc(giaTri); if (moi !== null) { setChu(moi); h.nen.nhan(khoa); } }, [giaTri]); // eslint-disable-line react-hooks/exhaustive-deps
  const chuaLuu = o.chuaLuu();
  useBaoDangSua(chuaLuu);
  const go = (v: string) => { h.nen.go(khoa, giaTri); setChu(v); o.go(v); onGo?.(v); };
  const luu = () => {
    /* Ô bắt buộc không lưu trống: trả câu đã lưu, nói lý do ngay dưới ô (như ô môn của phiếu Chuyển lớp). */
    const cu = o.dangGui() ?? giaTri;
    if (batBuoc && !chu.trim() && (cu.trim() || o.chuaLuu())) { if (cu.trim()) go(cu); setTt('loi'); setLoi(cu.trim() ? t('Cần một câu — đã giữ câu đã lưu.') : t('Viết góp ý cho HV này.')); return; }
    void o.luu();
  };
  const khac = h.nen.khac(khoa), loiHien = tt === 'loi' && !khac ? loi : null;
  /* Người khác vừa lưu ô này: chữ đang gõ giữ nguyên, bản kia hiện dưới ô, người gõ tự chọn (như mô tả Case). */
  const layMoi = () => { const x = khac!.moTa ?? ''; h.nen.nhan(khoa); h.nen.go(khoa, x); o.nhanGoc(x); setChu(x); o.go(x); onGo?.(x); onLayMoi?.(); };
  const nhanEl = (
    <span className="bg-lb"><span>{nhan}</span>{batBuoc && !docThoi && <><span aria-hidden="true" className="text-bad">*</span><span className="sr-only">{t('(bắt buộc)')}</span></>}{aiGhi && <span className="dem">{aiGhi}</span>}</span>
  );
  if (docThoi) return <div className="bg-o">{nhanEl}<p className="nd">{giaTri || <span className="chua">{t('Chưa viết')}</span>}</p></div>;
  return (
    <div className="bg-o">
      <label className="block min-w-0">
        {nhanEl}
        <textarea id={id} data-nx className="field w-full" rows={rows} value={chu} placeholder={placeholder}
          aria-invalid={!!loiHien || !!khac} aria-required={batBuoc}
          onChange={(e) => go(e.target.value)} onBlur={luu} onKeyDown={onTab && phimTabBg(() => { luu(); onTab(); })} />
      </label>
      {khac && <XungDotCase ban={khac} onDe={() => { h.nen.de(khoa); void o.luu(); }} onLay={layMoi} />}
      {(nut || loiHien || tt === 'dang' || (onLui && !chuaLuu)) && <div className="bg-hang-nut">{nut}
        {loiHien ? <span role="alert" className="nx-luu text-late">{loiHien}</span> : tt === 'dang' ? <span role="status" className="nx-luu text-dim">{t('Đang lưu…')}</span> : onLui && !chuaLuu && <LuuBg onLui={onLui} />}</div>}
    </div>
  );
}
