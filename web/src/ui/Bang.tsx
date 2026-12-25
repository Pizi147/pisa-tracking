import { Fragment, createContext, useContext, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type TdHTMLAttributes } from 'react';
import { chiaThe, nhomTieuDe, rongCot, vienNhom, type DinhNghiaCot } from '@shared/domain/index.ts';
import { Empty } from './ui.tsx';
import { useDienThoai } from './TheDong.tsx';
import { MuiChev } from './HangNhom.tsx';
import { t } from '@shared/i18n/index.ts';

export type { DinhNghiaCot as CotBang } from '@shared/domain/index.ts';

/** N123 (chủ SP 02/12): xếp theo cột — CHỈ Bảng vận hành + Phân tích GV (ngoại lệ của luật "tiêu đề chỉ nhận chữ"). `cot` = key đang xếp. */
export type XepBang = { cot: string; chieu: 'tang' | 'giam'; duoc: readonly string[]; onXep: (key: string) => void };

/** Nút xếp trong tiêu đề cột (mockup v32 `.nut-xep`): chữ tiêu đề như cũ, rê gạch chân; đang xếp → chữ đậm + ▲ / ▼. Dùng cả hàng nút xếp 375. */
export function NutXep({ nhan, phu, dang, chieu, onClick, className = '' }: { nhan: ReactNode; phu?: ReactNode; dang: boolean; chieu: 'tang' | 'giam'; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick}
      aria-label={`${t('Xếp theo cột {cot}', { cot: typeof nhan === 'string' ? nhan : '' })}${dang ? (chieu === 'tang' ? `, ${t('đang tăng dần')}` : `, ${t('đang giảm dần')}`) : ''}`.trim()}
      className={`nut-xep inline-grid cursor-pointer gap-0 rounded border-0 bg-transparent px-1 py-0.5 text-[length:inherit] leading-[1.3] [font-weight:inherit] hover:text-[color:var(--text)] hover:underline hover:underline-offset-[3px] ${dang ? 'text-[color:var(--text)]' : 'text-inherit'} ${className}`}>
      <span className="whitespace-nowrap">{nhan}{dang && <span aria-hidden className="ml-1 text-xs text-[color:var(--accent)]">{chieu === 'tang' ? '▲' : '▼'}</span>}</span>
      {phu && <small className="block text-xs font-normal text-[color:var(--text-faint)]">{phu}</small>}
    </button>
  );
}

/** Ranh giới nhóm cột (`vienNhom`) cho hàng tự vẽ (`hangRieng` → `OBang`) — vạch nhóm chạy suốt bảng như hàng do `Bang` vẽ. */
const VienNhom = createContext<ReadonlyMap<string, 'dau' | 'cuoi' | 'ca'>>(new Map());

/**
 * MỘT BẢNG CHO CẢ HỆ (BANG-0, 04 mục 6). `<table>` chỉ được viết ở đây (phép kiểm BANG-3). Kiểu cột (`shared/domain/bang.ts`) quyết định
 * căn + rộng px, gắn CÙNG `data-kieu` lên `th` và `td` → CSS `.bang [data-kieu]` căn cả hai, tiêu đề và ô không thể lệch.
 * Hàng 44 px (một dòng) / 64 px (ô nào có dòng phụ `data-phu-odiem` — `phuCua` hoặc `ODiem`), mọi ô thẳng TÂM dọc (NH9 24/11, thay "chung đường cơ sở"). Công cụ (lọc, Xuất…) ở NGOÀI khung, trên viền bảng.
 * Tiêu đề chỉ nhận chữ (`nhan`, `phu`) — cấm ô nhập / nút trong `th`; NGOẠI LỆ: nút xếp cột (`xep`, N123), tên người viết Báo cáo PH (`phuDau`, N459). < 640 px: thẻ từ cùng định nghĩa cột.
 * Hàng bấm được (`onHang`) = `.bam` + Enter; đang mở = `.dang-mo`; bảng ≥ 8 cột không bấm = dò hàng `.do-hang`.
 */
export function Bang<H>({ ten, cot, hang, khoa, oCua = () => null, phuCua, congCu, onHang, dangMo, rong, day, chat, hangRieng, cuoi, the375 = true, dinh, khung = true, deu, lopHang, sauThe, theRieng, theLuoi, xep, phuDau }: {
  /** Tên bảng cho trình đọc màn + công cụ đo `do-bang`. */
  ten: string;
  cot: readonly DinhNghiaCot[];
  hang: readonly H[];
  khoa: (h: H) => string | number;
  oCua?: (h: H, c: DinhNghiaCot) => ReactNode;
  /** Dòng phụ 12 px dưới dòng chính của ô (hàng có dòng phụ cao 64). */
  phuCua?: (h: H, c: DinhNghiaCot) => ReactNode;
  congCu?: ReactNode;
  onHang?: (h: H) => void;
  dangMo?: (h: H) => boolean;
  /** Chữ khi không có hàng. */
  rong?: { tieuDe: string; goiY?: string; nut?: ReactNode };
  /** Lưới dày (> 8 cột, lưới điểm): chữ ô 14. */
  day?: boolean;
  /** Bảng tra cứu dài (vd bảng quy đổi band 41 hàng): ≥ 640 px hàng 32 px; < 640 px giữ 44 px (vùng chạm) — `.bang[data-chat]`. */
  chat?: boolean;
  /** BANG-1: hàng là component có hook riêng (lưới điểm: lưu theo từng hàng) — tự vẽ `<tr>` bằng `OBang`. Chỉ ở dạng bảng (thẻ < 640 px vẽ từ `oCua`). */
  hangRieng?: (h: H) => ReactNode;
  /** Lớp thêm cho hàng / thẻ (vd `row-muted`, nền đang chọn). */
  lopHang?: (h: H) => string;
  /** RA-UI-8: phần mở thêm ở cuối thẻ (< 640 px) — thay hàng mở dưới hàng của `hangRieng` (vd các Case của em). */
  sauThe?: (h: H) => ReactNode;
  /** RA-UI-8: thân thẻ tự vẽ (< 640 px) khi mockup 375 của màn có dáng thẻ riêng — khung thẻ, lớp hàng, `sauThe` vẫn do `Bang`. */
  theRieng?: (h: H) => ReactNode;
  /** Hàng thêm sau cùng (hàng mờ "em chưa có lịch"). */
  cuoi?: ReactNode;
  /** false: không đổi thành thẻ ở < 640 px (lưới nhập điểm có màn điện thoại riêng). */
  the375?: boolean;
  /** Đầu cột dính khi cuộn trang (`.bang-dinh`, chỉ bảng vừa khung ở 1440); '1440' = bảng rộng hơn khung ở 1280 (`.bang-dinh-1440`). */
  dinh?: boolean | '1440';
  /** false: không bọc thẻ (nơi gọi đã ở trong thẻ / panel). */
  khung?: boolean;
  /** UI-PHAN-TICH: cột tên giữ `rong` của nó, phần dư chia đều cho MỌI cột theo tỉ lệ — bảng ít cột số không dồn hết sang phải. */
  deu?: boolean;
  /**
   * V8-TQ (mockup v8 `tong-quan.html` 375): thẻ là MỘT lưới — tên (+ chip) · dòng phụ; rồi mỗi cột số một cột lưới: nhãn 13 trên (căn đáy) · số 17 ·
   * mẫu 12 (chỉ khi thẻ có mẫu) — nhãn gãy 2 dòng thì số vẫn thẳng hàng; > 4 cột số → 3 cột / hàng. Cột chữ (`chu`, vd SOS) nằm hàng riêng dưới lưới.
   */
  theLuoi?: boolean;
  /** N123: tiêu đề cột trong `xep.duoc` là nút xếp (+ `aria-sort` cột đang xếp). */
  xep?: XepBang;
  /** Đợt 32b (N459, khung v73): dòng thứ hai của tiêu đề do nơi gọi vẽ, thay `phu` — CHỈ tên người viết Báo cáo PH bấm được ở đầu cột. */
  phuDau?: (c: DinhNghiaCot) => ReactNode;
}) {
  const rongCua = (c: DinhNghiaCot) => (deu && c.rong ? c.rong : rongCot(c, cot));
  const dienThoai = useDienThoai();
  const nhom = nhomTieuDe(cot);
  const vien = vienNhom(cot);
  const lop = (h: H) => `${onHang ? 'bam' : cot.length >= 8 ? 'do-hang' : ''} ${dangMo?.(h) ? 'dang-mo' : ''} ${lopHang?.(h) ?? ''}`;
  /* Link / nút trong hàng giữ việc của nó: bấm / Enter trên đó không mở hàng lần nữa (KIEM-TAY-1011: hàng sổ nghĩa vụ có link em, lớp). */
  const tuConTuongTac = (e: { target: EventTarget; currentTarget: Element }) => {
    const el = (e.target as Element).closest?.('a,button,input,select,textarea,label,summary');
    return !!el && el !== e.currentTarget && e.currentTarget.contains(el);
  };
  const phim = (h: H) => (e: KeyboardEvent) => { if (onHang && (e.key === 'Enter' || e.key === ' ') && !tuConTuongTac(e)) { e.preventDefault(); onHang(h); } };
  const bam = (h: H) => (onHang ? (e: MouseEvent) => { if (!tuConTuongTac(e)) onHang(h); } : undefined);
  const coPhu = (x: ReactNode) => x != null && x !== false && x !== '';

  let than: ReactNode;
  if (hang.length === 0 && !cuoi) {
    than = <Empty title={rong?.tieuDe ?? t('Chưa có dữ liệu')} hint={rong?.goiY} action={rong?.nut} />;
  } else if (dienThoai && the375) {
    const phan = chiaThe(cot);
    const theoKey = new Map(cot.map((c) => [c.key, c]));
    const o = (h: H, k: string) => oCua(h, theoKey.get(k)!);
    /* Ô rộng 120 khi có điểm tỉ lệ hoặc nhãn dài (vd "Việc đúng hạn") — 76 px làm nhãn + số tràn chồng sang ô bên (UI-TONG-QUAN 8b). */
    const tiLe = cot.some((x) => x.kieu === 'diem-ti-le') || phan.diem.some((k) => theoKey.get(k)!.nhan.length > 8);
    const soLuoi = cot.filter((c) => !phan.dau.includes(c.key) && c.kieu !== 'chu');
    const rieng = cot.filter((c) => !phan.dau.includes(c.key) && c.kieu === 'chu');
    const luoi = (h: H) => {
      const mau = soLuoi.map((c) => phuCua?.(h, c));
      const coMau = mau.some(coPhu);
      const phuDau = phuCua?.(h, theoKey.get(phan.dau[0])!);
      return <>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[14px]">
          {phan.dau.map((k) => <Fragment key={k}>{o(h, k)}</Fragment>)}
          {coPhu(phuDau) && <span className="basis-full text-[13px] text-slate-500">{phuDau}</span>}
        </div>
        {soLuoi.length > 0 && (
          <div className="grid gap-x-2.5" style={{ gridTemplateColumns: `repeat(${soLuoi.length > 4 ? 3 : soLuoi.length}, minmax(0, 1fr))` }}>
            {soLuoi.map((c, i) => (
              <div key={c.key} className={`grid ${coMau ? 'row-span-3' : 'row-span-2'} gap-y-px [grid-template-rows:subgrid]`}>
                <span className="luoi-n self-end text-[13px] font-medium leading-[1.3] text-slate-400">{c.nhan}</span>
                <span className="luoi-g text-[16px] font-bold tabular-nums">{o(h, c.key)}</span>
                {coMau && <span className="luoi-p text-xs text-slate-500">{coPhu(mau[i]) ? mau[i] : ' '}</span>}
              </div>
            ))}
          </div>
        )}
        {/* TQ-GON (M4): ô null (không áp dụng, vd SOS lớp thường) → không vẽ hàng nhãn trống. */}
        {rieng.map((c) => { const v = o(h, c.key); return v == null ? null : <div key={c.key} className="grid gap-1"><span className="text-[13px] font-medium text-slate-400">{c.nhan}</span><div className="min-w-0">{v}</div></div>; })}
      </>;
    };
    than = hang.map((h) => (
      <article key={khoa(h)} className={`border-t ${theLuoi && !theRieng ? 'grid gap-2.5 px-3.5 py-3' : 'px-3 py-2.5 first:border-t-0'} ${lop(h)}`} style={{ borderColor: 'var(--line)' }}
        tabIndex={onHang ? 0 : undefined} onClick={bam(h)} onKeyDown={phim(h)}>
        {theRieng ? theRieng(h) : theLuoi ? luoi(h) : <>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">{phan.dau.map((k) => <Fragment key={k}>{o(h, k)}</Fragment>)}</div>
        {phuCua && coPhu(phuCua(h, theoKey.get(phan.dau[0])!)) && <div className="text-[13px] text-slate-400">{phuCua(h, theoKey.get(phan.dau[0])!)}</div>}
        {phan.diem.length > 0 && (
          <div className={`mt-1.5 grid gap-x-3 gap-y-1 ${tiLe ? 'grid-cols-[repeat(auto-fill,minmax(120px,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(76px,1fr))]'}`}>
            {phan.diem.map((k) => (
              <span key={k} className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5">
                <span className="text-[13px] text-slate-400">{theoKey.get(k)!.nhan}</span>{o(h, k)}
              </span>
            ))}
          </div>
        )}
        {phan.khac.length > 0 && (
          <dl className="m-0 mt-1.5 grid grid-cols-[6rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 text-[14px]">
            {phan.khac.map((k) => (
              <Fragment key={k}><dt className="text-slate-400">{theoKey.get(k)!.nhan}</dt><dd className="m-0 min-w-0 tabular-nums">{o(h, k)}</dd></Fragment>
            ))}
          </dl>
        )}
        {phan.duoi.length > 0 && <div className="mt-2 flex min-h-[44px] items-center justify-between gap-2 text-[14px]">{phan.duoi.map((k) => <Fragment key={k}>{o(h, k)}</Fragment>)}</div>}
        </>}
        {sauThe?.(h)}
      </article>
    ));
  } else {
    than = (
      <div className={`table-scroll ${dinh ? 'bang-dinh' : ''} ${dinh === '1440' ? 'bang-dinh-1440' : ''}`}>
        <VienNhom.Provider value={vien}>
        <table className="bang" data-day={day || undefined} data-chat={chat || undefined} data-deu={deu || undefined} aria-label={ten}
          /* PANEL-GON: `--ten-pt` = phần của cột tên trong luật cột lưới panel 720 (index.css: tên 2 phần, mỗi cột còn lại 1 phần). Chrome bỏ qua
             calc() trộn % với px trên <col> → tính sẵn %; sàn của cột tên vẫn là min-width của bảng (cuộn ngang trong lưới). */
          style={{ minWidth: cot.reduce((n, c) => n + (rongCua(c) ?? (c.linhHoat ? 140 : c.kieu === 'ten' ? 205 : 240)), 0), '--ten-pt': `${(200 / (cot.length + 1)).toFixed(3)}%`, '--so-cot': cot.length } as CSSProperties}>
          <colgroup>{cot.map((c) => { const r = rongCua(c); return <col key={c.key} data-kieu={c.kieu} data-cot={c.key} style={r ? { width: r } : undefined} />; })}</colgroup>
          <thead>
            {nhom && (
              <tr className="bang-nhom">
                {nhom.map((n, i) => <th key={i} colSpan={n.span} scope={n.nhan ? 'colgroup' : undefined} data-co-nhom={n.nhan ? '' : undefined}>{n.nhan ?? ''}</th>)}
              </tr>
            )}
            <tr>
              {cot.map((c) => (
                <th key={c.key} scope="col" data-kieu={c.kieu} data-linh={c.linhHoat || undefined} data-tinh={c.tinh || undefined} data-tach={c.tach || undefined} data-sang={c.sang || undefined} data-vn={vien.get(c.key)} title={c.goiY}
                  aria-sort={xep?.cot === c.key ? (xep.chieu === 'tang' ? 'ascending' : 'descending') : undefined}
                  className={`th ${c.kieu === 'ten' ? 'sticky-col' : ''}`}>
                  {xep?.duoc.includes(c.key)
                    ? <NutXep nhan={c.nhan} phu={c.dv} dang={xep.cot === c.key} chieu={xep.chieu} onClick={() => xep.onXep(c.key)} className={c.kieu === 'ten' ? '-ml-1 justify-items-start text-left' : 'justify-items-center'} />
                    : <>{c.nhan}{c.dv && <span className="bang-dv"> · {c.dv}</span>}{phuDau?.(c) ?? (c.phu && <span className="bang-chu-thich"> {c.phu}</span>)}</>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hangRieng ? hang.map((h) => <Fragment key={khoa(h)}>{hangRieng(h)}</Fragment>) : hang.map((h) => {
              const phu = phuCua ? cot.map((c) => phuCua(h, c)) : [];
              return (
                <tr key={khoa(h)} className={lop(h)}
                  tabIndex={onHang ? 0 : undefined} onClick={bam(h)} onKeyDown={phim(h)}>
                  {cot.map((c, i) => (
                    <td key={c.key} data-kieu={c.kieu} data-linh={c.linhHoat || undefined} data-tinh={c.tinh || undefined} data-tach={c.tach || undefined} data-vn={vien.get(c.key)} className={`td ${c.kieu === 'ten' ? 'sticky-col' : ''}`}>
                      {oCua(h, c)}
                      {/* SUA-375-3: dòng phụ dạng chữ bị cắt "…" thì rê chuột xem đủ (mẫu G4: cắt + title). */}
                      {coPhu(phu[i]) && <span className="bang-phu" data-phu-odiem="" title={typeof phu[i] === 'string' ? phu[i] : undefined}>{phu[i]}</span>}
                    </td>
                  ))}
                </tr>
              );
            })}
            {cuoi}
          </tbody>
        </table>
        </VienNhom.Provider>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {congCu && <div className="flex flex-wrap items-center gap-2">{congCu}</div>}
      {khung ? <div className="card overflow-clip" aria-label={dienThoai ? ten : undefined}>{than}</div> : than}
    </div>
  );
}

/** Ô của hàng tự vẽ (`hangRieng`): cùng `data-kieu` với tiêu đề → căn, rộng, nền giống hệt ô do `Bang` vẽ. Cột tên dính trái. */
export function OBang({ c, className = '', children, ...td }: { c: DinhNghiaCot; children?: ReactNode } & TdHTMLAttributes<HTMLTableCellElement>) {
  const vn = useContext(VienNhom).get(c.key);
  return (
    <td data-kieu={c.kieu} data-tinh={c.tinh || undefined} data-tach={c.tach || undefined} data-vn={vn} className={`td ${c.kieu === 'ten' ? 'sticky-col' : ''} ${className}`} {...td}>{children}</td>
  );
}

/**
 * PANEL-GON (v24 P1 · P2): dòng tách nhóm TRONG cùng lưới — "Đã có điểm · n em", bấm gập / mở nhóm dưới nó. Chữ dính trái khi lưới cuộn ngang.
 */
export function DongTach({ soCot, nhan, mo, onDoi }: { soCot: number; nhan: string; mo: boolean; onDoi: () => void }) {
  return (
    <tr className="dong-tach">
      <td colSpan={soCot}>
        <button type="button" aria-expanded={mo} onClick={onDoi}><MuiChev mo={mo} cl="text-faint" />{nhan}</button>
      </td>
    </tr>
  );
}
