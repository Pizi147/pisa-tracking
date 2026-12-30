import { useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { api } from '../../lib/api.ts';
import { createPortal } from 'react-dom';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { DongQuyChe, KhungPanel, NUT_DONG } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { HopBoChu } from '../../ui/Drawer.tsx';
import { CHU_TOI_THIEU, HAN_HANG, TRAN_CHU_DAI, addDaysIso, chenHan, hanBaoPh, ngayNgan, quyCheBaoTinhHinh, quyCheHoiTinhHinh, type ViecSinh } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { BadgeViec } from './khoiYThuc.tsx';
import { DUONG_LAM_MOI_Y_THUC, type TinhHinhView } from './kieu.ts';
import { invalidate } from '../../lib/api.ts';
import { hoanTacLo } from './hoanTacLo.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { ThanViec, chanViec } from '../congViec/KhungViecChung.tsx';
import { chiXemAi } from '../congViec/KhoiEmBaoPh.tsx';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';

/**
 * TÌNH HÌNH HỌC TẬP (chủ SP 12/11, mockup `thiet-ke/v20/tinh-hinh.html` A1 · C · F) — dòng trong khối em + hộp nhỏ neo nút.
 *   `gv_tvv`: GV báo tình hình cho TVV, nội dung tự do (KHÔNG phân loại); TVV ghi "Đã báo PH" qua panel Trao đổi với PH sẵn có.
 *   `tvv_gvcn`: TVV hỏi GVCN, hạn 3 ngày tính cả hôm nay; GVCN ghi kết quả → TVV báo PH (`x.buoc`). Chữ ngắn: không "TVV {tên}" (tên TVV đã ở dưới tên em — chủ SP 12/11).
 */
const TOI_DA = TRAN_CHU_DAI, TOI_THIEU = CHU_TOI_THIEU;   // N50 (6), N138: không giới hạn chữ — chỉ trần kỹ thuật, cùng máy chủ
const LINK = 'link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]';
const lamMoi = () => DUONG_LAM_MOI_Y_THUC.forEach((x) => invalidate(x));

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

/** Ô "Đã xử lý" của dòng tình hình: kết quả báo PH của TVV (nhãn TVV); TVV hỏi → thêm câu trả lời của GVCN (nhãn GVCN). */
export function daXuLyTinhHinh(x: TinhHinhView, homNay: string): { gv?: ReactNode; tvv?: ReactNode } {
  if (x.trangThai === 'rut') return { [x.chieu === 'gv_tvv' ? 'tvv' : 'gv']: <BadgeViec tong="xam">{t('Đã rút')}</BadgeViec> };
  const l = x.baoPh?.lan;
  return {
      ...(x.trangThai === 'bo' ? { tvv: <BadgeViec tong="xam">{t('TVV bỏ việc')}</BadgeViec> } : l && {
      tvv: (
        <span className="flex flex-col items-start gap-[5px]">
          <BadgeViec tong={l.ketQua === 'da_bao' ? 'xong' : x.quaHan ? 'qua' : 'cho'}>
            {l.ketQua === 'da_bao' ? t('Đã báo PH · {ngay}', { ngay: ngayNgan(l.ngay) }) : t('Chưa liên hệ được · {ngay}', { ngay: ngayNgan(l.ngay) })}
          </BadgeViec>
          {l.noiDung && <span className="line-clamp-2 text-[13px] leading-snug text-slate-300">{l.noiDung}</span>}
        </span>
      ) }),
    ...(x.traLoi && { gv: (
      <span className="flex flex-col items-start gap-[5px]">
        <BadgeViec tong="xong">{t('Đã trả lời · {ngay}', { ngay: ngayNgan(x.traLoiLuc) })}</BadgeViec>
        <span className="whitespace-pre-line break-words text-[13px] leading-snug text-slate-300">{x.traLoi}</span>
        {x.traLoiBoi && <span className="text-xs text-slate-500">{x.traLoiBoi}</span>}
      </span>
    ) }),
  };
}

export type EmTinhHinh = { id: number; ten: string; tvv: string | null; /** dòng phụ ô chọn (lớp) */ phu?: string };
/** GD-4d (dòng 40d, ⑤ F3 / ① K5c): ô chọn em do nơi mở vẽ ("+ Task" dùng ô tìm mẫu A) — hộp giữ danh sách em, gửi, Hoàn tác. */
export type ChonEmTinhHinh = (p: { em: EmTinhHinh[]; setEm: Dispatch<SetStateAction<EmTinhHinh[]>>; luu: boolean }) => ReactNode;

export type CheDoHop =
  | { loai: 'bao'; em: EmTinhHinh[]; chonThem?: EmTinhHinh[]; chonEm?: ChonEmTinhHinh }
  | { loai: 'hoi'; em: { id: number; ten: string } | null; ds?: { id: number; ten: string; phu?: string }[]; gvcn: string | null }
  | { loai: 'sua'; x: TinhHinhView };

/** Đợt 71e: câu vừa lưu, theo id: `cu` = chữ danh sách còn giữ. Mở lại trước khi danh sách tải lại thì lấy câu vừa lưu, không tự báo xung đột với mình. */
const cauVuaLuu = new Map<number, { cu: string; moi: string }>();
const cauDangCo = (x: { id: number; noiDung: string }) => { const v = cauVuaLuu.get(x.id); return v?.cu === x.noiDung ? v.moi : x.noiDung; };

/**
 * HỘP NHỎ neo nút (việc ngắn → hộp, không panel): Báo tình hình (GV / QL → TVV, một hoặc nhiều em ≤ 8) · Hỏi tình hình (TVV / QL → GVCN) · Sửa.
 * Một ô chữ 10–500 ký tự có bộ đếm; lỗi lưu → ở lại hộp, giữ chữ. Gửi xong: toast Hoàn tác (≤ 2 phút máy chủ còn cho xoá hẳn).
 */
export function HopTinhHinh({ neo, che, homNay, onDong, onXong }: {
  neo: RefObject<HTMLElement | null>; che: CheDoHop; homNay: string; onDong: () => void; onXong: () => void;
}) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const [chu, setChu] = useState(che.loai === 'sua' ? cauDangCo(che.x) : '');
  const [em, setEm] = useState<{ id: number; ten: string; tvv: string | null }[]>(che.loai === 'bao' ? che.em : che.loai === 'hoi' && che.em ? [{ ...che.em, tvv: null }] : []);
  /* Chọn em: Báo tình hình ≤ 8 em; Hỏi tình hình một em (từ hồ sơ lớp chưa có em). */
  const chonThem = che.loai === 'bao' ? che.chonThem : che.loai === 'hoi' && !che.em ? che.ds?.map((x) => ({ ...x, tvv: null })) : undefined;
  const toiDaEm = che.loai === 'hoi' ? 1 : 8;
  const canEm = che.loai === 'bao' || che.loai === 'hoi';
  const [luu, setLuu] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [hoiBo, setHoiBo] = useState(false);   // S4-GD: hộp chung "Bỏ chữ đang gõ?" thay hộp gốc trình duyệt
  /* Đợt 71e: câu hỏi lúc mở hộp, và bản người khác vừa ghi. */
  const goc = useRef(che.loai === 'sua' ? cauDangCo(che.x) : '');
  const [trung, setTrung] = useState<{ bao: string; kia: string | null } | null>(null);
  const daDoi = chu.trim() !== goc.current;
  const chonEm = che.loai === 'bao' ? che.chonEm : undefined;
  const tieuDe = che.loai === 'bao' ? t('Báo tình hình học tập') : che.loai === 'hoi' ? t('Hỏi tình hình học tập')
    : che.x.chieu === 'gv_tvv' ? t('Sửa tình hình học tập') : t('Sửa câu hỏi');
  const nhanO = che.loai === 'hoi' || (che.loai === 'sua' && che.x.chieu === 'tvv_gvcn') ? t('Câu hỏi') : t('Nội dung');
  const ngan = chu.trim().length < TOI_THIEU;
  const dai = chu.length > TOI_DA;
  const gui = async () => {
    if (ngan || dai || trung || (canEm && !em.length)) return;
    setLuu(true); setLoi(null);
    try {
      if (che.loai === 'bao' || che.loai === 'hoi') {
        const r = await api.post<{ ids: number[]; viecSinh?: ViecSinh[] }>('/tinh-hinh', { chieu: che.loai === 'bao' ? 'gv_tvv' : 'tvv_gvcn', studentIds: em.map((e) => e.id), noiDung: chu.trim() });
        /* F04: Hoàn tác lô đọc kết quả từng em (máy chủ trả `ids` đúng thứ tự em gửi) — một phần lỗi thì nói em nào chưa rút, vì sao. */
        const cau = che.loai === 'bao' ? t('Đã gửi TVV · {n} HV', { n: r.ids.length }) : t('Đã gửi GVCN');
        const rut = () => hoanTacLo(r.ids.map((id, i) => ({ id, ten: em[i]?.ten ?? '' })), (u, b) => api.post(u, b)).then((k) => {
            if (k.loi.length) toast.push('error', t('Đã rút {n}/{m} · chưa rút: {ds}', { n: k.xong, m: k.tong, ds: k.loi.map((x) => `${x.ten} (${x.loi})`).join(', ') }));
            else toast.push('ok', t('Đã rút {n}/{m}', { n: k.xong, m: k.tong }));
            lamMoi(); onXong();
            return !k.loi.length;
          });
        lamMoi(); onXong(); onDong();
        /* Đợt 42e: hiện ngay khung việc của TVV / GVCN vừa sinh; không có việc xem được thì tin như trước. */
        if (!moVuaSinh(r.viecSinh, { chu: cau, hoan: rut })) toast.hoanTac(cau, () => void rut(), { key: 'tinh-hinh' });
        return;
      }
      await api.patch(`/tinh-hinh/${che.x.id}`, { noiDung: chu.trim(), noiDungCu: goc.current });
      cauVuaLuu.set(che.x.id, { cu: che.x.noiDung, moi: chu.trim() });
      toast.push('ok', t('Đã lưu'));
      lamMoi(); onXong(); onDong();
    } catch (e: any) {
      /* Đợt 71e (K9-L07): người khác vừa sửa câu hỏi → lấy bản đang lưu, hiện hai bản. Không đọc được thì giữ câu báo của máy chủ. */
      const moi = e?.status === 409 && che.loai === 'sua' ? await api.get<{ moTa: { noiDung: string } | null }>(`/giao-viec/tinh_hinh/${che.x.id}`).then((g) => g.moTa?.noiDung ?? null, () => null) : null;
      if (moi !== null && moi !== goc.current) setTrung({ bao: t('Ô này vừa có người sửa'), kia: moi }); else setLoi(e.message);
    } finally { setLuu(false); }
  };
  const [giuChu, setGiuChu] = useState(false);
  useEffect(() => { if (giuChu) { setGiuChu(false); void gui(); } }, [giuChu]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nhanBan = () => { goc.current = trung?.kia ?? ''; setTrung(null); return goc.current; };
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
          <dd className="m-0"><b className="font-semibold text-slate-100">{chenHan(che.loai === 'hoi' ? '{hang:tinh_hinh}' : '{hang:cn_4}')}</b> · {t('tới {ngay}', { ngay: ngayNgan(che.loai === 'hoi' ? addDaysIso(homNay, HAN_HANG.tinh_hinh - 1) : hanBaoPh(homNay, 'tinh_hinh')) })}</dd>
        </dl>
      )}
      <label className="grid gap-1.5">
        <span className="text-sm font-bold text-slate-100">{nhanO} <span className="text-bad">*</span></span>
        <textarea className={`field min-h-[96px] py-2 text-[14px] ${dai ? 'border-late-line' : ''}`} value={chu}
          readOnly={luu} aria-invalid={dai} onChange={(e) => setChu(e.target.value)} />
        {dai && <span role="alert" className="text-[13px] font-semibold text-late">{t('Quá {n} ký tự — bớt chữ để lưu', { n: chu.length - TOI_DA })}</span>}
      </label>
      {trung && <HaiBan {...trung} onGiu={() => { nhanBan(); setGiuChu(true); }} onDung={() => setChu(nhanBan())} />}
      {loi && <p role="alert" className="m-0 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-[13px] text-late" >⚠ {loi} · {t('Chữ của bạn vẫn còn.')}</p>}
      {/* GD-4b dòng quy chế: Q36 (GV báo) · Q63 (TVV hỏi) — ngay trên hàng nút của hộp. */}
      {(che.loai === 'bao' || che.loai === 'hoi') && <DongQuyChe px="px-0" qc={che.loai === 'bao' ? quyCheBaoTinhHinh() : quyCheHoiTinhHinh()} />}
      <div className="flex justify-end gap-2 border-t pt-2.5" style={{ borderColor: 'var(--line)' }}>
        <button type="button" className="btn max-sm:h-11 max-sm:flex-1" onClick={ngoai}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary max-sm:h-11 max-sm:flex-1" disabled={luu || ngan || dai || !!trung || (canEm && !em.length)} onClick={() => void gui()}
          title={luu ? undefined : canEm && !em.length ? t('Chọn HV trước') : ngan ? t('Cần ít nhất {n} ký tự', { n: TOI_THIEU }) : dai ? t('Tối đa {n} ký tự', { n: TOI_DA }) : undefined}>
          {luu ? t('Đang gửi…') : che.loai === 'bao' ? t('Gửi TVV') : che.loai === 'hoi' ? t('Gửi GVCN') : t('Lưu')}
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
 * PANEL CÔNG VIỆC "Tình hình học tập" của GVCN: khuôn chung — câu TVV hỏi là Mô tả, Kết quả là câu trả lời, Hoàn thành = gửi TVV (N137, N293).
 */
export function PanelHoiTinhHinh({ id, ten, lop, dau, onDong, onDaLam, onTiep }: {
  id: number; ten: string; lop: string | null; /** R4 P2: đầu panel từ dòng việc (hạn / quá hạn n ngày · tên em link · lớp). */ dau?: Parameters<typeof KhungPanel>[0]['dau']; onDong: () => void; onDaLam: () => void; onTiep?: (() => void) | null;
}) {
  const gv = useGiaoViec('tinh_hinh', id);
  return (
    /* TUYEN-1: hạn chỉ ở khối Phụ trách · Hạn — đầu panel không lặp ngày khi khối đã có. */
    <KhungPanel tieuDe={t('Tình hình học tập · TVV hỏi')} hocVien={ten} lop={lop} dau={dau && gv.g ? { ...dau, han: null } : dau} onDong={onDong}
      chan={chanViec({ onDong, onTiep, xem: gv.g && !gv.g.hoanThanh?.coThe ? chiXemAi(gv.g) : null })}>
      <div className="pt-4">
        {gv.g ? <ThanViec gv={gv} tenHv={ten} onDaDoi={onDaLam} />
          : gv.error ? <ErrorState message={gv.error.message} hint={gv.error.hint} status={gv.error.status} onRetry={gv.reload} /> : <Skeleton rows={4} />}
      </div>
    </KhungPanel>
  );
}
