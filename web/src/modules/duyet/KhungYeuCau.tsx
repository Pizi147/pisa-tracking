import { Fragment, type ReactNode } from 'react';
import { DongDiem } from '../../ui/SoLieu.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { MAU_NOI_DUNG_PA, tachMau, tuLamTheoNguoiGui, type TheYeuCauDto } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';

/* Dòng "Nhãn: giá trị" trong Hiện tại / Đề nghị: máy chủ ghép (Người dạy, Kết quả…) hoặc mẫu nội dung PA. */
const NHAN_DIEM = 'Đánh giá sau Case';
const NHAN_O = [...MAU_NOI_DUNG_PA, 'Người dạy', 'Kết quả', 'Tháng xử lý', 'Ngày xử lý', NHAN_DIEM];
/* Chữ người gõ xen chữ hệ thống ("Không tiến bộ · Vẫn nghe sót"): dịch từng đoạn, đoạn người gõ giữ nguyên. */
const chuO = (s: string) => s.split(' · ').map(dichDu).join(' · ');

/** "MT1 5.5 → 6.0 · 26/40 câu": band trên, cách ra band ở dòng dưới. */
const DiemSau = ({ chu }: { chu: string }) => { const [band, ...goc] = chu.split(' · '); return <span>{band}{goc.length > 0 && <span className="block text-[13px] text-slate-300">{goc.join(' · ')}</span>}</span>; };

/** Một ô Hiện tại / Đề nghị: dòng đầu đậm, dòng "Nhãn: giá trị" thành cặp thẳng cột. */
function Ben({ ds }: { ds: readonly string[] }) {
  const rong = ds.some((x) => x.startsWith(`${NHAN_DIEM}: `));   // nhãn dài: cả ô nới cột nhãn để các dòng còn thẳng
  return <>{ds.map((x, i) => (i === 0 ? <b key={i}>{chuO(x)}</b>
    : tachMau(x, NHAN_O).map(([nhan, gt], j) => (nhan
      ? <span key={`${i}-${j}`} className={rong ? 'dyk-cap rong' : 'dyk-cap'}><i>{dich(nhan)}</i>{nhan === NHAN_DIEM ? <DiemSau chu={chuO(gt)} /> : <span><ChuNhe chu={gt} /></span>}</span>
      : <span key={`${i}-${j}`}><ChuNhe chu={chuO(gt)} /></span>))))}</>;
}

/** Thẻ đã xử lý: ô cuối của khung = ai trả lời, trả lời gì (thẻ web tự làm: "Web", vì sao). Không có lời thì không vẽ. */
export function loiKetQua(yc: TheYeuCauDto): [string, string] | null {
  if (yc.trangThai === 'cho') return null;
  const ai = yc.nguoiDuyet ?? t('Head'), dong = yc.lyDoDong ? dich(yc.lyDoDong) : '';
  if (tuLamTheoNguoiGui(yc)) return dong || yc.traLoi ? ['Web', dong || dich(yc.traLoi!)] : null;
  if (yc.trangThai === 'tu_dong') return dong ? [t('Tự đóng'), dong] : null;
  /* PR-BV: thẻ đã quyết mà sau đó "-" bị xoá: giữ lời, thêm "vắng đã gỡ" (`lyDoDong`). */
  const loi = [yc.trangThai === 'tu_choi' ? yc.lyDoTuChoi : yc.traLoi, dong].filter(Boolean).join(' · ');
  return loi ? [ai, loi] : null;
}

/**
 * 42c (N495 ⑪, khung v75 màn 5): MỘT khung kẻ liền cho mọi loại thẻ, nhãn nhạt trên giá trị đậm:
 * Hiện tại | Đề nghị · Lý do · Căn cứ · Duyệt thì | Từ chối thì · Không trả lời. Ô rỗng không vẽ; ô cạnh rỗng thì ô kia hết bề ngang.
 */
export function KhungYeuCau({ yc, dn, them, canCu, cuoi, chiDoc, phan }: {
  yc: TheYeuCauDto;
  /** Điều khiển thay ô Đề nghị (chọn tuần của thẻ Dời Test cũ). */
  dn?: ReactNode;
  /** Dưới Đề nghị: ô tích "Nhờ TVV báo lại PH". */
  them?: ReactNode;
  /** Cặp `dt` · `dd` thêm vào Căn cứ (vi phạm, bằng chứng của thẻ Ý thức). */
  canCu?: ReactNode;
  /** Ô cuối thay "Không trả lời". */
  cuoi?: [nhan: string, chu: string] | null;
  /** Đợt 62b: thẻ nhiều phần — danh sách phần (tên, lý do, nút) thay ô Lý do. */
  phan?: ReactNode;
  /** Người gửi xem lại, thẻ đã xử lý: bỏ Căn cứ, Duyệt thì, Từ chối thì. */
  chiDoc?: boolean;
}) {
  const r = yc.truong;
  const o = (nhan: string, gt: ReactNode, hai = true) => (gt ? <div className={hai ? 'hai' : undefined}><dt>{nhan}</dt><dd>{gt}</dd></div> : null);
  const doi = (a: [string, ReactNode], b: [string, ReactNode]) => <>{o(...a, !b[1])}{o(...b, !a[1])}</>;
  const oCuoi = cuoi ?? (r.khongTraLoi ? [t('Không trả lời'), dich(r.khongTraLoi)] as const : null);
  const coCanCu = !chiDoc && (!!yc.diemHv || r.canCu.length > 0 || !!canCu);
  return (
    <dl className="dyk">
      {doi([r.nhanHt ? dich(r.nhanHt) : t('Hiện tại'), r.ht.length > 0 && <Ben ds={r.ht} />],
        [r.nhanDn ? dich(r.nhanDn) : t('Đề nghị'), dn || them || r.dn.length ? <>{dn ?? <Ben ds={r.dn} />}{them}</> : null])}
      {phan ? o(t('Từng phần'), phan) : o(t('Lý do'), Array.isArray(r.lyDo)
        ? <span className="dyk-cc">{r.lyDo.map(([a, b], i) => <Fragment key={i}><i>{dichDu(a)}</i><span>{dichDu(b)}</span></Fragment>)}</span>
        : r.lyDo && <ChuNhe chu={chuO(r.lyDo)} />)}
      {coCanCu && o(t('Căn cứ'), (
        <dl className="dyk-cc">
          {yc.diemHv && <><dt>{t('Điểm')}</dt><dd><DongDiem d={yc.diemHv} /></dd></>}
          {r.canCu.map(([a, b]) => <Fragment key={a}><dt>{dich(a)}</dt><dd><ChuNhe chu={chuO(b)} /></dd></Fragment>)}
          {canCu}
        </dl>
      ))}
      {!chiDoc && doi([t('Duyệt thì'), r.duyetThi && dich(r.duyetThi)], [t('Từ chối thì'), r.tuChoiThi && dich(r.tuChoiThi)])}
      {oCuoi && o(oCuoi[0], <ChuNhe chu={oCuoi[1]} />)}
    </dl>
  );
}
