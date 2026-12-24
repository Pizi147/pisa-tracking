import { useEffect, useId, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { COORDINATION_REMOVE_REASON_LABEL, COORDINATION_USER_REMOVE_REASONS, TRAN_CHU_DAI, fmtBand, kiemGhiRoKhac, moTaLapDauPanel, reasonNeedsText, ngayNgan, noiCau } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import type { CaseLuot, TrangThaiBuoc } from '../yThuc/kieu.ts';
import { KhungCasePa } from './KhoiCasePa.tsx';
import { lamMoiGiaoViec } from './KhoiGiaoViec.tsx';
import { TheDeNghiBo } from '../yThuc/BangPhoiHop.tsx';
import type { CoordAction } from '../yThuc/PhoiHopSosSection.tsx';
import type { TraLaiMo, ViPhamBaoPh } from '../yThuc/TraLai.tsx';

/** Máy chủ `moTaBaoPhLo` / Chuyển lớp (`GET /y-thuc/bao-ph-lo`): câu đầu + mục nhãn đậm (ký hiệu nhẹ `ChuNhe`). */
type NhanXet = { attemptId: number; kyNang: string; ten: string; cot: 'comment' | 'nhan_xet_phu_trach'; chu: string };
type DongMoTa = { nhan: string; chu?: string; con?: string[]; nhanXet?: NhanXet[]; /** Đợt 6 (N317 ②): kỹ năng · band · thiếu (đỏ). */ thieu?: { kn: string; b: number; x: number }[]; du?: boolean;
  /** N323: trạng thái từng Case của dòng "Case" (cùng thứ tự `con`). */ tt?: CaseLuot['trangThai'][] };
export type MoTaBaoPh = { cauDau: string; luot: string; chuaDat: boolean; dong: DongMoTa[]; datMon: { dat: number; tong: number; truot: string[] } | null; /** N314: kỹ năng bị huỷ của lượt Mock. */ huy?: string[] };
/** N223: một nội dung của việc Trao đổi với PH (máy chủ `NoiDungBaoPh`). */
export type NoiDung = { id: number; ten: string; chiTiet: string | null; lop: string | null; lopCu: boolean; han: string | null; gio?: string | null; quaHan: boolean; moi: boolean; moTa: string | null; /** N296: vi phạm của nội dung này (việc gộp: danh sách ở thẻ). */ viPham?: ViPhamBaoPh[];
  /** N298 ②: trả lại riêng nội dung này. */ measureId: number | null; /** N301: nhắc nhở — trả lại về GV đã ghi. */ nhacNhoId: number | null; traLai: TraLaiMo[]; coTheTraLai: boolean };
/** Một em của lô (`GET /y-thuc/bao-ph-lo?ids=`) — trạng thái · Kết quả đã lưu (khối Kết quả; `ketQuaCu` = lần ghi cũ khi chưa có khối) · quyền ghi. */
export type EmLo = {
  chuoi: TrangThaiBuoc[] | null; moTa: MoTaBaoPh | null; trangThai: 'mo' | 'xong' | 'bo'; ketQua: string | null; ketQuaCu: string | null; ngayBao: string | null; coThe: boolean;
  /** PR-28 [XM-A7]: tên · mã · id HV (lô mở từ bước tuyến không có dòng việc từng HV). */ ten?: string; ma?: string; emId?: number;
  ptCu: number | null; hanChon: string | null; /** N326 */ gio?: string | null; lopCu?: string | null; lopMoi?: string | null; tuan?: string | null; ngayVao?: string | null; tvv?: string | null;
  /** N223 (mockup ⑥c): em nhiều nội dung / em một nội dung không nguồn TVV — các nội dung đang mở (id tăng dần). */ noiDung?: NoiDung[];
  /** N237 ④: nguồn Phối hợp SOS hệ thống sinh — bỏ = "Đề nghị bỏ…" trên dòng nguồn (id) · đề nghị đang chờ Head. */ deNghi?: number; choDeNghi?: CoordAction['deNghiBo'];
};

export const KHOA_BAO_PH = ['/my-work', '/tong-quan', '/students', '/y-thuc', '/classes'];
/** N237 ④: gửi / rút đề nghị bỏ — việc vẫn mở (tạm dừng, hạn đẩy): làm mới dòng em · danh sách · khối Hạn; không `onDaBo` / `onDaLam` (coi là đã làm xong). */
export const lamMoiDeNghi = () => { for (const k of [...KHOA_BAO_PH, '/giao-viec', '/tuyen', '/yeu-cau']) invalidate(k); };
/** Thẻ "Tạm dừng · chờ Head duyệt bỏ" của việc TVV nguồn SOS (đề nghị trên dòng nguồn) — `TheDeNghiBo` tự làm mới /yeu-cau · /my-work · /tuyen. */
export const TheChoBoBaoPh = ({ phoiHopId, dn }: { phoiHopId: number; dn: CoordAction['deNghiBo'] }) =>
  <TheDeNghiBo a={{ id: phoiHopId, deNghiBo: dn } as CoordAction} onXong={() => { invalidate('/giao-viec'); invalidate('/y-thuc'); }} />;
/** Q-RL2c: Hoàn tác (toast) / Khôi phục (chân panel) việc đã bỏ — cùng một lời gọi. */
export const khoiPhucBaoPh = async (id: number, ids: readonly number[] = []) => {
  await api.post(`/y-thuc/bao-ph/${id}/khoi-phuc`, ids.length ? { ids } : undefined);
  for (const k of KHOA_BAO_PH) invalidate(k);
};

/** N223: nội dung đã tích → việc gọi đường (id) + nội dung khác (`khac`); `ketQuaTu` = việc giữ Kết quả khi việc đó không tích. Rỗng = chỉ việc này. */
export const chiaTich = (viecId: number, tich: readonly number[]) => {
  const id = !tich.length || tich.includes(viecId) ? viecId : tich[0];
  return { id, khac: tich.filter((x) => x !== id), ketQuaTu: id === viecId ? undefined : viecId };
};

/**
 * N171 (mockup v35 `thanLo`): trạng thái MỘT em — ô Kết quả (rời ô = lưu, không Huỷ; lỗi giữ chữ + Thử lại) · Xong / Mở lại (Hoàn tác ngắn).
 * Lưu: `PUT /giao-viec/bao_ph/:id/chu` khối Kết quả (so-và-đổi, 409) · Xong: `POST …/hoan-thanh {xong}` (ngày báo = hôm nay) — cùng đường khối giao việc.
 */
export function useEmBaoPh(viecId: number, studentId: number | null | undefined, ten: string, em: EmLo | undefined, onDoi: (doiTrangThai: boolean, xong?: boolean, ngay?: string | null) => void,
  /** N223: em nhiều nội dung — id đã tích (gồm cả `viecId` nếu tích) · tổng số nội dung. null = một nội dung. */ nd: { tich: readonly number[]; tong: number } | null = null) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [chu, setChu] = useState(em?.ketQua ?? em?.ketQuaCu ?? '');
  const [luu, setLuu] = useState<string | null>(em?.ketQua ?? null);
  const [tt, setTt] = useState<{ k: 'dang' } | { k: 'da' } | { k: 'loi'; chu: string } | null>(null);
  const [xong, setXong] = useState(em?.trangThai === 'xong');
  const [ngayBao, setNgayBao] = useState<string | null>(em?.ngayBao ?? null);
  const [dangXong, setDangXong] = useState(false);
  const [loiXong, setLoiXong] = useState<string | null>(null);
  const dangLuu = useRef<Promise<boolean> | null>(null);
  const daGui = useRef<readonly number[]>([]);
  const ngayCu = useRef<string | null>(null);   // ngày báo trước khi Mở lại — Hoàn tác trả đúng ngày đó (N294 ②)
  const tich = nd?.tich ?? [];
  const doi = chu.trim() !== (luu ?? '').trim();
  useBaoDangSua(doi);
  /* Máy chủ vừa trả bản mới (tải lại lô): theo máy chủ — trừ chữ đang gõ chưa lưu (không mất chữ). */
  useEffect(() => {
    if (!em) return;
    setLuu(em.ketQua ?? null); setXong(em.trangThai === 'xong'); setNgayBao(em.ngayBao ?? null);
    setChu((c) => (c.trim() !== (luu ?? '').trim() ? c : em.ketQua ?? em.ketQuaCu ?? ''));
  }, [em]);   // eslint-disable-line react-hooks/exhaustive-deps

  const ghi = (): Promise<boolean> => {
    if (!doi) return Promise.resolve(true);
    if (dangLuu.current) return dangLuu.current;
    const noiDung = chu.trim();
    if (noiDung.length > TRAN_CHU_DAI) { setTt({ k: 'loi', chu: t('Quá {n} ký tự — bớt chữ để lưu', { n: noiDung.length - TRAN_CHU_DAI }) }); return Promise.resolve(false); }
    setTt({ k: 'dang' });
    const p = api.put(`/giao-viec/bao_ph/${viecId}/chu`, { khoi: 'ket_qua', noiDung, noiDungCu: luu ?? '' })
      .then(() => { setLuu(noiDung); setTt({ k: 'da' }); return true; })
      .catch((e: any) => {
        setTt({ k: 'loi', chu: e?.status === 409 ? t('Người khác vừa sửa — đã tải lại. Chữ bạn gõ vẫn ở ô.') : e?.message ?? t('Không lưu được') });
        if (e?.status === 409) onDoi(false);
        return false;
      })
      .finally(() => { dangLuu.current = null; });
    dangLuu.current = p;
    return p;
  };
  /* N223: `ds` = nội dung của lần bấm (Mở lại / Hoàn tác: đúng các nội dung vừa báo — đã rời danh sách nội dung). */
  const datXong = async (bat: boolean, choHoanTac = true, ds: readonly number[] = bat ? tich : daGui.current) => {
    if (dangXong) return;
    setLoiXong(null);
    if (bat && !(await (dangLuu.current ?? ghi()))) return;   // chữ chưa lưu được → không xong (lý do ở nút)
    setDangXong(true);
    try {
      const c = chiaTich(viecId, ds);
      const nb = bat ? (!choHoanTac && ngayCu.current) || homNay || null : null;
      const r = await api.post<{ daCo?: true }>(`/giao-viec/bao_ph/${c.id}/hoan-thanh`,
        { xong: bat, ...(!choHoanTac && { nhanh: true, ...(nb && { ngay: nb }) }), ...(c.khac.length && { cung: c.khac }), ...(c.ketQuaTu && { ketQuaTu: c.ketQuaTu }) });   // PR-10: Hoàn tác trên toast
      if (ds.length) for (const k of KHOA_BAO_PH) invalidate(k);
      /* N223 ⑤: người khác vừa bấm / bấm đôi — máy chủ không làm lại; báo rồi đọc lại, không báo "đã lưu". */
      if (r?.daCo) { toast.push('ok', bat ? t('Việc đã xong từ trước — đã tải lại') : t('Việc đã mở từ trước — đã tải lại')); onDoi(true); return; }
      ngayCu.current = ngayBao;
      daGui.current = bat ? ds : [];
      const caViec = !ds.length || ds.includes(viecId);   // bỏ tích nội dung đầu: việc vẫn mở với nội dung còn lại
      if (caViec) { setXong(bat); setNgayBao(nb); }
      setTt(null);
      lamMoiGiaoViec(studentId); if (caViec) onDoi(true, bat, nb); else onDoi(true);
      const so = ds.length > 1 ? ` · ${t('{n} nội dung', { n: ds.length })}` : '';
      if (choHoanTac) toast.hoanTac((bat ? t('Đã báo PH · {ten}', { ten }) : t('Đã mở lại · {ten}', { ten })) + so, () => void datXong(!bat, false, ds), { key: `bao-ph-xong:${viecId}` });
    } catch (e: any) { setLoiXong(e?.message ?? t('Không lưu được')); } finally { setDangXong(false); }
  };
  const coChu = !!chu.trim();
  /** Lý do không Xong được (đặt tại nút / dấu) — null = Xong được. */
  const chan = nd && !tich.length ? t('Tích nội dung đã báo') : !coChu ? t('Còn thiếu Kết quả ↑') : null;   // RC17 / RC21 (PR-36): chữ còn thiếu ↑, không câu hướng dẫn · lần lưu trước lỗi: bấm = `datXong` tự lưu lại
  /** N223 [XM-4]: tích một phần → "2/3"; tích hết / một nội dung → null (nhãn như cũ). */
  const phan = nd && tich.length && tich.length < nd.tong ? `${tich.length}/${nd.tong}` : null;
  /**
   * N252 ("Hoàn thành {n} HV" của panel nhóm): Kết quả RIÊNG đang gõ / đã lưu của HV thắng; trống thì Kết quả chung — rồi Xong qua ĐÚNG hai đường của nút Xong
   * (`PUT …/chu` so-và-đổi · `POST …/hoan-thanh`, nội dung đang tích như N223). KHÔNG toast / làm mới từng HV — panel nhóm làm một lần. Trả `{ loi }` khi HV này chưa xong.
   * `chungCu`: chữ chung cũ (lần vừa Hoàn tác / mọi HV cùng có) — chữ của HV trùng nó không phải riêng → ghi Kết quả chung MỚI đè lên.
   */
  const xongChung = async (chung: string, chungCu = ''): Promise<{ id: number; cung: number[]; daCo: boolean } | { loi: string }> => {
    if (xong) return { loi: t('Việc đã xong từ trước — đã tải lại') };
    if (nd && !tich.length) return { loi: t('Tích nội dung đã báo') };
    const laChungCu = !!chungCu && chu.trim() === chungCu;
    /* Máy chủ đang giữ: chữ vừa lưu (ghi() bên dưới, khi khác) hoặc chữ đã lưu (`luu`; chữ từ lần báo cũ thì chưa có Kết quả → ''). */
    const cu = laChungCu ? (doi ? chungCu : luu ?? '') : '';
    if (!(await (dangLuu.current ?? ghi()))) return { loi: t('Không lưu được kết quả riêng — mở HV để xem') };
    const rieng = laChungCu ? '' : chu.trim();
    const noiDung = rieng || chung.trim();
    if (!noiDung) return { loi: t('Còn thiếu Kết quả') };
    try {
      /* Chữ riêng trống = máy chủ đang giữ '' — hoặc chữ chung cũ `cu` (ghi() vừa lưu nếu khác) → ghi Kết quả chung với noiDungCu đó. */
      if (!rieng) { await api.put(`/giao-viec/bao_ph/${viecId}/chu`, { khoi: 'ket_qua', noiDung, noiDungCu: cu }); setLuu(noiDung); setChu(noiDung); }
    } catch (e: any) { return { loi: e?.status === 409 ? t('Người khác vừa sửa — mở HV để xem') : e?.message ?? t('Không lưu được') }; }
    try {
      const c = chiaTich(viecId, tich);
      const r = await api.post<{ daCo?: true }>(`/giao-viec/bao_ph/${c.id}/hoan-thanh`, { xong: true, ...(c.khac.length && { cung: c.khac }), ...(c.ketQuaTu && { ketQuaTu: c.ketQuaTu }) });
      daGui.current = tich;
      if (!tich.length || tich.includes(viecId)) { setXong(true); setNgayBao(homNay ?? null); }
      setTt(null);
      return { id: c.id, cung: c.khac, daCo: !!r?.daCo };   // daCo: người khác vừa xong — không đưa vào Hoàn tác của nhóm
    } catch (e: any) { return { loi: e?.message ?? t('Không lưu được') }; }
  };
  return { tich, phan, nhieu: !!nd, chu, setChu: (v: string) => { setChu(v); if (tt?.k !== 'dang') setTt(null); }, doi, tt, ghi, xong, ngayBao, dangXong, loiXong, chan, datXong, xongChung };
}
export type EmBaoPh = ReturnType<typeof useEmBaoPh>;

/** PR-38c (agent PR-40): + GĐCN, QT (QL / Quản trị ghi được, `coTheGhi`). r1: chân panel chỉ xem — gọi đúng tên người phụ trách (mockup "Chỉ xem · Phan Mai hoặc Head làm"). */
export const chiXemAi = (g: { phuTrach: { ten: string | null }[] } | null | undefined) => {
  const ai = g?.phuTrach.map((x) => x.ten).filter(Boolean).join(', ');
  return ai ? t('Chỉ xem · {ten}, Head, GĐCN hoặc QT làm', { ten: ai }) : t('Chỉ xem · người phụ trách, Head, GĐCN hoặc QT làm');
};
export const DauXong = () => <svg aria-hidden viewBox="0 0 16 16" className="lo-xong"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;

/** ⑫ (chủ SP 08/12): dấu ○ / nháp / ✓ là NÚT — ○ = Xong · đã báo PH, ✓ = Mở lại (cùng điều kiện + Hoàn tác). Không quyền → dấu tĩnh. `onChan` = bị chặn (mở ô Kết quả). */
export function DauEmBaoPh({ e, ten, coThe, bo, onChan }: { e: EmBaoPh; ten: string; coThe: boolean; bo?: boolean; onChan?: () => void }) {
  const dau = bo ? <span aria-hidden className="lo-bo-dau">–</span> : e.xong ? <DauXong /> : e.chu.trim() ? <i aria-hidden className="cv-dau-nhap" /> : <i aria-hidden className="lo-trong" />;
  const nhanTinh = bo ? t('Đã bỏ việc') : e.xong ? t('Hoàn thành') : e.chu.trim() ? t('Có nháp') : t('Chưa hoàn thành');   // N292 ③
  if (!coThe || bo) return <span className="lo-dau" role="img" aria-label={nhanTinh}>{dau}</span>;
  return (
    <button type="button" className="lo-dau nut" aria-disabled={e.dangXong || undefined}
      aria-label={e.xong ? t('Mở lại · {ten}', { ten }) : e.chan ? `${t('Hoàn thành · {ten}', { ten })} — ${e.chan}` : t('Hoàn thành · {ten}', { ten })}
      title={e.xong ? t('Bấm để mở lại') : e.chan ?? t('Bấm khi xong việc')}
      onClick={(ev) => { ev.stopPropagation(); if (e.xong) void e.datXong(false); else if (e.chan) onChan?.(); else void e.datXong(true); }}>{dau}</button>
  );
}

/** ⑧: một nhận xét GV — gập 2 dòng (lớp `lo-nx`), nút Dịch / Xem bản gốc cạnh (nguồn `assessment_scores_ph` + kỹ năng — PR-67: giọng PH). */
function DongNhanXet({ x }: { x: NhanXet }) {
  const d = useDichGop([{ chu: x.chu, nguon: { bang: 'assessment_scores_ph', id: x.attemptId, cot: x.cot, kyNang: x.kyNang } }]);
  return <li>{d.co && <span className="lo-dich"><NutDichGop d={d} /></span>}<span className="lo-nx"><b>{x.ten}<span className="sr-only">:</span></b> <span lang={d.hien ? 'vi' : undefined}>{d.chu(0)}</span></span></li>;
}

/** Điều đầu panel nhóm Chuyển lớp đã ghi chung (lớp cũ → mới · tuần vào) — Mô tả của HV không nói lại. */
export type DauLop = { lopCu: string | null; lopMoi: string | null; tuan: string | null };

/** Mô tả theo khung SOS: câu đầu + mỗi mục một dòng nhãn đậm; nhận xét dài → "Xem thêm" mở hết. */
export function MoTaEmBaoPh({ moTa, ten, phai, tran, boLap, boTuan }: { moTa: MoTaBaoPh; ten: string; /** PR-85 khung ⑤: đầu panel đã ghi HV + lớp cũ → mới — bỏ tên ở đầu ô, câu đầu, dòng "Lớp mới". */ boLap?: boolean; /** N312 ③: tuần vào trùng tuần chung ở đầu panel — bỏ dòng "Vào lớp". */ boTuan?: boolean; /** PR-C: chỉ các dòng điểm, dưới ô Mô tả của khuôn chung. */ tran?: boolean; /** N280 ①: "Tuyến ›" góc phải đầu thẻ (lô). */ phai?: React.ReactNode }) {
  const [het, setHet] = useState(false);
  /* N323: lượt Mock (việc con SOS) — Nhận xét GV và Case tách khỏi Mô tả thành khối riêng, đúng thứ tự Mô tả › Nhận xét GV › Case. */
  const nx = moTa.dong.find((d) => d.du && d.nhanXet), cs = moTa.dong.find((d) => d.tt);
  const [moCase, setMoCase] = useState(false);
  const dai = moTa.dong.some((d) => d !== nx && d.nhanXet?.some((x) => x.chu.length > 110 || x.chu.includes('\n')));
  return (<>
    <div className="vb lo-mota">
      {!tran && <div className="vb-dau"><span className="lo-mota-nhan">{t('Mô tả')}</span>{!boLap && <span className="min-w-0 truncate text-[13px] font-semibold">{ten}</span>}{phai && <span className="ml-auto shrink-0">{phai}</span>}</div>}
      <div className="vb-nd">
        {!tran && !boLap && <div className="m-0"><ChuNhe chu={moTa.cauDau} /></div>}
        <ul className="lo-mt-ds">
          {moTa.dong.filter((d) => d !== nx && d !== cs && !(boLap && d.nhan === 'Lớp mới') && !(boTuan && d.nhan === 'Vào lớp')).map((d, i) => (
            <li key={i}><b>{d.nhan}:</b>{' '}
              {d.chu && <ChuNhe chu={d.chu} />}
              {d.thieu?.map((x, j) => <span key={j}>{j > 0 && ' · '}{x.kn} <b>{fmtBand(x.b)}</b> <span className="so-thieu">−{fmtBand(x.x)}</span></span>)}
              {d.con && <ul>{d.con.map((c, j) => <li key={j}><ChuNhe chu={c} /></li>)}</ul>}
              {d.nhanXet && <>
                <ul className={`lo-nx-ds ${het ? 'het' : ''}`}>{d.nhanXet.map((x) => <DongNhanXet key={`${x.attemptId}-${x.kyNang}-${x.cot}`} x={x} />)}</ul>
                {dai && <button type="button" className="link lo-xem" aria-expanded={het} onClick={() => setHet((v) => !v)}>{het ? t('Thu gọn') : t('Xem thêm')}</button>}
              </>}
            </li>
          ))}
        </ul>
      </div>
    </div>
    {nx && <div className="vb lo-mota"><div className="vb-dau"><span className="lo-mota-nhan">{t('Nhận xét GV')}</span></div><DsNhanXet ds={nx.nhanXet!} /></div>}
    {cs && <KhungCasePa tt={cs.tt!} mo={moCase} onDoi={() => setMoCase((v) => !v)}>
      {moCase && <ul className="lo-mt-ds cpa-ds">{cs.con!.map((c, j) => <li key={j}><ChuNhe chu={c} /></li>)}</ul>}
    </KhungCasePa>}
  </>);
}

/** Nhận xét GV đủ chữ, mỗi kỹ năng một dòng (việc con SOS: khối riêng của việc một HV và của từng HV trong việc nhóm). */
const DsNhanXet = ({ ds }: { ds: NhanXet[] }) => <ul className="lo-mt-ds lo-nx-ds het">{ds.map((x) => <DongNhanXet key={`${x.attemptId}-${x.kyNang}-${x.cot}`} x={x} />)}</ul>;

/** N323: mục "Nhận xét GV" của việc con SOS một HV — đứng giữa Mô tả việc chính và Case. */
export function MucNhanXetGv({ moTa }: { moTa: MoTaBaoPh }) {
  const ds = moTa.dong.flatMap((d) => d.nhanXet ?? []);
  return <section className="vb muc-pn" aria-label={t('Nhận xét GV')}><div className="vb-dau"><DauMuc chu={t('Nhận xét GV')} /></div><div className="vb-nd"><DsNhanXet ds={ds} /></div></section>;
}

/**
 * N171 (mockup v35 `thanLo`): THÂN một em của lô — Mô tả · Kết quả trao đổi với PH (ô của RIÊNG em) · chân (Tuyến › · Bỏ việc… · Xong / Mở lại). Không quyền → ô là chữ, không nút.
 */
export function ThanEmBaoPh({ e, em, ten, viecId, goiY, oRef, onLe, onDaBo, noiDung, dauLop }: {
  e: EmBaoPh; em: EmLo; ten: string; viecId: number; goiY: string;
  /** PR-85 khung ⑤, N312 ③. */ dauLop?: DauLop | null;
  /** N223 (mockup ①): khối "Nội dung" (thẻ từng nội dung) thay Mô tả một nguồn — trên ô Kết quả. */ noiDung?: React.ReactNode;
  oRef?: React.Ref<HTMLTextAreaElement>; onLe?: () => void; onDaBo: () => void;
}) {
  const id = useId();
  const [bo, setBo] = useState(false);
  const toast = useToast();
  const sua = em.coThe && !e.xong && em.trangThai !== 'bo';
  /* N280 ① (chủ SP 19/12): lô — "Tuyến ›" ở đầu thẻ nội dung (thẻ đầu / khối Mô tả), không ở hàng cuối; em không có thẻ nào thì giữ ở hàng cuối. */
  const lkTuyen = onLe ? <button type="button" className="link" onClick={onLe}>{t('Tuyến ›')}</button> : null;
  const tuyenCuoi = !noiDung && !em.moTa ? lkTuyen : null;
  const dn = em.deNghi && !e.nhieu ? em.deNghi : null;   // N237 ④: một nội dung nguồn SOS — Đề nghị bỏ (nhiều nội dung: máy chủ chặn cả lô, báo lý do)
  const nhanTt = e.tt?.k === 'dang' ? <span role="status" className="vb-tt">{t('Đang lưu…')}</span>
    : e.tt?.k === 'da' ? <span role="status" className="vb-tt da">{t('✓ Đã lưu')}</span>
      : e.doi && sua ? <span className="vb-tt nhap">{t('Nháp')}</span>
        : e.xong && e.ngayBao ? <span className="vb-tt da">{t('✓ Đã báo {ngay}', { ngay: ngayNgan(e.ngayBao) })}</span> : null;
  return (
    <div className="lo-than">
      {noiDung ?? (em.moTa && <MoTaEmBaoPh moTa={em.moTa} ten={`${t('Chuyển lớp')} · ${ten}`} phai={lkTuyen} boLap={moTaLapDauPanel(em.moTa, em, dauLop ?? null)} boTuan={!!dauLop?.tuan && em.tuan === dauLop.tuan} />)}
      <div className="vb lo-kq">
        <div className="vb-dau"><label htmlFor={id} className="vb-nhan">{t('Kết quả trao đổi với PH · {ten}', { ten })}</label>{nhanTt}</div>
        {sua ? (
          <textarea ref={oRef} id={id} className="field lo-o" rows={3} value={e.chu} placeholder={goiY} aria-invalid={e.tt?.k === 'loi' || undefined}
            onChange={(ev) => e.setChu(ev.target.value)} onBlur={() => void e.ghi()} />
        ) : <div id={id} className={`vb-nd ${e.chu ? '' : 'trong'}`}>{e.chu ? <ChuNhe chu={e.chu} /> : em.coThe ? t('Chưa có') : t('TVV chưa ghi')}</div>}
        {e.tt?.k === 'loi' && (
          <span role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-sm">
            <b className="text-late">{t('Chưa lưu.')}</b><span className="min-w-0 flex-1">{noiCau(e.tt.chu, t('Chữ còn nguyên.'))}</span>
            <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => void e.ghi()}>{t('Thử lại')}</button>
          </span>
        )}
      </div>
      {bo && (() => {
        if (dn) return <BoViec id={viecId} deNghi={dn} onDong={() => setBo(false)} onDaBo={() => { setBo(false); lamMoiDeNghi(); }} />;
        const c = chiaTich(viecId, e.tich);   // N223 [XM-4]: chỉ nội dung đang tích (tích hết = cả việc)
        return <BoViec id={c.id} ids={c.khac} tieuDe={e.phan ? t('Bỏ {n} nội dung · chọn lý do', { n: e.phan }) : undefined} onDong={() => setBo(false)} onDaBo={() => {
          setBo(false); onDaBo();
          toast.hoanTac(e.phan ? t('Đã bỏ {n} nội dung · {ten}', { n: e.phan, ten }) : t('Đã bỏ việc · {ten}', { ten }),
            () => { khoiPhucBaoPh(c.id, c.khac).then(onDaBo, (err: any) => toast.push('error', err?.message ?? t('Không lưu được'))); }, { key: `bao-ph-bo:${c.id}` });
        }} />;
      })()}
      {e.loiXong && <p role="alert" className="m-0 text-[13px] font-semibold text-late">⚠ {e.loiXong}</p>}
      {/* PR-20b (N243) → N280 ①: MỘT lối vào tuyến của dòng em trong lô — đầu thẻ nội dung (`lkTuyen`); hàng cuối chỉ khi em không có thẻ. */}
      {(em.coThe || tuyenCuoi) && (
        <div className="lo-chan">
          {tuyenCuoi}
          {!em.coThe || em.trangThai === 'bo' ? null : e.xong
            ? <button type="button" className="btn btn-sm lo-chinh min-h-[44px] sm:min-h-[32px]" aria-disabled={e.dangXong || undefined} onClick={() => void e.datXong(false)}>{t('Mở lại')}</button>
            : <>
              {dn && em.choDeNghi ? <TheChoBoBaoPh phoiHopId={dn} dn={em.choDeNghi} />
                : <button type="button" className="link lo-bo" disabled={e.nhieu && !e.tich.length} title={e.nhieu && !e.tich.length ? t('Tích nội dung cần bỏ') : undefined} onClick={() => setBo(true)}>{dn ? t('Đề nghị bỏ…') : e.phan ? t('Bỏ {n} nội dung…', { n: e.phan }) : t('Bỏ việc…')}</button>}
              {e.chan && <span className="lo-chan-ly" id={`${id}-ly`}>{e.chan}</span>}
              <button type="button" className="btn btn-primary lo-chinh min-h-[44px] sm:min-h-[36px]" disabled={!!e.chan} aria-describedby={e.chan ? `${id}-ly` : undefined}
                aria-disabled={e.dangXong || undefined} onMouseDown={(ev) => ev.preventDefault()} onClick={() => void e.datXong(true)}>
                <DauXong />{e.phan ? t('Hoàn thành · {n} nội dung', { n: e.phan }) : t('Hoàn thành')}</button>
            </>}
        </div>
      )}
    </div>
  );
}

/** ⋯ › Bỏ việc (kết thúc ngoại lệ, `06` điểm 6): lý do bỏ sẵn có, "Khác" bắt ghi rõ. */
export function BoViec({ id, ids = [], tieuDe, deNghi = null, onDong, onDaBo }: { id: number; /** N223: nội dung khác cùng bỏ (một giao dịch). */ ids?: readonly number[]; tieuDe?: string;
  /** N237 ④: id dòng Phối hợp SOS nguồn — gửi "Đề nghị bỏ" (Head duyệt, việc tạm dừng) thay vì bỏ; hộp tự báo + Hoàn tác (= Rút). */ deNghi?: number | null;
  onDong: () => void; onDaBo: () => void }) {
  const toast = useToast();
  const [lyDo, setLyDo] = useState('');
  const [chu, setChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const loiGhiRo = reasonNeedsText(lyDo) ? kiemGhiRoKhac(chu) : null;
  const gui = async () => {
    if (!lyDo || loiGhiRo || busy) return;
    setBusy(true); setLoi(null);
    try {
      if (deNghi) {
        const v = await api.post<CoordAction>(`/phoi-hop-sos/${deNghi}/de-nghi-bo`, { reasonCode: lyDo, reasonText: reasonNeedsText(lyDo) ? chu.trim() : undefined });
        const yc = v?.deNghiBo?.id;   // làm mới: `onDaBo` của người gọi (một lần)
        if (yc) toast.hoanTac(t('Đã gửi đề nghị bỏ — chờ Head duyệt'), () => void api.post(`/yeu-cau/${yc}/rut`).then(onDaBo,
          (e: any) => toast.push('error', e?.message ?? t('Không lưu được'))), { key: `de-nghi-bo:${deNghi}` });
        onDaBo();
        return;
      }
      await api.post(`/y-thuc/bao-ph/${id}/bo`, { lyDo, lyDoKhac: reasonNeedsText(lyDo) ? chu.trim() : undefined, ...(ids.length && { ids }) });
      for (const k of KHOA_BAO_PH) invalidate(k);
      onDaBo();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /* N168 (chủ SP 08/12): hộp nổi giữa màn — Enter ở ô Ghi rõ = lưu, Esc đóng. */
  return (
    <ConfirmDialog open onClose={onDong} onConfirm={() => void gui()} title={tieuDe ?? (deNghi ? t('Đề nghị bỏ · chọn lý do') : t('Bỏ việc · chọn lý do'))} confirmLabel={deNghi ? t('Gửi đề nghị bỏ') : tieuDe ? t('Bỏ các nội dung này') : t('Bỏ việc này')} closeLabel={t('Ở lại')}
      busy={busy} busyLabel={t('Đang lưu…')} confirmDisabled={!lyDo || !!loiGhiRo} confirmTitle={!lyDo ? t('Chọn lý do') : loiGhiRo ?? undefined} daSua={!!chu.trim()}
      body={<div className="flex flex-col gap-2" role="group" aria-label={t('Bỏ việc')}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void gui(); } }}>
        <div className="flex flex-wrap gap-1.5">
          {COORDINATION_USER_REMOVE_REASONS.map((r) => <NutChon key={r} nho chon={lyDo === r} onClick={() => setLyDo(r)}>{COORDINATION_REMOVE_REASON_LABEL[r]}</NutChon>)}
        </div>
        <OKhac hien={reasonNeedsText(lyDo)} value={chu} onChange={setChu} goiY={t('Ví dụ: Gia đình xin dời sang tuần sau')} loi={loiGhiRo && chu ? loiGhiRo : null} />
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      </div>} />
  );
}
