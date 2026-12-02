import { useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { api } from '../../lib/api.ts';
import { createPortal } from 'react-dom';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { DongQuyChe, KhungPanel, NUT_DONG } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { NutDongPanel } from '../../ui/KhuonViec.tsx';
import { HopBoChu } from '../../ui/Drawer.tsx';
import { CHU_TOI_THIEU, HAN_HANG, TRAN_CHU_DAI, addDaysIso, chenHan, dsLoi, hanBaoPh, luuRoiTiep, ngay, quyCheBaoTinhHinh, quyCheHoiTinhHinh, quyCheTraLoiTinhHinh } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { BadgeViec } from './khoiYThuc.tsx';
import { TheLoai } from './BangLan.tsx';
import { DUONG_LAM_MOI_Y_THUC, type TinhHinhView } from './kieu.ts';
import { invalidate } from '../../lib/api.ts';
import { hoanTacLo } from './hoanTacLo.ts';
import { KhoiGiaoViec, useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { KhoiTuyen, guiCoNoiDung } from './KhoiTuyen.tsx';
import { MucViecCon } from '../congViec/MucViecCon.tsx';

/**
 * TÌNH HÌNH HỌC TẬP (chủ SP 12/11, mockup `thiet-ke/v20/tinh-hinh.html` A1 · C · F) — dòng trong khối em + hộp nhỏ neo nút.
 *   `gv_tvv`: GV báo tình hình cho TVV, nội dung tự do (KHÔNG phân loại); TVV ghi "Đã báo PH" qua panel Trao đổi với PH sẵn có.
 *   `tvv_gvcn`: TVV hỏi GVCN, hạn 3 ngày tính cả hôm nay; GVCN ghi kết quả. Chữ ngắn: không "TVV {tên}" (tên TVV đã ở dưới tên em — chủ SP 12/11).
 */
const TOI_DA = TRAN_CHU_DAI, TOI_THIEU = CHU_TOI_THIEU;   // N50 (6), N138: không giới hạn chữ — chỉ trần kỹ thuật, cùng máy chủ
const LINK = 'link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]';
const lamMoi = () => DUONG_LAM_MOI_Y_THUC.forEach((x) => invalidate(x));

/** Dòng đầu ô Vấn đề: nhãn loại + người gửi (GV báo) · ngày. */
export function TheTinhHinh({ x, homNay }: { x: TinhHinhView; homNay: string }) {
  return (
    <>
      <TheLoai loai={x.chieu === 'gv_tvv' ? 'th' : 'hoi'} />
      <span className="text-[13px] text-slate-400">
        {x.chieu === 'gv_tvv' && x.nguoiGui && <b className="font-semibold text-slate-200">{x.nguoiGui} · </b>}
        <span className="tabular-nums">{ngay(x.taoLuc.slice(0, 10), homNay)}</span>
      </span>
    </>
  );
}

/** Nội dung gửi — 3 dòng, "Xem đủ ▾" mở tại chỗ. */
export function NoiDungTinhHinh({ chu }: { chu: string }) {
  const [du, setDu] = useState(false);
  const dai = chu.length > 160;
  return (
    <span className="flex flex-col items-start gap-1">
      <span className={`max-w-[72ch] whitespace-pre-line break-words text-sm leading-relaxed text-slate-100 ${du || !dai ? '' : 'line-clamp-3'}`}>{chu}</span>
      {dai && <button type="button" aria-expanded={du} className={LINK} onClick={() => setDu((v) => !v)}>{du ? `▴ ${t('Thu gọn')}` : `${t('Xem đủ')} ▾`}</button>}
    </span>
  );
}

/** Ô "Đã xử lý" của dòng tình hình: GV báo → kết quả TVV (nhãn TVV); TVV hỏi → kết quả GVCN (nhãn GVCN). */
export function daXuLyTinhHinh(x: TinhHinhView, homNay: string): { gv?: ReactNode; tvv?: ReactNode } {
  if (x.chieu === 'gv_tvv') {
    const l = x.baoPh?.lan;
    if (x.trangThai === 'rut') return { tvv: <BadgeViec tong="xam">{t('Đã rút')}</BadgeViec> };
    if (x.trangThai === 'bo') return { tvv: <BadgeViec tong="xam">{t('TVV bỏ việc')}</BadgeViec> };
    if (!l) return {};
    return {
      tvv: (
        <span className="flex flex-col items-start gap-[5px]">
          <BadgeViec tong={l.ketQua === 'da_bao' ? 'xong' : x.quaHan ? 'qua' : 'cho'}>
            {l.ketQua === 'da_bao' ? t('Đã báo PH · {ngay}', { ngay: ngay(l.ngay, homNay) }) : t('Chưa liên hệ được · {ngay}', { ngay: ngay(l.ngay, homNay) })}
          </BadgeViec>
          {l.noiDung && <span className="line-clamp-2 text-[13px] leading-snug text-slate-300">{l.noiDung}</span>}
        </span>
      ),
    };
  }
  if (x.trangThai === 'rut') return { gv: <BadgeViec tong="xam">{t('Đã rút')}</BadgeViec> };
  if (!x.traLoi) return {};
  return {
    gv: (
      <span className="flex flex-col items-start gap-[5px]">
        <BadgeViec tong="xong">{t('Đã trả lời · {ngay}', { ngay: ngay((x.traLoiLuc ?? '').slice(0, 10), homNay) })}</BadgeViec>
        <span className="whitespace-pre-line break-words text-[13px] leading-snug text-slate-300">{x.traLoi}</span>
        {x.traLoiBoi && <span className="text-xs text-slate-500">{x.traLoiBoi}</span>}
      </span>
    ),
  };
}

export type ThaoTacTh = {
  /** TVV / QL ghi kết quả báo PH (panel Trao đổi với PH sẵn có). */ onGhiBaoPh: (x: TinhHinhView) => void;
  onSua: (x: TinhHinhView, neo: RefObject<HTMLElement | null>) => void;
  onRut: (x: TinhHinhView) => void;
  onTraLoi: (x: TinhHinhView, neo: RefObject<HTMLElement | null>) => void;
  onHoanTacTraLoi: (x: TinhHinhView) => void;
};

/** Ô "Bước đang làm" của dòng tình hình — chip + đúng nút của người xem; không phải việc của mình → "Chờ …". */
export function BuocTinhHinh({ x, homNay, tvv, gvcn, f }: { x: TinhHinhView; homNay: string; tvv: string | null; gvcn: string | null; f: ThaoTacTh }) {
  const neo = useRef<HTMLButtonElement>(null);
  const neoSua = useRef<HTMLButtonElement>(null);
  const cho = (vai: string, ten: string | null) => <span className="text-[13px] text-slate-500">{t('Chờ {vai}', { vai })}{ten && <> <b className="whitespace-nowrap font-semibold text-slate-300">{ten}</b></>}</span>;
  const han = x.han ? (
    <span className="flex flex-col items-start gap-1.5">
      <BadgeViec tong={x.quaHan ? 'qua' : x.han <= addDaysIso(homNay, 1) ? 'cho' : 'dang'}>
        {x.chieu === 'gv_tvv' ? t('TVV báo PH · hạn {ngay}', { ngay: ngay(x.han, homNay) })
          : x.coTheTraLoi ? t('Bạn trả lời · hạn {ngay}', { ngay: ngay(x.han, homNay) }) : t('GVCN trả lời · hạn {ngay}', { ngay: ngay(x.han, homNay) })}
      </BadgeViec>
    </span>
  ) : null;
  const sua = x.coTheSua && (
    <span className="flex gap-4">
      <button ref={neoSua} type="button" className={LINK} onClick={() => f.onSua(x, neoSua)}>{t('Sửa')}</button>
      <button type="button" className={LINK} onClick={() => f.onRut(x)}>{t('Rút')}</button>
    </span>
  );
  if (x.trangThai === 'mo') {
    if (x.chieu === 'gv_tvv') {
      return <>{han}{x.baoPh?.coTheGhi
        ? <button type="button" className="btn btn-primary w-full justify-center max-sm:h-11" onClick={() => f.onGhiBaoPh(x)}>{t('Ghi kết quả báo PH')}</button>
        : cho('TVV', x.baoPh?.tvv ?? tvv)}{sua}</>;
    }
    return <>{han}{x.coTheTraLoi
      ? <button ref={neo} type="button" className="btn btn-primary w-full justify-center max-sm:h-11" onClick={() => f.onTraLoi(x, neo)}>{t('Ghi kết quả')}</button>
      : cho('GVCN', gvcn)}{sua}</>;
  }
  if (x.trangThai === 'rut') return <span className="text-[13px] text-slate-500">—</span>;
  if (x.trangThai === 'bo') return <span className="text-[13px] text-slate-500">{t('TVV bỏ việc')}</span>;   // rà 25/11 PR 2: khép nhưng không báo "✓ Xong"
  return (
    <span className="flex flex-col items-start gap-1.5">
      <span className="text-sm font-semibold text-ok">✓ {t('Xong')}</span>
      {x.chieu === 'tvv_gvcn' && x.hoanTacDuoc && <button type="button" className={LINK} onClick={() => f.onHoanTacTraLoi(x)}>{t('Hoàn tác')}</button>}
      {x.chieu === 'tvv_gvcn' && x.coTheTraLoi && !x.hoanTacDuoc && <button ref={neo} type="button" className={LINK} onClick={() => f.onTraLoi(x, neo)}>{t('Sửa kết quả')}</button>}
    </span>
  );
}

export type EmTinhHinh = { id: number; ten: string; tvv: string | null; /** dòng phụ ô chọn (lớp) */ phu?: string };
/** GD-4d (dòng 40d, ⑤ F3 / ① K5c): ô chọn em do nơi mở vẽ ("+ Task" dùng ô tìm mẫu A) — hộp giữ danh sách em, gửi, Hoàn tác. */
export type ChonEmTinhHinh = (p: { em: EmTinhHinh[]; setEm: Dispatch<SetStateAction<EmTinhHinh[]>>; luu: boolean }) => ReactNode;

export type CheDoHop =
  | { loai: 'bao'; em: EmTinhHinh[]; chonThem?: EmTinhHinh[]; chonEm?: ChonEmTinhHinh }
  | { loai: 'hoi'; em: { id: number; ten: string } | null; ds?: { id: number; ten: string; phu?: string }[]; gvcn: string | null }
  | { loai: 'sua'; x: TinhHinhView }
  | { loai: 'tra-loi'; x: TinhHinhView };

/**
 * HỘP NHỎ neo nút (việc ngắn → hộp, không panel): Báo tình hình (GV / QL → TVV, một hoặc nhiều em ≤ 8) · Hỏi tình hình (TVV / QL → GVCN) · Sửa · Ghi kết quả.
 * Một ô chữ 10–500 ký tự có bộ đếm; lỗi lưu → ở lại hộp, giữ chữ. Gửi xong: toast Hoàn tác (≤ 2 phút máy chủ còn cho xoá hẳn).
 */
export function HopTinhHinh({ neo, che, homNay, onDong, onXong }: {
  neo: RefObject<HTMLElement | null>; che: CheDoHop; homNay: string; onDong: () => void; onXong: () => void;
}) {
  const toast = useToast();
  const [chu, setChu] = useState(che.loai === 'sua' ? che.x.noiDung : che.loai === 'tra-loi' ? che.x.traLoi ?? '' : '');
  const [em, setEm] = useState<{ id: number; ten: string; tvv: string | null }[]>(che.loai === 'bao' ? che.em : che.loai === 'hoi' && che.em ? [{ ...che.em, tvv: null }] : []);
  /* Chọn em: Báo tình hình ≤ 8 em; Hỏi tình hình một em (từ hồ sơ lớp chưa có em). */
  const chonThem = che.loai === 'bao' ? che.chonThem : che.loai === 'hoi' && !che.em ? che.ds?.map((x) => ({ ...x, tvv: null })) : undefined;
  const toiDaEm = che.loai === 'hoi' ? 1 : 8;
  const canEm = che.loai === 'bao' || che.loai === 'hoi';
  const [luu, setLuu] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [hoiBo, setHoiBo] = useState(false);   // S4-GD: hộp chung "Bỏ chữ đang gõ?" thay hộp gốc trình duyệt
  const daDoi = chu.trim() !== (che.loai === 'sua' ? che.x.noiDung : che.loai === 'tra-loi' ? che.x.traLoi ?? '' : '');
  const chonEm = che.loai === 'bao' ? che.chonEm : undefined;
  const tieuDe = che.loai === 'bao' ? t('Báo tình hình học tập') : che.loai === 'hoi' ? t('Hỏi tình hình học tập')
    : che.loai === 'sua' ? (che.x.chieu === 'gv_tvv' ? t('Sửa tình hình học tập') : t('Sửa câu hỏi')) : t('Ghi kết quả tình hình học tập');
  const nhanO = che.loai === 'hoi' || (che.loai === 'sua' && che.x.chieu === 'tvv_gvcn') ? t('Câu hỏi') : che.loai === 'tra-loi' ? t('Kết quả') : t('Nội dung');
  const ngan = chu.trim().length < TOI_THIEU;
  const dai = chu.length > TOI_DA;
  const gui = async () => {
    if (ngan || dai || (canEm && !em.length)) return;
    setLuu(true); setLoi(null);
    try {
      if (che.loai === 'bao' || che.loai === 'hoi') {
        const r = await api.post<{ ids: number[] }>('/tinh-hinh', { chieu: che.loai === 'bao' ? 'gv_tvv' : 'tvv_gvcn', studentIds: em.map((e) => e.id), noiDung: chu.trim() });
        /* F04: Hoàn tác lô đọc kết quả từng em (máy chủ trả `ids` đúng thứ tự em gửi) — một phần lỗi thì nói em nào chưa rút, vì sao. */
        toast.hoanTac(che.loai === 'bao' ? t('Đã gửi TVV · {n} HV', { n: r.ids.length }) : t('Đã gửi GVCN'), () => {
          void hoanTacLo(r.ids.map((id, i) => ({ id, ten: em[i]?.ten ?? '' })), (u, b) => api.post(u, b)).then((k) => {
            if (k.loi.length) toast.push('error', t('Đã rút {n}/{m} · chưa rút: {ds}', { n: k.xong, m: k.tong, ds: k.loi.map((x) => `${x.ten} (${x.loi})`).join(', ') }));
            else toast.push('ok', t('Đã rút {n}/{m}', { n: k.xong, m: k.tong }));
            lamMoi(); onXong();
          });
        }, { key: 'tinh-hinh' });
      } else if (che.loai === 'sua') {
        await api.patch(`/tinh-hinh/${che.x.id}`, { noiDung: chu.trim() });
        toast.push('ok', t('Đã lưu'));
      } else {
        await api.post(`/tinh-hinh/${che.x.id}/tra-loi`, { traLoi: chu.trim() });
        toast.push('ok', t('Đã gửi kết quả cho TVV'));
      }
      lamMoi(); onXong(); onDong();
    } catch (e: any) { setLoi(e.message); } finally { setLuu(false); }
  };
  /* F03: đang gửi thì chưa đóng (kết quả về sẽ đóng hộp) — không để lần gửi cũ đóng nhầm hộp mới mở. */
  const ngoai = () => { if (luu) return; if (daDoi) setHoiBo(true); else onDong(); };
  /* Mockup v20 C3 / F3: 375 → tấm dưới rộng hết màn (nền mờ), máy rộng → hộp neo nút. */
  const hep = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 639px)').matches;
  /* Không khai component trong lúc vẽ (vẽ lại là mất focus ô chữ) — dựng thân rồi bọc. */
  const than = (
    <>
      {che.loai === 'bao' ? (
        /* GD-4d (⑤ F3 / ① K5c `.h-dau`): "Tình hình học tập" + dòng phụ "Gửi TVV", ✕ cùng hàng tiêu đề. */
        <div className="-mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b pb-2.5" style={{ borderColor: 'var(--line)' }}>
          <b className="min-w-0 text-[14px] font-bold text-slate-100">{t('Tình hình học tập')}</b>
          <button type="button" className={`${NUT_DONG} -mr-1`} aria-label={t('Đóng')} onClick={ngoai}>✕</button>
          <span className="text-[13px] text-dim">{t('Gửi TVV')}</span>
        </div>
      ) : (
      <div className="grid gap-0.5 border-b pb-2.5" style={{ borderColor: 'var(--line)' }}>
        <b className="text-base font-bold text-slate-100">{tieuDe}</b>
        {(che.loai === 'tra-loi' || che.loai === 'sua') && <span className="text-[13px] text-slate-400">{che.x.chieu === 'tvv_gvcn' && che.loai === 'tra-loi' ? `“${che.x.noiDung}”` : null}</span>}
      </div>
      )}
      {chonEm ? (
        <div className="grid gap-1.5">
          <span className="text-sm font-bold text-slate-100">{t('Học viên')} <span className="text-bad">*</span></span>
          {chonEm({ em, setEm, luu })}
        </div>
      ) : canEm && (chonThem || em.length > 0) && (
        <div className="grid gap-1.5">
          <span className="text-sm font-bold text-slate-100">{t('Học viên')}</span>
          {/* GD-5 (R5.2 #56, mockup ⑤ A4 / F3): có danh sách em để thêm → ô chọn nhiều có tìm (chip ✕ + "n / trần" trong ô); không thì giữ chip. */}
          {chonThem ? (
            <ChonNguoi value={null} onChange={() => {}} nhom="nhan_vien" choToi={false} choNgoai={false} disabled={luu}
              ariaLabel={t('Chọn HV')} tieuDe={t('Học viên')} placeholder={t('Gõ tên HV…')} ds={chonThem.map((c) => ({ id: c.id, ten: c.ten, phu: c.phu }))}
              nhieu={{ chon: em.map((e) => ({ id: e.id, ten: e.ten })), toiDa: toiDaEm, donVi: t('HV'),
                onDoi: (ds) => setEm(ds.map((x) => em.find((e) => e.id === x.id) ?? chonThem.find((c) => c.id === x.id)!).filter(Boolean)) }} />
          ) : (
          <span className="flex flex-wrap items-center gap-1.5">
            {em.map((e) => (
              <span key={e.id} className="inline-flex h-7 items-center gap-1 rounded-full border pl-2.5 pr-1 text-[13px] font-medium surface-2" style={{ borderColor: 'var(--line-strong)' }}>
                {e.ten}
                {em.length > 1 && <button type="button" aria-label={t('Bỏ {ten}', { ten: e.ten })} className="h-6 w-6 appearance-none rounded-full border-0 bg-transparent text-slate-500 max-sm:h-11 max-sm:w-11" disabled={luu} onClick={() => setEm((c) => c.filter((x) => x.id !== e.id))}>✕</button>}
              </span>
            ))}
          </span>
          )}
        </div>
      )}
      {/* Lời 40: chưa chọn em thì "Gửi tới" / hạn chưa có nghĩa — ẩn. */}
      {(che.loai === 'hoi' || (che.loai === 'bao' && em.length > 0)) && (
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1 text-[13px] text-slate-400">
          <dt>{t('Gửi tới')}</dt>
          <dd className="m-0">{che.loai === 'hoi'
            ? <b className="font-semibold text-slate-100">{che.gvcn ? t('GVCN {ten}', { ten: che.gvcn }) : t('GVCN lớp HV')}</b>
            : [...new Set(em.map((e) => e.tvv ?? ''))].map((tv) => (
              <span key={tv} className="block"><b className="font-semibold text-slate-100">{tv ? t('TVV {ten}', { ten: tv }) : t('Head chi nhánh')}</b>{/* PTA rà #1708: một em → chỉ người nhận (tên em đã ở dòng Học viên); nhiều em → em nào gửi ai */}{em.length > 1 && <> · {em.filter((e) => (e.tvv ?? '') === tv).map((e) => e.ten).join(', ')}</>}</span>
            ))}</dd>
          <dt>{che.loai === 'bao' ? t('Hạn TVV') : t('Hạn')}</dt>
          <dd className="m-0"><b className="font-semibold text-slate-100">{chenHan(che.loai === 'hoi' ? '{hang:tinh_hinh}' : '{han:bao_ph_vi_pham}')}</b> · {t('tới {ngay}', { ngay: ngay(che.loai === 'hoi' ? addDaysIso(homNay, HAN_HANG.tinh_hinh - 1) : hanBaoPh(homNay), homNay) })}</dd>
        </dl>
      )}
      <label className="grid gap-1.5">
        <span className="text-sm font-bold text-slate-100">{nhanO} <span className="text-bad">*</span></span>
        <textarea className={`field min-h-[96px] py-2 text-[14px] ${dai ? 'border-late-line' : ''}`} value={chu}
          readOnly={luu} aria-invalid={dai} onChange={(e) => setChu(e.target.value)} />
        {dai && <span role="alert" className="text-[13px] font-semibold text-late">{t('Quá {n} ký tự — bớt chữ để lưu', { n: chu.length - TOI_DA })}</span>}
      </label>
      {loi && <p role="alert" className="m-0 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-[13px] text-late" >⚠ {loi} · {t('Chữ của bạn vẫn còn.')}</p>}
      {/* GD-4b dòng quy chế: Q36 (GV báo) · Q63 (TVV hỏi) — ngay trên hàng nút của hộp. */}
      {(che.loai === 'bao' || che.loai === 'hoi') && <DongQuyChe px="px-0" qc={che.loai === 'bao' ? quyCheBaoTinhHinh() : quyCheHoiTinhHinh()} />}
      <div className="flex justify-end gap-2 border-t pt-2.5" style={{ borderColor: 'var(--line)' }}>
        <button type="button" className="btn max-sm:h-11 max-sm:flex-1" onClick={ngoai}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary max-sm:h-11 max-sm:flex-1" disabled={luu || ngan || dai || (canEm && !em.length)} onClick={() => void gui()}
          title={luu ? undefined : canEm && !em.length ? t('Chọn HV trước') : ngan ? t('Cần ít nhất {n} ký tự', { n: TOI_THIEU }) : dai ? t('Tối đa {n} ký tự', { n: TOI_DA }) : undefined}>
          {luu ? t('Đang gửi…') : che.loai === 'bao' ? t('Gửi TVV') : che.loai === 'hoi' ? t('Gửi GVCN') : che.loai === 'tra-loi' ? t('Lưu · gửi TVV') : t('Lưu')}
        </button>
      </div>
      {/* Trong thân (cây React của hộp neo): bấm hộp hỏi không tính là bấm ngoài hộp Tình hình. */}
      {hoiBo && <HopBoChu viec={t('Tình hình học tập')} nut={t('Bỏ chữ, đóng')} onO={() => setHoiBo(false)} onBo={onDong} />}
    </>
  );
  return hep
    ? createPortal(
      <div className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/60" onClick={(e) => { if (e.target === e.currentTarget) ngoai(); }} onKeyDown={(e) => { if (e.key === 'Escape') ngoai(); }}>
        <div role="dialog" aria-label={tieuDe} className="grid gap-3 rounded-t-[14px] border-t p-4 pb-5" style={{ background: 'var(--surface)', borderColor: 'var(--line-strong)' }}>{than}</div>
      </div>, document.body)
    : <HopNeo neo={neo} nhan={tieuDe} rong={460} onNgoai={ngoai}>{than}</HopNeo>;
}

/**
 * PANEL CÔNG VIỆC "Tình hình học tập" của GVCN (mockup v20 F2 / F4): câu TVV hỏi + ô Kết quả (10–500) → Lưu · gửi TVV. GVCN hỏi GVBM ngoài web rồi ghi.
 * Lưu xong: dòng ở lại, "✓ Đã trả lời · Bạn" + Hoàn tác (≤ 2 phút) · Việc tiếp ›.
 */
export function PanelHoiTinhHinh({ id, ten, lop, cauHoi, han, dau, onDong, onDaLam, onTiep }: {
  id: number; ten: string; lop: string | null; cauHoi: string; han: string | null; /** R4 P2: đầu panel từ dòng việc (hạn / quá hạn n ngày · tên em link · lớp). */ dau?: Parameters<typeof KhungPanel>[0]['dau']; onDong: () => void; onDaLam: () => void; onTiep?: (() => void) | null;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  /* GV-2 (N58): khối Phụ trách · Hạn · Theo dõi đầu thân — hạn sửa ở khối (một chỗ). */
  const gv = useGiaoViec('tinh_hinh', id);
  const [chu, setChu] = useState('');
  const [luu, setLuu] = useState(false);
  const [xong, setXong] = useState(false);
  /* F03: chữ máy chủ đã nhận — "Đã trả lời" vẽ bản này, không vẽ ô đang có. */
  const [daGui, setDaGui] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const ngan = chu.trim().length < TOI_THIEU, dai = chu.length > TOI_DA;
  const lf = useLoiForm();
  const loiO = dsLoi([{ khoa: 'kq', nhan: t('Kết quả'), toiThieu: TOI_THIEU }], { kq: chu });
  const gui = async (): Promise<boolean> => {
    lf.bam();
    if (ngan || dai) return false;
    setLuu(true); setLoi(null);
    const traLoi = chu.trim();
    try { await api.post(`/tinh-hinh/${id}/tra-loi`, { traLoi }); setDaGui(traLoi); setXong(true); lamMoi(); onDaLam(); return true; }
    catch (e: any) { setLoi(e.message); return false; } finally { setLuu(false); }
  };
  const hoanTac = async () => {
    try { await api.post(`/tinh-hinh/${id}/tra-loi/hoan-tac`, {}); setXong(false); lamMoi(); onDaLam(); } catch (e: any) { toast.push('error', e.message); }
  };
  /* F03: đang gửi thì ✕ / Esc chưa đóng — không hỏi "Bỏ chữ" cho câu trả lời máy chủ đang nhận. */
  const nutTiep = onTiep && <button type="button" className={xong ? 'btn btn-primary max-sm:h-11' : 'btn max-sm:h-11'} onClick={onTiep}>{t('Việc tiếp ›')}</button>;
  /* CV-2 (N100, N105, N113): khối Kết quả / ghi chú + nút trạng thái ở khối đầu thay ô Kết quả + "Lưu · gửi TVV" (Hoàn thành = gửi TVV). */
  const moi = !!gv.g?.hoanThanh;
  return (
    /* TUYEN-1: hạn chỉ ở khối Phụ trách · Hạn — đầu panel không lặp ngày khi khối đã có. */
    <KhungPanel tieuDe={t('Tình hình học tập · TVV hỏi')} hocVien={ten} lop={lop} dau={dau && gv.g ? { ...dau, han: null } : dau} onDong={() => { if (!luu) onDong(); }} daSua={!xong && !luu && !!chu.trim()}
      quyChe={xong || moi ? null : quyCheTraLoiTinhHinh(han ? ngay(han, homNay) : null)}
      chan={moi ? { huy: { nhan: t('Đóng'), onClick: onDong }, chinh: onTiep ? <button type="button" className="btn btn-primary max-sm:h-11" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined } : { conThieu: lf.conThieu(loiO),
        /* GD-18 (lời 36, dòng 40c ⓪): còn việc kế → "Đóng" · "Lưu · gửi TVV" · "Lưu · việc tiếp ›" (chính); mở lẻ → "Lưu · gửi TVV" (chính). */
        ...(xong ? { chinh: nutTiep ?? undefined }
          : onTiep ? {
            phu: <><NutDongPanel busy={luu} /><button type="button" className="btn max-sm:h-11" disabled={luu || dai} onClick={() => void gui()}>{luu ? t('Đang lưu…') : t('Lưu · gửi TVV')}</button></>,
            chinh: <button type="button" className="btn btn-primary max-sm:h-11" disabled={luu || dai} onClick={() => void luuRoiTiep(gui, onTiep)}>{t('Lưu · việc tiếp ›')}</button>,
          } : { chinh: <button type="button" className="btn btn-primary max-sm:h-11" disabled={luu || dai} onClick={() => void gui()}>{luu ? t('Đang lưu…') : t('Lưu · gửi TVV')}</button> }) }}>
      <div className="flex flex-col gap-4 pt-4">
        {gv.g && <KhoiGiaoViec tenHv={ten} g={gv.g} dat={gv.dat} reload={gv.reload} onDaDoi={onDaLam} />}
        {/* TUYEN-1 (mockup v27 T7b): Tuyến dưới khối việc — câu TVV hỏi mở sẵn ở bước "TVV hỏi tình hình" (hộp riêng chỉ khi Tuyến không có phần đó). */}
        <KhoiTuyen tuyen={gv.g?.tuyen} moSan={guiCoNoiDung} />
        {!gv.g?.tuyen?.buoc.some(guiCoNoiDung) && <div className="grid gap-1.5 rounded-[10px] border px-4 py-3" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
          <span className="flex flex-wrap items-center gap-2"><TheLoai loai="hoi" />{han && !gv.g && !dau && <BadgeViec tong={han < homNay ? 'qua' : 'cho'}>{t('hạn {ngay}', { ngay: ngay(han, homNay) })}</BadgeViec>}</span>
          <NoiDungTinhHinh chu={cauHoi} />
        </div>}
        {moi ? null : xong ? (
          <div className="grid gap-1.5 rounded-[10px] border border-ok-line bg-ok-bg px-4 py-3">
            <b role="status" className="text-sm font-semibold text-ok">✓ {t('Đã trả lời · Bạn')}</b>
            <span className="whitespace-pre-line text-[13px] text-slate-200">{daGui}</span>
            <button type="button" className={`${LINK} justify-self-start`} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>
          </div>
        ) : (
          <label className="grid gap-1.5">
            <span className="text-sm font-bold text-slate-100">{t('Kết quả')} <span className="text-bad">*</span></span>
            <textarea className={`field min-h-[110px] py-2 text-[14px] ${dai ? 'border-late-line' : ''}`} value={chu} readOnly={luu} aria-invalid={dai} onChange={(e) => setChu(e.target.value)} />
            {dai && <span role="alert" className="text-[13px] font-semibold text-late">{t('Quá {n} ký tự — bớt chữ để lưu', { n: chu.length - TOI_DA })}</span>}
          </label>
        )}
        {loi && <p role="alert" className="m-0 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-[13px] text-late">⚠ {loi} · {t('Chữ của bạn vẫn còn.')}</p>}
        {gv.g && <MucViecCon g={gv.g} onDoi={gv.reload} />}
      </div>
    </KhungPanel>
  );
}
