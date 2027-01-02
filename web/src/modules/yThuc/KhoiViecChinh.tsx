import { useEffect, useState } from 'react';
import { TRAN_CHU_DAI } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';
import { DongHan } from '../../ui/DongHan.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { kemGio } from '../../../../shared/domain/hienThiNgay.ts';
import { useToast } from '../../ui/Toast.tsx';
import type { ChaSos, Tuyen } from './kieu.ts';
import { ChuNhe, OSoan } from '../../ui/ChuDinhDang.tsx';
import { HangAnh, useAnhO } from '../../ui/HangAnh.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { TrangThaiViec } from '../../ui/TrangThaiViec.tsx';

/** Đợt 42a: phối hợp đã xong, tuyến còn Case (người không xem được Case: máy chủ không gửi `conCase` → coi là đã đóng). */
export const chiConCase = (c: ChaSos): boolean => c.trangThai !== 'mo' && !c.thay && !c.conMo && !!c.conCase;

/**
 * N91 (chủ SP 30/11) — VIỆC CHÍNH "SOS · {HV}" đầu khối Tuyến Phối hợp SOS (mọi việc con thấy mô tả). GVCN / Head: bấm chữ mô tả là sửa, bấm hạn là gia hạn
 * (N97 — không nút Sửa / Gia hạn riêng; gia hạn KHÔNG dời hạn việc con). Đợt 42a (N479): tuyến tự đóng, không nút Hoàn thành; đã xong hoặc chỉ còn Case thì Mở lại + Hoàn tác.
 * Chỉ dùng mẫu sẵn có (khối viền nhạt, ô hạn `DongHan`, nút nhỏ) — overhaul v30 vẽ lại.
 */
export function KhoiViecChinh({ cha: goc, conMo }: { cha: ChaSos; /** theo Tuyến — cùng số với "Xong a/b". */ conMo: number }) {
  const ngayHan = useNgayHan();
  const [cha, setCha] = useState(goc);
  useEffect(() => setCha(goc), [goc]);
  const [sua, setSua] = useState(false);
  const [nd, setNd] = useState('');
  const [dang, setDang] = useState(false);
  const toast = useToast();
  /* N244: ảnh Mô tả việc chính (`gv_sos`) — tự tải khi khối hiện (chung request với panel việc chính nếu cùng mở). */
  const anh = useAnhO({ ownerType: 'gv_sos', ownerId: cha.attemptId, khoi: 'mo_ta', tenO: t('Mô tả việc chính') });
  const goAnh = () => cha.coTheSua;
  const goi = async (duong: string, body: Record<string, unknown>): Promise<boolean> => {
    setDang(true);
    try {
      setCha(await api.post<ChaSos>(`/phoi-hop-sos/luot/${cha.attemptId}/viec-chinh/${duong}`, body));
      invalidate('/my-work');
      return true;
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); return false; } finally { setDang(false); }
  };
  const moLai = () => void goi('hoan-thanh', { hoanTac: true }).then((ok) => { if (ok) toast.hoanTac(`${t('Mở lại')} · ${dich(cha.ten)}`, () => void goi('hoan-thanh', { nhanh: true })); });
  /* N292 ③: "Hoàn thành / Chưa hoàn thành" ở ô `TrangThaiViec`; dòng phụ chỉ còn điều riêng của việc chính. */
  const chiCase = chiConCase(cha);
  const trangThai = chiCase || cha.trangThai === 'xong' ? null : cha.trangThai === 'tu_xong' ? (cha.thay ? t('Thay bởi {mt}', { mt: `MT${cha.thay}` }) : t('Tự xong theo việc con')) : cha.veTam ? t('SOS về tạm, chờ đủ điểm') : t('Còn {n} việc con', { n: conMo });
  const daXong = cha.trangThai !== 'mo';   // N284: tự xong cũng là xong (máy chủ chặn Hoàn thành lần hai)
  const sua0 = cha.coTheSua && cha.trangThai !== 'xong';
  return (
    <section className="grid gap-2 rounded-khung border px-3 py-2" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }} aria-label={t('Việc chính')}>
      <div className="flex min-h-[28px] flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 className="m-0 text-[14px] font-bold">{t('Việc chính')} · {dich(cha.ten)}</h3>
        <span className="min-w-0 text-[13px] text-dim">{[cha.phuTrach?.ten ? t('Phụ trách {ten}', { ten: cha.phuTrach.ten }) : null, trangThai].filter(Boolean).join(' · ')}</span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {sua0 && !chiCase ? <DongHan gon han={cha.han} gio={cha.gio ?? null} hanMacDinh={cha.hanMacDinh} hanChon={cha.hanChon} suaDuoc
            onTaiLai={() => void api.get<Tuyen>(`/tuyen/phoi_hop/${cha.attemptId}`).then((x) => { if (x.cha) setCha(x.cha); }, () => {})}
            onLuu={async (han, hanCu, _ht, gio, gioCu) => { setCha(await api.post<ChaSos>(`/phoi-hop-sos/luot/${cha.attemptId}/viec-chinh/han`, { han, hanCu, gio, gioCu })); invalidate('/my-work'); }} />
            : cha.han && !chiCase ? <span className="text-[13px] text-dim tabular-nums">{t('Hạn {ngay}', { ngay: kemGio(ngayHan(cha.han), cha.gio) })}</span> : null}
          {daXong && <TrangThaiViec xong={!chiCase} moLai={chiCase} chu={t('Chỉ còn Case')} dang={dang} onClick={cha.coTheSua ? moLai : undefined} />}
          {!daXong && !conMo && !cha.veTam && <TrangThaiViec xong={false} dang={dang} onClick={cha.coTheSua ? () => void goi('hoan-thanh', { nhanh: true }) : undefined} />}
        </span>
      </div>
      {sua ? (
        <div className="grid gap-2">
          <OSoan anh={{ o: anh, coTheGo: goAnh }} toiDa={TRAN_CHU_DAI} thap value={nd} ariaLabel={t('Mô tả việc chính')} onChange={setNd} />
          <span className="flex flex-wrap gap-2 max-sm:grid">
            <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={dang}
              onClick={() => void goi('mo-ta', { moTa: nd.trim() || null, moTaCu: cha.moTaTuDong ? null : cha.moTa }).then((ok) => { if (ok) { anh.chot(); setSua(false); } })}>{dang ? t('Đang lưu…') : t('Lưu')}</button>
            <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={dang} onClick={() => { void anh.huyMoi(); setSua(false); }}>{t('Đóng')}</button>
          </span>
        </div>
      ) : cha.coTheSua ? (   /* chủ SP 09/12 trưa: Mô tả sửa được cả khi đã xong; hạn vẫn khoá */
        <button type="button" className="m-0 whitespace-pre-line break-words border-0 bg-transparent p-0 text-left text-sm" title={t('Bấm để sửa mô tả việc chính')}
          onClick={() => { setNd(cha.moTa ?? ''); setSua(true); }}>{cha.moTa ? <ChuNhe oDiem chu={cha.moTaTuDong ? dich(cha.moTa) : cha.moTa} /> : t('Chưa có mô tả')}</button>
      ) : cha.moTa && <div className="m-0 whitespace-pre-line break-words text-sm"><ChuNhe oDiem chu={cha.moTaTuDong ? dich(cha.moTa) : cha.moTa} /></div>}
      {!sua && cha.moTa && !cha.moTaTuDong && <div className="text-sm empty:hidden"><ChuDich anGoc chu={cha.moTa} nguon={{ bang: 'giao_viec_mo_ta', id: cha.attemptId, cot: 'sos' }} /></div>}
      {!sua && <HangAnh o={anh} coTheGo={goAnh} />}
    </section>
  );
}
