import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel, NUT_DONG } from '../../ui/KhungPanel.tsx';
import { BoiCanh, dauViec } from '../../ui/KhuonViec.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { DaiChoGvSua, DaiDaLam, DsViPhamBaoPh, HOAN_TAC_MS, KhoiTraLai, TheChoGv, guiTraLai, rutTraLai, useMoViecSua, type TraLaiMo, type ViPhamBaoPh } from '../yThuc/TraLai.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { useToast } from '../../ui/Toast.tsx';
import { HIEN_PH, NHAN_LOAI_VIEC, bacDu, tichNoiDung, type KetQuaBaoPh, ngayTheoGioVN, tenViecDu } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { BaoDoiViec, DaiChiXem, HopNho, hoanThanhGv, thaoTacChung, useGiaoViec, type ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { ThanViec, chanViec } from './KhungViecChung.tsx';
import { nhanCho } from './khoVuaSinh.ts';
import { chipNguon } from './dauPanelViec.tsx';
import { OGanTvv, useGanTvv, type GanTvv } from './OGanTvv.tsx';
import type { Tuyen } from '../yThuc/KhoiTuyen.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { TepXem } from '../../ui/BangChung.tsx';
import { BoViec, MoTaEmBaoPh, MucNhanXetGv, chiaTich, chiXemAi, KHOA_BAO_PH, TheChoBoBaoPh, khoiPhucBaoPh, lamMoiDeNghi, type MoTaBaoPh, type NoiDung } from './KhoiEmBaoPh.tsx';
import type { CoordAction } from '../yThuc/kieuPhoiHop.ts';
type DeNghiBoTvv = CoordAction['deNghiBo'];

/** `GET /y-thuc/bao-ph/:id` (máy chủ `xemViecBaoPh`). */
type ViecBaoPh = {
  id: number; studentId: number; ten: string; nhan: string; /** N126 ⑰: trao đổi về gì. */ ve: string; han: string; gio?: string | null; quaHan: boolean; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string;
  lan: { ketQua: KetQuaBaoPh; nhan: string; ngay: string; ghiChu: string | null; nguoi: string | null; luc: string }[];
  lienHe: { ten: string | null; quanHe: string | null; sdt: string | null };
  coTheGhi: boolean; nhanXuLy: string | null;
  /** Đợt 36c: HV không có TVV, người xem gán được tại chỗ. */ ganTvv?: GanTvv | null;
  /** N159 (x9): mốc sửa của lần xử lý — gửi kèm khi ghi; GVCN vừa sửa lần → 409. */
  xuLyLuc?: string | null;
  /** PHOI-HOP-V2: việc "Trao đổi với PH · Meeting CX/GĐCN" (sau GVCN xác nhận Meeting) — GV-2: panel hiện cả hai phần Meeting (mockup v22 G8b). */
  phoiHopId: number | null;
  /** N237 ④: nguồn SOS hệ thống sinh — bỏ qua "Đề nghị bỏ…" (Head duyệt) · đề nghị đang chờ. */ boPhaiDeNghi?: boolean; deNghiBo?: DeNghiBoTvv;
  /** TUYEN-2: việc TVV sinh thẳng từ nguồn (Trao đổi gia đình · Progress · Final) — KHÔNG phải Trao đổi với PH sau Meeting. */
  nguonTvv?: boolean;
  /** N223 (chủ SP 15/12): mọi nội dung đang mở của em (id tăng dần, id đầu = việc) — ≥ 2 thì panel có khối "Nội dung" (thẻ + ô tích). */
  noiDung?: NoiDung[];
  /** TINH-HINH: việc "Trao đổi với PH · Tình hình học tập" (GV báo) — bối cảnh = người gửi + nội dung, không có vi phạm. */
  tinhHinhId?: number | null;
  /** Q-RL2c: việc người dùng đã bỏ, người xem có quyền → nút Khôi phục. */
  khoiPhucDuoc: boolean;
  /** PR-C: kết quả Test — bảng điểm, nhận xét GV ở mục Mô tả. */ bangDiem?: MoTaBaoPh | null;
  boiCanh: { nguoiLuu: string | null; luuLuc: string | null; ngayLam?: string | null; lop: string | null; noiDung: string | null; viPham: ViPhamBaoPh[]; ghiChu: string | null; xuLyId?: number | null };
  thuHoiCho: { lyDo: string | null } | null;
  /** P1 G3-2: lần xử lý còn chờ QL duyệt → ô ② "Chờ QL duyệt" (không "✓" như đã chốt). */
  choQlDuyet: { han: string | null } | null;
  /** HAN-BAO-PH (N34): `han` = hạn hiệu lực; mặc định · đã chọn (null) · sửa được · mỗi lần đổi hạn. */
  hanMacDinh: string; hanChon: string | null; coTheSuaHan: boolean;
  lichSuHan: { cu: string | null; moi: string; macDinh: boolean; nguoi: string | null; luc: string }[];
  /** TL-1 / TL-2 (N61): "Chờ GV sửa" · yêu cầu trả lại đang mở (một vi phạm / cả lần) · người xem trả lại được (việc còn mở, phía TVV). */
  measureId: number | null; /** N301 */ nhacNhoId?: number | null; choGvSua?: boolean; traLai?: TraLaiMo[]; coTheTraLai?: boolean; nhanTraLai?: string | null;
  /** TUYEN-0: tuyến của việc (vi phạm · tình hình · Phối hợp). */
  tuyen?: Tuyen | null;
  /** LPB-2b: nguồn Chuyển lớp — nội dung MÁY điền từ lệnh (null: việc không phải nguồn chuyển lớp). Gộp với Kết quả Final: có cả `boiCanh` Final lẫn khối này. */
  chuyenLop?: { lenhId: number; loai: 'moi' | 'bao_lai' | 'huy'; lopCu: { id: number; code: string } | null; lopMoi: { id: number; code: string } | null; tuan: string | null; maTuan: string | null;
    gvcnMoi: string | null; huong: string | null; lyDo: string | null; lenhDaHuy: boolean } | null;
};

const DauTich = () => <svg aria-hidden viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;

/**
 * N223 (mockup 15/12 ① ② ⑤): khối "Nội dung n · tích = báo trong lần gọi này" — mỗi nguồn một thẻ: ô tích (chỉ khi ghi được, việc còn mở) · tên · chi tiết · lớp (lớp cũ ghi rõ) ·
 * "mới" · "ở lại việc" (bỏ tích) · Hạn · "Tuyến ›" (mở nội dung đó, ‹ về việc) · thân = mô tả máy điền. `daBao` = các thẻ vừa báo (việc đã xong — ✓ thay ô tích).
 */
export function KhoiNoiDung({ ds, dangTich, tich, daBao, onTich, onTuyen, trongLo, onDoi }: {
  ds: NoiDung[]; dangTich: readonly number[]; tich: boolean; daBao: string | null; /** Lô (mockup ⑥c): chỉ thẻ, không đề mục. */ trongLo?: boolean;
  onTich: (id: number, co: boolean) => void; onTuyen: (x: NoiDung) => void;
  /** N298 ②: nội dung vừa trả lại / rút → nơi gọi đọc lại. Không truyền = chỉ xem, không nút "Trả lại". */ onDoi?: () => void;
}) {
  const ngayHan = useNgayHan();
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [moTra, setMoTra] = useState<number | null>(null);
  const loiToast = (e: any) => toast.push('error', e?.message ?? t('Không lưu được'));
  const moSua = useMoViecSua(() => onDoi?.());
  const traLai = async (x: NoiDung, lyDo: string) => {
    const r = await guiTraLai(x.nhacNhoId ? { violationId: x.nhacNhoId } : { measureId: x.measureId! }, lyDo);
    setMoTra(null); onDoi?.();
    moSua(r, (chu, hoan) => toast.hoanTac(chu, () => void hoan(), { key: `tra-lai:${x.id}`, ms: HOAN_TAC_MS }));
  };
  const rut = async (x: NoiDung, y: TraLaiMo) => {
    await rutTraLai(y.id); onDoi?.();
    const chu = x.han ? t('Đã rút · hạn Trao đổi với PH {ngay} chạy lại', { ngay: ngayHan(x.han) }) : t('Đã rút');
    if (!y.guiLai) { toast.push('ok', chu); return; }
    toast.hoanTac(chu, () => {
      guiTraLai(y.violationId ? { violationId: y.violationId } : { measureId: y.measureId! }, y.lyDo).then(onDoi, loiToast);
    }, { key: `tra-lai:${x.id}`, ms: HOAN_TAC_MS });
  };
  return (
    <div className={`${trongLo ? '' : 'muc-pn '}flex flex-col gap-2.5`}>
      {!trongLo && <DauMuc chu={t('Nội dung')} so={ds.length} phai={<span className="text-[13px] font-medium text-dim">{daBao ? t('đã báo trong một lần gọi') : tich ? t('tích = báo trong lần gọi này') : null}</span>} />}
      <div className="nd-ds">
        {ds.map((x, i) => {
          const bo = tich && !dangTich.includes(x.id);
          /* N280 ① (chủ SP 19/12): MỘT "Tuyến ›" — góc phải đầu thẻ, sau Hạn. Lô: mọi thẻ cùng đích (panel HV) → chỉ thẻ đầu. */
          const coTuyen = !trongLo || i === 0;
          const cho = x.traLai.length > 0;   // N298 ②: đang chờ GVCN sửa — không tích được
          const tuyen = <button type="button" className="nd-lk" aria-label={t('Tuyến · {ten}', { ten: dich(x.ten) })} onClick={() => onTuyen(x)}>{t('Tuyến ›')}</button>;
          const nutTra = onDoi && x.coTheTraLai && <button type="button" className="nd-lk" aria-expanded={moTra === x.id} aria-label={t('Trả lại · {ten}', { ten: [dich(x.ten), x.chiTiet && dich(x.chiTiet)].filter(Boolean).join(' · ') })}
            onClick={() => setMoTra((m) => (m === x.id ? null : x.id))}>{t('Trả lại')}</button>;
          return (
            <div key={x.id} className={`nd ${bo ? 'bo' : ''} ${daBao ? 'xong' : ''}`}>
              <div className={`nd-dau ${tich && !daBao ? '' : 'khong-tich'}`}>
                {daBao ? <span className="nd-da"><DauTich /></span>
                  : tich && <label className="nd-tich"><input type="checkbox" checked={!bo} disabled={cho} aria-label={t('Báo lần này · {ten}', { ten: x.ten })}
                    onChange={(ev) => onTich(x.id, ev.target.checked)} /></label>}
                <span className="nd-ten">{dich(x.ten)}</span>
                <span className="nd-hang2">
                  {x.chiTiet && <span className="nd-m tabular-nums">{bacDu(dich(x.chiTiet))}</span>}
                  {x.lop && <span className="nd-m lop">{x.lop}{x.lopCu && <span className="cu"> {t('(lớp cũ)')}</span>}</span>}
                  {(coTuyen || nutTra) && <span className="nd-m nd-lk-hep">{nutTra}{nutTra && coTuyen && ' '}{coTuyen && tuyen}</span>}
                </span>
                <span className="nd-phai">
                  {x.moi && !daBao && <span className="nd-moi">{t('mới')}</span>}
                  {bo && !cho && <span className="nd-o-lai">{t('ở lại việc')}</span>}
                  {daBao ? <span className="nd-da">{t('Đã báo {ngay}', { ngay: daBao })}</span>
                    : x.han && cho ? <span className="whitespace-nowrap text-sm font-semibold text-soon">{t('dừng · {ngay}', { ngay: ngayHan(x.han) })}</span>
                    : x.han && <span className="nd-han" title={ngayHan(x.han)}><span className="lb">{t('Hạn')}</span><ChipHan chuThuong loai="viec-van-hanh" han={x.han} gio={x.gio} /></span>}
                  {nutTra}{coTuyen && tuyen}
                </span>
              </div>
              {x.traLai.map((y) => <div key={y.id} className="nd-mt"><DaiChoGvSua y={y} hn={homNay ?? ''} onRut={onDoi ? () => rut(x, y) : null} moTa={y.measureId ? t('Cả lần xử lý') : t('1 vi phạm')} /></div>)}
              {moTra === x.id && <div className="nd-mt"><KhoiTraLai khoa={x.nhacNhoId ? `vp-${x.nhacNhoId}` : `ca-lan-${x.measureId}`} nhan={t('Lý do')} goiY={x.nhacNhoId ? t('Ghi rõ cần GV sửa gì — PH sẽ hỏi') : t('Ghi rõ cần GVCN sửa gì — PH sẽ hỏi')} veAi={null} hn={homNay ?? ''} onHuy={() => setMoTra(null)} onGui={(lyDo) => traLai(x, lyDo)} /></div>}
              {x.moTa && <div className="nd-mt"><ChuNhe chu={x.moTa.split('\n').map(dichDu).join('\n')} /></div>}
              {!!x.tep?.length && <div className="nd-mt"><TepXem tep={x.tep} tenO={dich(x.ten)} /></div>}
              {!!x.viPham?.length && <div className="nd-mt"><DsViPhamBaoPh viPham={x.viPham} mo={[]} coTheTraLai={false} hn={homNay ?? ''} onTraLai={async () => {}} moSan={!daBao} /></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** LPB-2b (mockup v28 L2a / L2b): khối "Chuyển lớp" (máy điền sẵn) — lớp cũ → mới · tuần bắt đầu · hướng · lý do, đọc thẳng từ lệnh (lệnh sửa thì đổi theo). */
function KhoiChuyenLop({ c }: { c: NonNullable<ViecBaoPh['chuyenLop']> }) {
  const ngayHan = useNgayHan();
  const huy = c.loai === 'huy' || c.lenhDaHuy;
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="m-0 text-[14px] font-bold">{huy ? t('Huỷ chuyển lớp') : t('Chuyển lớp')}</h3>
      <BoiCanh dong={[
        [t('Lớp'), c.lopCu || c.lopMoi ? <span className="font-normal"><span className="whitespace-nowrap">{c.lopCu?.code}</span>{c.lopMoi && <> → <b className="whitespace-nowrap font-semibold">{c.lopMoi.code}</b></>}{c.gvcnMoi ? ` · ${t('GVCN')} ${c.gvcnMoi}` : ''}{huy ? ` · ${t('đã huỷ')}` : ''}</span> : null],
        [t('Bắt đầu'), c.tuan ? <span className="font-normal"><b className="whitespace-nowrap font-semibold tabular-nums">{c.maTuan}</b> · {t('thứ Hai {ngay}', { ngay: ngayHan(c.tuan) })}</span> : null],
        [t('Hướng'), c.huong ? <span className="font-normal">{dich(c.huong)}</span> : null],
        [t('Lý do'), c.lyDo ? <span className="whitespace-pre-line font-normal">{c.lyDo}</span> : null],
      ]} />
    </div>
  );
}

/** "0912 345 678" — chỉ để đọc (N126 ⑱: không nút gọi). */
const sdtDoc = (s: string) => s.replace(/\D/g, '').replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');

/**
 * TRAO ĐỔI VỚI PH (PR-C, N293): MỘT khuôn cho mọi nguồn (vi phạm · SOS · Meeting · Test · tình hình · chuyển lớp) — Kết quả, Hoàn thành, Mô tả việc chính, vi phạm + Trả lại,
 * Tuyến… do `ThanViec` vẽ. Riêng của việc này: khối Nội dung (N223, ô tích), lệnh chuyển lớp, dải Chờ GV sửa, Bỏ việc / Trả lại cả lần ở ⋯.
 */
export function PanelBaoPhTvv({ it, onDong, onDaLam, onTiep, chiXem, quayLai, motNoiDung }: {
  it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null;
  /** N223: mở một nội dung từ thẻ ("Tuyến ›") — panel một nguồn, không khối Nội dung. */ motNoiDung?: boolean;
  /** N171 ⑪: mở từ lô ("Tuyến ›", N243) — ‹ về lô, đúng HV đang mở. */ quayLai?: { nhan: string; onClick: () => void; giu?: boolean };
  /** GV-2 (mockup v22 G5): mở từ tab "Đang theo dõi" — dải "Bạn đang theo dõi · chỉ xem · Bỏ theo dõi" (bỏ xong thì đóng panel). */
  chiXem?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const ngayHan = useNgayHan();
  useEffect(() => nhanCho(() => false), []);   // Đợt 42e: mở thẳng ở trang lớp, hồ sơ (không qua `PanelViec`, nơi nhận trước) → không để mục chờ sót lại
  /* N298 ②: nội dung đang mở panel vừa trả lại mà còn nội dung khác báo được → khối đầu (trạng thái, hạn) theo nội dung đó. */
  const [viecId, setViecId] = useState(it.viecId!);
  const { data: v, error, reload } = useApi<ViecBaoPh>(`/y-thuc/bao-ph/${viecId}`, [viecId]);
  const gv = useGiaoViec('bao_ph', viecId);
  const conBao = !motNoiDung && v?.choGvSua ? v.noiDung?.find((x) => !x.traLai.length)?.id : undefined;
  useEffect(() => { if (conBao) setViecId(conBao); }, [conBao]);
  const baoDoi = useContext(BaoDoiViec);
  /* N223 (mockup ①): một lần gọi PH báo nhiều nội dung — không tích thì ở lại việc. N295 ⑨: nội dung "mới" không tích sẵn. */
  const ndsMay = motNoiDung ? [] : v?.noiDung ?? [];
  const nds = v?.trangThai === 'xong' ? [] : ndsMay;   // N238: việc đã xong — máy chủ trả nội dung đã báo cùng lần (khối "đã báo", không ô tích)
  const nhieu = nds.length >= 2;
  const [chonTich, setChonTich] = useState<ReadonlyMap<number, boolean>>(new Map());
  const { gan, giuGan } = useGanTvv(chiXem ? null : v?.ganTvv);
  const headGiu = !!gan?.headGiu;
  const tich = nhieu ? tichNoiDung(nds, headGiu ? new Map(nds.map((x) => [x.id, true])) : chonTich) : [];   // Head chỉ gán: thẻ không ô tích, "Bỏ việc…" là cả việc
  const phanTich = nhieu && tich.length < nds.length ? `${tich.length}/${nds.length}` : null;
  /* Các thẻ vừa báo (máy chủ chỉ trả nội dung đang mở) — giữ để panel việc đã xong vẫn thấy đã báo những gì (mockup ③); Mở lại / Hoàn tác thì bỏ. */
  const [daBaoVua, setDaBaoNd] = useState<{ ds: NoiDung[]; ngay: string } | null>(null);
  const lanBao = v?.lan.filter((l) => l.ketQua === 'da_bao').at(-1);   // lần báo cuối — cùng lần máy chủ đọc nội dung
  const daBaoNd = daBaoVua ?? (v?.trangThai === 'xong' && ndsMay.length >= 2 ? { ds: ndsMay, ngay: ngayHan(lanBao?.ngay ?? hn) } : null);
  const htDaGui = useRef<readonly number[]>([]);
  const [xemNd, setXemNd] = useState<NoiDung | null>(null);
  const [bo, setBo] = useState(false);
  const [dangKp, setDangKp] = useState(false);
  /* TL-2: dải "✓ Đã trả lại / Đã rút" + Hoàn tác 60 giây (T3a, T3c) · hộp "Trả lại cả lần xử lý" (T2b). */
  const [vua, setVua] = useState<{ chu: string; het: number; hoanTac: (() => Promise<void>) | null; rut?: boolean } | null>(null);
  const [hopCaLan, setHopCaLan] = useState(false);
  const toast = useToast(), moSua = useMoViecSua(() => sauTraLai());
  /* N279 ⑥: việc đổi mà CHƯA xong (trả lại / rút / báo một phần nội dung) → danh sách tải lại, không tô "✓" như Hoàn thành. Ngoài Công việc (không có danh sách) → đường cũ. */
  const doiChuaXong = () => { if (baoDoi && gv.g) baoDoi({ loai: 'bao_ph', id: gv.g.id, khan: !!gv.g.khan, han: gv.g.han, taiLai: true }); else onDaLam(); };

  /* N212: bước gộp mở từ khung Chuyển lớp không mang HV (`moBuocChung`, tuyến lô) → HV của chính việc; chưa tải thì không vẽ (không "· " thừa). */
  const em = it.studentName ? { id: it.studentId!, ten: it.studentName } : v ? { id: v.studentId, ten: v.ten } : null;
  const cl = v?.chuyenLop;
  const veGi = tenViecDu(it);   // N493: trao đổi về gì, cùng chữ danh sách
  const gop = (!!it.noiDung && !motNoiDung) || nhieu || !!daBaoNd;
  /* PR-C (N293): tên việc trần — trao đổi về gì ở chip dòng HV · lớp và câu Mô tả; tên người dùng tự đặt (N167) thắng. */
  /* PR-85: việc sau Meeting (`ve` rỗng, có Phối hợp) cùng một tên ở Công việc, panel, Đã hoàn thành. */
  const tieuDe = gv.g?.tenRieng ?? dich(v?.phoiHopId && !v.ve ? NHAN_LOAI_VIEC.phoi_hop_tvv : NHAN_LOAI_VIEC.bao_ph_yt);
  /* TL-2 (N61, PTA chốt): Trả lại chỉ khi máy chủ cho (việc mở hoặc đã xong — N278 ③, phía TVV) + không đang chờ Head duyệt thu hồi + không mở từ tab theo dõi. */
  const dsMo = v?.traLai ?? [];
  const mucMenu = [
    ...(v?.coTheTraLai && !nhieu && !daBaoNd && !v.thuHoiCho && !chiXem && (v.measureId ? !dsMo.some((y) => y.measureId != null) : v.nhacNhoId && !dsMo.length) ? [{ key: 'tra-lai', nhan: v.nhacNhoId ? t('Trả lại') : t('Trả lại cả lần xử lý'), onChon: () => setHopCaLan(true) }] : []),
    ...(v?.coTheGhi && v.trangThai === 'mo' && !bo && !v.deNghiBo && (!nhieu || tich.length) ? [{ key: 'bo', nhan: v.boPhaiDeNghi ? t('Đề nghị bỏ…') : phanTich ? t('Bỏ {n} nội dung…', { n: phanTich }) : t('Bỏ việc…'), onChon: () => setBo(true) }] : []),
  ];
  const dau = {
    /* TUYEN-1 (mockup v27 khung base): hạn chỉ ở khối Phụ trách · Hạn — đầu panel không lặp ngày (còn chip khi khối không tải được). */
    ...dauViec({ em, lop: it.classCode, han: v && v.trangThai === 'mo' && !v.choGvSua && !gv.g ? <ChipHan chuThuong loai="viec-van-hanh" han={v.han} gio={v.gio} /> : null,
      ngCanh: gop ? null : chipNguon(gv.g) ?? ((cl ? [cl.loai === 'huy' ? t('Huỷ chuyển lớp') : t('Chuyển lớp'), cl.lopCu && t('từ {lop}', { lop: cl.lopCu.code })] : [veGi.dau, veGi.nhat]).filter(Boolean).join(' · ') || null) }),
    ghim: mucMenu.length ? <MenuDong giuMenu nhan={t('Thao tác phụ')} muc={mucMenu} lopNut={NUT_DONG} /> : null,   // A3-16: ⋯ cạnh ✕, không rơi dòng · NHẸ HƠN: cùng ô 36 × 36 với ✕
  };
  if (chiXem) dau.loai = `${t('Đang theo dõi')} · ${t('Trao đổi với PH')}`;   // mockup G5
  /* T3a: thẻ "Chờ GV sửa" cạnh tiêu đề (chữ + nền, không chỉ màu). */
  if (v?.choGvSua && v.trangThai === 'mo') (dau as { tieu?: ReactNode }).tieu = <>{bacDu(tieuDe)}<TheChoGv chu={v.nhanTrangThai ?? undefined} /></>;   // N295 ⑭ chữ máy chủ · cùng chữ khung tự vẽ (`bacDu`)
  /* N223: "Tuyến ›" của một thẻ — panel nội dung đó (Tuyến · Nhật ký của nguồn), ‹ về việc. */
  if (xemNd) return (
    <PanelBaoPhTvv motNoiDung it={{ ...it, key: `bao-ph:${xemNd.id}`, viecId: xemNd.id, contextLabel: [xemNd.ten, xemNd.chiTiet].filter(Boolean).join(' · '), due: xemNd.han, noiDung: undefined, con: undefined }}
      onDaLam={onDaLam} onTiep={null} onDong={onDong} quayLai={{ nhan: t('Về việc'), giu: true, onClick: () => { setXemNd(null); reload(); gv.reload(); } }} />
  );
  const loi = error ? { e: error, lai: reload } : !gv.g && gv.error ? { e: gv.error, lai: gv.reload } : null;
  if (loi || !v || !gv.g) return (
    <KhungPanel hd="bao-ph" tieuDe={tieuDe} dau={dau} onDong={onDong} quayLai={quayLai}>
      {loi ? <ErrorState message={loi.e.message} hint={loi.e.hint} status={loi.e.status} onRetry={loi.lai} /> : <div className="pt-3"><Skeleton rows={6} /></div>}
    </KhungPanel>
  );
  const g = headGiu ? { ...gv.g, hoanThanh: null } : gv.g;   // Đợt 36c: Head chỉ gán TVV — không Kết quả, không Hoàn thành

  const khoiPhuc = async () => {
    setDangKp(true);
    try { await khoiPhucBaoPh(v.id); toast.push('ok', t('Đã khôi phục')); reload(); gv.reload(); onDaLam(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDangKp(false); }
  };
  const daiDoi = () => { for (const k of KHOA_BAO_PH) invalidate(k); reload(); if (phanTich) doiChuaXong(); else onDaLam(); };
  /* TL-2: sau trả lại / rút / Hoàn tác — panel + khối giao việc (hạn tạm dừng / chạy lại) + danh sách đọc lại. */
  const sauTraLai = () => { reload(); gv.reload(); doiChuaXong(); };
  const traLaiCaLan = async (lyDo: string) => {
    const r = await guiTraLai(v.nhacNhoId ? { violationId: v.nhacNhoId } : { measureId: v.measureId! }, lyDo);
    sauTraLai();
    moSua(r, (chu, hoan) => setVua({ chu, het: Date.now() + HOAN_TAC_MS, hoanTac: async () => { if (await hoan()) setVua(null); } }));
  };
  /* T3c: Rút một bấm + Hoàn tác (60 giây). Máy chủ không có "bỏ rút" → Hoàn tác = trả lại lần nữa cùng lý do.
     ponytail: đó là yêu cầu MỚI (hạn sửa tính từ hôm nay, lịch sử ghi rút rồi trả lại) — thêm đường bỏ rút ở máy chủ nếu chủ SP muốn giữ hạn cũ. */
  const rut = async (y: TraLaiMo) => {
    await rutTraLai(y.id);
    sauTraLai();
    setVua({ chu: t('Đã rút · hạn Trao đổi với PH {ngay} chạy lại', { ngay: ngayHan(v.han) }), rut: true, het: Date.now() + HOAN_TAC_MS, hoanTac: !v.coTheTraLai ? null : async () => {
      await guiTraLai(y.violationId ? { violationId: y.violationId } : { measureId: y.measureId! }, y.lyDo); setVua(null); sauTraLai();
    } });
  };
  /**
   * N223: gửi đúng các nội dung đã tích. Hoàn tác trên toast (`nhanh`) = đúng lần vừa bấm, giữ ngày báo cũ (N294 ②); Mở lại = mọi nội dung báo cùng lần.
   * Bỏ tích nội dung đầu → gọi nội dung tích đầu, Kết quả lấy từ việc này.
   */
  const hoanThanh: ThaoTacKhoi['hoanThanh'] = async (g0, xong, nhanh) => {
    const ds = nhanh ? htDaGui.current : xong ? tich : daBaoNd?.ds.map((x) => x.id) ?? [];
    const c = chiaTich(g0.id, ds);
    const r = c.id === g0.id ? await hoanThanhGv(g0, xong, { ...(c.khac.length && { cung: c.khac }), ...(nhanh && { nhanh, ...(xong && lanBao && { ngay: lanBao.ngay }) }) })
      : (await api.post(`/giao-viec/bao_ph/${c.id}/hoan-thanh`, { xong, ...(c.khac.length && { cung: c.khac }), ketQuaTu: c.ketQuaTu, ...(nhanh && { nhanh }) }), g0);
    htDaGui.current = ds;
    if (!r.daCo) setDaBaoNd(xong && c.id === g0.id && tich.length > 1 && tich.includes(v.id) ? { ds: nds.filter((x) => tich.includes(x.id)), ngay: ngayHan(hn) } : null);
    if (ds.length) { for (const k of KHOA_BAO_PH) invalidate(k); reload(); }
    return r;
  };
  const nhieuThe = nhieu || (!!daBaoNd && v.trangThai === 'xong');
  const ph = v.lienHe;
  /* N323: nguồn SOS (`nhanXetSosLuot` — không câu đầu, không lượt) → mục Nhận xét GV trên Case; kết quả Progress / Final giữ bảng điểm dưới Mô tả. */
  const nxSos = !nhieuThe && v.bangDiem && !v.bangDiem.luot ? v.bangDiem : null;
  const sauMoTa = nhieuThe ? null : <>
    {v.bangDiem && !nxSos && <MoTaEmBaoPh tran moTa={v.bangDiem} ten={v.ten} />}
    {/* Chủ SP 03/12: việc con SOS không dòng Phụ huynh / SĐT (hồ sơ HV vẫn có). N126 ⑱: số là chữ, không nút gọi. */}
    {HIEN_PH && g.viecChinh?.loai !== 'sos' && (ph.ten || ph.sdt) && (
      <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-dim">{t('Phụ huynh')}
        {ph.ten && <b className="font-semibold text-[color:var(--text)]">{ph.ten}{ph.quanHe ? ` (${ph.quanHe})` : ''}</b>}
        {ph.sdt && <span className="tabular-nums text-[color:var(--text)]">{sdtDoc(ph.sdt)}</span>}
      </p>
    )}
  </>;
  const rieng = [
    nhieuThe && <KhoiNoiDung key="nd" ds={nhieu ? nds : daBaoNd!.ds} dangTich={tich} tich={nhieu && !!g.hoanThanh?.coThe && !g.hoanThanh.xong} daBao={nhieu ? null : daBaoNd!.ngay}
      onTich={(id, co) => setChonTich((s0) => new Map(s0).set(id, co))} onTuyen={setXemNd} onDoi={chiXem ? undefined : () => { setDaBaoNd(null); sauTraLai(); }} />,
    gan && <div key="tvv" className="muc-pn">
      <DauMuc chu={!v.ganTvv ? t('TVV') : gan.lyDo === 'chua_co' ? t('HV chưa có TVV') : t('TVV của HV đã nghỉ')} />
      <OGanTvv studentId={v.studentId} ds={gan.ds} onDoi={(co) => { giuGan(); if (!co && baoDoi) baoDoi({ loai: 'bao_ph', id: g.id, khan: !!g.khan, han: g.han, gio: g.gio ?? null, moLai: true }); else onDaLam(); }} />
    </div>,
    cl && !nhieuThe && <KhoiChuyenLop key="cl" c={cl} />,
    v.deNghiBo && v.phoiHopId && <TheChoBoBaoPh key="dn" phoiHopId={v.phoiHopId} dn={v.deNghiBo} />,
  ].filter(Boolean);
  const hopBo = () => {
    if (v.boPhaiDeNghi && v.phoiHopId) return <BoViec id={v.id} deNghi={v.phoiHopId} onDong={() => setBo(false)} onDaBo={() => { setBo(false); lamMoiDeNghi(); }} />;
    const c = chiaTich(v.id, tich);   // N223 [XM-4]: chỉ nội dung đang tích (tích hết = cả việc)
    return <BoViec id={c.id} ids={c.khac} tieuDe={phanTich ? t('Bỏ {n} nội dung', { n: phanTich }) : undefined} onDong={() => setBo(false)} onDaBo={() => {
      setBo(false); reload(); gv.reload(); onDaLam();
      toast.hoanTac(phanTich ? t('Đã bỏ {n} nội dung', { n: phanTich }) : t('Đã bỏ việc này'), () => {
        khoiPhucBaoPh(c.id, c.khac).then(() => { reload(); gv.reload(); onDaLam(); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
      }, { key: `bao-ph-bo:${c.id}` });
    }} />;
  };
  const xem = v.trangThai === 'bo' || v.nhanXuLy ? v.nhanXuLy ?? t('Đã bỏ') : headGiu || (g.hoanThanh?.coThe && !chiXem) ? null : chiXemAi(g);
  return (
    <KhungPanel hd="bao-ph" tieuDe={tieuDe} dau={dau} onDong={onDong} quayLai={quayLai}
      chan={chanViec({ onDong, onTiep, xem, luong: v.khoiPhucDuoc ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={dangKp} onClick={() => void khoiPhuc()}>{t('Khôi phục')}</button> : undefined })}>
      <div className="relative flex flex-col gap-4 pt-4">
        {chiXem && <DaiChiXem g={g} onBo={onDong} />}
        {vua && <DaiDaLam chu={vua.rut && v.trangThai === 'xong' ? t('Đã rút · việc về đã xong') : vua.chu} het={vua.het} onHet={() => setVua(null)} onHoanTac={vua.hoanTac} />}
        {!nhieuThe && dsMo.map((y) => <DaiChoGvSua key={y.id} y={y} hn={hn} onRut={y.coTheRut && !chiXem ? () => rut(y) : null}
          moTa={y.measureId ? t('Cả lần xử lý') : t('1 vi phạm')} />)}
        {hopCaLan && (v.measureId || v.nhacNhoId) && (
          <HopNho nhan={v.nhacNhoId ? t('Trả lại') : t('Trả lại cả lần xử lý')} tren="top-4" onDong={() => setHopCaLan(false)}>
            <div className="grid">
              <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <b className="text-[14px] font-bold">{v.nhacNhoId ? t('Trả lại') : t('Trả lại cả lần xử lý')}</b>
                  <span className="text-[13px] text-dim">{[bacDu(v.nhan), v.ten, v.nhanTraLai && t('về {ten}', { ten: v.nhanTraLai })].filter(Boolean).join(' · ')}</span>
                </div>
                <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={() => setHopCaLan(false)}>✕</button>
              </div>
              <div className="px-4 py-3">
                <KhoiTraLai khoa={v.nhacNhoId ? `vp-${v.nhacNhoId}` : `ca-lan-${v.measureId}`} nhan={t('Lý do')} goiY={v.nhacNhoId ? t('Ghi rõ cần GV sửa gì — PH sẽ hỏi') : t('Ghi rõ cần GVCN sửa gì — PH sẽ hỏi')} veAi={null} hn={hn} onHuy={() => setHopCaLan(false)}
                  onGui={async (lyDo) => { await traLaiCaLan(lyDo); setHopCaLan(false); }} />
              </div>
            </div>
          </HopNho>
        )}
        {v.thuHoiCho && (
          <div role="status" className="flex flex-col gap-1 rounded-lg border border-soon-line bg-soon-bg px-3.5 py-2.5 text-sm">
            <span><b className="text-slate-100">{t('GVCN đang xin thu hồi {nhan}', { nhan: v.nhan })}</b> · {t('sắp áp theo GVCN.')}</span>
            <span className="text-slate-300">{t('Đã giữ ở lịch sử · không cần làm gì.')}</span>
          </div>
        )}
        {bo && hopBo()}
        {/* N223 (mockup ①) · N280 ①: nhiều nội dung → mô tả, vi phạm, Tuyến của từng nội dung ở thẻ của nó. */}
        <ThanViec gv={{ ...gv, g: nhieuThe ? { ...g, moTaTuDong: null, viecChinh: null, viPham: null } : g }} tuyen={v.tuyen} khongTuyen={nhieuThe} tenHv={em?.ten} onDaDoi={daiDoi} onDoi={reload}
          sauMoTa={sauMoTa} nhanXet={nxSos && <MucNhanXetGv moTa={nxSos} />} rieng={rieng.length > 0 && rieng} thaoTac={{ ...thaoTacChung, hoanThanh }}
          chuHt={tich.length > 1 ? t('{n} nội dung', { n: tich.length }) : undefined} phanHt={tich.length ? phanTich : null} thieuHt={nhieu && !tich.length ? (nds.every((x) => x.traLai.length) ? t('Chờ GV sửa') : t('Tích nội dung đã báo')) : null}
          nhatKy={v.lan.map((l) => ({ luc: l.luc, tieu: l.nhan, nguoi: l.nguoi, phu: [l.ngay !== ngayTheoGioVN(l.luc) ? t('ngày {ngay}', { ngay: ngayHan(l.ngay) }) : null, l.ghiChu] }))} />
      </div>
    </KhungPanel>
  );
}

/** N191: dòng "Đang đổi từ … · Giữ lựa chọn cũ" (Bước tiếp — panel Thi thật + panel Bước tiếp): một dòng nếu vừa; hẹp thì nút xuống dòng, thẳng mép trái. */
export function DongDangDoi({ tu, onGiu }: { tu: string; onGiu: () => void }) {
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-3 text-[13px] text-slate-300">
      <span>{t('Đang đổi từ: {chon}', { chon: tu })}</span>
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={onGiu}>{t('Giữ lựa chọn cũ')}</button>
    </p>
  );
}

/**
 * NHÓM NÚT RADIO (mockup V5 `.lua-chon`, bảng mẫu mục 7): radio thật (↑ ↓ đổi), mục chọn viền + nền nhấn; `disabled` = bước chưa mở.
 * Dùng chung panel Trao đổi với PH (Kết quả) và Sau thi (Bước tiếp, Lớp).
 */
/* Ô radio ẩn phủ cả nút đoạn — inline vì luật chung `input[type='radio']` (index.css: position relative, 16 px) thắng lớp Tailwind, đẩy chữ lệch phải (N191). */
const O_AN = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const;
export function LuaChonRadio<K extends string>({ ten, nhan, muc, value, onChange, disabled, khungRo, deu, doan, tat }: {
  ten: string; nhan: string; muc: readonly (readonly [K, string])[]; value: K | null; onChange: (k: K) => void; disabled?: boolean;
  /** Chủ SP 18/11 (Bước tiếp #1839) "khung rõ": ô nền surface-2 + viền mạnh, ô đang chọn nền nhấn nhạt. Mặc định giữ kiểu cũ. */
  khungRo?: boolean;
  /** TL-2 (mockup v22 T4a `.cach.ba` / T8a): các ô đều bề ngang một hàng; < 640 px xếp dọc, mỗi ô ≥ 44 px. */
  deu?: boolean;
  /** NHẸ HƠN PR-2b (v23 P1 `.doan`): nút đoạn liền (lớp `.doan` sẵn có) — vẫn là radio thật (mũi tên, Tab, trình đọc màn hình), ô radio ẩn. */
  doan?: boolean;
  /** N331 (`doan` + `deu`): ô không chọn được kèm lý do (vd Chạy thêm khi "Đã đủ 3 PA"). */
  tat?: Partial<Record<K, string>>;
}) {
  /* N191 (chủ SP 10/12 "3 ô cân chỉnh lại"): `doan` + `deu` = đoạn hết bề ngang, ô đều nhau, cao bằng ô nhập (40; 44 ở < 640), vạch ngăn 1 px;
     ô chọn = nền nhấn phủ kín + viền trong 1 px bo theo khung + chữ đậm (như BoLocDoan thường "Cách xử lý") — không gạch đáy. */
  if (doan && deu) return (
    <div className={`grid h-10 w-full grid-flow-col overflow-hidden rounded-lg border [grid-auto-columns:minmax(0,1fr)] max-sm:h-11 ${disabled ? 'cursor-not-allowed opacity-[.45]' : ''}`} role="radiogroup" aria-label={nhan} style={{ borderColor: 'var(--o-nhap-vien)' }}>
      {muc.map(([k, chu], i) => (
        <label key={k} title={tat?.[k]} className={`relative flex min-w-0 items-center justify-center whitespace-nowrap px-2 text-sm max-sm:px-1 max-sm:text-[13px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[color:var(--accent)] ${i ? 'border-l' : ''} ${i === 0 ? 'rounded-l-[7px]' : ''} ${i === muc.length - 1 ? 'rounded-r-[7px]' : ''} ${disabled || tat?.[k] ? 'cursor-not-allowed' : 'cursor-pointer'} ${value === k ? 'bg-[color:color-mix(in_srgb,var(--accent)_22%,transparent)] font-bold text-[color:var(--text)] shadow-[inset_0_0_0_1px_var(--accent)]' : `font-medium ${tat?.[k] ? 'text-faint' : 'text-dim'} ${disabled || tat?.[k] ? '' : 'hover:text-[color:var(--text)]'}`}`}
          style={{ borderColor: 'var(--line-strong)' }}>
          <input type="radio" name={ten} checked={value === k} disabled={disabled || !!tat?.[k]} onChange={() => onChange(k)} className="pointer-events-none m-0 appearance-none opacity-0" style={O_AN} />{chu}
        </label>
      ))}
    </div>
  );
  if (doan) return (
    <div className={`doan max-w-full ${disabled ? 'cursor-not-allowed opacity-[.45]' : ''}`} role="radiogroup" aria-label={nhan}>
      {muc.map(([k, chu]) => (
        <label key={k} className={`relative inline-flex items-center justify-center whitespace-nowrap px-3 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[color:var(--accent)] max-sm:flex-1 [&+label]:border-l ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${value === k ? 'font-bold text-[color:var(--text)]' : 'font-medium text-dim'}`}
          style={{ borderColor: 'var(--line-strong)', ...(value === k ? { background: 'var(--accent-soft)', boxShadow: 'inset 0 -2px 0 var(--accent)' } : null) }}>
          <input type="radio" name={ten} checked={value === k} disabled={disabled} onChange={() => onChange(k)} className="pointer-events-none m-0 appearance-none opacity-0" style={O_AN} />{chu}
        </label>
      ))}
    </div>
  );
  return (
    <div className={deu ? 'grid gap-2 sm:auto-cols-fr sm:grid-flow-col' : 'flex flex-wrap gap-2'} role="radiogroup" aria-label={nhan}>
      {muc.map(([k, chu]) => (
        <label key={k} className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm max-sm:min-h-[44px] ${disabled ? 'cursor-not-allowed opacity-[.45]' : 'cursor-pointer'} ${value === k ? 'font-semibold text-[color:var(--accent)] shadow-[inset_0_0_0_1px_var(--accent)]' : ''}`}
          style={value === k ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : khungRo ? { borderColor: 'var(--line-strong)', background: 'var(--surface-2)' } : { borderColor: 'var(--o-nhap-vien)' }}>
          <input type="radio" name={ten} checked={value === k} disabled={disabled} onChange={() => onChange(k)} className="accent-[color:var(--accent)]" />{chu}
        </label>
      ))}
    </div>
  );
}
