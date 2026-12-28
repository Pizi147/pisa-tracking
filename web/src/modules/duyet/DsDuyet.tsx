import { MuiChev } from '../../ui/HangNhom.tsx';
import { useMemo } from 'react';
import { NhanTrangThai } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { DauQuaHan } from '../../ui/Nhan.tsx';
import { TheYeuCau } from './TheYeuCau.tsx';
import { LichSuYeuCau } from './LichSuYeuCau.tsx';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { PHAN_LOAI_LABEL, mucHan, nhanThe, phanBietLan, ngay as ngayHien, tenTheYc, tomTatYeuCau, type TheYeuCauDto } from '@shared/domain/index.ts';

/**
 * CHO-DUYET-TAI-CHO (mockup v24 `cong-viec-gon.html` H1 · H2, chủ SP 24/11 — thay khối em + panel duyệt bên phải):
 * danh sách Chờ bạn duyệt nhóm theo loại; MỖI YÊU CẦU MỘT DÒNG = ô chọn · em + lớp · việc · nhãn · người gửi · hạn · mũi tên · [Từ chối] [Duyệt].
 * Bấm dòng → chi tiết mở NGAY DƯỚI dòng (`TheYeuCau dong`), không panel. Mọi dòng chung một bộ cột (subgrid, CSS `.dyc-*`): cột thẳng, nút sát lề phải.
 * Hạn luôn là ngày dd/mm/yyyy, chỉ tô màu CHỮ (không "quá hạn n ngày", không nền / badge).
 */
export type LenhDong = { id: number; loai: 'duyet' | 'tu-choi' | 'tra-loi'; n: number };
export type ChungDsDuyet = {
  mo: ReadonlySet<number>;
  dangO: ReadonlySet<number>;
  nhanId: number | null;
  lenh: LenhDong | null;
  dangGui: ReadonlySet<number>;
  toi: number | null;
  chon: (y: TheYeuCauDto) => { checked: boolean; onChange: (v: boolean) => void } | null;
  onBam: (y: TheYeuCauDto) => void;
  onNut: (y: TheYeuCauDto, loai: LenhDong['loai']) => void;
  onXong: (id: number, chu?: string, huy?: boolean, soLichSu?: number) => void;
  onO: (id: number, dang: boolean) => void;
  onThemPa: (caseId: number) => void;
  /** 42c: danh sách ở cột trái (thẻ `dangXem` mở ở cột phải); không có = mở tại dòng. */
  dangXem?: number | null;
  /** Lỗi 7 (25/11): lý do thẻ chưa duyệt / từ chối được ở lần gửi lô gần nhất — hiện ngay dưới dòng. */
  loi?: ReadonlyMap<number, string>;
};

/**
 * PR-05 (B1-11): nhóm = PHÂN LOẠI — CÙNG tên với chip lọc ở hàng trên (Học thuật · Ý thức · Dời lịch Test…; trước nhóm theo loại thẻ, chip theo phân loại: hai tên
 * cho một thứ). Thứ tự nhóm = thẻ đầu tiên của nhóm (máy chủ đã xếp quá hạn trước).
 */
const nhomCua = (y: TheYeuCauDto) => dich(PHAN_LOAI_LABEL[y.phanLoai]);
/** PR-05 (B1-11): "Xem thêm" cắt `n` thẻ đầu nhưng KHÔNG giấu trọn một nhóm — nhóm nào cũng hiện ít nhất thẻ đầu (số trên đầu nhóm vẫn đếm đủ, `tatCa`). */
export function catHien(ds: readonly TheYeuCauDto[], n: number): TheYeuCauDto[] {
  const da = new Set<string>();
  return ds.filter((y, i) => { const k = nhomCua(y); const dau = !da.has(k); da.add(k); return i < n || dau; });
}

/** 42c: thứ tự đang thấy = theo nhóm, trong nhóm giữ thứ tự máy chủ (quá hạn trước). */
export const theoNhom = (ds: readonly TheYeuCauDto[]): TheYeuCauDto[] => {
  const m = new Map<string, TheYeuCauDto[]>();
  for (const y of ds) { const k = nhomCua(y); m.set(k, [...(m.get(k) ?? []), y]); }
  return [...m.values()].flat();
};

export function DsDuyet({ ds, tatCa, ...c }: { ds: readonly TheYeuCauDto[]; /** Cả danh sách (trước "Xem thêm") — số trên đầu nhóm. */ tatCa?: readonly TheYeuCauDto[] } & ChungDsDuyet) {
  const { homNay } = useNgayNghiepVu();
  const nhom = useMemo(() => {
    const m = new Map<string, TheYeuCauDto[]>();
    for (const y of ds) { const k = nhomCua(y); m.set(k, [...(m.get(k) ?? []), y]); }
    const du = new Map<string, TheYeuCauDto[]>();
    for (const y of tatCa ?? ds) { const k = nhomCua(y); du.set(k, [...(du.get(k) ?? []), y]); }
    return [...m].map(([ten, the]) => [ten, the, du.get(ten) ?? the] as const);
  }, [ds, tatCa]);
  const lan = useMemo(() => phanBietLan(tatCa ?? ds), [ds, tatCa]);
  const cot = c.dangXem !== undefined;
  return (
    <div className="dyc"><div className={cot ? 'dyc2-ds' : 'dyc-ds'} aria-label={t('Yêu cầu chờ duyệt')}>
      {nhom.map(([ten, the, du]) => {
        const qua = du.filter((y) => y.trangThai === 'cho' && !!y.hanDuyet && y.hanDuyet < homNay).length;
        const gan = !qua && du.some((y) => y.trangThai === 'cho' && !!y.hanDuyet && mucHan(y.hanDuyet, homNay) === 'sap');   // N349
        return (
          <section key={ten} className="dyc-nhom" aria-label={ten}>
            <div className="dyc-dau"><h3>{ten}</h3><span>{t('{n} yêu cầu', { n: du.length }).split(/(\d+)/).map((x, i) => (gan && i === 1 ? <b key={i} className="dyc-gan">{x}</b> : x))}{qua > 0 && <> · <span className="dyc-qua">{t('{quaHan} quá hạn', { quaHan: qua })}</span></>}</span></div>
            {the.map((y) => (cot ? <DongCot key={y.id} y={y} lan={lan.get(y.id)} {...c} /> : <DongYc key={y.id} y={y} nhom={ten} lan={lan.get(y.id)} {...c} />))}
          </section>
        );
      })}
    </div></div>
  );
}

function DongYc({ y, nhom, lan, mo, dangO, nhanId, lenh, dangGui, toi, chon, onBam, onNut, onXong, onO, onThemPa, loi }: { y: TheYeuCauDto; nhom: string; lan?: { luc: string; lyDo: string } } & ChungDsDuyet) {
  const { homNay, ngan } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const cho = y.trangThai === 'cho';
  const choQuyet = cho && y.kieuNut !== 'nhac';
  const dangMo = mo.has(y.id);
  const khoa = dangO.has(y.id) || dangGui.has(y.id);
  const o = chon(y);
  const tieuDe = dich(y.tieuDe);
  /* PR-05 (B1-11): nhóm là phân loại (nhiều loại thẻ) — chỉ bỏ tiền tố trùng TÊN NHÓM, giữ tên loại ("Đề xuất PA · Speaking" trong nhóm Học thuật). */
  const viec = [nhom].map((p) => `${p} · `).find((p) => tieuDe.startsWith(p) && tieuDe.length > p.length);
  const viecHien = viec ? tieuDe.slice(viec.length) : tieuDe;
  const chip = y.loai === 'de_xuat_pa' || y.loai === 'giu_pa_gv';
  const lyDoBo = y.loai === 'bo_buoc_sos' && !dangMo ? (y.dong ?? []).map((x) => dich(x)).join(' · ') : '';   // N434 (khung ô 4): thấy lý do ngay ở dòng; xổ ra thì đã có ở "Đề xuất"
  const phu = [y.phu && dich(y.phu), lyDoBo].filter(Boolean).join(' · ') || null;
  const gui = y.nguoiXin ? (y.nguoiXinId != null && y.nguoiXinId === toi ? t('Bạn gửi') : t('{ten} gửi', { ten: y.nguoiXin })) : '';
  const tt = nhanThe(y);
  const muc = cho && y.hanDuyet ? mucHan(y.hanDuyet, homNay) : null;
  return (
    <div className="dyc-yc" id={`the-${y.id}`} data-mo={dangMo || undefined} data-nhan={nhanId === y.id || undefined}>
      <div className="dyc-dong" data-hd="cd-dong">
        <span className="dyc-chon">
          {o && <OChon y={y} o={o} />}
        </span>
        <button type="button" className="dyc-mo" aria-expanded={dangMo} onClick={() => onBam(y)} title={y.neuDuyet && !dangMo ? t('Nếu duyệt: {neuDuyet}', { neuDuyet: dich(y.neuDuyet) }) : undefined}>
          <span className="dyc-ai"><span className="ten-hv">{y.hocVien ?? y.lop ?? ''}</span>{y.hocVien && y.lop && <span className="dyc-lop">{y.lop}</span>}{y.sos && <span className="dyc-sos"><ChipSos tinh muc={y.sos.muc} kyNang={y.sos.kyNang} tam={y.sos.tam} dot={y.diemHv?.luot} ten={y.hocVien} /></span>}</span>
          <span className="dyc-vd"><span className="dyc-lop2">{y.lop ? `${y.lop} · ` : ''}</span>{viecHien}</span>
          <span className="dyc-duoi">
            {y.sos && <span className="dyc-sos2"><ChipSos tinh muc={y.sos.muc} kyNang={y.sos.kyNang} tam={y.sos.tam} dot={y.diemHv?.luot} ten={y.hocVien} /></span>}
            <span className="dyc-nh">{(phu || lan) && (chip && phu ? phu.split(' · ').map((p, i) => <span key={i} className="dyc-chip">{p}</span>) : [phu, lan && t('gửi {ngay}', { ngay: ngan(lan.luc) }), lan?.lyDo && `“${lan.lyDo}”`].filter(Boolean).join(' · '))}</span>
            <span className="dyc-lq" title={y.nguoiXin && y.vaiNguoiXin ? `${y.nguoiXin} · ${dich(y.vaiNguoiXin)}` : undefined}>{gui}</span>
          </span>
          {cho
            ? <span className="dyc-hn" data-muc={muc ?? undefined} title={y.hanDuyet ? ngayHien(y.hanDuyet) : undefined}>{muc === 'qua' && <DauQuaHan />}{y.hanDuyet ? ngayHan(y.hanDuyet) : ''}</span>
            /* PR-05 (B1-05): Đã xử lý ghi KẾT QUẢ duyệt (không nhãn chung "Cần làm / Xong") · ai quyết · ngày. Phía người duyệt thẻ từ chối là "Từ chối" (việc đã xong
               của họ — nhãn xám), "Bị từ chối" chỉ phía người xin. */
            : <span className="dyc-hn flex flex-wrap items-center justify-end gap-x-1.5">
              {y.trangThai === 'tu_choi' ? <NhanTrangThai t="da-huy" chu={t('Từ chối')} /> : <NhanTrangThai t={tt.t} chu={dich(tt.chu)} />}
              {(y.nguoiDuyet || y.xuLyLuc) && <span className="text-[12px]">{[y.nguoiDuyet, y.xuLyLuc && ngan(y.xuLyLuc)].filter(Boolean).join(' · ')}</span>}
            </span>}
          <MuiChev noi mo={dangMo} cl="dyc-xo" />
        </button>
        <span className="dyc-nut" data-yc-nut={y.id}>
          {!choQuyet ? null : y.kieuNut === 'duyet-tu-choi' ? <>
            <button type="button" className="btn" disabled={khoa} onClick={() => onNut(y, 'tu-choi')}>{t('Từ chối')}</button>
            <button type="button" className="btn btn-primary" disabled={khoa} onClick={() => onNut(y, 'duyet')}
              title={y.nguoiXinId != null && y.nguoiXinId === toi ? t('Bạn tự gửi · tự duyệt được') : undefined}>{dangGui.has(y.id) ? t('Đang lưu…') : t('Duyệt')}</button>
          </> : (
            <button type="button" className="btn btn-primary" disabled={khoa} onClick={() => onNut(y, 'tra-loi')}>{t('Trả lời')}</button>
          )}
        </span>
      </div>
      {loi?.get(y.id) && <LoiDong chu={loi.get(y.id)!} />}
      {dangMo && <>
        <TheYeuCau yc={y} dong lenh={lenh?.id === y.id ? lenh : undefined} onXong={onXong} onO={(d) => onO(y.id, d)} onThemPa={onThemPa} />
        {(y.soLichSu ?? 0) > 0 && <div className="dyc-ct" style={{ paddingTop: 0, borderTop: 0 }}><LichSuYeuCau id={y.id} n={y.soLichSu ?? 0} className="mt-0" /></div>}
      </>}
    </div>
  );
}

/** Ô tích của dòng (chỉ loại duyệt được nhiều). */
function OChon({ y, o }: { y: TheYeuCauDto; o: { checked: boolean; onChange: (v: boolean) => void } }) {
  return (
    <label className="relative inline-flex cursor-pointer max-sm:after:absolute max-sm:after:left-1/2 max-sm:after:top-1/2 max-sm:after:h-11 max-sm:after:w-11 max-sm:after:-translate-x-1/2 max-sm:after:-translate-y-1/2 max-sm:after:content-['']">
      <input type="checkbox" checked={o.checked} onChange={(e) => o.onChange(e.target.checked)} aria-label={t('Chọn: {tieuDe}', { tieuDe: dich(y.tieuDe) })} />
    </label>
  );
}
const LoiDong = ({ chu }: { chu: string }) => (
  <div role="alert" className="dyc-ct text-[13px] font-semibold text-late" style={{ paddingTop: 0, borderTop: 0 }}><span><span aria-hidden>⚠ </span>{chu}</span></div>
);

/** 42c (khung v75 màn 5): một dòng ở cột trái: ô tích · tên HV, lớp, hạn · việc · "cũ → mới". Không nút; bấm dòng thì thẻ mở bên phải. */
function DongCot({ y, lan, dangXem, nhanId, chon, onBam, loi }: { y: TheYeuCauDto; lan?: { luc: string; lyDo: string } } & ChungDsDuyet) {
  const { homNay, ngan } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const muc = y.hanDuyet ? mucHan(y.hanDuyet, homNay) : null, o = chon(y), { cu, moi } = tomTatYeuCau(y);
  return (
    <div className="dyc2-yc" id={`the-${y.id}`} data-mo={dangXem === y.id || undefined} data-nhan={nhanId === y.id || undefined}>
      <div className="dyc2-d" data-hd="cd-dong">
        <span className="dyc-chon">{o && <OChon y={y} o={o} />}</span>
        <button type="button" className="dyc2-mo" aria-current={dangXem === y.id || undefined} onClick={() => onBam(y)}>
          <span className="dyc2-dau"><b className="ten-hv">{y.hocVien ?? y.lop ?? ''}</b>{y.hocVien && y.lop && <span className="dyc-lop">{y.lop}</span>}
            <span className="dyc-hn" data-muc={muc ?? undefined}>{muc === 'qua' && <DauQuaHan />}{y.hanDuyet ? ngayHan(y.hanDuyet) : ''}</span></span>
          <span className="dyc2-viec">{tenTheYc(y).map((x) => dich(x)).join(' · ')}{lan && ` · ${t('gửi {ngay}', { ngay: ngan(lan.luc) })}${lan.lyDo ? ` · “${lan.lyDo}”` : ''}`}</span>
          <span className="dyc2-tom">{cu && <>{dichDu(cu)} <span aria-hidden>→</span><span className="sr-only">{t('thành')}</span> </>}<b>{dichDu(moi)}</b></span>
        </button>
      </div>
      {loi?.get(y.id) && <LoiDong chu={loi.get(y.id)!} />}
    </div>
  );
}
