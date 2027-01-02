import { useCallback, useEffect, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { VIOLATION_CATEGORIES, laMonRieng, tenMonNgan, VIOLATION_CATEGORY_LABEL, bacDu, buocNgan, conXuLyDuoc, khongTangBac, laDongLs, mucHan, ngayNgan, ngayTheoGioVN, nutLichSu, type ViolationCategory } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { api } from '../../lib/api.ts';
import { gioNayCua } from '../../lib/dongHo.ts';
import { useApi } from '../../lib/useApi.ts';
import { BadgeDuKien, BacVp } from '../../ui/BadgeDuKien.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { MuiChev, MuiTenMo } from '../../ui/HangNhom.tsx';
import { BadgeMo, DauQuaHan, GioHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { OTvvTaiDong } from '../congViec/OGanTvv.tsx';
import { NhanDeXuat } from './DongViPham.tsx';
import { BuocGon, DaThuHoi, KEP, KetQuaHopDong, NutKhoiPhucLan, NutKhoiPhucRut, nhanLanCho, tuNut } from './DongYt31.tsx';
import { TuyenTaiHs } from './DongTuyenHs.tsx';
import { duongYThucHv, lamMoiYThucCua, type DongThoiGianYt, type TomTuyen, type YThucHocVien } from './kieu.ts';
import { NutXemThem } from '../../ui/PhanTrang.tsx';

/*
 * Đợt 40b (N494, khung `thiet-ke/v75` màn 7 và 6): VI PHẠM BỐN TẦNG, Cần xử lý · Đang chờ · Bậc · Lịch sử. Hồ sơ lớp và Hồ sơ HV dùng chung;
 * tầng nào do `tangCuaDong` (shared) quyết. Không gọi máy chủ khi vẽ (Tuyến tải khi bung).
 */

export type VpDongTg = Extract<DongThoiGianYt, { loai: 'vi-pham' }>;
export type XuLyDong = Extract<DongThoiGianYt, { loai: 'xu-ly' }>;
export const tenBac = (n: string) => bacDu(dich(n));   // N126 ③: nhãn ngắn RP 1.1 · WL1, một hàm
export const viPhamTheoId = (ds: readonly DongThoiGianYt[]) => new Map(ds.flatMap((x) => (x.loai === 'vi-pham' ? [[x.id, x] as const] : [])));

/** Vỏ một tầng. Có `onMo` thì gập được; `chinh` = tầng Cần xử lý (chữ to, viền đậm). */
export function TangVp({ ten, so, mo, onMo, dau, chinh, id, children }: { ten: string; so?: number; mo?: boolean; onMo?: () => void; dau?: ReactNode; chinh?: boolean; id?: string; children: ReactNode }) {
  const chu = <>{ten}{so != null && <BadgeMo so={so} />}</>;
  return (
    <section id={id} className={`card vp4-tang scroll-mt-24${chinh ? ' vp4-chinh' : ''}`} aria-label={ten}>
      <div className="vp4-tang-dau"><h3>{onMo ? <button type="button" className="vp4-tang-gap" aria-expanded={!!mo} onClick={onMo}>{chu}<MuiChev noi mo={!!mo} /></button> : chu}</h3>{dau}</div>
      {(!onMo || mo) && children}
    </section>
  );
}

const MON1: Record<string, string> = { listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', writing: 'W', speaking: 'S', pronunciation: 'P', grammar: 'G', listening_speaking: 'L+S', reading_writing: 'R+W' };
const monCua = (x: VpDongTg) => [...new Set((x.skills?.length ? x.skills : x.skill ? [x.skill] : []).map((k) => MON1[k] ?? (laMonRieng(k) ? tenMonNgan(null, k).replaceAll(' ', '\u00a0') : k.slice(0, 1).toUpperCase())))].join(' ') || null;
const Mon = ({ x }: { x: VpDongTg }) => { const m = monCua(x); return m && <span className="vp4-cac-mon">{m.split(' ').map((k) => <span key={k} className="vp4-mon">{k}</span>)}</span>; };
/** "Nhóm · Tên": nhóm chữ phụ; tên trùng nhóm thì chỉ nhóm. */
const TenVpDu = ({ x }: { x: VpDongTg }) => (x.viPham && x.viPham !== x.nhom ? <><em>{dichDu(x.nhom)}</em> · {x.viPham}</> : <>{dichDu(x.nhom)}</>);
/** "Khánh Linh": hai chữ cuối của tên, tên đủ ở `title`. */
const TenGon = ({ ten }: { ten: string | null }) => (ten ? <span title={ten}>{ten.split(' ').slice(-2).join(' ')}</span> : null);
export type MoVp = (v: VpDongTg, nut: HTMLElement) => void;
const NutVp = ({ x, dangMo, onMo, children }: { x: VpDongTg; dangMo: number | null; onMo: MoVp; children: ReactNode }) => (
  <button type="button" className="tai-cho vp4-ten" data-vp={x.id} aria-haspopup="dialog" aria-expanded={dangMo === x.id} onClick={(e) => onMo(x, e.currentTarget)}>{children}</button>
);

/** Hạn dd/mm/yy: màu theo `mucHan`, quá hạn thêm dấu. */
const Han = ({ han, gio, homNay }: { han: string | null | undefined; gio?: string | null; homNay: string }) => {
  if (!han) return <span className="vp4-han" />;
  const m = mucHan(han, homNay, gio, gioNayCua(homNay));
  return <span className={`vp4-han ${LOP_MUC_HAN[m]}`}>{m === 'qua' && <DauQuaHan />}{ngayNgan(han)}<GioHan gio={gio} /></span>;
};
/** Bấm chỗ trống trên dòng: chạy `onMo`. Bàn phím: dòng tự nhận Enter, Space. */
export const bamDong = (onMo: (() => void) | null | undefined, nhan: string) => !onMo ? {} : {
  role: 'button' as const, tabIndex: 0, 'aria-label': nhan, 'data-bam': '',
  onClick: (e: MouseEvent) => { if (!tuNut(e) && !window.getSelection()?.toString()) onMo(); },
  onKeyDown: (e: KeyboardEvent) => { if (tuNut(e) || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); onMo(); },
};
/** Bấm chỗ trống trên dòng một vi phạm = bấm tên vi phạm (bàn phím dùng chính nút tên). */
const bamTen = (e: MouseEvent<HTMLElement>) => { if (!tuNut(e) && !window.getSelection()?.toString()) e.currentTarget.querySelector<HTMLElement>('.vp4-ten')?.click(); };

/* ---------------------------------------------------------------- 1 · Cần xử lý */

/** Đầu cột tầng Cần xử lý. `mot`: một HV (Hồ sơ HV), không cột Học viên; `xem`: người xem không có nút. */
export const DauCan = ({ mot, xem }: { mot?: boolean; xem: boolean }) => (
  <li aria-hidden className="vp4-can vp4-dauc" data-mot={mot || undefined} data-xem={xem || undefined}>{!mot && <span>{t('Học viên')}</span>}<span><i>{t('Ngày')}</i>{t('Vi phạm')}</span><span className="vp4-han">{t('Hạn')}</span>{!xem && <span />}</li>
);
/** Một HV: các vi phạm chờ xử lý, câu phải xử lý, hạn, nút. `tom` (Hồ sơ HV): mũi mở bung Tuyến. */
export function DongCan({ id, ten, hv, vp, phai, han, choHead, homNay, nut, xem, toi, tom, onMo, dangMo, onMoVp, chon }: {
  id?: string; ten: string; hv?: ReactNode; vp: VpDongTg[]; phai: ReactNode; han: string | null; /** HV có lần xử lý đang chờ Head: vi phạm mới chưa có hạn. */ choHead?: boolean; homNay: string; nut: ReactNode; xem: boolean; toi: number | null;
  tom?: TomTuyen | null; onMo: (() => void) | null; dangMo: number | null; onMoVp: MoVp; chon?: boolean;
}) {
  const [mo, setMo] = useState(false);
  return (
    <li id={id} className="scroll-mt-24" data-chon={chon || undefined}>
      <div className="vp4-can" data-mot={!hv || undefined} data-xem={xem || undefined} {...bamDong(onMo, t('Mở việc Vi phạm · {ten}', { ten }))}>
        {hv && <div className="vp4-hv">{hv}</div>}
        <div className="min-w-0">
          <ul className="vp4-ds">{vp.map((v) => (
            <li key={v.id}>
              <NutVp x={v} dangMo={dangMo} onMo={onMoVp}><i>{ngayNgan(v.ngay)}</i><span><TenVpDu x={v} /></span></NutVp>
              <span className="vp4-phu"><Mon x={v} />{v.nguoiGhiId === toi ? t('Bạn ghi') : <TenGon ten={v.nguoiGhi} />}{!!v.soTep && <span role="img" aria-label={t('có tệp')}>{KEP}</span>}{v.deXuatNangBac && <NhanDeXuat />}</span>
            </li>
          ))}</ul>
          {phai && <p className="vp4-phai">{phai}</p>}
        </div>
        {!han && choHead ? <span className="vp4-han text-dim">{t('chờ Head')}</span> : <Han han={han} homNay={homNay} />}
        {!xem && <span className="vp4-nut">{nut}{tom && <MuiTenMo mo={mo} onMo={() => setMo((x) => !x)} nhan={t('Tuyến')} />}</span>}
      </div>
      {mo && tom && <div className="vp4-duoi"><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>}
    </li>
  );
}
export type LuatCho = 'phai' | 'phai-khac' | null;
/** Câu đỏ dưới danh sách: Head từ chối, đủ 3 trong 2 tuần, hoặc bắt buộc vì lý do khác. */
export const cauPhai = (luat: LuatCho, tuChoi: string | null | undefined): ReactNode => {
  const ds = [tuChoi && `${t('Head từ chối')} ${tenBac(tuChoi)}`, luat === 'phai' ? t('3 vi phạm trong 2 tuần, phải xử lý') : luat === 'phai-khac' && !tuChoi ? t('Phải xử lý') : null].filter(Boolean);
  return ds.length ? ds.map((x) => <span key={x as string} className="block">{x}</span>) : null;
};
/** Nút của GVCN ở dòng Cần xử lý; phải xử lý thì không có Chỉ ghi nhận. */
export const NutCan = ({ ten, luat, ban, onGhiNhan, onXuLy }: { ten: string; luat: LuatCho; ban: boolean; onGhiNhan: () => void; onXuLy: () => void }) => <>
  {!luat && <button type="button" className="btn" disabled={ban} aria-label={`${t('Chỉ ghi nhận')} · ${ten}`} onClick={onGhiNhan}>{t('Chỉ ghi nhận')}</button>}
  <button type="button" className="btn btn-primary" aria-label={`${t('Xử lý')} · ${ten}`} onClick={onXuLy}>{t('Xử lý')}</button>
</>;
/** N246 (2): "Chỉ ghi nhận" ngay trên dòng, mọi vi phạm chờ của HV, có Hoàn tác (máy chủ kiểm quyền và hạn). */
export function useChiGhiNhan(sau: () => void, classId?: number) {
  const toast = useToast();
  const [dang, setDang] = useState<number | null>(null);
  const ghi = async (sid: number, ten: string) => {
    const moi = () => { lamMoiYThucCua(classId ? { classId } : { studentIds: [sid] }); sau(); };
    setDang(sid);
    try {
      const r = await api.post<{ ids: number[] }>(`/students/${sid}/y-thuc/ghi-nhan`);
      moi();
      toast.hoanTac(t('Đã ghi nhận · {n} vi phạm · {ten}', { n: r.ids.length, ten }),
        () => void api.post(`/students/${sid}/y-thuc/ghi-nhan/hoan-tac`).then(moi, (e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))), { key: `ghi-nhan-${sid}` });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDang(null); }
  };
  return { dang, ghi };
}

/* ---------------------------------------------------------------- 2 · Đang chờ */

const khoangNgay = (ds: readonly VpDongTg[]) => {
  const n = ds.map((v) => v.ngay).sort(), g = (x: string) => ngayNgan(x);
  return !n.length ? null : n[0] === n[n.length - 1] ? g(n[0]) : `${g(n[0])} – ${g(n[n.length - 1])}`;
};
export const DauCho = ({ mot }: { mot?: boolean }) => (
  <li aria-hidden className="vp4-cho vp4-dauc" data-mot={mot || undefined}>{!mot && <span>{t('Học viên')}</span>}<span>{t('Xử lý / Vi phạm')}</span><span>{t('Đang chờ')}</span><span className="vp4-han">{t('Hạn')}</span>{mot && <span />}</li>
);
/**
 * Một dòng Đang chờ: một lần xử lý (chờ Head, chờ báo PH, chờ họp), hoặc một vi phạm bị trả lại / đã ghi nhận chưa quá 15 ngày (chữ mờ, N451).
 * "n vi phạm" bấm để xem tên từng vi phạm. `tom` + `bung` (Hồ sơ HV): bấm dòng bung Tuyến.
 */
export function DongDangCho({ x, tra, bac, id, hv, tom, bung, xin, phu, homNay, toi, nut, duoi, onMo, onMoXl, dangMo, onMoVp, chon, onGan }: {
  /** Vừa chọn TVV tại dòng: danh sách giữ nguyên chỗ các dòng. */ onGan?: () => void;
  x: DongThoiGianYt; tra: ReadonlyMap<number, VpDongTg>; /** Bậc HV đang có. */ bac: number; id?: string; hv?: ReactNode; tom: TomTuyen | null; bung?: boolean; /** Lần đang xin thu hồi. */ xin?: boolean; phu?: string | null;
  homNay: string; toi: number | null; nut?: ReactNode; duoi?: ReactNode; onMo?: (() => void) | null; onMoXl: (id: number) => void; dangMo: number | null; onMoVp: MoVp; chon?: boolean;
}) {
  const [mo, setMo] = useState(false);
  const [moVp, setMoVp] = useState(false);
  /* 43c: bước đang chờ là báo PH của HV chưa có TVV và người xem gán được (máy chủ `ganTvv`) → ô Chọn TVV ngay ở dòng; gán xong ô còn đó cho "✓ Đã lưu · Hoàn tác". */
  const [vuaGan, setVuaGan] = useState<number | null>(null);
  const o = tom?.dangO, canGan = o?.ganTvv && o.viec?.loai === 'bao_ph' ? o.viec.id : vuaGan;
  const cacVp = x.loai === 'xu-ly' ? x.viPhamIds.flatMap((i) => tra.get(i) ?? []) : [];
  const bam = x.loai === 'xu-ly' ? bamDong(bung && tom ? () => setMo((c) => !c) : onMo, `${tenBac(x.nhan)} · ${x.ten}`) : { onClick: bamTen, 'data-bam': '' };
  const nhat = x.loai === 'vi-pham' && !x.traLai;
  return (
    <li id={id} className="scroll-mt-24" data-chon={chon || undefined} data-nhat={nhat || undefined}>
      <div className="vp4-cho" data-mot={!hv || undefined} aria-expanded={bung && tom && x.loai === 'xu-ly' ? mo : undefined} {...bam}>
        {hv && <div className="vp4-hv ngang">{hv}</div>}
        {x.loai === 'xu-ly' ? <>
          <span className="vp4-cach">
            <span className="vp4-dong1">{xin ? t('Xin thu hồi {nhan}', { nhan: tenBac(x.nhan) }) : x.status === 'cho_duyet' ? (khongTangBac(x.kind, bac) ? <span title={t('Chờ Head duyệt')}>{t('Không nâng bậc VP')}</span> : <BadgeDuKien nhan={x.nhan} />) : x.status === 'thu_hoi' ? <><DaThuHoi onMo={() => onMoXl(x.id)} /> {tenBac(x.nhan)}</>
              : <button type="button" className="tai-cho" title={dich(x.nhan)} aria-label={t('Xem lần xử lý · {nhan}', { nhan: tenBac(x.nhan) })} onClick={() => onMoXl(x.id)}>{tenBac(x.nhan)}</button>}</span>
            <small><button type="button" className="tai-cho" data-vp={x.viPhamIds.join(' ')} aria-expanded={moVp} disabled={!cacVp.length} onClick={() => setMoVp((c) => !c)}>{[t('{n} vi phạm', { n: x.soViPham }), khoangNgay(cacVp)].filter(Boolean).join(' · ')}</button>{phu && ` · ${phu}`}</small>
          </span>
          <span className="vp4-cach">{xin ? t('Head duyệt thu hồi') : canGan && o ? <><span>{dich(buocNgan(o.ten))}</span><OTvvTaiDong key={canGan} viecId={canGan} studentId={x.studentId} ten={x.ten} onGan={(co) => { setVuaGan(co ? canGan : null); onGan?.(); }} /></>
            : tom?.dangO ? <BuocGon tom={tom} /> : nhanLanCho(x)}</span>
          <Han han={tom?.dangO?.han} gio={tom?.dangO?.gio} homNay={homNay} />
        </> : <>
          <span className="vp4-cach"><NutVp x={x} dangMo={dangMo} onMo={onMoVp}>{x.viPham || dichDu(x.nhom)}</NutVp><small><Mon x={x} />{[x.viPham && x.viPham !== x.nhom ? dichDu(x.nhom) : null, ngayNgan(x.ngay)].filter(Boolean).join(' · ')}</small></span>
          <span className="vp4-cach">{x.traLai ? t('Chờ GV sửa') : !x.chiNhac ? t('Đã ghi nhận') : x.nhacPh ? t('Đang trao đổi PH') : t('Nhắc nhở')}
            <small>{x.traLai ? [x.traLai.nguoi, x.traLai.lyDo].filter(Boolean).join(': ') : x.nguoiGhiId === toi ? t('Bạn ghi') : x.nguoiGhi && t('{ten} ghi', { ten: x.nguoiGhi })}</small></span>
          {hv ? <span className="vp4-nut">{nut}</span> : <span />}
        </>}
        {!hv && <span className="vp4-nut">{nut}{bung && tom && x.loai === 'xu-ly' && <MuiChev noi mo={mo} />}</span>}
      </div>
      {moVp && <ul className="vp4-ds vp4-duoi">{cacVp.map((v) => (
        <li key={v.id}><NutVp x={v} dangMo={dangMo} onMo={onMoVp}><i>{ngayNgan(v.ngay)}</i><span><TenVpDu x={v} /></span></NutVp><span className="vp4-phu"><Mon x={v} />{v.nguoiGhiId === toi ? t('Bạn ghi') : <TenGon ten={v.nguoiGhi} />}{!!v.soTep && <span role="img" aria-label={t('có tệp')}>{KEP}</span>}</span></li>
      ))}</ul>}
      {duoi}
      {mo && tom && <div className="vp4-duoi"><TuyenTaiHs loai={tom.loai} khoa={tom.khoa} /></div>}
    </li>
  );
}

/* ---------------------------------------------------------------- 4 · Lịch sử */

/** Nút của một dòng Lịch sử hoặc Đang chờ, theo `nutLichSu`. */
export function NutDongLs({ x, canManage, ban, onXuLy, onKhoiPhucLan, onXong }: { x: DongThoiGianYt; canManage: boolean; ban: boolean; onXuLy: (x: VpDongTg) => void; onKhoiPhucLan: (x: XuLyDong) => void; onXong: () => void }) {
  if (x.loai === 'xu-ly') return x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={ban} onClick={() => onKhoiPhucLan(x)} />;
  const nut = nutLichSu(x, conXuLyDuoc([x], x.id), canManage);
  return nut === 'khoi-phuc' ? <NutKhoiPhucRut id={x.id} ten={x.viPham} onXong={onXong} />
    : nut === 'xu-ly' ? <button type="button" className="btn btn-sm" aria-label={`${t('Xử lý')} · ${x.viPham}`} onClick={() => onXuLy(x)}>{t('Xử lý')}</button> : null;
}
const coNut = (x: DongThoiGianYt, canManage: boolean) => (x.loai === 'xu-ly' ? !!x.coTheKhoiPhuc : !!nutLichSu(x, conXuLyDuoc([x], x.id), canManage));

type DaXoa = NonNullable<YThucHocVien['daXoa']>[number];
type DsLsProps = {
  dong: DongThoiGianYt[]; tra: ReadonlyMap<number, VpDongTg>; canManage: boolean; nut: (x: DongThoiGianYt) => ReactNode;
  dangMo: number | null; onMoVp: MoVp; onMoXl: (id: number) => void; /** N406 ②: vi phạm đã xoá (Hồ sơ HV), đứng đúng ngày, không tính vào số. */ daXoa?: DaXoa[]; nutXoa?: (x: DaXoa) => ReactNode;
  /** Có (N641): một nhóm HV của lớp. Hàng tên cột và "Xem thêm" do tầng vẽ; cột nút theo cả tầng để mọi nhóm thẳng cột. */ cotNut?: boolean;
};
/** "Thiếu bài tập ×3": gộp theo tên. */
const gopTen = (ds: readonly string[]) => [...ds.map(dichDu).reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
const phu = (...ds: (string | null | undefined | false)[]) => { const x = ds.filter(Boolean); return x.length > 0 && <small>{x.join(' · ')}</small>; };
const phuMon = (x: VpDongTg, ...ds: (string | null | undefined | false)[]) => { const chu = ds.filter(Boolean).join(' · '); return (monCua(x) || chu) && <small><Mon x={x} />{chu}</small>; };
const daBaoPh = (b: { trangThai: string; ngay: string | null } | null | undefined) => (b?.trangThai === 'xong' && b.ngay ? t('Đã báo PH {ngay}', { ngay: ngayNgan(b.ngay) }) : b?.trangThai === 'mo' ? t('chưa báo PH') : null);

const TRANG = 10;
const DauLs = ({ nut }: { nut: boolean }) => <li aria-hidden className="vp4-ls vp4-dauc" data-nut={nut || undefined}><span>{t('Ngày')}</span><span>{t('Vi phạm')}</span><span>{t('Người ghi')}</span><span>{t('Kết quả')}</span>{nut && <span />}</li>;
/** Các dòng Lịch sử của một HV: 10 dòng rồi "Xem thêm n". Dòng lớp / lộ trình cũ mờ, ghi mã lớp dưới ngày. */
export function DsLichSu({ dong, tra, canManage, nut, dangMo, onMoVp, onMoXl, daXoa = [], nutXoa, cotNut }: DsLsProps) {
  const [het, setHet] = useState(false);
  const cot = { 'data-nut': (cotNut ?? (daXoa.length > 0 || dong.some((x) => coNut(x, canManage)))) || undefined };
  const veVp = (x: VpDongTg) => (
    <li key={`v${x.id}`} className="vp4-ls" {...cot} data-cu={x.trongChuoi === false || undefined} data-bam="" onClick={bamTen}>
      <span className="vp4-ngay">{ngayNgan(x.ngay)}{x.trongChuoi === false && <small>{x.lopCu || t('Lớp cũ')}</small>}</span>
      <span className="vp4-cach"><span className={x.rutLuc ? 'line-through' : undefined}><NutVp x={x} dangMo={dangMo} onMo={onMoVp}><TenVpDu x={x} /></NutVp></span>{phuMon(x, x.khongXuLy && t('Lý do: {lyDo}', { lyDo: x.khongXuLy.lyDo }), daBaoPh(x.nhacPh))}</span>
      <TenGon ten={x.nguoiGhi} />
      <span className="vp4-cach">{x.rutLuc ? t('Đã rút · GV không phản hồi') : x.khongXuLy ? t('Không xử lý') : x.chiNhac ? t('Nhắc nhở') : x.trangThai === 'moi' ? t('Chờ xử lý') : t('Đã ghi nhận')}
        {phu(x.rutLuc ? ngayNgan(x.rutLuc) : x.khongXuLy ? ngayNgan(x.khongXuLy.luc) : x.xemBoi !== x.nguoiGhi && x.xemBoi)}</span>
      {cot['data-nut'] && <span className="vp4-nut">{nut(x)}</span>}
    </li>
  );
  const veXl = (x: XuLyDong) => {
    /* Đợt 61 (ý 57): cột Ngày của dòng này là ngày xử lý; vi phạm khác ngày thì ghi rõ cả hai. */
    const vp = x.viPhamIds.flatMap((i) => tra.get(i) ?? []), ngayVp = [...new Set(vp.map((v) => v.ngay))].sort(), khacNgay = ngayVp.some((d) => d !== x.ngay), nguoiGhi = [...new Set(vp.flatMap((v) => v.nguoiGhi ?? []))];
    return (
      <li key={`x${x.id}`} className="vp4-ls" {...cot} data-cu={x.trongChuoi === false || undefined} data-bam="" onClick={bamTen}>
        <span className="vp4-ngay">{ngayNgan(x.ngay)}{khacNgay && <small>{t('Xử lý')}</small>}{x.trongChuoi === false && <small>{vp.find((v) => v.lopCu)?.lopCu || t('Lớp cũ')}</small>}</span>
          <span className="vp4-cach"><button type="button" className="tai-cho vp4-ten" data-vp={x.viPhamIds.join(' ')} title={t('Xem lần xử lý')} onClick={() => onMoXl(x.id)}>
          {vp.length === 1 ? <TenVpDu x={vp[0]} /> : gopTen(vp.length ? vp.map((v) => v.nhom || v.viPham) : x.tenViPham) || t('{n} vi phạm', { n: x.soViPham })}</button>
          {khacNgay && <small>{t('Vi phạm {ngay}', { ngay: ngayVp.map(ngayNgan).join(', ') })}</small>}{phu(daBaoPh(x.baoPh), !!x.soTep && t('{soTep} tệp', { soTep: x.soTep }))}
          {x.baoPh?.lan?.noiDung && <small>{t('Kết quả: {x}', { x: '' })}<ChuDich chu={x.baoPh.lan.noiDung} nguon={{ bang: 'viec_bao_ph_lan', id: x.baoPh.id, cot: 'ghi_chu' }} /></small>}{x.ketQuaHop && <small><KetQuaHopDong kq={x.ketQuaHop} lan={x.id} /></small>}</span>
        {nguoiGhi.length > 1 ? <span title={nguoiGhi.join(', ')}>{t('{n} người', { n: nguoiGhi.length })}</span> : <TenGon ten={nguoiGhi[0] ?? null} />}
        <span className="vp4-cach">{x.status === 'thu_hoi' ? <DaThuHoi onMo={() => onMoXl(x.id)} /> : x.status === 'cho_duyet' ? <BadgeDuKien nhan={x.nhan} /> : <span className="flex"><BacVp nho nhan={x.nhan} title={dich(x.nhan)} doc={t('Xem lần xử lý · {nhan}', { nhan: tenBac(x.nhan) })} onMo={() => onMoXl(x.id)} /></span>}
          {phu(x.status === 'thu_hoi' || x.status === 'done' ? x.nguoi : dich(x.statusLabel))}</span>
        {cot['data-nut'] && <span className="vp4-nut">{nut(x)}</span>}
      </li>
    );
  };
  const veXoa = (x: DaXoa) => (
    <li key={`r${x.thungRacId}`} className="vp4-ls" {...cot}>
      <span className="vp4-ngay">{ngayNgan(x.ngay)}</span>
      <span className="vp4-cach"><span className="line-through">{dichDu(x.nhom)}{x.viPham && x.viPham !== x.nhom ? <> · {x.viPham}</> : null}</span>{x.mon && <small><span className="vp4-cac-mon">{x.mon.split(' · ').map((k) => <span key={k} className="vp4-mon">{k}</span>)}</span></small>}</span><span />
      <span className="vp4-cach">{t('Đã xoá {ngay}', { ngay: ngayNgan(ngayTheoGioVN(x.xoaLuc) ?? x.xoaLuc.slice(0, 10)) })}{phu(x.xoaBoi)}</span>
      <span className="vp4-nut">{nutXoa?.(x)}</span>
    </li>
  );
  /* Thứ tự máy chủ (mới nhất trước) giữ nguyên; vi phạm đã xoá chen đúng ngày. */
  const ds = [...dong.map((x) => ({ ngay: x.ngay, ve: () => (x.loai === 'vi-pham' ? veVp(x) : veXl(x)) })), ...daXoa.map((x) => ({ ngay: x.ngay, ve: () => veXoa(x) }))];
  if (daXoa.length) ds.sort((a, b) => b.ngay.localeCompare(a.ngay));
  if (cotNut !== undefined) return <ul>{ds.map((x) => x.ve())}</ul>;
  return <>
    <ul>
      <DauLs nut={!!cot['data-nut']} />
      {(het ? ds : ds.slice(0, TRANG)).map((x) => x.ve())}
    </ul>
    {ds.length > TRANG && <NutXemThem n={ds.length - TRANG} mo={het} onBam={() => setHet((x) => !x)} />}
  </>;
}

type LocNhom = { nhomVp: string; onNhom: (x: string) => void };
/** Lọc theo mọi nhóm của vi phạm; lần xử lý theo các vi phạm của lần. */
const theoNhom = (ds: DongThoiGianYt[], tra: DsLsProps['tra'], nhomVp: string) => (!nhomVp ? ds : ds.filter((x) => (x.loai === 'vi-pham' ? [x] : x.viPhamIds.flatMap((i) => tra.get(i) ?? [])).some((v) => (v.categories ?? [v.category]).includes(nhomVp))));
/** Vỏ tầng Lịch sử: số và ô lọc nhóm. Lọc không ra gì (`rong`) thì ô lọc vẫn còn. */
const TangLs = ({ so, rong, nhomVp, onNhom, loc, children }: LocNhom & { so: number; rong: boolean; loc?: ReactNode; children: ReactNode }) => (
  <TangVp ten={t('Lịch sử')} so={so || undefined} dau={<span className="vp4-tang-phai">{loc}
    <select className="field" aria-label={t('Nhóm vi phạm')} value={nhomVp} onChange={(e) => onNhom(e.target.value)}>
      <option value="">{t('Mọi nhóm')}</option>
      {VIOLATION_CATEGORIES.map((c) => <option key={c} value={c}>{dich(VIOLATION_CATEGORY_LABEL[c as ViolationCategory])}</option>)}
    </select></span>}>
    {rong && <p className="vp4-rong">{nhomVp ? t('Không có vi phạm thuộc nhóm này') : t('Không có mục nào khớp')}</p>}
    {children}
  </TangVp>
);

/** Tầng Lịch sử của một HV (Hồ sơ HV): `dong` là mọi dòng của tầng, lọc nhóm ở đây. */
export function LichSuVp({ nhomVp, onNhom, loc, ...o }: Omit<DsLsProps, 'cotNut'> & LocNhom & { loc?: ReactNode }) {
  const dong = theoNhom(o.dong, o.tra, nhomVp), daXoa = o.daXoa?.filter((x) => !nhomVp || x.categories.includes(nhomVp)), rong = !dong.length && !daXoa?.length;
  return <TangLs so={dong.length} rong={rong} nhomVp={nhomVp} onNhom={onNhom} loc={loc}>{!rong && <DsLichSu key={nhomVp} {...o} dong={dong} daXoa={daXoa} />}</TangLs>;
}

/** Một HV ở tầng Lịch sử của lớp. `thieu`: số mục bảng lớp đã cắt (trần 150 dòng), đọc đủ khi bấm "Xem thêm". */
export type EmLs = { sid: number; dau: ReactNode; ten: string; dong: DongThoiGianYt[]; thieu: number; chon: boolean };
type NhomLsProps = Omit<DsLsProps, 'cotNut' | 'daXoa' | 'nutXoa'> & Omit<EmLs, 'dong'> & { cotNut: boolean; so: number; /** Bộ lọc đang đặt; đổi bộ lọc thì nhóm về 3 mục. */ khoa: string; onDu: (sid: number, dong: DongThoiGianYt[] | null) => void };
const MOI_HV = 3;
function NhomLs({ sid, dau, ten, thieu, chon, so, khoa, onDu, ...o }: NhomLsProps) {
  const [moO, setMoO] = useState<string | null>(null), mo = moO === khoa;
  const [doc, setDoc] = useState(false);
  const { data, error, reload } = useApi<YThucHocVien>(doc ? duongYThucHv(sid) : null, [sid]);   // cùng URL hồ sơ HV
  useEffect(() => { if (!data) return; onDu(sid, data.dongThoiGian); return () => onDu(sid, null); }, [data, sid, onDu]);
  const n = Math.max(0, o.dong.length - MOI_HV) + thieu;
  if (!o.dong.length && !thieu && !mo) return null;
  return (
    <section id={`yt-ls-${sid}`} className="vp4-nhom scroll-mt-24" aria-label={ten} data-chon={chon || undefined}>
      <div className="vp4-nhom-dau">{dau}{so > 0 && <BadgeMo so={so} />}</div>
      {o.dong.length > 0 && <DsLichSu {...o} dong={mo ? o.dong : o.dong.slice(0, MOI_HV)} />}
      {mo && thieu > 0 && (error ? <LoiTaiNho chu={t('Không tải được lịch sử.')} onRetry={reload} className="px-4 py-2" /> : <div className="px-4 py-2"><Skeleton rows={2} /></div>)}
      {mo && !o.dong.length && !thieu && <p className="vp4-rong">{t('Không có mục nào khớp')}</p>}
      {n > 0 && <NutXemThem gon n={n} mo={mo} onBam={() => { setMoO(mo ? null : khoa); if (thieu) setDoc(true); }} />}
    </section>
  );
}
/** N641: tầng Lịch sử của lớp, mỗi HV một nhóm mở sẵn, HV có mục gần nhất đứng trước. `hopDong`: lọc từng dòng ("Tôi ghi"); `em[].dong` đã lọc sẵn. */
export function LichSuLop({ em, tra, hopDong, nhomVp, onNhom, ...o }: Omit<DsLsProps, 'dong' | 'cotNut' | 'daXoa' | 'nutXoa'> & LocNhom & { em: EmLs[]; hopDong?: (x: DongThoiGianYt, tra: DsLsProps['tra']) => boolean }) {
  const [du, setDu] = useState<ReadonlyMap<number, DongThoiGianYt[]>>(new Map());
  const onDu = useCallback((sid: number, ds: DongThoiGianYt[] | null) => setDu((c) => { const m = new Map(c); if (ds) m.set(sid, ds); else m.delete(sid); return m; }), []);
  const dangLoc = !!nhomVp || !!hopDong;
  const cac = em.map((e) => {
    const het = du.get(e.sid), traEm = het ? viPhamTheoId(het) : tra, trenBang = theoNhom(e.dong, tra, nhomVp);
    const dong = het ? theoNhom(het.filter((x) => laDongLs(x) && (!hopDong || hopDong(x, traEm))), traEm, nhomVp) : trenBang, thieu = het ? 0 : e.thieu;
    /* Đang lọc thì chưa biết mục bị cắt có khớp không: số chỉ tính mục đã thấy. Thứ tự theo bảng lớp, đọc thêm thì nhóm không nhảy chỗ. */
    return { ...e, tra: traEm, dong, thieu, so: dong.length + (dangLoc ? 0 : thieu), moc: trenBang[0]?.ngay ?? '' };
  }).sort((a, b) => b.moc.localeCompare(a.moc));
  const cotNut = cac.some((e) => e.dong.some((x) => coNut(x, o.canManage))), rong = !cac.some((e) => e.dong.length || e.thieu);
  return (
    <TangLs so={cac.reduce((n, e) => n + e.so, 0)} rong={rong} nhomVp={nhomVp} onNhom={onNhom}>
      {!rong && <ul><DauLs nut={cotNut} /></ul>}
      {cac.map(({ moc: _, ...e }) => <NhomLs key={e.sid} {...o} {...e} cotNut={cotNut} khoa={`${nhomVp}|${!!hopDong}`} onDu={onDu} />)}
    </TangLs>
  );
}
