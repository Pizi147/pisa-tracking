import { useRef, useState } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { thongBaoVang } from '../cham/thongBaoVang.ts';
import { guiHuyDiem } from '../cham/huyDiem.ts';
import { laGiuDiem } from './ScoreEntry.tsx';
import { KhungPanel, Truong, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { baoXepCoHoanTac } from '../test/keHoach/hoanTacXep.ts';
import { TuanNho, type Tuan } from '../test/keHoach/TuanNho.tsx';
import { useKhoaCuoiTuan, useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { addDaysStr } from '../../lib/format.ts';
import { Nhan } from '../../ui/Nhan.tsx';
import {
  CAU_TUAN_DA_QUA, CHU_THAO_TAC, canLyDo, cauDaGhiVang, kiemLyDoThaoTac, kiemTuanXep, laMtCuKyNang, tuanDaQua, cauVangRa, mondayOfDate, ngay, tenMon, tenMonNgan, tuanLich, type KetQuaVang,
  HOAN_TAC_VANG_MS, type LoiTruong, type ThaoTac, type VangRa,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** Thao tác một kỹ năng mở bằng hộp này — Nhập/Sửa điểm làm tại chỗ, Trả lời đề nghị có hộp riêng. NHAP-DIEM-b: Huỷ điểm / Khôi phục một bấm (`guiHuyDiem`). */
export const THAO_TAC_CO_HOP: readonly ThaoTac[] = ['dat-lich', 'doi-lich', 'doi-han', 'bo-ky-nang', 'bao-vang'];

/** Một câu nói hệ quả của thao tác — người bấm biết trước điều gì xảy ra (T38, clarify). */
function cauHeQua(tt: ThaoTac, mon: string, laThuong: boolean, row: HopThaoTacProps['row'], homNay: string): string {
  switch (tt) {
    case 'dat-lich': return t('Đặt tuần Test cho {mon}; các kỹ năng khác giữ nguyên.', { mon });
    case 'doi-lich': return t('Chỉ {mon} đổi tuần Test; các kỹ năng khác giữ nguyên. Không tính là một lần dời do vắng.', { mon });
    case 'doi-han': return t('Hạn chấm mới chỉ áp cho {mon}; hết ngày hạn mới tính quá hạn.', { mon });
    case 'bo-ky-nang': return t('{mon} ra khỏi MT này, không tính vào kết quả. Khôi phục được ngay ở dòng {mon}.', { mon });
    /* Đợt 26 (N410): máy chủ nói trước kết quả của đúng lần này (`vangRa`); không có (ô đã có điểm, GVCN không nhập ô này) thì câu chung. */
    case 'bao-vang': return row.vangRa ? cauVangRa(mon, row.vangRa, row.weekStart, homNay) : row.weekStart && homNay && laMtCuKyNang(row.weekStart, homNay)
      ? t('Tuần Test đã qua 2 tuần: ghi Đã huỷ cho {mon}, không dời, không tính lần vắng.', { mon })
      : laThuong
        ? t('Ghi "-" cho {mon}: dời sang {x}; vắng mấy lần cũng không tự huỷ — cần thì ⋯ › Huỷ điểm.', { mon, x: t('tuần sau') })
        : t('Ghi "-" cho {mon}: lần đầu dời sang tuần sau tuần Test; vắng 2 lần thì huỷ.', { mon });
    default: return '';
  }
}

export type HopThaoTacProps = {
  thaoTac: ThaoTac | null; attemptId: number; skill: string; ct: string | null; laThuong: boolean;
  /** Quản lý / Quản trị xếp được tuần đã qua (T4, chip "Tuần đã qua"); người khác bị khoá từ tuần này (K2-33). */
  quanLy: boolean;
  /** Chủ SP 28/10: GVCN lớp đó — dời kỹ năng tuần ĐÃ QUA sang tuần đã qua / tuần này (máy chủ `gvcnDoiMtCu`). */
  gvcn?: boolean;
  row: { periodId: number | null; weekStart: string | null; deadline?: string | null; vangRa?: VangRa | null; /** Đợt 63c (N38): đã huỷ / đã vắng thì dời vào đúng tuần đó được. */ sit?: string | null;
    /** Đợt 71e: điểm ô lúc mở — lớp thường [điểm, tổng]; MT theo ô { listening: [số câu, band, 4 tiêu chí] }. Người khác vừa chấm thì ghi vắng hỏi trước. */ diemLucMo?: (number | null)[] | Record<string, (number | null)[]> };
  /** Mở từ hộp xếp lịch nổi (`HopKyNang`, z-60): panel nằm trên hộp đó và không thay panel đang mở bên dưới (PR-LM). */
  trongHop?: boolean;
  /** Đợt 26 (mockup v65 k4): ô / nút vừa bấm — Vắng mở hộp nhỏ ngay dưới nó thay panel; không có thì vẫn panel. */
  neo?: HTMLElement | null;
  /** Ngữ cảnh ở đầu panel (luật KhungPanel). */
  hocVien?: string | null; lop?: string | null;
  onClose: () => void; onDone: () => void;
};

/**
 * HỘP THAO TÁC MỘT KỸ NĂNG DÙNG CHUNG (PR-XLMT, T38): hồ sơ Mock, hộp kỹ năng Kế hoạch Test và menu ⋯ ô lưới lớp thường mở
 * CÙNG hộp này — một tiêu đề `{thao tác} · {môn}`, một câu hệ quả, ô tuần / ngày khi cần, ô Lý do (bắt buộc đúng chỗ, K4-15).
 * Máy chủ kiểm lại mọi luật; câu lỗi của máy chủ hiện nguyên văn TRONG panel (không đóng panel, không mất chữ đã gõ).
 * Khung: `KhungPanel` (I4, PR-LM) — chân theo luật S3: chưa sửa "Đóng", đã sửa "Huỷ thay đổi"; thao tác nguy hiểm nút chính đỏ.
 */
export function HopThaoTacMt({ thaoTac, attemptId, skill, ct, laThuong, quanLy, gvcn = false, row, trongHop, neo, hocVien, lop, onClose, onDone }: HopThaoTacProps) {
  const neoRef = useRef(neo ?? null);
  const toast = useToast();
  const lf = useLoiForm();
  const { homNay } = useNgayNghiepVu();
  const khoaCt = useKhoaCuoiTuan();
  const [tuan, setTuan] = useState<Tuan | null>(row.periodId && row.weekStart ? { periodId: row.periodId, weekStart: row.weekStart } : null);
  const [han, setHan] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [canhBao, setCanhBao] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loiMay, setLoiMay] = useState<string | null>(null);
  /** PR-MTGON: Huỷ kỹ năng đã có điểm → máy chủ 409; hỏi "Xoá điểm và huỷ kỹ năng?", lần bấm sau gửi `xoaDiem`. */
  const [xoaDiem, setXoaDiem] = useState(false);
  const [diemLucMo] = useState(row.diemLucMo);
  useBaoDangSua(!!neo && thaoTac === 'bao-vang' && !!lyDo.trim());   // hộp nhỏ mở từ lưới trong panel: đóng panel thì hỏi trước khi bỏ chữ
  if (!thaoTac) return null;
  const tt = thaoTac;
  const ten = CHU_THAO_TAC[tt];
  const mon = tenMon(ct, skill);
  const batBuoc = canLyDo(tt);
  const coTuan = tt === 'dat-lich' || tt === 'doi-lich';
  /* K2-33: GVCN dời / xếp lại lượt có sẵn không vào tuần đã qua — tuần sớm nhất là tuần này. Quản lý được (T4): chỉ hiện chip vàng.
     PR-MTa T21: Khôi phục (chỉ Quản lý) cũng chọn được tuần đã qua — em đã thi thật. */
  /* Chủ SP 28/10: GVCN dời MT tuần đã qua → tuần đích ≤ tuần này (thay "từ tuần này trở đi"). */
  const gvcnCu = !quanLy && gvcn && tt === 'doi-lich' && !!homNay && tuanDaQua(row.weekStart, homNay);
  const tuanNay = homNay && !quanLy && !gvcnCu ? mondayOfDate(homNay) : null;
  const quaTuan = quanLy && coTuan && !!tuan && tuan.periodId !== row.periodId && !!homNay
    && kiemTuanXep({ ketThuc: [addDaysStr(tuan.weekStart.slice(0, 10), 6)], homNay, quanLy: true }).quaTuan;
  /* P6 N15: MT / MT0 thứ Sáu → CN — đặt / dời / bỏ khi tuần gốc hoặc đích thuộc 3 tuần khoá (Khôi phục, Vắng là ngoại lệ). */
  const khoa = !laThuong && (['dat-lich', 'doi-lich', 'bo-ky-nang'] as ThaoTac[]).includes(tt)
    ? khoaCt(row.weekStart, coTuan && tuan?.periodId !== row.periodId ? tuan?.weekStart : null) : null;

  const cungTuan = !laThuong && (row.sit === 'cancelled' || row.sit === 'absent');
  const loi: LoiTruong[] = [
    ...(kiemLyDoThaoTac(tt, lyDo) ? [{ khoa: 'ly-do', nhan: t('Lý do'), lyDo: t('Chưa điền') }] : []),
    ...(coTuan && (!tuan || (tt === 'doi-lich' && !cungTuan && tuan.periodId === row.periodId)) ? [{ khoa: 'tuan', nhan: t('Tuần Test mới'), lyDo: t('Chọn tuần khác tuần hiện tại') }]
      : coTuan && tuanNay && tuan!.weekStart < tuanNay ? [{ khoa: 'tuan', nhan: t('Tuần Test mới'), lyDo: t('Tuần đã qua — chọn từ tuần này trở đi') }]
      : gvcnCu && tuan!.weekStart.slice(0, 10) > mondayOfDate(homNay!) ? [{ khoa: 'tuan', nhan: t('Tuần Test mới'), lyDo: t('Chọn tuần đã qua hoặc tuần này — tuần tới do Head xếp') }] : []),
    ...(tt === 'doi-han' && !han ? [{ khoa: 'han', nhan: t('Hạn chấm mới'), lyDo: t('Chưa chọn') }] : []),
  ];
  const lyDoGui = lyDo.trim() || undefined;

  const goi = async (force: boolean): Promise<string> => {
    const goc = `/attempts/${attemptId}/skills/${encodeURIComponent(skill)}`;
    switch (tt) {
      case 'dat-lich':
      case 'doi-lich':
        daoLich = (await api.post<{ dao?: number }>(`${goc}/week`, { periodId: tuan!.periodId, reason: lyDoGui ?? null, force, hoanTac: true }))?.dao;
        return `${tt === 'doi-lich' ? t('Đã dời lịch Test') : t('Đã lên lịch Test')} ${mon} ${tt === 'doi-lich' ? t('sang') : t('vào')} ${tuanLich(tuan!.weekStart, homNay)}`;
      case 'doi-han':
        daoLich = (await api.post<{ dao?: number }>(`${goc}/deadline`, { deadline: han, reason: lyDoGui ?? null, hoanTac: true }))?.dao;
        return t('Đã dời hạn chấm {mon} tới {ngay}', { mon, ngay: ngay(han) });
      case 'bo-ky-nang':
        diemVua = !!(await api.post<{ daXoaDiem?: boolean }>(`${goc}/skip`, { skipped: true, reason: lyDoGui, xoaDiem }))?.daXoaDiem;
        return t('Đã xoá {mon}', { mon });
      case 'bao-vang': {
        /* OV-11a (CA3-1): một câu thông báo cho mọi cổng ghi vắng — nói đúng hậu quả máy chủ trả (`cauDaGhiVang`). */
        if (laThuong) {
          const r = await api.put<any>(`/regular/attempts/${attemptId}/scores/${encodeURIComponent(skill)}`, { noShow: true, lyDo: lyDoGui, diemLucMo });
          catVua = !!r?.daCat; lapVang = !!r?.lapVang;
          vangVua = r?.khongDuThi ? { kq: 'khong-du-thi' } : r?.moved ? { kq: 'doi', tuanMoi: r.tuanMoi } : { kq: 'cho-o-kia' };
          return cauDaGhiVang(mon, hocVien ?? undefined, vangVua);
        }
        const r = await api.post<{ daDoi: boolean; tuanMoi: string | null; huyVang?: boolean; khongDuThi?: boolean; canhBao?: string | null; daCat?: boolean }>(`${goc}/bao-vang`, { lyDo: lyDoGui, diemLucMo });
        catVua = !!r.daCat;
        const kq: KetQuaVang | null = r.khongDuThi ? { kq: 'khong-du-thi' }
          : r.daDoi ? { kq: 'doi', tuanMoi: tuanLich(r.tuanMoi, homNay), canhBao: r.canhBao ?? null }
          : r.huyVang ? { kq: 'huy' } : null;   // N38 L2: vắng lần 2 → huỷ
        vangVua = kq ?? { kq: 'cho-o-kia' };   // LUAT-34: báo bằng `thongBaoVang` + Hoàn tác 10 s, như gõ "-" ở ô
        return cauDaGhiVang(mon, hocVien ?? undefined, kq);
      }
      default: return '';
    }
  };

  /* LUAT-34: Báo vắng Mock vừa ghi — Hoàn tác = gỡ "-" mọi ô của kỹ năng (Writing: W1 + W2; vắng đã chốt gỡ cả buổi ở ô đầu). */
  let vangVua: KetQuaVang | null = null;
  /* NHAP-DIEM-b (PTA 14/11): Vắng trên kỹ năng đã có điểm — máy chủ cất điểm (không hỏi) → Hoàn tác = Khôi phục (điểm về + bỏ vắng). */
  let catVua = false;
  let lapVang = false;   // máy chủ nhận lần gửi lặp, không ghi gì: không mời Hoàn tác
  let daoLich: number | undefined;   // Đợt 63c: đặt / dời lịch, 71e: dời hạn chấm có Hoàn tác (bản chụp máy chủ)
  let diemVua = false;   // Xoá kỹ năng kèm xoá điểm
  const hoanTacVang = async () => {
    try {
      /* NHAP-DIEM-b: lớp thường cũng Hoàn tác (= gỡ "-", trả lịch tuần cũ) như gõ "-" ở lưới. */
      if (laThuong) await api.put(`/regular/attempts/${attemptId}/scores/${encodeURIComponent(skill)}`, { noShow: false });
      else for (const o of skill === 'writing' ? ['writing1', 'writing2'] : [skill]) {
        /* N161: vắng đã chốt gỡ cả buổi ở ô đầu (`goVang`) — không gọi ô sau (BPXL không có quyền ô điểm). */
        const r = await api.put<any>(`/attempts/${attemptId}/scores/${encodeURIComponent(o)}`, { noShow: false });
        if (r?.goVang) break;
      }
      invalidate('/attempts'); invalidate('/classes'); invalidate('/ke-hoach-test'); invalidate('/my-work'); invalidate('/regular');
      onDone();
    } catch (e: any) { toast.push('error', e.message); }
  };
  /* Đợt 40a-2 (K5): Xoá kỹ năng có Hoàn tác ngay ở toast, vì lưới chấm không có dòng "Khôi phục" như hồ sơ Mock. Điểm vừa xoá kèm theo cũng về. */
  const traLaiKn = async () => {
    try { await api.post(`/attempts/${attemptId}/skills/${encodeURIComponent(skill)}/skip`, { skipped: false }); } catch (e: any) { toast.push('error', e.message); return; }
    for (const k of ['/attempts', '/classes', '/ke-hoach-test', '/my-work', '/cycles', '/cham']) invalidate(k);
    if (diemVua) { await guiHuyDiem(toast, { attemptId, skill, mon, tenHv: hocVien, huy: false, onDone }); return; }
    toast.push('ok', t('Đã khôi phục {x}', { x: mon }), { key: `bo-kn:${attemptId}:${skill}` });
    onDone();
  };
  const dong = () => { lf.datLai(); onClose(); };
  const luu = async () => {
    lf.bam();
    if (loi.length || busy) return;
    setBusy(true); setLoiMay(null);
    try {
      const cau = await goi(!!canhBao);
      invalidate('/attempts'); invalidate('/tong-quan'); invalidate('/classes'); invalidate('/ke-hoach-test'); invalidate('/my-work'); invalidate('/cycles');
      const traLai = () => void guiHuyDiem(toast, { attemptId, skill, mon, tenHv: hocVien, huy: false, onDone });
      if (vangVua) thongBaoVang(toast, `${attemptId}:${skill}`, mon, hocVien ?? undefined, vangVua, lapVang ? undefined : catVua ? traLai : () => void hoanTacVang());
      else if (daoLich) baoXepCoHoanTac(toast, [daoLich], 'ok', cau, onDone);
      else toast.push('ok', cau, tt === 'bo-ky-nang' ? { key: `bo-kn:${attemptId}:${skill}`, ms: HOAN_TAC_VANG_MS, demLui: true, hanhDong: { nhan: t('Hoàn tác'), onBam: () => void traLaiKn() } } : undefined);
      onDone(); dong();
    } catch (e: any) {
      /* T15: cảnh báo (hai đợt quá gần) cần người xác nhận lại — lần bấm sau gửi `force`. */
      if ((tt === 'doi-lich' || tt === 'dat-lich') && e.message.includes(t('{x} Xác nhận lại nếu vẫn muốn xếp vào tuần này.', { x: '' }).trim())) setCanhBao(e.message);
      else if (tt === 'bo-ky-nang' && e instanceof ApiError && e.status === 409) setXoaDiem(true);
      else if (laGiuDiem(e)) { onDone(); dong(); }   // Đợt 71e: giữ điểm người kia vừa chấm
      else setLoiMay(e.message);
    } finally { setBusy(false); }
  };
  const nguyHiem = tt === 'bo-ky-nang';
  /* Luật S3: chưa sửa ô nào → "Đóng"; đã sửa → "Huỷ thay đổi". */
  const daSua = lyDo !== '' || han !== '' || (coTuan && (tuan?.periodId ?? null) !== row.periodId);

  /* Đã gõ Lý do thì bấm ngoài / Esc không đóng (không mất chữ); "Đóng" luôn đóng. */
  if (neo && tt === 'bao-vang') return (
    <HopNeo neo={neoRef} nhan={`${ten} · ${mon}`} rong={330} lop="px-4 py-3.5" onNgoai={() => { if (!lyDo.trim() && !busy) dong(); }}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void luu(); }}>
        {hocVien && lop && <p className="-mb-2 text-[13px] text-dim">{hocVien} · {lop}</p>}
        <p className={`m-0 text-[16px] font-semibold leading-snug ${row.vangRa && row.vangRa.kq !== 'doi' ? 'text-late' : ''}`}>{cauHeQua(tt, tenMonNgan(ct, skill), laThuong, row, homNay)}</p>
        <label className="grid gap-1.5 text-[14px] font-semibold">
          {t('Lý do')}
          <input className="field h-[38px] w-full px-3 text-[14px] font-normal" maxLength={500} value={lyDo} disabled={busy} onChange={(e) => setLyDo(e.target.value)}
            placeholder={t('Ví dụ: HV ốm, phụ huynh đã báo')} />
        </label>
        {loiMay && <p className="m-0 text-[13px] font-semibold text-bad" role="alert">{loiMay}</p>}
        <div className="flex justify-between gap-2">
          <button type="button" className="btn" disabled={busy} onClick={dong}>{t('Đóng')}</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t('Đang lưu…') : t('Ghi vắng')}</button>
        </div>
      </form>
    </HopNeo>
  );

  return (
    <KhungPanel tieuDe={`${ten} · ${mon}`} hocVien={hocVien} lop={lop} onDong={dong} longTrong={trongHop} z={trongHop ? 'z-[70]' : undefined}
      chan={{
        daSua: daSua, huy: { onClick: dong, disabled: busy },
        dongTren: loiMay ? <p className="m-0 px-4 pt-2 text-xs font-semibold text-bad" role="alert">{loiMay}</p> : undefined,
        chinh: (
          <button type="button" className={`btn min-h-[44px] sm:min-h-0 ${nguyHiem ? 'btn-danger' : 'btn-primary'}`} disabled={busy || !!khoa} title={khoa ?? undefined} onClick={() => void luu()}>
            {busy ? t('Đang lưu…') : canhBao ? t('Vẫn dời vào tuần này') : xoaDiem ? t('Xoá cả điểm') : ten}
          </button>
        ),
      }}>
      <div className="space-y-3 pt-3">
        <p className="m-0 text-sm text-slate-300">{cauHeQua(tt, mon, laThuong, row, homNay)}</p>
        {coTuan && (
          <Truong nhan={t('Tuần Test mới')} batBuoc as="div" loi={lf.loiCua(loi, 'tuan')}>
            <div {...lf.o(loi, 'tuan')}>
              <TuanNho d={{ periodId: tuan?.periodId ?? null, weekStart: tuan?.weekStart ?? null }} goc={row.weekStart} toiThieu={tuanNay}
                onTuan={(x) => { setTuan(x); setCanhBao(null); }} />
            </div>
            {tt === 'doi-lich' && row.weekStart && <span className="mt-1 block text-xs text-slate-500">{t('Lịch hiện tại')}{' '}{tuanLich(row.weekStart)}</span>}
          </Truong>
        )}
        {tt === 'doi-han' && (
          <Truong nhan={t('Hạn chấm mới')} batBuoc loi={lf.loiCua(loi, 'han')}>
            <ONgay laHan kieu="ngay" value={han} onChange={setHan} id={lf.oId('han')} onBlur={lf.roi('han')} invalid={!!lf.loiCua(loi, 'han')} />
            {row.deadline && <span className="mt-1 block text-xs text-slate-500">{t('Hạn đang áp dụng')}{' '}{ngay(row.deadline)}</span>}
          </Truong>
        )}
        <Truong nhan={t('Lý do')} batBuoc={batBuoc} tuyChon={!batBuoc} loi={lf.loiCua(loi, 'ly-do')}>
          <textarea className="field w-full" rows={2} maxLength={500} {...lf.o(loi, 'ly-do')} value={lyDo} onChange={(e) => setLyDo(e.target.value)}
            placeholder={tt === 'bao-vang' ? t('Ví dụ: HV ốm, phụ huynh đã báo') : t('Ví dụ: trùng lịch phòng')} />
        </Truong>
        {canhBao && <p className="m-0 text-xs text-amber-200" role="status">{canhBao}</p>}
        {xoaDiem && <p className="m-0 text-xs text-amber-200" role="status">{t('{mon} đã có điểm. Xoá cả điểm?', { mon })}</p>}
        {(quaTuan || khoa) && (
          <div className="flex flex-wrap gap-1.5">
            {quaTuan && <Nhan tone="soon" title={CAU_TUAN_DA_QUA}>{t('Tuần đã qua')}</Nhan>}
            {khoa && <Nhan tone="soon" title={khoa}>{t('Khoá đổi lịch T6 – CN')}</Nhan>}
          </div>
        )}
        {khoa && <p className="m-0 text-xs text-slate-400" role="status">{khoa}</p>}
      </div>
    </KhungPanel>
  );
}
