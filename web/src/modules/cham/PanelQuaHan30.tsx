import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { duongHoSoHocVien, fmtBand, tenMonNgan, tuanLich, type DongQuaHan30 } from '@shared/domain/index.ts';
import { dichTenBai, t } from '@shared/i18n/index.ts';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { OChuaCham } from '../../ui/Nhan.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { ODoiCham } from '../congViec/ODoiCham.tsx';
import { NutDiemMt } from '../fasttrack/NutDiemMt.tsx';
import { ODiemThuong } from '../fasttrack/ScoreEntry.tsx';
import { oThuong, useLuuThuong, type ThuongSheet } from './LuoiThuong.tsx';

/** Trả lời của `GET /cham/qua-30-ngay`. */
export type QuaHan30 = { n: number; nFt: number; rows?: DongQuaHan30[] };
export const DUONG_QUA_30 = '/cham/qua-30-ngay';

const khoa = (d: DongQuaHan30) => `${d.attemptId}:${d.skill}`;
/**
 * BÀI QUÁ 30 NGÀY (Đợt 41a, N484; khung v75 `C.moCu`): mở từ Lưu trữ › Công việc và cuối khối Thiếu điểm. Bấm "chưa chấm" là chấm bù ngay ở dòng. Dòng vừa chấm
 * ở lại với điểm tới khi đóng panel, để còn Hoàn tác; danh sách máy chủ (`con`) quyết dòng nào còn "chưa chấm".
 */
export function PanelQuaHan30({ qs = '', khung = null, onDong }: { qs?: string; khung?: 'ft' | 'thuong' | null; onDong: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const { data, error, reload } = useApi<QuaHan30>(`${DUONG_QUA_30}?rows=1${qs && `&${qs}`}`);
  const [dau, setDau] = useState<DongQuaHan30[] | null>(null);
  useEffect(() => {
    if (!data?.rows) return;
    const moi = new Map(data.rows.map((d) => [khoa(d), d]));   // người chấm vừa đổi: dòng đang giữ theo bản mới
    setDau((cu) => cu?.map((d) => moi.get(khoa(d)) ?? d) ?? data.rows!.filter((d) => !khung || d.khung === khung));
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  const con = useMemo(() => new Set((data?.rows ?? []).map(khoa)), [data]);

  /* Đợt 81a: lưu xong mở bài kế còn thiếu của người xem (MT: đưa con trỏ tới nút). Con trỏ đã ở chỗ khác thì thôi. */
  const daLuu = useRef(new Set<string>()), bang = useRef<HTMLTableElement>(null);
  const [ke, setKe] = useState<{ o: string } | null>(null);
  const moKe = (d: DongQuaHan30) => {
    daLuu.current.add(khoa(d));
    const a = document.activeElement, o = a?.closest('tr[data-o]')?.getAttribute('data-o');
    if (a && a !== document.body && a.isConnected && o !== khoa(d)) return;
    const sau = hang.slice(hang.findIndex((x) => khoa(x) === khoa(d)) + 1).find((x) => x.sua && con.has(khoa(x)) && !daLuu.current.has(khoa(x)));
    if (sau?.thuong) setKe({ o: khoa(sau) });
    else if (sau) bang.current?.querySelector<HTMLElement>(`tr[data-o="${khoa(sau)}"] td.phai button`)?.focus();
  };
  const hang = dau ?? [], conLai = hang.filter((d) => con.has(khoa(d))).length;
  return (
    <KhungPanel tieuDe={t('Bài quá 30 ngày')} phu={<>{t('Lưu trữ')}{dau && <> · {t('{n} bài', { n: conLai })}</>}</>} onDong={onDong}>
      {error && !dau ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !dau ? <Skeleton rows={6} /> : !hang.length ? <Empty title={t('Không có bài nào quá 30 ngày')} /> : (
        <table ref={bang} className="qh30">
          <colgroup><col style={{ width: '21%' }} /><col style={{ width: '14%' }} /><col style={{ width: '24.5%' }} /><col /><col style={{ width: '17.5%' }} /></colgroup>
          <thead><tr><th scope="col">{t('Học viên')}</th><th scope="col">{t('Lớp')}</th><th scope="col">{t('Đợt')}</th><th scope="col">{t('Thiếu')}</th><th scope="col" className="phai">{t('Điểm')}</th></tr></thead>
          <tbody>{hang.map((d, i) => {
            /* Cùng HV, cùng lượt: tên, lớp, đợt chỉ ghi ở dòng đầu (trình đọc màn vẫn nghe tên). */
            const lap = hang[i - 1]?.attemptId === d.attemptId;
            return (
              <tr key={khoa(d)} data-o={khoa(d)} className={lap ? 'lap' : undefined}>
                {lap ? <><td><span className="sr-only">{d.ten}</span></td><td /><td /></> : <>
                  <td><Link className="ten-hv font-semibold" to={duongHoSoHocVien(d.studentId)}>{d.ten}</Link></td>
                  <td className="phu">{d.lop}</td><td className="phu">{dichTenBai(d.luot)} · <span className="whitespace-nowrap">{tuanLich(d.tuan, homNay)}</span></td>
                </>}
                <td className="thieu"><span className="flex items-center gap-1"><span className="cv-kn flex-none">{tenMonNgan(d.ct, d.skill)}</span> {d.doi && con.has(khoa(d)) ? <ODoiCham ds={[{ ...d.doi, classId: d.classId, classCode: d.lop }]} chu={d.gv ?? ''} onTaiLai={() => invalidate(DUONG_QUA_30)} /> : d.gv ?? (d.chung ? t('Chưa ai nhận') : t('Chưa có GV'))}</span></td>
                <td className="phai"><ODiemBu d={d} con={con} toi={ke?.o === khoa(d) ? ke : null} onXong={() => moKe(d)} onLui={() => daLuu.current.delete(khoa(d))} /></td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
    </KhungPanel>
  );
}

/** Ô Điểm một dòng: chưa chấm → chấm tại chỗ; chấm rồi → điểm. Người chỉ xem thấy chữ. */
function ODiemBu({ d, con, toi, onXong, onLui }: { d: DongQuaHan30; con: ReadonlySet<string>; /** Vừa tới lượt (bài trước đã lưu). */ toi: object | null; onXong: () => void; onLui: () => void }) {
  const [diem, setDiem] = useState<string | null>(null);
  const [vua, setVua] = useState(false);   // vừa lưu, danh sách chưa về: không nháy lại "chưa chấm"
  const [mo, setMo] = useState(false);
  useEffect(() => setVua(false), [con]);
  const xong = vua || !con.has(khoa(d));
  useEffect(() => { if (toi) setMo(true); }, [toi]);
  useEffect(() => { if (!xong) { setMo(false); onLui(); } }, [xong]);   // Hoàn tác lúc ô đang mở lại: đóng ô còn giữ số cũ
  const so = <b className="font-semibold tabular-nums text-[color:var(--text)]">{diem ?? t('Đã chấm')}</b>, nhan = `${tenMonNgan(d.ct, d.skill)} · ${d.ten} · ${dichTenBai(d.luot)}`;
  const doi = () => invalidate(DUONG_QUA_30);
  if (!d.sua) return xong ? so : <OChuaCham />;
  if (!d.thuong) return (
    <NutDiemMt attemptId={d.attemptId} skill={d.skill} nhan={`${nhan}: ${xong ? diem ?? t('Đã chấm') : t('chưa chấm')}`} onDaLuu={doi}
      onDiem={(c) => setDiem(c.band != null ? fmtBand(c.band) : null)}>{xong ? so : <OChuaCham />}</NutDiemMt>
  );
  if (mo) return <NhapThuong d={d} onDoi={doi} onDong={() => setMo(false)} onLuu={(x) => { setDiem(x); setVua(x !== null); setMo(false); if (x !== null && !xong) onXong(); }} />;
  if (!xong) return <OChuaCham onMo={() => setMo(true)} />;
  return d.suaLai ? <button type="button" className="cursor-pointer appearance-none rounded border-0 bg-transparent px-1.5 text-inherit" aria-label={`${nhan}: ${diem ?? t('Đã chấm')}`} onClick={() => setMo(true)}>{so}</button> : so;
}

type ChiTietThuong = { programme: { code: string }; /** Tổng số câu của lớp, cùng nguồn với lưới. */ tongLop?: Record<string, number | null>; dong: ThuongSheet['rows'][number] };
/** Ô nhập số câu đúng của lớp thường, nạp lượt khi bấm (một lời gọi). Không `useApi`: GV cũ chấm xong là hết quyền, tải lại nền sẽ báo lỗi. */
function NhapThuong({ d, onDoi, onLuu, onDong }: { d: DongQuaHan30; onDoi: () => void; onLuu: (diem: string | null) => void; onDong: () => void }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const [ct, setCt] = useState<ChiTietThuong | null>(null);
  const o = useRef<HTMLSpanElement>(null);
  const luu = useLuuThuong(d.attemptId, onDoi, d.ct, d.ten);
  useEffect(() => {
    let con = true;
    api.get<ChiTietThuong>(`/regular/attempts/${d.attemptId}?tong=1`).then((x) => { if (con) setCt(x); }, (e: ApiError) => { if (con) { toast.push('error', e.message); onDong(); } });
    return () => { con = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ct) o.current?.querySelector('input')?.focus(); }, [ct]);
  if (!ct || !homNay) return <span className="text-[13px] text-dim" aria-busy="true">{t('Đang tải…')}</span>;
  const tongLop = ct.tongLop?.[d.skill] ?? null;
  return (
    <span ref={o} className="inline-flex justify-end" onBlur={(e) => {
      const k = e.currentTarget, [dung, tong] = [...k.querySelectorAll('input')].map((x) => x.value.trim());
      if (!k.contains(e.relatedTarget as Node | null) && !dung && (!tong || tong === String(tongLop))) onDong();   // tổng điền sẵn không tính là chữ đang gõ
    }}>
      <ODiemThuong cell={oThuong(ct.dong, d.skill, homNay).cell} tongCot={tongLop} tongLaySan={tongLop !== null} canEdit tenMon={tenMonNgan(d.ct, d.skill)} tenHv={d.ten}
        onSave={async (p, x) => { const ok = await luu.luu(d.skill, p, x); if (ok) onLuu(p.score === null ? null : `${p.score}/${p.total}`); return ok; }}
        onDau={(bat, ht, mo) => luu.dau(d.skill, bat, ht, mo)} onLoiNhap={(c) => luu.loiNhap(d.skill, c)} />
    </span>
  );
}
