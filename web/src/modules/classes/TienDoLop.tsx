import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, invalidate, invalidateDung } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { ThanhTuan } from '../../ui/Filters.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { O_TRONG, duongHoSoHocVien, dongTabHocVien, tenMon, mondayOfDate, type NguCanhDs } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { LuoiTienDo, OHoc, TomTat, type BaiChung, type BaiLop, type Cot, type Em, type Kho, type KqGhi, type OLop } from './LuoiTienDo.tsx';

/** `GET /classes/:id/tien-do?tuan=` (S12, `server/src/classes/tienDoLop.ts`). */
type Td = {
  tuan: string; code: string; truoc: string; truocCode: string; sau: string | null; cot: Cot[]; lop: OLop[]; bai: BaiLop[]; baiChung: BaiChung[];
  truocBai: BaiLop[]; truocLop: { skill: string; noiDung: string }[]; ganNhat: { weekStart: string; code: string } | null;
};

/** `?kn=` của "Mọi kỹ năng" (vắng = kỹ năng mình dạy, không dạy kỹ năng nào thì Mọi kỹ năng). */
const MOI_KN = 'tat-ca';

/**
 * TIẾN ĐỘ TRÊN LỚP Ở HỒ SƠ LỚP — cách xem thứ tư của tab Học viên (Đợt 42d-1, khung `thiet-ke/v75` màn 8, N496 ⑤; trước là mockup v37).
 * Thanh tuần (`?tuan=`) · thẻ kỹ năng (`?kn=`) · một kỹ năng = lưới gõ thẳng (`LuoiTienDo`), "Mọi kỹ năng" = bảng để xem.
 * KHÔNG BẮT BUỘC: không việc, không nhắc; "n/33" chỉ là số HV đã có ghi. Quyền ghi theo cột (`cot[].ghiDuoc`, máy chủ `cotCua`).
 * Mọi lần ghi của màn xếp MỘT hàng chờ (phản hồi không về lệch thứ tự) và dựng thân gửi từ `kho` = bản máy chủ mới nhất; lưu xong vẽ từ phần trả về, 0 GET.
 */
export function TienDoLop({ classId, ct, tuan, onTuan, cachXem, daKetThuc = false }: {
  classId: number; ct: string | null; tuan: string | null; onTuan: (tuan: string | null) => void; cachXem?: ReactNode; daKetThuc?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const nay = mondayOfDate(homNay);
  const ten = useSession().session?.user?.fullName;
  const [sp, setSp] = useSearchParams();
  const goc = `/classes/${classId}/tien-do`;
  const duong = `${goc}${tuan ? `?tuan=${tuan}` : ''}`;
  const td = useApi<Td>(duong, [duong], { giuCu: true });
  /* Danh sách HV: CÙNG đường với bảng Tổng hợp (đã tải khi mở hồ sơ lớp), không gọi thêm. */
  const roster = useApi<Em[]>(`/classes/${classId}/roster`, [classId]);
  const data = td.data;
  const kho = useRef(new Map<string, Kho>());
  const xep = useRef<Promise<unknown>>(Promise.resolve());
  const tuanNay = useRef(data?.tuan);
  tuanNay.current = data?.tuan;
  useLayoutEffect(() => {
    for (const c of data?.cot ?? []) kho.current.set(`${data!.tuan}:${c.skill}`, { bai: data!.bai.filter((b) => b.skill === c.skill), baiChung: data!.baiChung.filter((b) => b.skill === c.skill) });
  }, [data]);

  if (td.error && !data) return <section className="card p-4"><ErrorState message={td.error.message} hint={td.error.hint} status={td.error.status} onRetry={td.reload} /></section>;
  if (!data || !roster.data) return <section className="card p-4"><Skeleton rows={6} /></section>;

  const ems = dongTabHocVien(roster.data, daKetThuc);
  const ngCanh: NguCanhDs = { loai: 'hoc-vien', ids: ems.map((e) => e.id), nhan: t('Tiến độ trên lớp') };
  const cotDs = data.cot.map((c) => ({ ...c, nhan: tenMon(ct, c.skill) }));
  const kn = sp.get('kn'), dang = kn === MOI_KN ? null : cotDs.find((c) => c.skill === kn) ?? cotDs.find((c) => !!ten && c.gv.includes(ten)) ?? null;
  const doiKn = (k: string) => setSp((p) => { const m = new URLSearchParams(p); m.set('kn', k); return m; }, { replace: true });
  const capNhat = (w: string, f: (d: Td) => Td) => {
    /* Lưu xong khi đã sang tuần khác: không đổ vào tuần đang xem, tuần đã ghi tải lại khi quay về. */
    if (tuanNay.current !== w) { invalidateDung(w === nay ? goc : `${goc}?tuan=${w}`); return; }
    td.setData((d) => (d && d.tuan === w ? f(d) : d ?? data));
  };

  const w = data.tuan;
  const nhan = (skill: string, r: Kho & { ghi?: number[] }) => {
    kho.current.set(`${w}:${skill}`, { bai: r.bai, baiChung: r.baiChung });
    r.ghi?.forEach((hv) => invalidate(`/students/${hv}/bai-tren-lop`));
    capNhat(w, (d) => ({ ...d, bai: [...d.bai.filter((b) => b.skill !== skill), ...r.bai], baiChung: [...d.baiChung.filter((b) => b.skill !== skill), ...r.baiChung] }));
  };
  const xepHang = <T,>(viec: () => Promise<T>): Promise<T> => { const p = xep.current.then(viec); xep.current = p.catch(() => null); return p; };
  const gui = async (skill: string, duoi: 'ghi' | 'hoan-tac', than: Record<string, unknown>) => {
    try { const r = await api.post<KqGhi>(`${goc}/${duoi}`, than); nhan(skill, r); return r; } catch (e: any) { if (e?.details?.baiChung) nhan(skill, e.details); throw e; }
  };
  const ghi = (skill: string) => (tao: (k: Kho) => Record<string, unknown> | null) => xepHang(async () => {
    const than = tao(kho.current.get(`${w}:${skill}`) ?? { bai: [], baiChung: [] });
    return than && gui(skill, 'ghi', { skill, tuan: w, ...than });
  });
  const hoanTac = (skill: string) => (luot: number[]) => xepHang(async () => { while (luot.length) { await gui(skill, 'hoan-tac', { luot: luot.at(-1) }); luot.pop(); } });   // lượt đã lui thì bỏ khỏi danh sách: rớt mạng giữa chừng, bấm lại là lui tiếp

  const tenHv = (em: Em) => (em.xemHoSo === false ? <span className="ten-hv font-semibold">{em.fullName}</span>
    : <Link className="ten-hv ten-ho-so" to={duongHoSoHocVien(em.id)} state={{ ds: ngCanh }}>{em.fullName}</Link>);
  const daGhi = (skill: string) => { const co = new Set(data.bai.filter((b) => b.skill === skill).map((b) => b.studentId)); return ems.filter((e) => co.has(e.id)).length; };
  const trong = <span className="text-[color:var(--text-faint)]">–</span>;
  const gan = data.ganNhat;
  return (
    <section className="card overflow-clip" aria-label={t('Tiến độ trên lớp {tuan}', { tuan: data.code })}>
      {cachXem && <div data-khong-che="" className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>{cachXem}</div>}
      <div className="btd-khung">
        <div className="btd-dau">
          <ThanhTuan tuan={w} toiDa={nay} onTuan={(x) => onTuan(x >= nay ? null : x)} />
          {gan && <button type="button" className="link-nho" onClick={() => onTuan(gan.weekStart)}>{t('Xem {tuan}', { tuan: gan.code })}</button>}
        </div>
        <div className="btd-the" role="group" aria-label={t('Kỹ năng')} style={{ '--so-cot': cotDs.length } as React.CSSProperties}>
          <button type="button" className="btd-kn" aria-pressed={!dang} onClick={() => doiKn(MOI_KN)}><b>{t('Mọi kỹ năng')}</b><span className="gv">{t('{n} HV', { n: ems.length })}</span></button>
          {cotDs.map((c) => (
            <button key={c.skill} type="button" className="btd-kn" aria-pressed={c.skill === dang?.skill} onClick={() => doiKn(c.skill)}>
              <b>{c.nhan}</b><span className="gv" title={c.gv.join(', ') || undefined}>{c.gv.map((g) => (g === ten ? t('Bạn') : g)).join(', ') || O_TRONG}</span><span className="so">{daGhi(c.skill)}/{ems.length}</span>
            </button>
          ))}
        </div>
        {!ems.length ? <div className="pt-4"><Empty title={t('Lớp chưa có học viên')} /></div> : dang ? (
          <LuoiTienDo key={`${w}:${dang.skill}`} cot={dang} ems={ems} tenHv={tenHv} bai={data.bai.filter((b) => b.skill === dang.skill)} baiChung={data.baiChung.filter((b) => b.skill === dang.skill)}
            truocBai={data.truocBai.filter((b) => b.skill === dang.skill)} truocCode={data.truocCode} ghi={ghi(dang.skill)} hoanTac={hoanTac(dang.skill)}
            hoc={(datBao) => <OHoc classId={classId} tuan={w} cot={dang} o={data.lop.find((x) => x.skill === dang.skill) ?? null} truoc={data.truocLop.find((x) => x.skill === dang.skill)?.noiDung ?? null}
              truocCode={data.truocCode} datBao={datBao} onDoi={(o) => capNhat(w, (d) => ({ ...d, lop: [...d.lop.filter((x) => x.skill !== dang.skill), ...(o ? [o] : [])] }))} />} />
        ) : (
          <table className="btd-moi">
            <colgroup><col style={{ width: 'var(--c1, 160px)' }} />{cotDs.map((c) => <col key={c.skill} />)}</colgroup>
            <thead><tr><th scope="col">{t('Học viên')}</th>{cotDs.map((c) => <th key={c.skill} scope="col">{c.nhan}</th>)}</tr></thead>
            <tbody>
              <tr className="lop">
                <th scope="row">{t('Học đến đâu')}</th>
                {cotDs.map((c) => { const o = data.lop.find((x) => x.skill === c.skill); return <td key={c.skill}>{o ? <><ChuDich chu={o.noiDung} nguon={{ bang: 'tien_do_lop', id: o.id, cot: 'noi_dung' }} /><span className="ai">{o.suaBoi ?? o.ghiBoi ?? O_TRONG}</span></> : trong}</td>; })}
              </tr>
              {ems.map((em) => (
                <tr key={em.id}>
                  <th scope="row">{tenHv(em)}</th>
                  {cotDs.map((c) => { const ds = data.bai.filter((b) => b.studentId === em.id && b.skill === c.skill); return <td key={c.skill}>{ds.length ? <TomTat ds={ds} gon={data.baiChung.filter((b) => b.skill === c.skill).length < 2} /> : trong}</td>; })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
