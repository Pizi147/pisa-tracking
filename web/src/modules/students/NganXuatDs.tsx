import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { Khoi, KhungPanel } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { taiXlsx, type SheetXuat } from '../test/keHoach/taiXlsx.ts';
import { gioVnHm, COT_THEO_MAU, COT_XUAT_DS, MAU_XUAT_DS, VAI_XUAT_BC, cotXuatDs, type KhoaCotXuatDs, type MauXuatDs } from '@shared/domain/index.ts';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { t } from '@shared/i18n/index.ts';

type KetQua = { sheets: SheetXuat[]; tenTep: string; dem: { hocVien: number } };
type Nho = { mau: MauXuatDs; cot: KhoaCotXuatDs[] | null };
/** BAO-CAO-PH b: đếm trước của mẫu Báo cáo PH (`xemTruoc`). */
type DemBc = { ft: { lop: number; hocVien: number }; thuong: { lop: number; hocVien: number }; khongDot: string[]; emDu: number; tong: number };

const khoaNho = (uid: number | null) => `pisa.xuat-ds:${uid ?? 0}`;
function docNho(uid: number | null): Nho {
  try {
    const j = JSON.parse(localStorage.getItem(khoaNho(uid)) ?? 'null');
    return { mau: MAU_XUAT_DS.includes(j?.mau) ? j.mau : 'co-ban', cot: Array.isArray(j?.cot) ? j.cot : null };
  } catch { return { mau: 'co-ban', cot: null }; }
}

/**
 * NGĂN "XUẤT EXCEL DANH SÁCH HỌC VIÊN" (UI-HV-LOP, `dieu-chinh-cuoi.html` khu d — không cột tick): phạm vi (Bộ lọc hiện tại · Cả chi nhánh) · chọn cột.
 * Nhận ĐÚNG danh sách em trang đang hiện (`ids`) + chữ bộ lọc (`boLoc`, vào sheet "Thông tin xuất"); máy chủ kiểm quyền từng em.
 * Nhớ cột lần gần nhất (máy này). `macDinh` / `mauMacDinh` đặt sẵn cột của nơi gọi (Lịch thi: cột Kết luận + Ghi chú; Đang SOS: Theo dõi SOS).
 */
export function NganXuatDs({ ids, ca, boLoc, macDinh, mauMacDinh, onDong }: {
  /** `ca`: phạm vi rộng của trang (vd "Cả chi nhánh · 129") — có thì hiện lựa chọn thứ hai. `ids: null` = đang đọc lại (K4-L02). */
  ids: number[]; ca?: { nhan: string; ids: number[] | null; loi?: string; taiLai?: () => void }; boLoc: string; macDinh?: KhoaCotXuatDs[]; mauMacDinh?: MauXuatDs;
  onDong: () => void;
}) {
  const toast = useToast();
  const { session } = useSession();
  const uid = session?.user?.id ?? null;
  /* RA-LOI-0611: mẫu "Báo cáo PH" chỉ cho vai máy chủ cho xuất (`quyenBc.xuat`) — GV thấy mẫu thì chỉ ra số 0 + nút khoá. */
  const coBc = (session?.roles ?? []).some((r) => VAI_XUAT_BC.includes(r));
  const [nho] = useState(() => docNho(uid));
  const [pham, setPham] = useState<'loc' | 'ca'>('loc');
  const mau: MauXuatDs = mauMacDinh ?? nho.mau;
  const [cot, setCot] = useState<KhoaCotXuatDs[]>(() => macDinh ?? (mauMacDinh ? [...COT_THEO_MAU[mauMacDinh]] : nho.cot ?? [...COT_THEO_MAU[nho.mau]]));
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /* SUA-LOI-A1 (rà ngoài 25/11): "Thử lại" lặp ĐÚNG bước đã lỗi — đếm trước (Báo cáo PH) · xuất Báo cáo PH · xuất danh sách; tháng / phạm vi / cột giữ trong state. */
  const [buocLoi, setBuocLoi] = useState<'dem' | 'bc' | 'ds'>('ds');
  const [demLai, setDemLai] = useState(0);
  const [xong, setXong] = useState<string | null>(null);
  const dsId = pham === 'ca' && ca ? ca.ids ?? [] : ids;
  const dangDocCa = pham === 'ca' && !!ca && ca.ids === null;
  /* BAO-CAO-PH b (mockup f1, ghi chú L1): khối Mẫu — "Danh sách" giữ nguyên ngăn cũ; "Báo cáo PH" thay khối Cột bằng ô Tháng + bảng đếm. */
  const [loai, setLoai] = useState<'ds' | 'bc'>('ds');
  const { homNay } = useNgayNghiepVu();
  const dsThang = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(Number(homNay.slice(0, 4)), Number(homNay.slice(5, 7)) - 1 - i, 1)); return d.toISOString().slice(0, 7); });
  const [thang, setThang] = useState(() => homNay.slice(0, 7));
  const [dem, setDem] = useState<DemBc | null>(null);
  /* BC-PH-KY-NANG (PTA chốt 28/11): "Ghi điểm" như xuất một lớp — bỏ tick thì tệp không có điểm. */
  const [ghiDiem, setGhiDiem] = useState(true);
  const [banGoc, setBanGoc] = useState(false);
  useEffect(() => {
    if (loai !== 'bc' || !dsId.length) { setDem(null); setLoi(null); return undefined; }   // PTA rà #2162: lỗi đếm cũ không treo khi đổi sang phạm vi 0 HV
    let con = true;
    setDem(null); setLoi(null);   // RA-LOI-0611: đổi tháng / phạm vi đếm lại được thì bỏ câu lỗi lần trước
    api.post<DemBc>('/hoc-vien-lop/xuat-bao-cao-ph', { ids: dsId, thang, xemTruoc: true }).then((r) => { if (con) setDem(r); }, (e) => { if (con) { setBuocLoi('dem'); setLoi(e.message); } });
    return () => { con = false; };
  }, [loai, thang, pham, demLai, dangDocCa]);   // eslint-disable-line react-hooks/exhaustive-deps -- dsId theo pham
  const taiBc = async () => {
    if (busy || !dsId.length) return;
    setBusy(true); setLoi(null); setXong(null);
    try {
      const r = await api.post<KetQua & { khongDot: string[]; chuaDich?: number }>('/hoc-vien-lop/xuat-bao-cao-ph',
        { ids: dsId, thang, ...(ghiDiem ? {} : { ghiDiem: false }), ...(banGoc ? { banGoc: true } : {}) });
      await taiXlsx(r.sheets, r.tenTep, true);
      const gio = gioVnHm(new Date().toISOString());
      setXong(t('Đã tạo {tep} · {n} HV · {gio}', { tep: r.tenTep, n: r.dem.hocVien, gio })
        + (r.chuaDich ? ` · ${t('{n} đoạn chưa dịch được, chỉ có tiếng Anh', { n: r.chuaDich })}` : ''));
      toast.push('ok', t('Đã xuất {n} học viên — tệp {tep}', { n: r.dem.hocVien, tep: r.tenTep }));
    } catch (e: any) {
      setBuocLoi('bc'); setLoi(e.message ?? t('Chưa tạo được file.'));
    } finally {
      setBusy(false);
    }
  };
  const nhanThang = (ym: string) => t('Tháng {m} · {y}', { m: Number(ym.slice(5, 7)), y: ym.slice(0, 4) });
  const soBc = dem ? dem.ft.hocVien + dem.thuong.hocVien : 0;
  const batCot = (k: KhoaCotXuatDs) => { setCot((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k])); setXong(null); };
  const cotThuTu = cotXuatDs(mau, cot);

  const tai = async () => {
    if (busy || !dsId.length) return;
    setBusy(true); setLoi(null); setXong(null);
    try {
      const r = await api.post<KetQua>('/hoc-vien-lop/xuat', { ids: dsId, mau, cot: cotThuTu, boLoc: pham === 'ca' && ca ? ca.nhan : boLoc, pham: 'loc' });
      await taiXlsx(r.sheets, r.tenTep);
      try { localStorage.setItem(khoaNho(uid), JSON.stringify({ mau, cot: cotThuTu })); } catch { /* không nhớ được thì lần sau chọn lại */ }
      const gio = gioVnHm(new Date().toISOString());
      setXong(t('Đã tạo {tep} · {n} HV · {gio}', { tep: r.tenTep, n: r.dem.hocVien, gio }));
      toast.push('ok', t('Đã xuất {n} học viên — tệp {tep}', { n: r.dem.hocVien, tep: r.tenTep }));
    } catch (e: any) {
      setBuocLoi('ds'); setLoi(e.message ?? t('Chưa tạo được file.'));
    } finally {
      setBusy(false);
    }
  };
  const thuLai = () => { if (buocLoi === 'dem') setDemLai((x) => x + 1); else void (buocLoi === 'bc' ? taiBc() : tai()); };

  return (
    <KhungPanel hd="xuat-ds" tieuDe={t('Xuất Excel')} loai={t('Xuất')} onDong={onDong}
      chan={{
        huy: { onClick: onDong, nhan: t('Đóng') },
        chinh: loai === 'bc'
          ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !dem || !soBc} onClick={() => void taiBc()}>
            {busy ? t('Đang tạo file…') : t('Xuất {n} HV', { n: soBc })}</button>
          : <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !dsId.length || !cotThuTu.length} onClick={() => void tai()}>
          {busy ? t('Đang tạo file…') : t('Xuất {n} HV', { n: dangDocCa ? '…' : dsId.length })}</button>,
      }}>
      <p className="m-0 pt-3 text-sm text-slate-300">{t('Theo bộ lọc: {boLoc}', { boLoc })} · <b className="tabular-nums text-slate-100">{t('{n} HV', { n: ids.length })}</b></p>
      {/* "Danh sách" giữ mẫu theo góc trang (`mauMacDinh`) như cũ; vai không xuất được Báo cáo PH: không có khối Mẫu. */ coBc && (
        <Khoi tieuDe={t('Mẫu')}>
          <div role="radiogroup" aria-label={t('Mẫu')} className="flex flex-wrap gap-2">
            <Chon dang={loai === 'ds'} onChon={() => { setLoai('ds'); setXong(null); setLoi(null); }} nhan={t('Danh sách')} />
            <Chon dang={loai === 'bc'} onChon={() => { setLoai('bc'); setXong(null); setLoi(null); }} nhan={t('Báo cáo PH')} />
          </div>
        </Khoi>
      )}
      <Khoi tieuDe={t('Phạm vi')}>
        <div role="radiogroup" aria-label={t('Phạm vi')} className="flex flex-wrap gap-2">
          <Chon dang={pham === 'loc'} onChon={() => setPham('loc')} nhan={t('Bộ lọc hiện tại · {n}', { n: ids.length })} />
          {ca && <Chon dang={pham === 'ca'} onChon={() => setPham('ca')} nhan={`${ca.nhan} · ${ca.ids?.length ?? '…'}`} />}
        </div>
      </Khoi>
      {loai === 'bc' ? (
        <Khoi tieuDe={t('Tháng')}>
          <select className="field min-h-[44px] w-full max-w-[240px] sm:min-h-0" aria-label={t('Tháng')} value={thang} onChange={(e) => { setThang(e.target.value); setXong(null); }}>
            {dsThang.map((m) => <option key={m} value={m}>{nhanThang(m)}</option>)}
          </select>
          <dl className="m-0 mt-3 text-sm">
            {[
              [t('Lớp FT · đợt {thang}', { thang: t('Tháng {m}', { m: Number(thang.slice(5, 7)) }) }), dem && t('{l} lớp · {n} HV', { l: dem.ft.lop, n: dem.ft.hocVien })],
              [t('Lớp thường · đợt có hạn trong tháng {m}', { m: Number(thang.slice(5, 7)) }), dem && t('{l} lớp · {n} HV', { l: dem.thuong.lop, n: dem.thuong.hocVien })],
              [<span key="k" className="inline-flex items-center gap-1">{t('Không có đợt')}{dem && dem.khongDot.length > 0 && <NutLuat label={t('Lớp không có đợt')}>{dem.khongDot.join(', ')}</NutLuat>}</span>,
                dem && t('{l} lớp', { l: dem.khongDot.length })],
              [t('HV đủ mọi phần'), dem && `${dem.emDu}/${dem.tong}`],
            ].map(([k, v], i) => (
              <div key={i} className="flex items-center justify-between gap-3 border-t py-2 first:border-t-0" style={{ borderColor: 'var(--line)' }}>
                <dt className="text-slate-300">{k}</dt><dd className="m-0 font-semibold tabular-nums text-slate-100">{v ?? '…'}</dd>
              </div>
            ))}
          </dl>
          <label className="mt-1 flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-200 sm:min-h-[28px]">
            <input type="checkbox" checked={ghiDiem} onChange={(e) => { setGhiDiem(e.target.checked); setXong(null); }} />{t('Ghi điểm')}
          </label>
          {/* N232: mặc định nhận xét Anh + Việt; tick để chỉ giữ bản GV viết. */}
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-200 sm:min-h-[28px]">
            <input type="checkbox" checked={banGoc} onChange={(e) => { setBanGoc(e.target.checked); setXong(null); }} />{t('Chỉ tiếng Anh')}
          </label>
        </Khoi>
      ) : (
      <Khoi tieuDe={t('Cột')}>
        <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
          {(Object.keys(COT_XUAT_DS) as KhoaCotXuatDs[]).map((k) => (
            <label key={k} className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-200 sm:min-h-[28px]">
              <input type="checkbox" checked={cotThuTu.includes(k)} onChange={() => batCot(k)} />
              {k === 'diem' ? t('Điểm OVR · L · R · W1 · W2 · S') : k === 'dauVao' ? t('Đầu vào OVR · L · R · W1 · W2 · S · Grammar') : k === 'gmail' || k === 'target' ? COT_XUAT_DS[k] : t(COT_XUAT_DS[k])}
            </label>
          ))}
        </div>
      </Khoi>
      )}
      <p className="m-0 pt-2 text-xs text-slate-400">{t('Ghi vào nhật ký xuất')}</p>
      <div aria-live="polite" className="pt-2 text-sm">
        {busy && <p className="m-0 text-slate-300">{t('Đang tạo file · {n} HV…', { n: dsId.length })}</p>}
        {xong && <p className="m-0 text-slate-100">{xong}</p>}
        {loi && (
          <p role="alert" className="m-0 text-bad">
            {buocLoi === 'dem' ? t('Chưa đếm được.') : t('Chưa tạo được file.')} {loi} {t('Bộ lọc vẫn giữ.')} <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 sm:min-h-0" onClick={thuLai}>{t('Thử lại')}</button>
          </p>
        )}
        {dangDocCa && ca?.loi && <p role="alert" className="m-0 text-bad">{t('Không đọc được')} · {ca.loi} <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 sm:min-h-0" onClick={ca.taiLai}>{t('Thử lại')}</button></p>}
        {!dsId.length && !dangDocCa && <p className="m-0 text-slate-400">{t('Không có HV khớp bộ lọc.')}</p>}
      </div>
    </KhungPanel>
  );
}

function Chon({ dang, onChon, nhan }: { dang: boolean; onChon: () => void; nhan: string }) {
  return (
    <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm text-slate-100 sm:min-h-0 ${dang ? 'shadow-[inset_0_0_0_1px_var(--accent)]' : ''}`} style={{ borderColor: 'var(--line)' }}>
      <input type="radio" checked={dang} onChange={onChon} />{nhan}
    </label>
  );
}
