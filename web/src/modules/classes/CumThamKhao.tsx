import { useLayoutEffect, useRef, useState } from 'react';
import { tuanLich } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { boNho, conChen, lenhChen, lenhGo, type DaChen, type LenhO } from './chenCau.ts';

/** Chữ cụm Tham khảo của cả lớp × đợt (`GET /classes/:id/bao-cao-ph/tham-khao`, máy chủ `thamKhaoBaoCaoPh`): HV → kỹ năng → dòng. */
export type ChuThamKhaoBc = { em: Record<number, Record<string, { lop: { tuan: string; ten: string | null; kq: string | null; nx: string | null }[]; mt: { nhan: string; nx: string } | null }>> };

/** Chèn / gỡ qua lệnh soạn thảo của trình duyệt: Ctrl + Z lùi được, `onChange` của ô chạy nên lưu như chữ tự gõ. */
function ghi(o: HTMLTextAreaElement, { a, b, chu }: LenhO) {
  o.focus({ preventScroll: true });
  o.setSelectionRange(a, b);
  document.execCommand(chu ? 'insertText' : 'delete', false, chu);
}

/** Dòng đã bấm Chèn (lớp × đợt × HV × phần × dòng), giữ suốt phiên: đổi HV rồi quay lại vẫn Hoàn tác được. */
const DA_CHEN = new Map<string, DaChen>();

/** Dòng này đã chèn và câu còn trong ô → gỡ; chưa → chèn tại con trỏ (đang bôi đen thì chèn SAU đoạn bôi, không ghi đè; ô chưa chạm tới thì chèn cuối). */
function chenHoacGo(o: HTMLTextAreaElement, chu: string, khoa: string) {
  const x = DA_CHEN.get(khoa);
  if (conChen(o.value, x, chu)) {
    const l = lenhGo(o.value, x!);
    boNho(DA_CHEN, khoa);
    return ghi(o, l);
  }
  const l = lenhChen(o.value, o.dataset.tro ? o.selectionEnd : o.value.length, chu);
  DA_CHEN.set(khoa, l.nho);
  ghi(o, l);
}

/** Một dòng tham khảo: nhãn tuần / MT · chữ (quá 2 dòng thì "Xem thêm") · Chèn hoặc ✓ Hoàn tác. */
function Dong({ nhan, dam, chu, chen, da, oId, khoa }: { nhan: string; dam: string; chu: string; chen: string; da: boolean; oId: string; khoa: string }) {
  const p = useRef<HTMLParagraphElement>(null);
  const [het, setHet] = useState(false), [dai, setDai] = useState(false);
  useLayoutEffect(() => { const x = p.current; if (x && !het) setDai(x.scrollHeight > x.clientHeight + 2); }, [chu, het]);
  return (
    <li className="bbc-hang">
      <span>{nhan}</span>
      <div>
        <p ref={p} className={het ? 'het' : undefined}>{dam && <b>{dam} </b>}{chu}</p>
        {dai && <button type="button" className="tk-them" aria-expanded={het} onClick={() => setHet((x) => !x)}>{het ? t('Thu gọn') : t('Xem thêm')}</button>}
      </div>
      {/* Giữ con trỏ ở ô nhận xét khi bấm; `detail` > 1 = nhịp thứ hai của bấm đúp — không gỡ lại câu vừa chèn. */}
      <button type="button" className="tk-chen" aria-label={da ? t('Hoàn tác chèn {nhan}', { nhan }) : t('Chèn {nhan}', { nhan })} onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => { const o = document.getElementById(oId); if (o && e.detail < 2) chenHoacGo(o as HTMLTextAreaElement, chen, khoa); }}>
        {da ? <><span aria-hidden className="text-ok">✓</span>{t('Hoàn tác')}</> : t('Chèn')}
      </button>
    </li>
  );
}

/**
 * CỤM THAM KHẢO ở ô viết một kỹ năng (N587, N588, mockup `thiet-ke/v80/bao-cao-ph.html`): gập còn một dòng — số tuần trên lớp và nhãn MT lấy từ gói phần đang có;
 * mở mới tải chữ (một lần cho cả lớp × đợt). Mỗi dòng "Chèn" đưa chữ vào ô nhận xét; chữ chèn là bản chép, không kèm mã tuần.
 */
export function CumThamKhao({ so, mo, onMo, data, loi, onTaiLai, emId, phan, chu, oId, khoa, homNay }: {
  so: { tuan: number; mt: string | null }; mo: boolean; onMo: () => void; data: ChuThamKhaoBc | null | undefined; loi?: string; onTaiLai: () => void;
  emId: number; phan: string; /** Chữ đang có trong ô — quyết nút Chèn hay Hoàn tác. */ chu: string; oId: string; /** Lớp × đợt × HV × phần: nhớ dòng nào đã chèn. */ khoa: string; homNay: string;
}) {
  const x = data?.em[emId]?.[phan];
  const dong = x ? [
    ...x.lop.map((d, i) => ({ k: `${d.tuan}:${i}`, nhan: tuanLich(d.tuan, homNay), dam: d.kq ?? '', chu: [d.ten, d.nx].filter(Boolean).join(' · '),
      chen: [d.ten && `${d.ten}${d.kq ? ` ${d.kq}` : ''}.`, d.nx].filter(Boolean).join(' ') })),
    ...(x.mt ? [{ k: 'mt', nhan: x.mt.nhan, dam: '', chu: x.mt.nx, chen: x.mt.nx }] : []),
  ] : [];
  return (
    <div className="tk">
      <button type="button" className="tk-dau" aria-expanded={mo} onClick={onMo}>
        <span className="ten">{t('Tham khảo')}</span>
        <b>{so.tuan ? t('{n} tuần trên lớp', { n: so.tuan }) : t('Nhận xét {mt}', { mt: so.mt! })}</b>
        <span className="phu">{so.tuan && so.mt ? t('nhận xét {mt}', { mt: so.mt }) : ''}</span>
        <MuiChev mo={mo} noi nho />
      </button>
      {mo && (loi ? <LoiTaiNho chu={loi} onRetry={onTaiLai} /> : !data ? <Skeleton rows={2} />
        : <ul>{dong.map((d) => <Dong key={d.k} nhan={d.nhan} dam={d.dam} chu={d.chu} chen={d.chen} da={conChen(chu, DA_CHEN.get(`${khoa}:${d.k}`), d.chen)} oId={oId} khoa={`${khoa}:${d.k}`} />)}</ul>)}
    </div>
  );
}
