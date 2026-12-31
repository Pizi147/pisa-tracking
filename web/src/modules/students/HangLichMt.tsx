import { useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { addDaysStr, fmtBand } from '../../lib/format.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { ErrorState, Skeleton, Status } from '../../ui/ui.tsx';
import { OMt } from '../../ui/OMt.tsx';
import { HopKhoiPhucKetQua, HopKhoiPhucMt } from '../test/keHoach/HopKhoiPhucKetQua.tsx';
import { khoiPhucMt, xoaMt } from '../test/keHoach/xoaMt.ts';
import { DaiODiemLon, type LichKn } from '../fasttrack/ODiemLon.tsx';
import { nguCanhChiTiet } from '../fasttrack/HopNhapDiem.tsx';
import { useSaveScore } from '../fasttrack/ScoreEntry.tsx';
import { duongDotTest, tuanLich, type KetQuaHuy, type KyNangKH, type OKyNang } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const HopKyNang = lazyHop(() => import('../test/keHoach/HopKyNang.tsx').then((x) => x.HopKyNang));

/** Một hàng của bảng lịch MT — khớp `HangLichMt` của `server/src/keHoach/keHoachTest.ts` (`GET /cycles/:id/suggested-mocks`). */
export type HangMt = {
  attemptNo: number; studyWeek: number | null; periodId: number | null; weekStart: string | null; code: string | null;
  existingAttemptId: number | null; existingPeriodId: number | null; existingSource: 'auto' | 'manual' | null; locked: boolean;
  /** Áp lịch sẽ tạo / xếp lượt này — máy chủ tính (`xepTheoDeXuat`): chỉ lượt chưa có lịch, tuần đề xuất chưa qua (chủ SP 10/11). */
  apDuoc: boolean;
  luot: {
    attemptId: number; trangThai: 'chua-xep' | 'da-xep' | 'co-diem' | 'lich-su' | 'huy'; lichSu: boolean; kyVong: number | null;
    kyNang: Array<{ skill: KyNangKH; periodId: number | null; weekStart: string | null; coDiem: boolean; daThi: boolean; batBuoc: boolean }>;
    kn: Partial<Record<KyNangKH, OKyNang>>;
    /** T2 (PR-MTa): kết quả đã huỷ do dời vượt, còn khôi phục được — `null` khi không có. */
    ketQuaHuy?: KetQuaHuy | null;
    /** N204 ①: Thứ Hai tuần gốc (ô MT ghi gốc đậm + tuần bù khi khác). */
    goc?: string | null;
  } | null;
  /** PR-OV4a: số MT này chỉ có lượt đã huỷ — hàng "Đã huỷ", Quản lý Khôi phục. */
  huy?: { attemptId: number } | null;
  /** Đợt 71a, 76c: chưa có hoặc chưa có tuần, và Áp lịch không tạo / xếp vì tuần rơi từ tuần thi trở đi. */ boThi?: true;
};
export type BangLichMt = { hang: HangMt[]; soKeTiep: number; classId: number | null; studentId: number; coTheXep: boolean; coTheKhoiPhuc?: boolean; /** RA-2511 (N57): false = chỉ xếp lịch nhờ vai BPXL ở lớp này — không Vắng / Huỷ điểm / thi lại / xoá MT có điểm (cờ theo lớp, không theo vai). */ diem: boolean; huy: boolean; han: boolean };

/** dd/mm — dòng phụ tuần (mã tuần ở dòng trên đã nói tháng / năm). */
const ngayNgan = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** MT-QUA-THI: cùng luật việc Head (`mt-thi:`) — lượt chưa thi (chưa / đã xếp, không lịch sử), tuần bắt đầu sau ngày thi (yyyy-mm-dd). */
export function sauNgayThi(l: HangMt['luot'], ngayThi: string | null): boolean {
  /* Đợt 8 · Việc 4: lượt có điểm một phần mà còn kỹ năng bắt buộc chưa điểm vẫn là lượt chưa xong (máy chủ `status = 'planned'`) — trước đây panel ghi
     "Lịch đã đúng" trong khi việc "MT sau ngày thi" vẫn còn. */
  const chuaXong = l && (l.trangThai === 'da-xep' || l.trangThai === 'chua-xep' || (l.trangThai === 'co-diem' && l.kyNang.some((k) => k.batBuoc && !k.coDiem)));
  if (!l || !ngayThi || l.lichSu || !chuaXong) return false;
  const dau = l.kyNang.filter((k) => k.batBuoc && k.weekStart).map((k) => k.weekStart!.slice(0, 10)).sort()[0];
  return !!dau && dau > ngayThi;
}

/** MT đã xoá (mọi kỹ năng ra khỏi đợt, `xoaMt`): lượt còn đó để Khôi phục, không phải một lịch đang giữ. */
export const daXoaMt = (l: HangMt['luot']) => !!l && l.kyNang.length > 0 && l.kyNang.every((k) => !k.batBuoc);

/** Tuần thật của lượt: một tuần, hoặc "W2 OCT – W3 OCT" khi R/L/W và Speaking tách tuần. */
function tuanThat(l: NonNullable<HangMt['luot']>, homNay: string): string | null {
  const tuan = l.kyNang.filter((k) => k.batBuoc && k.weekStart).map((k) => k.weekStart!.slice(0, 10)).sort();
  if (!tuan.length) return null;
  const dau = tuanLich(tuan[0], homNay); const cuoi = tuanLich(tuan[tuan.length - 1], homNay);
  return dau === cuoi ? dau : `${dau} – ${cuoi}`;
}

/**
 * MỘT HÀNG LỊCH MT ở panel Lộ trình (PR-LM mục 2, 3): nút chính theo trạng thái lượt + menu ⋯ — xếp / dời lịch (hộp `HopKyNang`
 * như Kế hoạch Test, có xác nhận huỷ lịch lượt bị vượt), Xoá (bỏ tuần, giữ lượt — Q-0310-1, OV-15c), nhập điểm ngay dưới hàng
 * (`DaiODiemLon`, như hồ sơ MT). Không phải vào hồ sơ MT cho các việc lịch thường ngày.
 */
export function HangLichMt({ h, bang, hocVien, homNay, ngayThi = null, moDiem, onMoDiem, onHienDien, onDoi }: {
  h: HangMt; bang: BangLichMt; hocVien: string; homNay: string;
  /** MT-QUA-THI: ngày thi của lộ trình (yyyy-mm-dd) — lượt chưa thi có tuần sau ngày đó ghi chữ "Sau ngày thi" (không chỉ màu). */
  ngayThi?: string | null;
  /** Dải nhập điểm của hàng này đang mở (một hàng một lúc — nơi gọi giữ). */
  moDiem: boolean; onMoDiem: (mo: boolean) => void;
  /** Hộp xếp lịch đang mở → panel không đóng theo Esc (Esc chỉ đóng hộp). */
  onHienDien: (mo: boolean) => void;
  onDoi: () => void;
}) {
  const navigate = useNavigate();
  const [hop, setHop] = useState<HTMLElement | null>(null);
  const [huyLich, setHuyLich] = useState(false);
  const [khoiPhuc, setKhoiPhuc] = useState(false);
  const [khoiPhucLuot, setKhoiPhucLuot] = useState(false);
  const l = h.luot;
  const coDeXuat = h.studyWeek !== null;
  const that = l ? tuanThat(l, homNay) : null;
  const sauThi = sauNgayThi(l, ngayThi), xoa = daXoaMt(l);
  /* K3-L11: đã thi rồi thì không còn tuần nào "trước ngày thi" để dời, việc cần làm là xoá. */
  const daThi = sauThi && ngayThi! < homNay, thua = daThi && l?.trangThai === 'da-xep';
  const toast = useToast();

  const moHop = (el: HTMLElement) => setHop(el);
  const idHoSo = l?.attemptId ?? h.huy?.attemptId ?? null;
  const moHoSo = idHoSo !== null ? () => navigate(duongDotTest({ id: idHoSo, kind: 'mock' })) : null;
  const muc: MucMenu[] = [];
  let chinh: { nhan: string; lam: (el: HTMLElement) => void } | null = null;
  const doiLich: MucMenu = { key: 'doi-lich', nhan: t('Dời lịch'), onChon: () => { const el = document.getElementById(`mt-${l?.attemptId}`); if (el) moHop(el); } };
  if (l && bang.coTheXep) {
    const mt = { attemptId: l.attemptId, nhan: `MT${h.attemptNo}`, tenHv: hocVien, onXong: onDoi };
    if (xoa) chinh = { nhan: t('Khôi phục'), lam: () => void khoiPhucMt(toast, mt) };
    else if (thua) {
      chinh = { nhan: t('Xoá {dot}', { dot: mt.nhan }), lam: () => void xoaMt(toast, mt) };
      muc.push(doiLich, { key: 'nhap-diem', nhan: t('Nhập điểm'), onChon: () => onMoDiem(true) });
    } else if (l.trangThai === 'chua-xep') chinh = { nhan: t('Xếp lịch'), lam: moHop };
    else if (l.trangThai === 'da-xep') {
      chinh = { nhan: t('Dời lịch'), lam: moHop };
      /* OV-15c (mục 6): "Huỷ lịch" → "Xoá" — cùng tên, cùng câu hỏi với chân hộp lịch ở Kế hoạch Test. */
      muc.push({ key: 'huy-lich', nhan: t('Xoá'), onChon: () => setHuyLich(true), nguyHiem: true },
        { key: 'nhap-diem', nhan: t('Nhập điểm'), onChon: () => onMoDiem(true) });
    } else if (l.trangThai === 'co-diem' || l.trangThai === 'lich-su') {
      chinh = { nhan: t('Nhập điểm'), lam: () => onMoDiem(!moDiem) };
      muc.push(doiLich);
    }
  }
  /* PR-OV4a: lượt đã huỷ — Quản lý / Quản trị Khôi phục ngay ở hàng (Admin, GV: không nút, chỉ Mở hồ sơ MT). */
  if (!l && h.huy && bang.coTheKhoiPhuc) chinh = { nhan: t('Khôi phục MT{attemptNo}', { attemptNo: h.attemptNo }), lam: () => setKhoiPhucLuot(true) };
  /* T2: lượt bị vượt có kết quả đã huỷ → Quản lý khôi phục được (⋯ chỉ có mục này khi có `ketQuaHuy`). */
  if (l?.ketQuaHuy && bang.coTheKhoiPhuc) muc.push({ key: 'khoi-phuc-ket-qua', nhan: t('Khôi phục kết quả'), onChon: () => setKhoiPhuc(true) });
  if (moHoSo) muc.push({ key: 'ho-so', nhan: t('Mở hồ sơ MT'), onChon: moHoSo, keTruoc: muc.length > 0 });

  /* PR-MT0: hàng MT0 (số 0) không có tuần đề xuất — hiện tuần thật sớm nhất của nó. */
  const tuanHien = h.weekStart ?? (h.attemptNo === 0 ? Object.values(l?.kn ?? {}).map((o) => o?.tuan ?? null).filter((x): x is string => !!x).sort()[0] ?? null : null);
  return (
    <>
      <tr className="row-hover" data-hang-mt>
        {/* N534: chip dài (hai tuần + chữ việc) xuống hàng trong ô, không đẩy bảng tràn panel. */}
        <td className="td [&>[role=img]]:h-auto [&>[role=img]]:flex-wrap">
          <OMt v={{ so: h.attemptNo, attemptId: l?.attemptId ?? null, kn: l?.kn ?? {}, cu: !!l?.lichSu, goc: l?.goc ?? null }} homNay={homNay} huy={!l && !!h.huy} />
          {l?.kyVong != null && <span className="block text-xs tabular-nums text-slate-500">{t('kỳ vọng {band}', { band: fmtBand(l.kyVong) })}</span>}
          {/* MT-QUA-THI: cột đầu — luôn thấy cả khi bảng cuộn ngang (375). */}
          {sauThi && <span className="block text-xs font-semibold text-late">{t('Sau ngày thi')}</span>}
        </td>
        {/* MT-QUA-THI (PTA 26/11, "xấu thì sửa luôn"): "Tuần học" gộp vào Tuần đề xuất, ngày rút dd/mm. N534: "tuần n" lên cạnh mã tuần, dòng dưới chỉ còn ngày. */}
        <td className="td">
          {tuanHien ? (
            <>
              <span className="text-slate-200">
                <span className="whitespace-nowrap">{tuanLich(tuanHien, homNay)}</span>
                {h.studyWeek !== null && <span className="whitespace-nowrap text-xs tabular-nums text-slate-500"> · {t('tuần {n}', { n: h.studyWeek })}</span>}
              </span>
              <span className="block whitespace-nowrap text-xs tabular-nums text-slate-500">{ngayNgan(tuanHien)} – {ngayNgan(addDaysStr(tuanHien, 6))}</span>
            </>
          ) : <span className="text-xs text-slate-500" title={t('Ngoài lịch mặc định — Head xếp tay')}>{t('xếp tay')}</span>}
        </td>
        <td className="td">
          {/*
            Hai điều trong một ô: lượt đang ở tuần nào THẬT, và bấm Áp lịch thì lượt này ra sao. Lời hứa "hệ thống không ghi đè
            cái Quản lý đã xếp" phải thấy TRƯỚC khi bấm.
          */}
          {!l && h.huy ? <Status kind="idle">{t('Đã huỷ')}</Status>
            : xoa ? <Status kind="idle">{t('Đã xoá')}</Status>
            : l?.trangThai === 'chua-xep' ? <Status kind="waiting">{h.boThi ? t('Vướng ngày thi') : t('Chưa xếp lịch')}</Status>
            : !l ? <Status kind="waiting">{h.boThi ? t('Vướng ngày thi') : t('Chưa có, sẽ tạo')}</Status>
            : sauThi ? <Status kind="waiting">{daThi ? t('Không cần nữa') : t('Cần dời')}</Status>   /* Đợt 8 · Việc 4: lượt sau ngày thi không phải "Đã đúng" */
            : !coDeXuat ? <Status kind="done">{t('Head đã xếp')}</Status>
            : h.locked ? <Status kind="done">{t('Đã làm xong, giữ nguyên')}</Status>
            : h.existingSource === 'manual' ? <Status kind="done">{t('Head đã chốt, giữ nguyên')}</Status>
            : h.existingPeriodId !== h.periodId ? <Status kind="done">{t('Giữ lịch hiện tại')}</Status>
            : <Status kind="done">{t('Đã đúng')}</Status>}
          {that && <span className="mt-0.5 block text-xs text-slate-400">{t('Đang ở {tuan}', { tuan: that })}</span>}
        </td>
        <td className="td whitespace-nowrap">
          <span className="flex items-center justify-end gap-1">
            {chinh ? (
              <button id={l ? `mt-${l.attemptId}` : undefined} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0"
                aria-expanded={chinh.nhan === t('Nhập điểm') ? moDiem : undefined}
                onClick={(e) => chinh!.lam(e.currentTarget)}>{chinh.nhan}</button>
            ) : !l && h.huy ? <span className="text-xs text-slate-500">{t('Chỉ Head khôi phục được')}</span>
            : !l && !h.boThi ? <span className="text-xs text-slate-500">{t('Áp lịch để tạo')}</span> : null}
            {muc.length > 0 && <MenuDong nhan={t('Thao tác khác · MT{n}', { n: h.attemptNo })} muc={muc} />}
          </span>
        </td>
      </tr>
      {moDiem && l && (
        <tr>
          {/* N534: dải theo bề ngang bảng, không góp vào phép chia cột (mở / đóng dải thì cột đứng yên). */}
          <td className="td [&>*]:[contain:inline-size]" colSpan={5}>
            <DaiDiemMt key={l.attemptId} attemptId={l.attemptId} homNay={homNay} onDoi={onDoi} onDong={() => onMoDiem(false)} />
          </td>
        </tr>
      )}
      {hop && l && bang.classId !== null && (
        <HopKyNang anchor={hop} tieuDe={`${hocVien} · MT${h.attemptNo}`} tenHv={hocVien} loai="ft" classId={bang.classId} studentId={bang.studentId} diem={bang.diem} huy={bang.huy} han={bang.han}
          dot={{ loai: 'ft', attemptNo: h.attemptNo }} attemptId={l.attemptId} kn={l.kn} kyNangDau={null} lichSu={l.lichSu}
          onClose={() => setHop(null)} onSaved={onDoi} onHienDien={onHienDien} />
      )}
      {khoiPhucLuot && h.huy && (
        <HopKhoiPhucMt attemptId={h.huy.attemptId} attemptNo={h.attemptNo} onDong={() => setKhoiPhucLuot(false)} onXong={onDoi} />
      )}
      {khoiPhuc && l?.ketQuaHuy && (
        <HopKhoiPhucKetQua attemptId={l.attemptId} nhan={`MT${h.attemptNo}`} ketQua={l.ketQuaHuy} onDong={() => setKhoiPhuc(false)} onXong={onDoi} />
      )}
      {huyLich && l && (
        <HopHuyLich attemptId={l.attemptId} nhan={`MT${h.attemptNo}`} hocVien={hocVien} onDong={() => setHuyLich(false)} onDoi={onDoi} />
      )}
    </>
  );
}

/** "Xoá" (Q-0310-1 · OV-15c mục 6): bỏ tuần, giữ lượt — đợt về Chưa xếp, lịch sử giữ; máy chủ chặn lượt đã có điểm / đã thi. Câu như hộp lịch. */
function HopHuyLich({ attemptId, nhan, hocVien, onDong, onDoi }: {
  attemptId: number; nhan: string; hocVien: string; onDong: () => void; onDoi: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [loiMay, setLoiMay] = useState<string | null>(null);
  const lam = async () => {
    if (busy) return;
    setBusy(true); setLoiMay(null);
    try {
      await api.post(`/attempts/${attemptId}/bo-tuan`, { lyDo: t('Xoá lịch') });
      invalidate('/attempts'); invalidate('/cycles'); invalidate('/ke-hoach-test'); invalidate('/students'); invalidate('/classes'); invalidateGop('/my-work');
      toast.push('ok', t('Đã xoá lịch {dot} · {ten}', { dot: nhan, ten: hocVien }));
      onDoi(); onDong();
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };
  return (
    <ConfirmDialog open danger busy={busy} title={t('Xoá lịch {dot} của {ten}?', { dot: nhan, ten: hocVien })} confirmLabel={t('Xoá')} onClose={onDong} onConfirm={() => void lam()}
      body={(
        <div className="space-y-3">
          <p className="m-0">{t('Đợt về Chưa xếp, lịch sử vẫn xem được.')}</p>
          {loiMay && <p className="m-0 text-xs font-semibold text-bad" role="alert">{loiMay}</p>}
        </div>
      )} />
  );
}

/** Dải nhập điểm NGAY DƯỚI HÀNG — cùng dải và cùng đường lưu với hồ sơ MT (`PUT /attempts/:id/scores/:skill`). */
function DaiDiemMt({ attemptId, homNay, onDoi, onDong }: { attemptId: number; homNay: string; onDoi: () => void; onDong: () => void }) {
  const ct = useApi<any>(`/attempts/${attemptId}`, [attemptId]);
  const { save } = useSaveScore(attemptId, () => { ct.reload(); onDoi(); });
  const [mo, setMo] = useState<string | null>(null);
  if (ct.error) return <ErrorState message={ct.error.message} hint={ct.error.hint} status={ct.error.status} onRetry={ct.reload} />;
  if (!ct.data) return <Skeleton rows={2} />;
  return (
    <div className="space-y-2">
      <DaiODiemLon cells={ct.data.cells} lich={ct.data.skillSchedule as LichKn[]} result={ct.data.result} lichSu={ct.data.lichSu} homNay={homNay}
        mo={mo} onMo={setMo} save={save} nguCanh={nguCanhChiTiet(ct.data)} />
      <div className="flex justify-end">
        <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={onDong}>{t('Đóng dải điểm')}</button>
      </div>
    </div>
  );
}
