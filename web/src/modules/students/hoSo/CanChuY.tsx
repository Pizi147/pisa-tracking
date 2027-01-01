import { NutXemThem } from '../../../ui/PhanTrang.tsx';
import { useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { useState, type ReactNode } from 'react';
import { LOAI_HAN_CUA_VIEC, bacDu, chuDuTen, mucHan, ngayNgan, soHanGio, tenViecDu, tuanLich, type DaiHocVien } from '@shared/domain/index.ts';
import { dich, dichChu, t } from '@shared/i18n/index.ts';
import { BadgeMo, BadgeTabSo, ChipHan } from '../../../ui/Nhan.tsx';
import { dongDiem, kyNangO } from '../../congViec/DanhSachViec.tsx';
import { TenGon } from '../../congViec/TenGon.tsx';
import { soCuaKhoa } from '../../congViec/lamTaiCho.ts';
import { chuViec, nhomPanel, viecCoTen, type EmHoSo, type Viec } from '../DauHoSo.tsx';
import { NutKhongThi } from '../NutKhongThi.tsx';

const HIEN = 5;
const THU_TU_TANG: Viec['tang'][] = ['ban', 'gv', 'tvv', 'head', 'xep-lich', 'gdcn'];
type Dong = { khoa: string; tang: Viec['tang']; ten: string; dau?: string | null; kn?: readonly string[]; title?: string; phu: ReactNode[]; han?: string | null; gio?: string | null; loaiHan?: Parameters<typeof ChipHan>[0]['loai'];
  bam?: () => void; mo?: boolean; them?: ReactNode };

/** Thẻ chuyển lớp đứng đầu khối (đợt 41c, khung v75 `khoiCl`): lớp cũ → lớp mới, tuần, từng kỹ năng đã có câu bàn giao hay còn chờ. Bấm mở phiếu đúng việc của người xem; không có quyền gì ở phiếu thì chỉ đọc. */
function TheChuyenLop({ dai, homNay, onBanGiao }: { dai: DaiHocVien; homNay: string | null; onBanGiao: (viec: DaiHocVien['nut'][number]) => void }) {
  const bg = dai.banGiao!, xong = bg.daXacNhan && bg.mon.every((m) => m.xong);
  const viec = (['ban-giao', 'ban-giao-mon', 'doc-ban-giao'] as const).find((k) => dai.nut.includes(k));
  const o = (ten: string, co: boolean) => <span key={ten} className={`tcl-o ${co ? 'xong' : ''}`}><b>{ten}</b>{co ? <span role="img" aria-label={t('đã có')}>✓</span> : t('chờ')}</span>;
  const than = <>
    <span className="tcl-dau"><b>{xong ? t('✓ Đã bàn giao') : t('Bàn giao chuyển lớp')}</b>{!xong && <ChipHan loai="viec-van-hanh" han={bg.hanGvcn} />}</span>
    <span className="tcl-lop"><span>{dai.lopNguon.code} <i aria-hidden>→</i><span className="sr-only">{t('sang')}</span> {dai.lopDich?.code ?? (dai.huong === 'bao_luu' ? t('Tạm dừng học (bảo lưu)') : t('Rời lớp'))}</span><small>{tuanLich(dai.tuan, homNay ?? '')}</small></span>
    <span className="tcl-mon">{bg.mon.map((m) => o(m.ngan, m.xong))}{o(t('GVCN'), bg.daXacNhan)}</span>
  </>;
  const chung = { className: `tcl ${xong ? 'xong' : ''}`, title: bg.daXacNhan ? t('bàn giao của {ai}, xác nhận {ngay}', { ai: bg.nguoiXacNhan ?? t('GVCN'), ngay: ngayNgan(bg.ngayXacNhan) }) : undefined };
  return viec ? <button type="button" {...chung} onClick={() => onBanGiao(viec)}>{than}</button> : <div {...chung}>{than}</div>;
}

/**
 * KHỐI "CÔNG VIỆC" ĐẦU HỒ SƠ HV (đợt 41c, N226 ④, N495 ④; khung v75 `b-1-ho-so.js`; trước là "Cần chú ý", N354): thẻ chuyển lớp → việc của HV người xem được thấy (máy chủ đã lọc).
 * GVCN: chia tầng Của bạn · GV bộ môn · TVV · Head · Xếp lịch · GĐCN; vai khác một loạt, hạn gần trước. Bấm dòng mở cùng panel việc với Công việc. Không có gì → `thay`.
 */
export function CanChuY({ viec, em, gvcn, dai, buocTiep, homNay, dangMo, onLam, onBanGiao, onBuocTiep, thay }: {
  viec: { cuaBan: Viec[]; nguoiKhac: Viec[] } | null | undefined; em: EmHoSo; /** Người xem là GVCN lớp đang học của HV. */ gvcn: boolean; dai: DaiHocVien | null;
  buocTiep: { chon: string | null; coTheChon: boolean; /** Kết quả thi sửa sau khi đã chọn. */ kqDaDoi?: boolean; nguoiChon?: string | null; han?: string | null; gio?: string | null } | null | undefined;
  homNay: string | null; dangMo?: string | null; onBuocTiep?: () => void; onBanGiao: (viec: DaiHocVien['nut'][number]) => void; onLam: (x: Viec, ds: Viec[]) => void;
  /** Đứng chỗ này khi không có gì (Nhận xét cuối của khoá đã xong). */ thay?: ReactNode;
}) {
  const [het, setHet] = useState(false);
  const { gioNay } = useNgayNghiepVu();
  const the = dai?.banGiao ? dai : null;
  const tat = [...(viec?.cuaBan ?? []), ...(viec?.nguoiKhac ?? [])];
  const laBg = (x: Viec) => x.loai === 'ban-giao' || x.loai === 'ban-giao-mon';
  const hien = (the ? tat.filter((x) => !laBg(x)) : tat).sort((a, b) => (gvcn ? THU_TU_TANG.indexOf(a.tang) - THU_TU_TANG.indexOf(b.tang) : 0) || soHanGio(a.han, a.gio, b.han, b.gio));
  const TEN_TANG: Record<Viec['tang'], string> = { ban: t('Của bạn'), gv: t('GV bộ môn'), tvv: t('TVV'), head: 'Head', 'xep-lich': t('Xếp lịch'), gdcn: t('GĐCN') };

  const dongViec = (x: Viec): Dong => {
    const w = viecCoTen(x, em), v = w && tenViecDu(w), cu = soCuaKhoa(x.key), vaiHien = x.vaiTang ? dich(x.vaiTang) : TEN_TANG[x.tang];
    return { khoa: x.key, tang: x.tang, ten: v ? v.viec : bacDu(chuViec(x)), dau: v?.dau, kn: w ? kyNangO(w, dongDiem(w)) : [], han: x.han, gio: x.gio, loaiHan: LOAI_HAN_CUA_VIEC[nhomPanel(x) ?? ''] ?? 'viec-van-hanh', mo: dangMo === x.key,
      title: [v ? chuDuTen(v) : chuViec(x), ...(x.the ?? []).map((y) => dichChu(y))].map(bacDu).join(' · '),
      phu: [gvcn && vaiHien, !x.cuaBan && x.nguoi.ten !== vaiHien && (x.nguoi.id ? <TenGon ten={x.nguoi.ten} /> : t('Chưa có người phụ trách'))],
      bam: x.mo ? () => onLam(x, gvcn ? hien.filter((y) => y.cuaBan === x.cuaBan) : hien) : x.loai === 'buoc-tiep' && buocTiep?.coTheChon ? onBuocTiep : undefined,
      them: x.loai === 'thi-that' && x.cuaBan && x.mo && cu ? <NutKhongThi cycleId={cu} className="btn btn-sm whitespace-nowrap" /> : null };
  };
  const dongBt = (khoa: string, o: Partial<Dong>): Dong => ({ khoa, tang: 'ban', ten: t('Bước tiếp'), phu: [], bam: onBuocTiep, ...o });
  /* Người xem chọn được bước tiếp mà máy chủ không sinh dòng việc cho họ → vẫn có dòng để bấm; việc này đã có dòng (của ai cũng vậy) thì không thêm dòng "Chờ … chọn". */
  const coDongBt = tat.some((x) => x.loai === 'buoc-tiep'), chua = !!buocTiep && !buocTiep.chon;
  const ds: Dong[] = [
    ...(onBuocTiep && buocTiep?.chon && buocTiep.kqDaDoi && buocTiep.coTheChon ? [dongBt('xem-lai-buoc-tiep', { phu: [t('Kết quả đã đổi')] })] : []),
    ...(onBuocTiep && chua && buocTiep!.coTheChon && !coDongBt
      ? [dongBt('chon-buoc-tiep', { ten: t('Chọn bước tiếp'), phu: [t('Đã thi')], han: buocTiep!.han, gio: buocTiep!.gio })] : []),
    ...hien.map(dongViec),
    ...(chua && !buocTiep!.coTheChon && buocTiep!.nguoiChon && !coDongBt ? [dongBt('cho-buoc-tiep', { tang: 'tvv', phu: [t('Chờ {ten} chọn', { ten: buocTiep!.nguoiChon })], bam: undefined })] : []),
  ];
  if (!ds.length && !the) return <>{thay}</>;
  const so = ds.length + (the && (hien.length < tat.length || !the.banGiao!.daXacNhan) ? 1 : 0), cat = het ? ds : ds.slice(0, HIEN), con = ds.length - HIEN;
  const qua = (han?: string | null, gio?: string | null) => !!han && !!homNay && mucHan(han, homNay, gio, gioNay) === 'qua';
  const quaHan = ds.filter((d) => qua(d.han, d.gio)).length + (the && !the.banGiao!.daXacNhan && qua(the.banGiao!.hanGvcn) ? 1 : 0);
  const nhom = gvcn ? THU_TU_TANG.map((k) => cat.filter((d) => d.tang === k)).filter((x) => x.length) : cat.length ? [cat] : [];
  return (
    <section className="hs-chu-y" aria-label={t('Công việc')}>
      <h2>{t('Công việc')}{so > 0 && <BadgeMo so={so} />}<BadgeTabSo b={{ so: quaHan, n: so, quaHan, ganHan: 0 }} /></h2>
      {the && <TheChuyenLop dai={the} homNay={homNay} onBanGiao={onBanGiao} />}
      {nhom.map((g) => <ul key={g[0].tang}>{g.map((d) => {
        const phu = d.phu.filter(Boolean), chu = <>
          <span className="hs-v-ten">{d.ten}{d.dau && <b> {bacDu(d.dau)}</b>}{d.kn?.map((k) => <span key={k} className="cv-kn">{k}</span>)}</span>
          <ChipHan loai={d.loaiHan ?? 'viec-van-hanh'} han={d.han ?? null} gio={d.gio} />
          {phu.length > 0 && <span className="hs-v-phu">{phu.map((x, i) => <span key={i}>{i > 0 && ' · '}{x}</span>)}</span>}
        </>;
        return <li key={d.khoa} data-hd="hs-viec" data-khoa={d.khoa}>
          {d.bam ? <button type="button" className="hs-v" title={d.title} aria-expanded={!!d.mo} onClick={d.bam}>{chu}</button> : <div className="hs-v" title={d.title}>{chu}</div>}{d.them}</li>;
      })}</ul>)}
      {con > 0 && <NutXemThem n={con} mo={het} onBam={() => setHet(!het)} donVi={t('việc')} />}
    </section>
  );
}
