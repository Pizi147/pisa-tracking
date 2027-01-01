import { MuiChev } from '../../ui/HangNhom.tsx';
import { Fragment, useContext, useEffect, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Han } from '../../ui/Han.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { BaoDuongCha, KhungPanel } from '../../ui/KhungPanel.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import { useTrongKhung } from '../congViec/KhungViecChung.tsx';
import { mondayOfDate, mucTienDo, quyCheBanGiaoGv, tuanLich, type GopYGv, type PhieuBanGiaoGvDto } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { DauNhomBg, denHvBg, DongQuaHan, DuBg, HangHvBanGiao, hvThieuKe, ID_NUT_BG, KetQuaBg, LoiBg, LuuBg, OChonBg, OGopY, baoXacNhanNhom, toiHvBg, toiNutBg, useDaLuu, useDoiChon, useHangLuu, useNhomBg, type NhomBg } from './banGiaoChung.tsx';
import { dongSauKhiLuu } from '../../lib/luuChac.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';

/** Máy chủ thấy ô đã đổi nên không gỡ: xử lý như 409. */
const loiTrung = () => Object.assign(new Error(t('Bàn giao vừa đổi — tải lại rồi thử lại.')), { status: 409 });

/**
 * BÀN GIAO KHI ĐỔI GV (PR-B; Đợt 77c, mẫu `thiet-ke/v80/ban-giao.html`) — HV xếp ba nhóm Thiếu nhận xét · Chờ xác nhận · Đã xác nhận; mỗi HV một hàng gập mở, trong hàng:
 * tự điền (chỉ đọc) + MỘT ô góp ý mỗi cột (kỹ năng / GVCN, bắt buộc, lưu khi rời ô, Tab sang HV kế). Nhận xét chung cả lớp tuỳ chọn, gập ▸.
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
  const daLuu = useDaLuu();
  const gopY = (sid: number, m: string): GopYGv | null => {
    const cu = dto.em.find((e) => e.studentId === sid)?.gopY[m] ?? null;
    const moi = daLuu.nay(`${sid}|${m}`, cu?.noiDung ?? '', cu?.ghiLuc);
    if (moi === '') return null;   // vừa Hoàn tác câu đầu tiên
    return moi !== undefined ? { noiDung: moi, nguoiGhi: cu?.nguoiGhi ?? '', ghiLuc: cu?.ghiLuc ?? '', dienThay: dto.nguoiXem.thay } : cu;
  };
  /* Chữ đang gõ: số ở chân phiếu và ✓ đổi theo ngay, chưa đợi lưu. */
  const [dangGo, setDangGo] = useState<Record<string, string | undefined>>({});
  const conThieu = (sid: number) => cot.some((m) => !(dangGo[`${sid}|${m}`] ?? gopY(sid, m)?.noiDung ?? '').trim());
  const ds = dto.em.map((e) => ({ ...e, id: e.studentId }));
  type Em = (typeof ds)[number];
  const daXn = ds.filter((e) => e.xacNhan).length;
  const thieu = ds.filter((e) => !e.xacNhan && conThieu(e.id));
  const mot = ds.length === 1;
  const [chon, setChon] = useState<number | null>(mot ? ds[0].id : thieu[0]?.id ?? null);
  const [gap, setGap] = useState<boolean | null>(null);
  const moXong = mot || (gap ?? daXn === ds.length);   // nhóm Đã xác nhận: gập sẵn, xong hết thì mở
  const nhomBg = useNhomBg(ds, (e) => e.id, (e): NhomBg => (e.xacNhan ? 'xong' : conThieu(e.id) ? 'thieu' : 'cho'), chon);
  const tt = (e: Em) => {
    if (e.xacNhan) return <span className="nhan"><b>{e.xacNhanBoi}</b> · {ngayHan(e.xacNhan)}</span>;
    if (cot.some((m) => hang.chuaLuu.has(`${e.id}|${m}`))) return <LoiBg />;
    const con = dto.cot.filter((c) => !(dangGo[`${e.id}|${c.mon}`] ?? gopY(e.id, c.mon)?.noiDung ?? '').trim());
    return !con.length ? <DuBg /> : dto.cot.length > 1 ? <span className="can">{t('{ds} chưa viết', { ds: con.map((c) => c.nhan).join(', ') })}</span> : null;
  };
  const [moChung, setMoChung] = useState(!!dto.nhanXetChung && !viet);
  const [busy, setBusy] = useState(false);
  const docThoi = !viet;
  const nhanCotDs = dto.cot.map((c) => c.nhan).join(', ');
  const hl = mondayOfDate(dto.hieuLuc) === dto.hieuLuc ? tuanLich(dto.hieuLuc, h) : ngayHan(dto.hieuLuc);
  const tieuDe = (cho && !dto.nguoiXem.nhan) || viet
    ? t('Bàn giao {lop} · {mon} cho {ten}', { lop: dto.lop.code, mon: nhanCotDs, ten: [...new Set(dto.cot.map((c) => c.nguoiMoi.ten))].join(', ') })
    : t('Bàn giao {lop} · {mon} từ {ten}', { lop: dto.lop.code, mon: nhanCotDs, ten: dto.nguoiCu.ten });

  /* F01: các ô lưu khi rời ô (bấm Xác nhận / Đóng làm ô mất focus → lưu ô đó trước); ô lưu lỗi giữ chữ theo khoá `${studentId}|${mon}` · `chung`. */
  const hang = useHangLuu();
  /* Lần lưu gần nhất: khoá ô, chữ trước đó, chữ vừa lưu, cho "✓ Đã lưu · Hoàn tác" (K5). Người khác đã sửa ô đó thì hết. */
  const [vuaGhi, setVua] = useState<{ khoa: string; cu: string; moi: string } | null>(null);
  const [lanLui, setLanLui] = useState(0);   // Hoàn tác: ô vẽ lại theo chữ cũ
  const chung = daLuu.nay('chung', dto.nhanXetChung ?? '') ?? dto.nhanXetChung ?? '';
  const chuNay = (khoa: string) => { const [sid, m] = khoa.split('|'); return khoa === 'chung' ? chung : gopY(Number(sid), m)?.noiDung ?? ''; };
  const vua = vuaGhi && chuNay(vuaGhi.khoa) === vuaGhi.moi ? vuaGhi : null;
  /* `vuaLuu`: chữ đã lưu mà ô đang dựa vào (Hoàn tác: chữ mình vừa lưu); máy chủ thấy khác thì 409, giữ chữ người khác. */
  const datGop = async (sid: number, m: string, chu: string, vuaLuu?: string) => {
    const k = `${sid}|${m}`, goc = dto.em.find((e) => e.studentId === sid)?.gopY[m];
    if (chu) await api.put(`/ban-giao-gv/${dto.id}/gop-y`, { studentId: sid, mon: m, noiDung: chu, vuaLuu });
    else if (!(await api.post<{ ok: boolean }>(`/ban-giao-gv/${dto.id}/gop-y/go-chen`, { studentId: sid, mon: m, noiDung: vuaLuu })).ok) throw loiTrung();
    daLuu.dat(k, chu, goc?.noiDung ?? '', goc?.ghiLuc); invalidate('/my-work');
  };
  const luuGop = (sid: number, m: string) => async (chu: string, vuaLuu: string) => {
    const khoa = `${sid}|${m}`, cu = chuNay(khoa);
    try { await datGop(sid, m, chu, vuaLuu); } catch (e) { setVua((v) => (v?.khoa === khoa ? null : v)); throw e; }
    setDangGo((x) => (!x[khoa]?.trim() || x[khoa]!.trim() === chu ? { ...x, [khoa]: undefined } : x)); setVua({ khoa, cu, moi: chu });
  };
  const datChung = async (chu: string, vuaLuu?: string) => { await api.put(`/ban-giao-gv/${dto.id}/nhan-xet`, { nhanXetChung: chu, vuaLuu }); daLuu.dat('chung', chu, dto.nhanXetChung ?? ''); };
  const luuChung = async (chu: string, vuaLuu: string) => { const cu = chung; await datChung(chu, vuaLuu); setVua({ khoa: 'chung', cu, moi: chu }); };
  const hoanTacO = async () => {
    if (!vua) return;
    const { khoa, cu, moi } = vua, [sid, m] = khoa.split('|');
    try {
      if (khoa === 'chung') await datChung(cu, moi); else await datGop(Number(sid), m, cu, moi);
      hang.nen.nhan(khoa);
      setDangGo((x) => ({ ...x, [khoa]: undefined })); setVua(null); setLanLui((n) => n + 1);
      if (khoa !== 'chung') toiHvBg(Number(sid));
    } catch (e: any) {
      toast.push('error', e.message);
      if (e.status === 409) { setVua(null); reload(); }   // người khác đã sửa: hiện chữ mới
    }
  };
  const luiCua = (khoa: string) => (vua?.khoa === khoa ? () => void hoanTacO() : null);
  const denEm = (sid: number) => { setChon(sid); denHvBg(sid); };
  const denThieu = () => { const e = nhomBg.xep.find((x) => thieu.includes(x)); if (e) denEm(e.id); };
  /* Tab ở ô cuối của một HV: sang HV thiếu kế, hết thì tới nút chính. */
  const sangKe = (e: Em) => { nhomBg.onGo(e.id, false); const ke = hvThieuKe(nhomBg.xep, e, (x) => thieu.includes(x)); if (ke) denEm(ke.id); else toiNutBg(); };
  const baoChuaLuu = (n: number) => {
    const k = [...hang.chuaLuu.keys()][0] ?? '';
    if (k === 'chung') setMoChung(true); else if (k) denEm(Number(k.split('|')[0]));
    toast.push('error', t('Còn {n} ô chưa lưu được — chữ vẫn giữ. Rời ô để lưu lại; bấm Đóng lần nữa thì chữ ở ô lỗi sẽ mất.', { n }));
  };
  const dong = dongSauKhiLuu(hang, onClose, baoChuaLuu);
  /* N577: một nút cho mọi HV đủ góp ý, HV thiếu để lại; từ hai HV thì bỏ chọn được từng HV. */
  const doiChon = useDoiChon();
  const sanXn = viet && cho ? nhomBg.xep.filter((e) => !e.xacNhan && !conThieu(e.id)) : [];
  const coChon = sanXn.length > 1, chonXn = coChon ? sanXn.filter((e) => !doiChon.doi.has(e.id)) : sanXn;
  const caPhieu = viet && cho && !thieu.length && chonXn.length === sanXn.length;   // xác nhận xong là phiếu xong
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
      lamMoi(); setVua(null);
      baoXacNhanNhom(toast, r, r.conThieu ? t('còn {n} HV thiếu góp ý', { n: r.conThieu }) : null, async () => { const ht = await lui(r); lamMoi(); reload(); return ht; });
      /* Phiếu xong theo máy chủ (người khác có thể vừa đổi). Còn ô chưa lưu được, kể cả của HV khác: ở lại phiếu. */
      if (r.xong) { onDone?.(); if (diTiep && onTiep && !hang.chuaLuu.size) { onTiep(); return; } }
      reload();
      if (!hang.chuaLuu.size) setChon(nhomBg.xep.find((e) => thieu.includes(e))?.id ?? null);
    } catch (e: any) { toast.push('error', e.message); reload(); } finally { setBusy(false); }
  };
  /* HV nào cũng đã xác nhận mà phiếu còn mở (HV vừa rời lớp…) thì nút đóng phiếu. */
  const bamXn = (tiep = false) => { if (chonXn.length) void xacNhanNhom(chonXn, tiep); else if (thieu.length) denThieu(); else if (caPhieu) void xacNhan(tiep); };
  const haiNut = caPhieu && !!onTiep;
  const nutXn = viet && cho && <button type="button" id={haiNut ? undefined : ID_NUT_BG} className={`btn ${haiNut ? '' : 'btn-primary '}tabular-nums min-h-[44px] sm:min-h-0`} onClick={() => bamXn()} disabled={busy}
    aria-disabled={!chonXn.length && !caPhieu}>{chonXn.length ? t('Xác nhận {n} HV', { n: chonXn.length }) : caPhieu ? t('Xác nhận bàn giao') : t('Xác nhận')}</button>;

  /* Dòng phụ dưới tiêu đề: "a/b HV đã xác nhận", cùng câu với Bàn giao chuyển lớp (Đợt 77c). */
  const dongPhu = [
    <span key="hv" className={`tabular-nums ${lopMuc(mucTienDo(daXn, dto.tongHv, quaHan))}`}>{t('{a}/{b} HV đã xác nhận', { a: daXn, b: dto.tongHv })}</span>,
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
        trai: viet && cho && thieu.length > 0 ? <button type="button" className="chan-thieu" onClick={denThieu}>{t('Còn {n} HV thiếu', { n: thieu.length })}</button> : undefined,
        /* GD-4d (lời 36): còn việc kế → Xác nhận {n} HV · "Xác nhận · việc tiếp ›" (chính); phiếu xong → "Việc tiếp ›". */
        phu: haiNut ? nutXn : dto.nguoiXem.moLai ? <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => void moLai()} disabled={busy}>{t('Mở lại')}</button> : undefined,
        chinh: haiNut ? (
          <button type="button" id={ID_NUT_BG} className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => bamXn(true)} disabled={busy}>{t('Xác nhận · việc tiếp ›')}</button>
        ) : nutXn || (viet && onTiep && !cho ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={dongSauKhiLuu(hang, onTiep, baoChuaLuu, true)}>{t('Việc tiếp ›')}</button> : undefined),
      }}>
      <BaoViecChinh v={dto.viecChinh ?? null} />
      {quaHan && dto.hieuLuc <= h && <DongQuaHan ds={ds.map((e) => ({ tuDien: e.tuDien, tu: dto.hieuLuc }))} homNay={h} />}
      <div className="space-y-4 pt-3">
        {/* Người chỉ đọc: chỉ hiện khi có chữ (GV mới đọc trước không nhận phần này). */}
        {(viet || chung) && <section className="rounded-lg border" style={{ borderColor: 'var(--line)' }}>
          <button type="button" className="flex w-full items-center gap-2 border-0 bg-transparent px-3 py-2 text-left text-sm font-semibold text-slate-200" aria-expanded={moChung} onClick={() => setMoChung((x) => !x)}>
            <MuiChev noi mo={moChung} />
            <span>{t('Nhận xét chung cả lớp')} <span className="font-normal text-slate-500">{t('· tuỳ chọn')}{!chung && !moChung ? ` ${t('· chưa viết')}` : ''}</span></span>
          </button>
          {moChung && (
            <div className="px-3 pb-3">
              <OGopY key={lanLui} nhan={t('Nhận xét chung cả lớp')} batBuoc={false} giaTri={chung} docThoi={docThoi} rows={2} hang={hang} khoa="chung"
                onLuu={luuChung} onLui={luiCua('chung')} onLayMoi={reload} />
            </div>
          )}
        </section>}

        {!ds.length ? <p className="m-0 text-sm text-slate-400">{t('Không có HV cần bàn giao')}</p> : (
          <div className="bg-hv-ds">
            {nhomBg.xep.map((em, i) => {
              const n = nhomBg.nhomCua(em), dau = i === 0 || nhomBg.nhomCua(nhomBg.xep[i - 1]) !== n, mo = mot || em.id === chon;
              return (
              <Fragment key={em.id}>
              {dau && <DauNhomBg nhom={n} n={ds.filter((e) => nhomBg.nhomCua(e) === n).length} mo={moXong} onGap={n === 'xong' && !mot ? () => setGap(!moXong) : undefined}
                chu={n === 'xong' ? t('Đã xác nhận') : n === 'thieu' ? t('Thiếu nhận xét') : viet ? t('Chờ bạn xác nhận') : t('Chờ {ten} xác nhận', { ten: dto.nguoiLam ?? dto.nguoiCu.ten })} />}
              {(n !== 'xong' || moXong) && <HangHvBanGiao id={em.id} ten={em.ten} ngaySinh={em.ngaySinh} nhom={n} tt={docThoi && !cho && !dto.xacNhan ? null : tt(em)} mot={mot} mo={mo} onGo={nhomBg.onGo}
                vua={vua && vua.khoa.startsWith(`${em.id}|`) && <LuuBg onLui={() => void hoanTacO()} />}
                onMo={() => setChon(em.id === chon ? null : em.id)}
                chon={coChon && <OChonBg ten={em.ten} co={sanXn.includes(em)} chon={!doiChon.doi.has(em.id)} khoa={busy} onDoi={() => doiChon.bam(em.id)} />}>
                <KetQuaBg ten={t('Kết quả')} an luonCase tuDien={em.tuDien} daChup={!!em.xacNhan} />
                <section className="bg-kh">
                {dto.cot.map((c, j) => {
                  const g = gopY(em.id, c.mon), khoa = `${em.id}|${c.mon}`, cuoi = j === dto.cot.length - 1;
                  return (
                    <OGopY key={`${khoa}|${lanLui}`} nhan={c.ten} batBuoc docThoi={docThoi} giaTri={g?.noiDung ?? ''} rows={3}
                      aiGhi={g?.nguoiGhi ? `${g.nguoiGhi}${g.ghiLuc ? ` · ${ngayHan(g.ghiLuc)}` : ''}` : null}
                      placeholder={c.mon === 'gvcn' ? t('Tình hình chung, phụ huynh, ý thức…') : t('HV đang thế nào, cần chú ý gì')}
                      hang={hang} khoa={khoa} onLuu={luuGop(em.id, c.mon)} onGo={(chu) => setDangGo((x) => ({ ...x, [khoa]: chu }))} onLui={luiCua(khoa)} onLayMoi={reload} onTab={cuoi && cho && !em.xacNhan ? () => sangKe(em) : undefined}
                      nut={cuoi && coChon && sanXn.includes(em) && <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void xacNhanNhom([em])} disabled={busy}>{t('Chỉ xác nhận HV này')}</button>} />
                  );
                })}
                </section>
              </HangHvBanGiao>}
              </Fragment>
              );
            })}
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
