import { useEffect, useId, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { useGocO } from '../../ui/useGocO.ts';
import { OLyDoBo } from '../../ui/OLyDoBo.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { ChuDich, NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { TRAN_CHU_DAI, fmtBand, loiLyDoBo, moTaLapDauPanel, noiCau } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { TrangThaiBuoc } from '../yThuc/kieu.ts';
import { KhungCasePa, type TtCase } from './KhoiCasePa.tsx';
import { lamMoiGiaoViec } from './KhoiGiaoViec.tsx';
import type { MoTaChinhLop } from './chuyenLopNhieu.ts';
import type { TepO } from '../../ui/HangAnh.tsx';
import { TheDeNghiBo } from '../yThuc/BangPhoiHop.tsx';
import type { CoordAction } from '../yThuc/kieuPhoiHop.ts';

/** Máy chủ `moTaBaoPhLo` / Chuyển lớp (`GET /y-thuc/bao-ph-lo`): câu đầu + mục nhãn đậm (ký hiệu nhẹ `ChuNhe`). */
type NhanXet = { attemptId: number; kyNang: string; ten: string; cot: 'comment' | 'nhan_xet_phu_trach'; chu: string };
type DongMoTa = { nhan: string; chu?: string; con?: string[]; nhanXet?: NhanXet[]; /** Đợt 6 (N317 ②): kỹ năng · band · thiếu (đỏ). */ thieu?: { kn: string; b: number; x: number }[]; du?: boolean;
  /** N323: trạng thái từng Case của dòng "Case" (cùng thứ tự `con`). */ tt?: TtCase[] };
export type MoTaBaoPh = { cauDau: string; luot: string; chuaDat: boolean; dong: DongMoTa[]; datMon: { dat: number; tong: number; truot: string[] } | null; /** N314: kỹ năng bị huỷ của lượt Mock. */ huy?: string[] };
/** Một em của lô (`GET /y-thuc/bao-ph-lo?ids=`) — trạng thái · Kết quả đã lưu (khối Kết quả; `ketQuaCu` = lần ghi cũ khi chưa có khối) · quyền ghi. */
export type EmLo = {
  chuoi: TrangThaiBuoc[] | null; moTa: MoTaBaoPh | null; trangThai: 'mo' | 'xong' | 'bo'; ketQua: string | null; ketQuaCu: string | null; ngayBao: string | null; coThe: boolean; /** Đợt 36c: HV chưa có TVV / TVV đã nghỉ, Head chỉ gán — bấm dòng mở việc của HV. */ ganTvv?: 'chua_co' | 'da_nghi';
  /** PR-28 [XM-A7]: tên · mã · id HV (lô mở từ bước tuyến không có dòng việc từng HV). */ ten?: string; ma?: string; emId?: number;
  ptCu: number | null; hanChon: string | null; /** N326 */ gio?: string | null; lopCu?: string | null; lopMoi?: string | null; tuan?: string | null; ngayVao?: string | null; tvv?: string | null;
  /** N237 ④: nguồn Phối hợp SOS hệ thống sinh — bỏ = "Đề nghị bỏ…" trên dòng nguồn (id) · đề nghị đang chờ Head. */ deNghi?: number; choDeNghi?: CoordAction['deNghiBo'];
  /** N623: dòng gập "Mô tả việc chính" của cả lô — ở HV đầu, chỉ khi người xem mở được việc chính. */ moTaChinh?: MoTaChinhLop<TepO>[];
};

export const KHOA_BAO_PH = ['/my-work', '/tong-quan', '/students', '/y-thuc', '/classes'];
/** N237 ④: gửi / rút đề nghị bỏ — việc vẫn mở (tạm dừng, hạn đẩy): làm mới dòng em · danh sách · khối Hạn; không `onDaBo` / `onDaLam` (coi là đã làm xong). */
export const lamMoiDeNghi = () => { for (const k of [...KHOA_BAO_PH, '/giao-viec', '/tuyen', '/yeu-cau']) invalidate(k); };
/** Thẻ "Tạm dừng · chờ Head duyệt bỏ" của việc TVV nguồn SOS (đề nghị trên dòng nguồn) — `TheDeNghiBo` tự làm mới /yeu-cau · /my-work · /tuyen. */
export const TheChoBoBaoPh = ({ phoiHopId, dn }: { phoiHopId: number; dn: CoordAction['deNghiBo'] }) =>
  <TheDeNghiBo a={{ id: phoiHopId, deNghiBo: dn } as CoordAction} onXong={() => { invalidate('/giao-viec'); invalidate('/y-thuc'); }} />;
/** Q-RL2c: Hoàn tác (toast) / Khôi phục (chân panel) việc đã bỏ — cùng một lời gọi. */
export const khoiPhucBaoPh = async (id: number) => {
  await api.post(`/y-thuc/bao-ph/${id}/khoi-phuc`);
  for (const k of KHOA_BAO_PH) invalidate(k);
};

/**
 * N171 (mockup v35 `thanLo`): trạng thái MỘT em — ô Kết quả (rời ô = lưu, không Huỷ; lỗi giữ chữ + Thử lại) · Xong / Mở lại (Hoàn tác ngắn).
 * Lưu: `PUT /giao-viec/bao_ph/:id/chu` khối Kết quả (so-và-đổi, 409) · Xong: `POST …/hoan-thanh {xong}` (ngày báo = hôm nay) — cùng đường khối giao việc.
 */
export function useEmBaoPh(viecId: number, studentId: number | null | undefined, ten: string, em: EmLo | undefined, onDoi: (doiTrangThai: boolean, xong?: boolean, ngay?: string | null) => void) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [chu, setChu] = useState(em?.ketQua ?? em?.ketQuaCu ?? '');
  const [luu, setLuu] = useState<string | null>(em?.ketQua ?? null);
  const [tt, setTt] = useState<{ k: 'dang' } | { k: 'da' } | { k: 'loi'; chu: string; /** 409, bản người kia chưa về. */ xd?: boolean } | null>(null);
  const [xong, setXong] = useState(em?.trangThai === 'xong');
  const [ngayBao, setNgayBao] = useState<string | null>(em?.ngayBao ?? null);
  const [dangXong, setDangXong] = useState(false);
  const [loiXong, setLoiXong] = useState<string | null>(null);
  const dangLuu = useRef<Promise<boolean> | null>(null);
  const ngayCu = useRef<string | null>(null);   // ngày báo trước khi Mở lại — Hoàn tác trả đúng ngày đó (N294 ②)
  const doi = chu.trim() !== (luu ?? '').trim();
  useBaoDangSua(doi);
  /* Máy chủ vừa trả bản mới (tải lại lô): theo máy chủ — trừ chữ đang gõ chưa lưu (không mất chữ). */
  useEffect(() => {
    if (!em) return;
    setLuu(em.ketQua ?? null); setXong(em.trangThai === 'xong'); setNgayBao(em.ngayBao ?? null);
  }, [em]);
  /* L2-L03: ô chưa gõ gì theo bản mới; đang gõ mà người khác vừa sửa → `mocO.trung`, không tự lưu, hiện cả hai bản. */
  const mocO = useGocO(luu, chu, setChu, em?.ketQuaCu), cho409 = tt?.k === 'loi' && !!tt.xd;
  useEffect(() => { if (!mocO.trung) setTt((x) => (x?.k === 'loi' && x.xd ? null : x)); }, [luu]);   // eslint-disable-line react-hooks/exhaustive-deps -- bản mới về, trùng chữ mình: hết xung đột

  const ghi = (daChon = false): Promise<boolean> => {
    if (!doi) { if (cho409) setTt(null); return Promise.resolve(true); }
    if (dangLuu.current) return dangLuu.current;
    if (!daChon && (mocO.trung || cho409)) return Promise.resolve(false);
    const noiDung = chu.trim();
    if (noiDung.length > TRAN_CHU_DAI) { setTt({ k: 'loi', chu: t('Quá {n} ký tự — bớt chữ để lưu', { n: noiDung.length - TRAN_CHU_DAI }) }); return Promise.resolve(false); }
    setTt({ k: 'dang' });
    mocO.luuRoi(noiDung);
    const p = api.put(`/giao-viec/bao_ph/${viecId}/chu`, { khoi: 'ket_qua', noiDung, noiDungCu: luu ?? '' })
      .then(() => { setLuu(noiDung); setTt({ k: 'da' }); return true; })
      .catch((e: any) => {
        mocO.luuRoi(null);
        setTt({ k: 'loi', chu: e?.status === 409 ? t('Người khác vừa sửa') : e?.message ?? t('Không lưu được'), xd: e?.status === 409 });
        if (e?.status === 409) onDoi(false);
        return false;
      })
      .finally(() => { dangLuu.current = null; });
    dangLuu.current = p;
    return p;
  };
  const datXong = async (bat: boolean, choHoanTac = true) => {
    if (dangXong) return;
    setLoiXong(null);
    if (bat && !(await (dangLuu.current ?? ghi()))) return;   // chữ chưa lưu được → không xong (lý do ở nút)
    setDangXong(true);
    try {
      const nb = bat ? (!choHoanTac && ngayCu.current) || homNay || null : null;
      const r = await api.post<{ daCo?: true }>(`/giao-viec/bao_ph/${viecId}/hoan-thanh`, { xong: bat, ...(!choHoanTac && { nhanh: true }) });   // PR-10: Hoàn tác trên toast
      /* N223 ⑤: người khác vừa bấm / bấm đôi — máy chủ không làm lại; báo rồi đọc lại, không báo "đã lưu". */
      if (r?.daCo) { toast.push('ok', bat ? t('Việc đã xong từ trước — đã tải lại') : t('Việc đã mở từ trước — đã tải lại')); onDoi(true); return; }
      ngayCu.current = ngayBao;
      setXong(bat); setNgayBao(nb); setTt(null);
      lamMoiGiaoViec(studentId); onDoi(true, bat, nb);
      if (choHoanTac) toast.hoanTac(bat ? t('Đã báo PH · {ten}', { ten }) : t('Đã mở lại · {ten}', { ten }), () => void datXong(!bat, false), { key: `bao-ph-xong:${viecId}` });
    } catch (e: any) { setLoiXong(e?.message ?? t('Không lưu được')); } finally { setDangXong(false); }
  };
  const coChu = !!chu.trim();
  /** Lý do không Xong được (đặt tại nút / dấu) — null = Xong được. */
  const chan = !coChu ? t('Còn thiếu Kết quả ↑') : null;   // RC17 / RC21 (PR-36): chữ còn thiếu ↑, không câu hướng dẫn · lần lưu trước lỗi: bấm = `datXong` tự lưu lại
  /**
   * N252 ("Hoàn thành {n} HV" của panel nhóm): Kết quả RIÊNG đang gõ / đã lưu của HV thắng; trống thì Kết quả chung — rồi Xong qua ĐÚNG hai đường của nút Xong
   * (`PUT …/chu` so-và-đổi · `POST …/hoan-thanh`). KHÔNG toast / làm mới từng HV — panel nhóm làm một lần. Trả `{ loi }` khi HV này chưa xong.
   * `chungCu`: chữ chung cũ (lần vừa Hoàn tác / mọi HV cùng có) — chữ của HV trùng nó không phải riêng → ghi Kết quả chung MỚI đè lên.
   */
  const xongChung = async (chung: string, chungCu = ''): Promise<{ daCo: boolean } | { loi: string }> => {
    if (xong) return { loi: t('Việc đã xong từ trước — đã tải lại') };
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
      const r = await api.post<{ daCo?: true }>(`/giao-viec/bao_ph/${viecId}/hoan-thanh`, { xong: true });
      setXong(true); setNgayBao(homNay ?? null); setTt(null);
      return { daCo: !!r?.daCo };   // daCo: người khác vừa xong — không đưa vào Hoàn tác của nhóm
    } catch (e: any) { return { loi: e?.message ?? t('Không lưu được') }; }
  };
  /** Người khác vừa sửa: bản của họ và hai cách chọn. */
  const trung = mocO.trung && tt?.k !== 'dang' ? { kia: luu, giu: () => { mocO.nhan(); void ghi(true); }, dung: () => { setChu(luu ?? ''); mocO.nhan(); setTt(null); } } : null;
  return { trung, chu, setChu: (v: string) => { setChu(v); if (tt?.k !== 'dang' && !cho409) setTt(null); }, doi, tt, ghi, xong, ngayBao, dangXong, loiXong, chan, datXong, xongChung };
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
export type DauLop = { lopCu: string | null; lopMoi: string | null };

/** Mô tả theo khung SOS: câu đầu + mỗi mục một dòng nhãn đậm; nhận xét dài → "Xem thêm" mở hết. */
export function MoTaEmBaoPh({ moTa, phai, tran, boLap }: { moTa: MoTaBaoPh; /** PR-85 khung ⑤: đầu panel đã ghi lớp cũ → mới — bỏ câu đầu, dòng "Lớp". */ boLap?: boolean; /** PR-C: chỉ các dòng điểm, dưới ô Mô tả của khuôn chung. */ tran?: boolean; /** N280 ①: "Tuyến ›" góc phải đầu thẻ (lô). */ phai?: React.ReactNode }) {
  const [het, setHet] = useState(false);
  /* N323: lượt Mock (việc con SOS) — Nhận xét GV và Case tách khỏi Mô tả thành khối riêng, đúng thứ tự Mô tả › Nhận xét GV › Case. */
  const nx = moTa.dong.find((d) => d.du && d.nhanXet), cs = moTa.dong.find((d) => d.tt);
  const [moCase, setMoCase] = useState(false);
  const dai = moTa.dong.some((d) => d !== nx && d.nhanXet?.some((x) => x.chu.length > 110 || x.chu.includes('\n')));
  /* "con chuyển sang lớp X từ tuần Y": dòng "Lớp", "Vào lớp" ngay dưới đã ghi. */
  const cauLap = / báo PH: con chuyển /.test(moTa.cauDau) && moTa.dong.some((d) => d.nhan === 'Lớp');
  return (<>
    <div className="vb lo-mota">
      {!tran && <div className="vb-dau"><span className="lo-mota-nhan">{t('Mô tả')}</span>{phai && <span className="ml-auto shrink-0">{phai}</span>}</div>}
      <div className="vb-nd">
        {!tran && !boLap && !cauLap && <div className="m-0"><ChuNhe chu={dich(moTa.cauDau)} /></div>}
        <ul className="lo-mt-ds">
          {moTa.dong.filter((d) => d !== nx && d !== cs && !(boLap && d.nhan === 'Lớp')).map((d, i) => (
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
export function ThanEmBaoPh({ e, em, ten, viecId, goiY, oRef, onLe, onDaBo, dauLop }: {
  e: EmBaoPh; em: EmLo; ten: string; viecId: number; goiY: string;
  /** PR-85 khung ⑤. */ dauLop?: DauLop | null;
  oRef?: React.Ref<HTMLTextAreaElement>; onLe?: () => void; onDaBo: () => void;
}) {
  const id = useId();
  const [bo, setBo] = useState(false);
  const toast = useToast();
  const sua = em.coThe && !e.xong && em.trangThai !== 'bo';
  /* N280 ① (chủ SP 19/12): lô — "Tuyến ›" ở đầu khối Mô tả; em không có Mô tả thì giữ ở hàng cuối. */
  const lkTuyen = onLe ? <button type="button" className="link" onClick={onLe}>{t('Tuyến ›')}</button> : null;
  const tuyenCuoi = !em.moTa ? lkTuyen : null;
  const dn = em.deNghi ?? null;   // N237 ④: nguồn SOS — Đề nghị bỏ
  const nhanTt = e.tt?.k === 'dang' ? <span role="status" className="vb-tt">{t('Đang lưu…')}</span>
    : e.tt?.k === 'da' ? <span role="status" className="vb-tt da">{t('✓ Đã lưu')}</span>
      : e.doi && sua ? <span className="vb-tt nhap">{t('Nháp')}</span> : null;   // ngày báo ở dòng HV ngay trên
  return (
    <div className="lo-than">
      {em.moTa && <MoTaEmBaoPh moTa={em.moTa} phai={lkTuyen} boLap={moTaLapDauPanel(em.moTa, em, dauLop ?? null)} />}
      <div className="vb lo-kq">
        <div className="vb-dau"><label htmlFor={id} className="vb-nhan">{t('Kết quả')}</label>{nhanTt}</div>
        {sua ? (
          <textarea ref={oRef} id={id} aria-label={t('Kết quả trao đổi với PH · {ten}', { ten })} className="field lo-o" rows={3} value={e.chu} placeholder={goiY} aria-invalid={e.tt?.k === 'loi' || undefined}
            onChange={(ev) => e.setChu(ev.target.value)} onBlur={() => void e.ghi()} />
        ) : <div id={id} className={`vb-nd ${e.chu ? '' : 'trong'}`}>{e.chu ? <ChuDich chu={e.chu} nguon={{ bang: 'giao_viec_ket_qua', id: viecId, cot: 'bao_ph' }} /> : em.coThe ? t('Chưa có') : t('TVV chưa ghi')}</div>}
        {sua && !e.doi && e.chu && <div className="text-sm empty:hidden"><ChuDich anGoc chu={e.chu} nguon={{ bang: 'giao_viec_ket_qua', id: viecId, cot: 'bao_ph' }} /></div>}
        {e.trung && em.coThe ? <HaiBan bao={t('Người khác vừa sửa')} kia={e.trung.kia && <ChuNhe chu={e.trung.kia} />} onGiu={e.trung.giu} onDung={e.trung.dung} /> : e.tt?.k === 'loi' && (e.doi || !e.tt.xd) && (
          <span role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-sm">
            <b className="text-late">{t('Chưa lưu.')}</b><span className="min-w-0 flex-1">{noiCau(e.tt.chu, t('Chữ còn nguyên.'))}</span>
            <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => void e.ghi(true)}>{t('Thử lại')}</button>
          </span>
        )}
      </div>
      {bo && <BoViec id={viecId} deNghi={dn} onDong={() => setBo(false)} onDaBo={() => {
        setBo(false);
        if (dn) { lamMoiDeNghi(); return; }
        onDaBo();
        toast.hoanTac(t('Đã bỏ việc · {ten}', { ten }), () => { khoiPhucBaoPh(viecId).then(onDaBo, (err: any) => toast.push('error', err?.message ?? t('Không lưu được'))); }, { key: `bao-ph-bo:${viecId}` });
      }} />}
      {e.loiXong && <p role="alert" className="m-0 text-[13px] font-semibold text-late">⚠ {e.loiXong}</p>}
      {/* PR-20b (N243) → N280 ①: MỘT lối vào tuyến của dòng em trong lô — đầu khối Mô tả (`lkTuyen`); hàng cuối chỉ khi em không có Mô tả. */}
      {(em.coThe || tuyenCuoi) && (
        <div className="lo-chan">
          {tuyenCuoi}
          {!em.coThe || em.trangThai === 'bo' ? null : e.xong
            ? <button type="button" className="btn btn-sm lo-chinh min-h-[44px] sm:min-h-[32px]" aria-disabled={e.dangXong || undefined} onClick={() => void e.datXong(false)}>{t('Mở lại')}</button>
            : <>
              {dn && em.choDeNghi ? <TheChoBoBaoPh phoiHopId={dn} dn={em.choDeNghi} />
                : <button type="button" className="link lo-bo" onClick={() => setBo(true)}>{dn ? t('Đề nghị bỏ…') : t('Bỏ việc…')}</button>}
              {e.chan && <span className="lo-chan-ly" id={`${id}-ly`}>{e.chan}</span>}
              <button type="button" className="btn btn-primary lo-chinh min-h-[44px] sm:min-h-[36px]" disabled={!!e.chan} aria-describedby={e.chan ? `${id}-ly` : undefined}
                aria-disabled={e.dangXong || undefined} onMouseDown={(ev) => ev.preventDefault()} onClick={() => void e.datXong(true)}>
                <DauXong />{t('Hoàn thành')}</button>
            </>}
        </div>
      )}
    </div>
  );
}

/** ⋯ › Bỏ việc (kết thúc ngoại lệ, `06` điểm 6): lý do gõ tay (N434). */
export function BoViec({ id, deNghi = null, onDong, onDaBo }: { id: number;
  /** N237 ④: id dòng Phối hợp SOS nguồn — gửi "Đề nghị bỏ" (Head duyệt, việc tạm dừng) thay vì bỏ; hộp tự báo + Hoàn tác (= Rút). */ deNghi?: number | null;
  onDong: () => void; onDaBo: () => void }) {
  const toast = useToast();
  const [chu, setChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const loiChu = loiLyDoBo(chu);
  const gui = async () => {
    if (loiChu || busy) return;
    setBusy(true); setLoi(null);
    try {
      if (deNghi) {
        const v = await api.post<CoordAction>(`/phoi-hop-sos/${deNghi}/de-nghi-bo`, { reasonCode: 'other', reasonText: chu.trim() });
        const yc = v?.deNghiBo?.id;   // làm mới: `onDaBo` của người gọi (một lần)
        if (yc) toast.hoanTac(t('Đã gửi đề nghị bỏ — chờ Head duyệt'), () => void api.post(`/yeu-cau/${yc}/rut`).then(onDaBo,
          (e: any) => toast.push('error', e?.message ?? t('Không lưu được'))), { key: `de-nghi-bo:${deNghi}` });
        onDaBo();
        return;
      }
      await api.post(`/y-thuc/bao-ph/${id}/bo`, { lyDo: 'other', lyDoKhac: chu.trim() });
      for (const k of KHOA_BAO_PH) invalidate(k);
      onDaBo();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /* N168 (chủ SP 08/12): hộp nổi giữa màn — Enter ở ô Lý do = lưu, Esc đóng. */
  return (
    <ConfirmDialog open onClose={onDong} onConfirm={() => void gui()} title={deNghi ? t('Đề nghị bỏ') : t('Bỏ việc')} confirmLabel={deNghi ? t('Gửi đề nghị bỏ') : t('Bỏ việc này')} closeLabel={t('Ở lại')}
      busy={busy} busyLabel={t('Đang lưu…')} confirmDisabled={!!loiChu} confirmTitle={loiChu ?? undefined} daSua={!!chu.trim()}
      body={<div className="flex flex-col gap-2" role="group" aria-label={t('Bỏ việc')}>
        <OLyDoBo value={chu} onChange={setChu} onGui={() => void gui()} />
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      </div>} />
  );
}
