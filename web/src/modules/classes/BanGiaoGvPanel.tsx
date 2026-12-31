import { MuiChev } from '../../ui/HangNhom.tsx';
import { useContext, useEffect, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Han } from '../../ui/Han.tsx';
import { BaoDuongCha, KhungPanel } from '../../ui/KhungPanel.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import { useTrongKhung } from '../congViec/KhungViecChung.tsx';
import { mondayOfDate, quyCheBanGiaoGv, tuanLich, type GopYGv, type PhieuBanGiaoGvDto } from '@shared/domain/index.ts';
import { donViHv, t } from '@shared/i18n/index.ts';
import { chuThieuBg, denHvBg, DongQuaHan, HangHvBanGiao, OChonBg, OGopY, TuDienEm, baoXacNhanNhom, useDoiChon, useHangLuu } from './banGiaoChung.tsx';
import { dongSauKhiLuu } from '../../lib/luuChac.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';

/**
 * BÀN GIAO KHI ĐỔI GV (PR-B; 43b khung v75 màn 11) — mỗi HV một hàng gập mở, trạng thái ở đầu hàng; trong hàng: tự điền (chỉ đọc) + MỘT ô góp ý mỗi cột
 * (kỹ năng / GVCN, bắt buộc, lưu khi rời ô). Nhận xét chung cả lớp tuỳ chọn, gập ▸. Xác nhận khi đủ mọi em × mọi cột.
 * Người không viết được (GV mới sau xác nhận, QL trước hạn) đọc cùng khung, chỉ đọc. Lối vào: Công việc · hồ sơ lớp `?viec=ban-giao-gv&id=`.
 */
export function BanGiaoGvPanel({ id, onClose, onDone, quayLai, onTiep }: {
  id: number; onClose: () => void; onDone?: () => void; quayLai?: { nhan: string; onClick: () => void };
  /** GD-4d (lời 36): mở từ danh sách Công việc còn việc kế → "Xác nhận · việc tiếp ›". */ onTiep?: (() => void) | null;
}) {
  const { data, loading, error, reload } = useApi<PhieuBanGiaoGvDto>(`/ban-giao-gv/${id}`, [id]);
  if (error) {
    return (
      <KhungPanel hd="ban-giao" quayLai={quayLai} tieuDe={t('Bàn giao')} onDong={onClose} chan={{ huy: { nhan: t('Đóng'), onClick: onClose } }}>
        <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
      </KhungPanel>
    );
  }
  if (loading || !data) return <KhungPanel hd="ban-giao" quayLai={quayLai} tieuDe={t('Bàn giao')} onDong={onClose}><Skeleton rows={6} /></KhungPanel>;
  return <Phieu dto={data} onClose={onClose} onDone={onDone} reload={reload} quayLai={quayLai} onTiep={onTiep} />;
}

/** N577: kết quả một lần xác nhận (`banGiaoGv.ts` KqXacNhanHv). */
type KqXn = { xacNhan: number[]; daXong: number; conThieu: number; xong: boolean; luc: string };

function Phieu({ dto, onClose, onDone, reload, quayLai, onTiep }: {
  dto: PhieuBanGiaoGvDto; onClose: () => void; onDone?: () => void; reload: () => void; quayLai?: { nhan: string; onClick: () => void }; onTiep?: (() => void) | null;
}) {
  const ngayHan = useNgayHan();
  const toast = useToast();
  const trongKhung = useTrongKhung();
  const h = dto.homNay;
  const cho = dto.trangThai === 'mo', quaHan = cho && dto.han < h;
  const viet = dto.nguoiXem.viet;
  const cot = dto.cot.map((c) => c.mon);
  /* Góp ý vừa lưu (không tải lại cả phiếu sau mỗi ô — Turso đọc ít); khoá `${studentId}|${mon}`. */
  const [daLuu, setDaLuu] = useState<Record<string, string>>({});
  const gopY = (sid: number, m: string): GopYGv | null => {
    const moi = daLuu[`${sid}|${m}`];
    const cu = dto.em.find((e) => e.studentId === sid)?.gopY[m] ?? null;
    return moi !== undefined ? { noiDung: moi, nguoiGhi: cu?.nguoiGhi ?? '', ghiLuc: cu?.ghiLuc ?? '', dienThay: dto.nguoiXem.thay } : cu;
  };
  const tt = (sid: number) => {
    const luc = dto.em.find((e) => e.studentId === sid)?.xacNhan;
    if (luc) return { chu: t('✓ Xong {ngay}', { ngay: ngayHan(luc) }), tone: 'xong' as const };
    const con = dto.cot.filter((c) => !gopY(sid, c.mon)).map((c) => ({ ten: c.ten, ngan: c.nhan }));
    return con.length ? { chu: chuThieuBg(con), tone: quaHan ? 'qua' as const : 'thieu' as const } : { chu: t('✓ Đủ'), tone: 'xong' as const };
  };
  const conThieu = (sid: number) => cot.some((m) => !gopY(sid, m));
  const ds = dto.em.map((e) => ({ ...e, id: e.studentId }));
  const du = ds.filter((e) => !conThieu(e.id)).length;
  const thieu = ds.filter((e) => conThieu(e.id));
  const [chon, setChon] = useState<number | null>(thieu[0]?.id ?? ds[0]?.id ?? null);
  const [moChung, setMoChung] = useState(!!dto.nhanXetChung && !viet);
  const [busy, setBusy] = useState(false);
  const docThoi = !viet;
  const nhanCotDs = dto.cot.map((c) => c.nhan).join(', ');
  const hl = mondayOfDate(dto.hieuLuc) === dto.hieuLuc ? tuanLich(dto.hieuLuc, h) : ngayHan(dto.hieuLuc);
  const tieuDe = cho || viet
    ? t('Bàn giao {lop} · {mon} cho {ten}', { lop: dto.lop.code, mon: nhanCotDs, ten: [...new Set(dto.cot.map((c) => c.nguoiMoi.ten))].join(', ') })
    : t('Bàn giao {lop} · {mon} từ {ten}', { lop: dto.lop.code, mon: nhanCotDs, ten: dto.nguoiCu.ten });

  /* F01: các ô lưu khi rời ô (bấm Xác nhận / Đóng làm ô mất focus → lưu ô đó trước); ô lưu lỗi giữ chữ theo khoá `${studentId}|${mon}` · `chung`. */
  const hang = useHangLuu();
  const luuGop = (sid: number, m: string) => (chu: string) => api.put(`/ban-giao-gv/${dto.id}/gop-y`, { studentId: sid, mon: m, noiDung: chu })
    .then(() => { setDaLuu((x) => ({ ...x, [`${sid}|${m}`]: chu })); invalidate('/my-work'); });
  const denEm = (sid: number) => { setChon(sid); denHvBg(sid); };
  const denThieu = () => { const e = thieu[0]; if (e) denEm(e.id); };
  const baoChuaLuu = (n: number) => {
    const k = [...hang.chuaLuu.keys()][0] ?? '';
    if (k === 'chung') setMoChung(true); else if (k) denEm(Number(k.split('|')[0]));
    toast.push('error', t('Còn {n} ô chưa lưu được — chữ vẫn giữ. Rời ô để lưu lại; bấm Đóng lần nữa thì chữ ở ô lỗi sẽ mất.', { n }));
  };
  const dong = dongSauKhiLuu(hang, onClose, baoChuaLuu);
  /* N577: từ hai HV đủ góp ý chưa xác nhận → một nút cho cả nhóm, HV thiếu để lại, bỏ chọn được từng HV; ít hơn thì nút như cũ. */
  const doiChon = useDoiChon();
  const sanXn = viet && cho ? ds.filter((e) => !e.xacNhan && !conThieu(e.id)) : [];
  const nhom = sanXn.length > 1, chonXn = nhom ? sanXn.filter((e) => !doiChon.doi.has(e.id)) : [];
  const caPhieu = !thieu.length && chonXn.length === sanXn.length;   // xác nhận xong là phiếu xong
  const lamMoi = () => { invalidate('/my-work'); invalidate('/classes'); invalidate('/giao-viec'); invalidate('/tuyen'); };   // `/giao-viec`: khối Hạn của khung đọc lại hạn mới
  /* PR-38c (N251 mục 7): bàn giao đã xác nhận → Mở lại (về đang làm, góp ý giữ); Hoàn tác ngắn trả lại đúng bản đã xác nhận. */
  const moLai = async () => {
    setBusy(true);
    try {
      await api.post(`/ban-giao-gv/${dto.id}/mo-lai`, {});
      lamMoi();
      toast.hoanTac(t('Đã mở lại bàn giao {ten} — sửa xong thì Xác nhận lại', { ten: dto.lop.code }), async () => {
        try { await api.post(`/ban-giao-gv/${dto.id}/mo-lai/hoan-tac`, {}); lamMoi(); reload(); } catch (e: any) { toast.push('error', e.message); }
      });
      reload();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const xacNhan = async (diTiep = false) => {
    if (!hang.cho.size && !hang.chuaLuu.size && thieu.length) { denThieu(); return; }
    setBusy(true);
    try {
      await hang.xong();
      /* Không xác nhận bằng bản cũ khi chữ mới chưa lưu được (F01). Còn thiếu thật → máy chủ trả "Còn n em thiếu góp ý." (toast). */
      if (hang.chuaLuu.size) { baoChuaLuu(hang.chuaLuu.size); return; }
      const r = await api.post<KqXn>(`/ban-giao-gv/${dto.id}/xac-nhan`, {});
      lamMoi();
      /* PR-38c (K5): Hoàn tác xác nhận, góp ý giữ nguyên. Lần bấm này không chốt thêm HV nào (đã xác nhận hết từ trước) thì chỉ phiếu về đang làm. */
      toast.hoanTac(t('Đã xác nhận bàn giao {lop}', { lop: dto.lop.code }), async () => {
        try { await lui(r); lamMoi(); reload(); } catch (e: any) { toast.push('error', e.message); }
      });
      onDone?.();
      if (diTiep && onTiep) onTiep(); else reload();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const lui = (r: KqXn) => api.post<{ traLai: number; giu: number }>(`/ban-giao-gv/${dto.id}/xac-nhan-hv/hoan-tac`, { ids: r.xacNhan, luc: r.luc });
  const xacNhanNhom = async (hv: readonly { id: number }[], diTiep = false) => {
    setBusy(true);
    try {
      await hang.xong();
      /* Nhận xét chung là của cả phiếu: chưa lưu được thì chưa xác nhận HV nào. */
      if (hang.chuaLuu.has('chung')) { baoChuaLuu(hang.chuaLuu.size); return; }
      /* Ô lưu lỗi: HV đó ở lại, chữ còn nguyên. */
      const loi = hv.filter((e) => cot.some((m) => hang.chuaLuu.has(`${e.id}|${m}`))), ids = hv.filter((e) => !loi.includes(e)).map((e) => e.id);
      if (hang.chuaLuu.size) baoChuaLuu(hang.chuaLuu.size);
      if (!ids.length) return;
      const r = await api.post<KqXn>(`/ban-giao-gv/${dto.id}/xac-nhan-hv`, { ids });
      lamMoi();
      baoXacNhanNhom(toast, r, r.conThieu ? t('còn {n} HV thiếu góp ý', { n: r.conThieu }) : null, async () => { const ht = await lui(r); lamMoi(); reload(); return ht; });
      /* Phiếu xong theo máy chủ (người khác có thể vừa đổi). Còn ô chưa lưu được, kể cả của HV khác: ở lại phiếu. */
      if (r.xong) { onDone?.(); if (diTiep && onTiep && !hang.chuaLuu.size) { onTiep(); return; } }
      reload();
      const con = ds.filter((e) => !e.xacNhan && !r.xacNhan.includes(e.id));
      if (!hang.chuaLuu.size) setChon((con.find((e) => conThieu(e.id)) ?? con[0])?.id ?? null);
    } catch (e: any) { toast.push('error', e.message); reload(); } finally { setBusy(false); }
  };
  const nutNhom = nhom && <button type="button" className={`btn ${caPhieu && onTiep ? '' : 'btn-primary '}min-h-[44px] sm:min-h-0`} onClick={() => void xacNhanNhom(chonXn)} disabled={busy || !chonXn.length}>{t('Xác nhận {n} HV', { n: chonXn.length })}</button>;

  /* Dòng phụ dưới tiêu đề, cùng kiểu Bàn giao môn. RC16 (PR-20b): đang chờ → chỉ "a/b HV đủ góp ý" (đã có tổng số HV), không thêm "b HV" lặp. */
  const dongPhu = [
    cho ? <span key="hv" className="tabular-nums">{t('{a}/{b} HV đủ góp ý', { a: du, b: ds.length })}</span> : <span key="hv" className="tabular-nums"><b className="text-slate-100">{ds.length}</b> {donViHv(ds.length)}</span>,
    ...(cho && !trongKhung ? [<Han key="han" loai="viec-van-hanh" han={dto.han} />] : []),
    ...(dto.xacNhan ? [<span key="xn" className="tabular-nums">{t('xác nhận {ngay} bởi {ten}', { ngay: ngayHan(dto.xacNhan.luc), ten: dto.xacNhan.boi })}</span>] : []),
    <span key="hl" className="tabular-nums">{t('hiệu lực {tuan}', { tuan: hl })}</span>,
  ];

  return (
    <KhungPanel hd="ban-giao" quayLai={quayLai} loai={viet ? t('Việc · Bàn giao') : t('Bàn giao · đọc')} tieuDe={tieuDe} onDong={dong}
      quyChe={viet && cho ? quyCheBanGiaoGv(dto.han, dto.homNay) : null}
      dau={{ dong2: dongPhu, su: [[t('Phụ trách'), dto.nguoiXem.lamThay?.ten ?? null]] }}
      chan={{
        tuLuu: true, daSua: hang.chuaLuu.size > 0,
        huy: { nhan: t('Đóng'), onClick: dongSauKhiLuu(hang, onClose, baoChuaLuu, true) },
        trai: docThoi ? <span className="text-xs text-slate-500">{t('Chỉ đọc')}</span> : (
          <span className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
            {cho && (thieu.length
              ? <button type="button" className="link border-0 bg-transparent p-0 text-xs font-semibold" onClick={denThieu}>{t('Còn {n} HV thiếu góp ý ↑', { n: thieu.length })}</button>
              : <span className="font-semibold text-done">{t('✓ Đủ {a}/{b} HV', { a: du, b: ds.length })}</span>)}
          </span>
        ),
        /* GD-4d (lời 36, ⓪ 40c): còn việc kế → "Đóng" · Xác nhận bàn giao · "Xác nhận · việc tiếp ›" (chính); lẻ → Xác nhận bàn giao (chính). */
        phu: nhom ? (caPhieu && onTiep ? nutNhom : undefined) : viet && cho && onTiep ? (
          <button type="button" className={`btn min-h-[44px] sm:min-h-0 ${thieu.length ? "opacity-50" : ""}`} onClick={() => void xacNhan()} disabled={busy}
            aria-disabled={thieu.length > 0} title={thieu.length ? t('Còn {n} HV thiếu góp ý', { n: thieu.length }) : undefined}>{t('Xác nhận bàn giao')}</button>
        ) : dto.nguoiXem.moLai ? <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => void moLai()} disabled={busy}>{t('Mở lại')}</button> : undefined,
        chinh: nhom ? (caPhieu && onTiep ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void xacNhanNhom(chonXn, true)} disabled={busy}>{t('Xác nhận · việc tiếp ›')}</button>
        ) : nutNhom) : viet && cho ? (
          <button type="button" className={`btn btn-primary min-h-[44px] sm:min-h-0 ${thieu.length ? "opacity-50" : ""}`} onClick={() => void xacNhan(!!onTiep)} disabled={busy}
            aria-disabled={thieu.length > 0} title={thieu.length ? t('Còn {n} HV thiếu góp ý', { n: thieu.length }) : undefined}>{busy ? t('Đang lưu…') : onTiep ? t('Xác nhận · việc tiếp ›') : t('Xác nhận bàn giao')}</button>
        ) : undefined,
      }}>
      <BaoViecChinh v={dto.viecChinh ?? null} />
      {quaHan && dto.hieuLuc <= h && <DongQuaHan ds={ds.map((e) => ({ tuDien: e.tuDien, tu: dto.hieuLuc }))} homNay={h} />}
      <div className="space-y-4 pt-3">
        <section className="rounded-lg border" style={{ borderColor: 'var(--line)' }}>
          <button type="button" className="flex w-full items-center gap-2 border-0 bg-transparent px-3 py-2 text-left text-sm font-semibold text-slate-200" aria-expanded={moChung} onClick={() => setMoChung((x) => !x)}>
            <MuiChev noi mo={moChung} />
            <span>{t('Nhận xét chung cả lớp')} <span className="font-normal text-slate-500">{t('· tuỳ chọn')}{!dto.nhanXetChung && !moChung ? ` ${t('· chưa viết')}` : ''}</span></span>
          </button>
          {moChung && (
            <div className="px-3 pb-3">
              <OGopY nhan={t('Nhận xét chung cả lớp')} batBuoc={false} giaTri={dto.nhanXetChung ?? ''} docThoi={docThoi} rows={2} hang={hang} khoa="chung"
                onLuu={async (chu) => { await api.put(`/ban-giao-gv/${dto.id}/nhan-xet`, { nhanXetChung: chu }); }} />
            </div>
          )}
        </section>

        {!ds.length ? <p className="m-0 text-sm text-slate-400">{t('Lớp không còn HV nào đang học.')}</p> : (
          <div className="bg-hv-ds">
            {ds.map((em) => (
              <HangHvBanGiao key={em.id} id={em.id} ten={em.ten} tt={docThoi && !cho && !dto.xacNhan ? null : tt(em.id)} mot={ds.length === 1} mo={ds.length === 1 || em.id === chon}
                onMo={() => setChon(em.id === chon ? null : em.id)}
                chon={nhom && <OChonBg ten={em.ten} co={sanXn.includes(em)} chon={!doiChon.doi.has(em.id)} khoa={busy} onDoi={() => doiChon.bam(em.id)} />}>
                <TuDienEm tuDien={em.tuDien} daChup={!!em.xacNhan} />
                {dto.cot.map((c) => {
                  const g = gopY(em.id, c.mon);
                  return (
                    <OGopY key={`${em.id}|${c.mon}`} nhan={c.ten} ky={c.nhan} batBuoc docThoi={docThoi} giaTri={g?.noiDung ?? ''} rows={3}
                      aiGhi={g?.nguoiGhi ? `${g.nguoiGhi}${g.ghiLuc ? `, ${ngayHan(g.ghiLuc)}` : ''}` : null}
                      placeholder={c.mon === 'gvcn' ? t('Tình hình chung, phụ huynh, ý thức…') : undefined}
                      hang={hang} khoa={`${em.id}|${c.mon}`} onLuu={luuGop(em.id, c.mon)} />
                  );
                })}
                {sanXn.includes(em) && (nhom || thieu.length > 0) && (
                  <div><button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void xacNhanNhom([em])} disabled={busy}>{t('Chỉ xác nhận HV này')}</button></div>
                )}
              </HangHvBanGiao>
            ))}
          </div>
        )}
      </div>
    </KhungPanel>
  );
}

/** S8 L4 (L16): bàn giao là bước của việc chính "Đổi GV · {lớp}" → báo khung panel để có "‹ Quay lại việc chính" (như việc con SOS). Ngoài Công việc (không `MoViecBuoc`) → chỉ chữ. */
function BaoViecChinh({ v }: { v: { id: number; ten: string } | null }) {
  const baoCha = useContext(BaoDuongCha);
  const moViec = useContext(MoViecBuoc);
  useEffect(() => {
    if (!baoCha || !v) return undefined;
    baoCha({ nhan: v.ten, onClick: moViec?.({ loai: 'mgmt', id: v.id }) ?? null, khoa: `mgmt:${v.id}` });
    return () => baoCha(null);
  }, [baoCha, v?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
