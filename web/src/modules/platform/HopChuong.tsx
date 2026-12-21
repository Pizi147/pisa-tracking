/**
 * THÔNG BÁO (PR-TB3 B2 — N209 4.2 · N211, mockup `thiet-ke/2026-12-12-nhac-viec/` khung ⑤–⑨): hộp dưới nút chuông = CHỈ tin liên quan tới mình, một danh sách.
 *  · Khối "Việc cần làm" cũ bỏ — việc gấp ở Nhắc việc (góc trái), đủ việc ở Công việc. Tin việc (giao, SOS, Khẩn…) là tin như mọi tin.
 *  · Một tin = các trường (`truongTin`): nhãn loại · (ai) · giờ / việc (đậm) / HV · lớp · hạn. ✓ từng tin, "Đã xem hết" + Hoàn tác (toast chung).
 *    Tin "Vi phạm mới" chưa xem cùng lớp (≥ 2) gom một dòng, tin vắng `vang_lop` tóm "n đã dời" — "⌄" mở từng em tại chỗ.
 *  · Gọn: 6 dòng mới nhất (chưa đọc trước) nhóm theo ngày + "+n tin cũ" · "Xem tất cả" — cùng hộp, cao hết màn, đầu nhóm ngày dính, giờ không đè chữ.
 *  · `/notifications` tải khi hộp MỞ (như trước).
 *  · N235 (mockup v40-c): 3 tab Tất cả · Đang theo dõi (số chưa đọc — đếm từ bản Tất cả, không request thêm) · Đã đánh dấu (tải khi chọn). Mỗi tin có nút đánh dấu;
 *    số chuông / "(n)" = tin MỚI từ lần mở chuông (Header ghi giờ mở), không còn báo số chưa đọc từ hộp lên.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../lib/session.tsx';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { LoiTaiNho } from '../../ui/ui.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { anGoiY, batDay, daAnGoiY, useDayTin } from '../../lib/dayTin.ts';
import {
  NHAN_NHOM_NGAY, duongThongBao, gomTinViPham, moDuocThongBao, nhomNgayTin, thoiGianThongBao, truongTin, addDaysIso,
  type DongViecChuong, type MucTin, type NhomNgayTin, type TruongTin, tenMonNgan, tuanLich } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Phần `/my-work` Header đọc (bản của badge ở App — panel hướng dẫn đếm việc). */
export type ViecChuong = { dong?: DongViecChuong[]; chiNhanh?: { id: number; code: string }[] };
/** Hộp gọn: bấy nhiêu dòng (mockup ⑤ — `ds.slice(0, 6)`). */
const SO_DONG_GON = 6;
/** PR-84: tin chuyển lớp / hạn Báo cáo PH mà thân tin nói điều chính (từ lớp nào sang lớp nào, tuần nào, hạn cũ) → hiện ở hàng phụ. */
const THAN_TIN = new Set(['lenh_doi', 'sap_nhan', 'bc_ph_han', 'tvv_lam_not', 'ban_giao_xong']);
const THU_TU_NGAY: NhomNgayTin[] = ['hom-nay', 'hom-qua', 'tuan-nay', 'truoc'];

/* Nét 16 × 16 (cùng bộ nút Nhắc việc): ✓ · ⌄ · ‹ · nhãn Khẩn (tia) / trả lại (mũi quay) / xong (✓). */
const Ic = ({ d, className = 'ic' }: { d: string; className?: string }) => (
  <svg aria-hidden className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const IC_CHECK = 'M3.5 8.5 6.5 11.5 12.5 4.5';
const IC_XUONG = 'M3.5 6 8 10.5 12.5 6';
const IC_LUI = 'M10 3.5 5.5 8l4.5 4.5';
const IC_PHAI = 'm6 3.5 4.5 4.5L6 12.5';
const IC_DD = 'M4.5 2.5h7v11L8 10.9l-3.5 2.6z';
const IC_MUC: Record<TruongTin['muc'], string | null> = { khan: 'M9.2 1 3 9.2h4L6.3 15 13 6.4H8.8z', tra: 'M6.5 4 2.5 8l4 4M2.5 8h7a4 4 0 0 1 4 4v1', ok: IC_CHECK, '': null };

/** Nhãn loại tin (chữ + nét theo màu — không chỉ màu). Pop-up tin mới (Nhắc việc) dùng chung. */
export function NhanLoaiTin({ loai, muc }: Pick<TruongTin, 'loai' | 'muc'>) {
  const d = IC_MUC[muc];
  return <span className={`tbc-loai${muc ? ` ${muc}` : ''}`}>{d && <Ic d={d} />}{loai}</span>;
}
/** Hàng ba: HV · lớp · hạn — mỗi trường một khối không gãy, hết chỗ thì xuống dòng (tên HV không cắt — N55). */
export function HangPhu({ ts }: { ts: readonly (string | null | undefined)[] }) {
  const ds = ts.filter(Boolean) as string[];
  return ds.length ? <span className="tbc-p">{ds.map((x, i) => <span key={i} className="m">{x}</span>)}</span> : null;
}

type TabChuong = 'tat-ca' | 'theo-doi' | 'danh-dau';

export function HopChuong({ onDong }: { onDong: () => void }) {
  const { session } = useSession();
  const nav = session?.nav;
  const navigate = useNavigate();
  const toast = useToast();
  const { homNay, nhan } = useNgayNghiepVu();
  /* Mỗi lần mở hộp (component gắn lại) tải lại — như trước. */
  const tatCa = useApi<any[]>('/notifications');
  const [tab, setTab] = useState<TabChuong>('tat-ca');
  const rieng = useApi<any[]>(tab === 'tat-ca' ? null : `/notifications?tab=${tab}`);
  const tb = tab === 'tat-ca' ? tatCa : rieng;
  /* Đánh dấu vừa lưu (id → có/không): đổi tại chỗ, không tải lại danh sách; bỏ đánh dấu ở tab Đã đánh dấu → tin rời tab. */
  const [ddDoi, setDdDoi] = useState<Record<number, boolean>>({});
  const coDd = (n: any) => ddDoi[n.id] ?? !!n.danh_dau;
  const [xemTatCa, setXemTatCa] = useState(false);
  /* Đổi màn trong hộp gỡ nút vừa bấm → đưa focus sang nút tương ứng của màn mới (Esc / Tab vẫn trong hộp). Lần gắn đầu không đụng focus. */
  const nutLai = useRef<HTMLButtonElement>(null), nutTatCa = useRef<HTMLButtonElement>(null), daDoiMan = useRef(false);
  useEffect(() => { if (daDoiMan.current) (xemTatCa ? nutLai : nutTatCa).current?.focus(); }, [xemTatCa]);
  const doiMan = (v: boolean) => { daDoiMan.current = true; setXemTatCa(v); };

  /* OV-11f (CA1-2, Q9): Góc nhìn khác vai gốc → chỉ tin vai đang chọn mở được; không đánh dấu đọc tin không mở được. */
  const gn = session?.gocNhin;
  const gocKhac = !!gn?.dangChon && gn.dangChon !== gn.vaiGoc;
  const moDuoc = (n: any) => moDuocThongBao(n, nav ?? {});
  const loc = (xs: any[] | null | undefined) => (xs ?? []).filter((n) => !gocKhac || moDuocThongBao(n, nav ?? {}));
  const dsTatCa = useMemo(() => loc(tatCa.data), [tatCa.data, gocKhac, nav]);   // eslint-disable-line react-hooks/exhaustive-deps -- loc chỉ đọc gocKhac / nav
  const ds = useMemo(() => (tab === 'tat-ca' ? dsTatCa : loc(rieng.data).filter((n) => tab !== 'danh-dau' || (ddDoi[n.id] ?? true))),
    [tab, dsTatCa, rieng.data, ddDoi, gocKhac, nav]);   // eslint-disable-line react-hooks/exhaustive-deps -- loc chỉ đọc gocKhac / nav
  /* Số đầu hộp = chưa đọc (Tất cả, như trước); số tab Đang theo dõi = chưa đọc có cờ `theo_doi` trong cùng bản. */
  const chuaDoc = dsTatCa.filter((n) => !n.read_at).length;
  const chuaTheoDoi = dsTatCa.filter((n) => !n.read_at && n.theo_doi).length;
  /* Đọc xong ở một tab: tải lại tab đó; đang ở tab riêng thì tải lại cả Tất cả (số đầu hộp + số tab Đang theo dõi). */
  const taiLai = () => { tb.reload(); if (tab !== 'tat-ca') tatCa.reload(); };

  const moTin = async (n: any) => {
    if (!moDuoc(n)) { toast.push('error', t('Mở ở vai gốc (đổi Góc nhìn trong menu tài khoản).')); return; }
    try { await api.post(`/notifications/${n.id}/read`); } catch { /* đọc chưa ghi được: vẫn mở đúng chỗ — lần sau tin còn chấm */ }
    const den = duongThongBao(n);
    if (den) navigate(den); else toast.push('info', t('Tin này không có trang để mở.'));
    onDong();
  };
  /* GD-19: "Đã xem hết" = đánh dấu ĐÚNG các tin đang thấy (≤ 200, một lệnh) → Hoàn tác 10 giây bỏ đọc đúng các tin đó (`/notifications/bo-doc`). */
  const docHet = async () => {
    const ids = ds.filter((n) => !n.read_at).map((n) => n.id).slice(0, 200);
    if (!ids.length) return;
    try {
      await api.post('/notifications/doc-nhieu', { ids });
      taiLai();
      (xemTatCa ? nutLai : nutTatCa).current?.focus();   // nút vừa bấm biến mất → focus không rơi ra ngoài hộp
      toast.hoanTac(t('Đã xem hết {n} tin', { n: ids.length }), () => {
        void api.post('/notifications/bo-doc', { ids }).then(taiLai, (e: any) => toast.push('error', e?.message || t('Chưa hoàn tác được — thử lại.')));
      }, { key: 'chuong-xem-het' });
    } catch (e: any) { toast.push('error', e?.message || t('Chưa đánh dấu đã đọc được — thử lại.')); }
  };
  /* ✓ một tin / cả nhóm gom: chỉ đánh dấu đã xem, không mở. */
  const daXem = async (ns: any[]) => {
    try {
      await api.post('/notifications/doc-nhieu', { ids: ns.map((n) => n.id) });
      taiLai();
    } catch (e: any) { toast.push('error', e?.message || t('Chưa đánh dấu đã đọc được — thử lại.')); }
  };
  /* N235: đánh dấu / bỏ — lưu một câu, đổi tại chỗ (Tất cả + Đã đánh dấu đọc chung `ddDoi`). */
  const danhDau = async (n: any) => {
    const co = !coDd(n);
    try {
      await api.post(`/notifications/${n.id}/danh-dau`, { co });
      setDdDoi((d) => ({ ...d, [n.id]: co }));
      if (tab !== 'danh-dau') invalidate('/notifications?tab=danh-dau');   // bản tab đã xem (≤ 10 s) không dùng lại — mở tab thì tải mới
      else if (!co) document.querySelector<HTMLElement>('.tbc-hop [role=tab][aria-selected=true]')?.focus();   // tin rời tab → focus không rơi ra ngoài hộp
    } catch (e: any) { toast.push('error', e?.message || t('Không lưu được đánh dấu — thử lại.')); }
  };
  const [moGom, setMoGom] = useState<string | null>(null);

  /* Giờ: Hôm nay / Hôm qua chỉ "HH:mm" (ngày ở đầu nhóm); Tuần này / Trước đó "dd/mm HH:mm". */
  const gio = (iso: string, k: NhomNgayTin) => thoiGianThongBao(iso, k === 'hom-qua' ? addDaysIso(homNay, -1) : homNay);
  const nutXem = (nhanSr: string, ns: any[]) => (
    <button type="button" className="tbc-vuong" aria-label={t('Đã xem: {x}', { x: nhanSr })} title={t('Đã xem')} onClick={() => { void daXem(ns); }}><Ic d={IC_CHECK} /></button>
  );
  /* Chỗ ✓ giữ nguyên khi tin đã đọc (nút đánh dấu không xê dịch giữa các dòng). */
  const choXem = <span aria-hidden className="tbc-cho" />;
  const nutDd = (n: any, nhanSr: string) => {
    const co = coDd(n);
    return (
      <button type="button" className="tbc-vuong tbc-dd" aria-pressed={co} title={co ? t('Bỏ đánh dấu') : t('Đánh dấu')}
        aria-label={`${co ? t('Bỏ đánh dấu') : t('Đánh dấu')}: ${nhanSr}`} onClick={() => { void danhDau(n); }}><Ic d={IC_DD} /></button>
    );
  };
  const nutMo = (khoa: string, nhanSr: string) => {
    const mo = moGom === khoa;
    return (
      <button type="button" className="tbc-vuong tbc-mo-rong" aria-expanded={mo} aria-label={mo ? t('Thu gọn {x}', { x: nhanSr }) : t('Mở {x}', { x: nhanSr })}
        onClick={() => setMoGom(mo ? null : khoa)}><Ic d={IC_XUONG} /></button>
    );
  };

  const tin = (n: any, k: NhomNgayTin) => {
    const x = truongTin(n);
    /* "Không xử lý" / TL-2 lý do trả lại (lời 48) · N312 ②: kết quả họp vừa ghi (giờ họp) — ô trống thì máy chủ ghi "Hoàn thành", nhãn tin đã nói. */
    const lyDo = (n.kind === 'discipline_de_biet' || n.kind === 'tra_lai_vi_pham' || (/^gv:meeting:\d+:ket_qua:/.test(n.dedup_key ?? '') && n.body !== 'Hoàn thành')) && n.body ? dich(n.body) : null;
    /* N234 PR-C (v40-b b6): tin sáng theo dõi Báo cáo PH — hàng ba = mã lớp thiếu (thân tin "A, B, C +k lớp"). */
    const phu = n.kind === 'bc_ph_dot' && n.body ? dich(n.body).split(/, | (?=\+)/)
      : THAN_TIN.has(n.kind) && n.body ? [x.hv, dich(n.body)] : [x.hv, x.lop, x.han ? t('hạn {d}', { d: x.han }) : null];
    const sr = `${n.read_at ? '' : t('Chưa đọc: ')}${x.loai}${x.ai ? ` · ${x.ai}` : ''}: ${x.viec}${phu.filter(Boolean).map((p) => ` · ${p}`).join('')}${lyDo ? ` · ${lyDo}` : ''}`;
    return (
      <li key={n.id} className={`tbc-dong${n.read_at ? '' : ' chua'}`}>
        <button type="button" className="tbc-mo" onClick={() => { void moTin(n); }} aria-label={`${sr}, ${gio(n.created_at, k)}`}>
          <span aria-hidden className="c" />
          <span className="tbc-than">
            <span className="tbc-tren"><NhanLoaiTin loai={x.loai} muc={x.muc} />{x.ai && <span className="tbc-ai">{x.ai}</span>}<time title={nhan(homNay, n.created_at)}>{gio(n.created_at, k)}</time></span>
            <span className="tbc-v ten-hv"><b>{x.viec}</b></span>
            <HangPhu ts={phu} />
            {lyDo && <span className="tbc-ly">«{lyDo}»</span>}
          </span>
        </button>
        <span className="tbc-nut">{n.read_at ? choXem : nutXem(x.viec, [n])}{nutDd(n, x.viec)}</span>
      </li>
    );
  };
  /* Nhóm "n vi phạm mới · lớp": bấm dòng = tab Ý thức của lớp (qua tin đầu); ⌄ = từng em tại chỗ; ✓ = xem cả nhóm. */
  const nhomTin = (lop: string, ns: any[], k: NhomNgayTin) => {
    const ten = ns.map((n) => truongTin(n).viec.split(' · ')[0]).join(' · ');
    const nhanSr = t('{n} vi phạm mới · {lop}', { n: ns.length, lop });
    return (
      <li key={`gom:${lop}`} className="tbc-dong chua">
        <button type="button" className="tbc-mo" onClick={() => { void moTin(ns[0]); }} aria-label={`${nhanSr}: ${ten}, ${gio(ns[0].created_at, k)}`}>
          <span aria-hidden className="c" />
          <span className="tbc-than">
            <span className="tbc-tren"><NhanLoaiTin loai={t('{n} vi phạm mới', { n: ns.length })} muc="tra" /><time>{gio(ns[0].created_at, k)}</time></span>
            <span className="tbc-v ten-hv"><b>{ten}</b></span>
            <HangPhu ts={[lop]} />
          </span>
        </button>
        <span className="tbc-nut">{nutMo(`gom:${lop}`, nhanSr)}{nutXem(nhanSr, ns)}</span>
        {moGom === `gom:${lop}` && <ul className="tbc-mo-ds">{ns.map((n) => tin(n, k))}</ul>}
      </li>
    );
  };
  /*
   * BPXL-2 (N57, mockup v22 K3): tin "n em vắng · lớp · tuần" — MỘT tin mỗi lớp × tuần (máy chủ `tinVang.ts` gộp). Việc = tóm "3 đã dời · 1 đã huỷ"
   * (tên HV không bị cắt); ⌄ = từng em tại chỗ; bấm dòng = Kế hoạch Test lọc đúng lớp. Chỉ để biết — không việc, không chữ "xếp lại".
   */
  const tinVang = (n: any, k: NhomNgayTin) => {
    let d: { soEm: number; lop: string; tuan: string; em: Array<{ ten: string; mt: number; kn: string[]; huy: boolean; tuanMoi: string | null; luc: string | null }> };
    try { d = JSON.parse(n.body); } catch { return tin(n, k); }
    const nhanLoai = t('{n} HV vắng', { n: d.soEm });
    const tuan = tuanLich(d.tuan, homNay);
    const doi = d.em.filter((e) => !e.huy), huy = d.em.length - doi.length;
    const tuanDoi = [...new Set(doi.map((e) => e.tuanMoi))];
    const tom = !huy && doi.length > 1 && tuanDoi.length === 1 && tuanDoi[0] ? t('cả {n} đã dời sang {tuan}', { n: doi.length, tuan: tuanLich(tuanDoi[0], homNay) })
      : [doi.length ? t('{n} đã dời', { n: doi.length }) : null, huy ? t('{n} đã huỷ', { n: huy }) : null].filter(Boolean).join(' · ');
    const chuEm = (e: (typeof d.em)[number]) => `MT${e.mt} · ${e.huy ? t('vắng lần 2 · đã huỷ')
      : t('{x} vắng · đã dời sang {tuan}', { x: e.kn.map((kn) => tenMonNgan(null, kn)).join(' '), tuan: e.tuanMoi ? tuanLich(e.tuanMoi, homNay) : '—' })}`;
    const nhanSr = `${nhanLoai} · ${d.lop} · ${tuan}`;
    return (
      <li key={n.id} className={`tbc-dong${n.read_at ? '' : ' chua'}`}>
        <button type="button" className="tbc-mo" onClick={() => { void moTin(n); }} aria-label={`${n.read_at ? '' : t('Chưa đọc: ')}${nhanSr}: ${tom}, ${gio(n.created_at, k)}`}>
          <span aria-hidden className="c" />
          <span className="tbc-than">
            <span className="tbc-tren"><NhanLoaiTin loai={nhanLoai} muc="" /><time title={nhan(homNay, n.created_at)}>{gio(n.created_at, k)}</time></span>
            <span className="tbc-v"><b>{tom}</b></span>
            <HangPhu ts={[d.lop, tuan]} />
          </span>
        </button>
        <span className="tbc-nut">{nutMo(`vang:${n.id}`, nhanSr)}{n.read_at ? choXem : nutXem(nhanSr, [n])}{nutDd(n, nhanSr)}</span>
        {moGom === `vang:${n.id}` && (
          <ul className="tbc-mo-ds">
            {d.em.map((e, i) => (
              <li key={i} className="tbc-em">
                <span className="tbc-tren"><b className="ten-hv">{e.ten}</b>{e.luc && <time>{thoiGianThongBao(e.luc, homNay)}</time>}</span>
                <span className="tbc-p"><span className="m">{chuEm(e)}</span></span>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };
  /* N295 ㉕: một lượt chuyển nhiều HV = MỘT tin (thân JSON, mỗi HV một dòng); còn một HV thì hiện như tin thường. */
  const tinLuot = (n: any, k: NhomNgayTin) => {
    let ds: Array<{ sid: number; hv: string; tin: Record<string, string> }>;
    try { ds = JSON.parse(n.body).ds; } catch { return tin(n, k); }
    const x = truongTin(n), ten = ds.map((d) => d.hv).join(' · ');
    const chu = (d: (typeof ds)[number]) => Object.values(d.tin).flatMap((c) => dich(c).split(' · '));
    const mot = ds.length === 1, nhanSr = `${x.loai} · ${x.viec}`;
    return (
      <li key={n.id} className={`tbc-dong${n.read_at ? '' : ' chua'}`}>
        <button type="button" className="tbc-mo" onClick={() => { void moTin(n); }} aria-label={`${n.read_at ? '' : t('Chưa đọc: ')}${nhanSr}: ${mot ? chu(ds[0]).join(' · ') : ten}, ${gio(n.created_at, k)}`}>
          <span aria-hidden className="c" />
          <span className="tbc-than">
            <span className="tbc-tren"><NhanLoaiTin loai={mot ? x.loai : nhanSr} muc="" /><time title={nhan(homNay, n.created_at)}>{gio(n.created_at, k)}</time></span>
            <span className="tbc-v ten-hv"><b>{ten}</b></span>
            {mot && <HangPhu ts={chu(ds[0])} />}
          </span>
        </button>
        <span className="tbc-nut">{!mot && nutMo(`luot:${n.id}`, nhanSr)}{n.read_at ? choXem : nutXem(nhanSr, [n])}{nutDd(n, nhanSr)}</span>
        {!mot && moGom === `luot:${n.id}` && (
          <ul className="tbc-mo-ds">
            {ds.map((d) => (
              <li key={d.sid} className="tbc-em"><b className="ten-hv">{d.hv}</b><HangPhu ts={chu(d)} /></li>
            ))}
          </ul>
        )}
      </li>
    );
  };
  const motMuc = (m: MucTin<any>, k: NhomNgayTin) => ('tin' in m ? (m.tin.kind === 'vang_lop' ? tinVang(m.tin, k) : m.tin.kind === 'cl_luot' ? tinLuot(m.tin, k) : tin(m.tin, k)) : nhomTin(m.lop, m.ds, k));

  const muc = useMemo(() => gomTinViPham(ds), [ds]);
  /* Hộp gọn chỉ cắt 6 dòng ở Tất cả; tab Đang theo dõi / Đã đánh dấu hiện đủ (mockup C3, C4). */
  const hien = xemTatCa || tab !== 'tat-ca' ? muc : muc.slice(0, SO_DONG_GON);
  const conLai = muc.length - hien.length;
  const theoNgay = new Map<NhomNgayTin, MucTin<any>[]>();
  for (const m of hien) {
    const k = nhomNgayTin(('tin' in m ? m.tin : m.ds[0]).created_at, homNay);
    theoNgay.set(k, [...(theoNgay.get(k) ?? []), m]);
  }
  /* Hôm nay / Hôm qua: kèm ngày "dd/mm" ở đầu nhóm (mockup ⑤). */
  const ngayNhom = (k: NhomNgayTin) => {
    const d = k === 'hom-nay' ? homNay : k === 'hom-qua' ? addDaysIso(homNay, -1) : null;
    return d ? ` · ${d.slice(8, 10)}/${d.slice(5, 7)}` : '';
  };

  const tieuDe = xemTatCa ? t('Tất cả thông báo') : t('Thông báo');
  return (
    <div role="dialog" aria-label={tieuDe} className={`tbc-hop${xemTatCa ? ' tat-ca' : ''}`}>
      <div className="tbc-dau">
        {xemTatCa && <button type="button" className="tbc-vuong tbc-quay" onClick={() => doiMan(false)} ref={nutLai} aria-label={t('Về thông báo mới')}><Ic d={IC_LUI} /></button>}
        <h2>{tieuDe}</h2>
        {chuaDoc > 0 && <span className="tbc-so" aria-label={t('{n} chưa đọc', { n: chuaDoc })}>{chuaDoc > 99 ? '99+' : chuaDoc}</span>}
        <span className="phai">
          {chuaDoc > 0 && <button type="button" className="tbc-nut-chu" onClick={() => { void docHet(); }}>{t('Đã xem hết')}</button>}
          <button type="button" className="tbc-vuong" aria-label={t('Đóng')} onClick={onDong}>✕</button>
        </span>
      </div>
      <HangTab<TabChuong> ariaLabel={t('Loại thông báo')} className="tbc-tabs" value={tab} onChange={(k) => { setTab(k); setMoGom(null); }}
        tabs={[{ key: 'tat-ca', label: t('Tất cả') }, { key: 'theo-doi', label: t('Đang theo dõi'), so: chuaTheoDoi }, { key: 'danh-dau', label: t('Đã đánh dấu') }]} />
      {tb.error ? <LoiTaiNho chu={t('Không tải được thông báo.')} onRetry={tb.reload} className="tbc-loi" />
        : !tb.data ? <div className="tbc-tai" aria-busy="true"><i /><i /><i /><i /><i /><i /></div>
        : !ds.length ? (tab === 'danh-dau'
          ? (
            <div className="tbc-rong-dd">
              <Ic d={IC_DD} />
              <b>{t('Chưa đánh dấu tin nào')}</b>
              <p>{t('Bấm')} <Ic d={IC_DD} className="ic nho" /><span className="sr-only">{t('nút đánh dấu')}</span> {t('ở một tin để giữ lại xem sau. Tin đã đánh dấu không bị dọn.')}</p>
            </div>
          )
          : <p className="tbc-rong">{t('Chưa có thông báo')}</p>)
        : (
          <ul className="tbc-ds">
            {THU_TU_NGAY.filter((k) => theoNgay.get(k)?.length).map((k) => [
              <li key={`n:${k}`} className="tbc-nhom" role="presentation"><b>{NHAN_NHOM_NGAY[k]}</b>{ngayNhom(k)}</li>,
              ...theoNgay.get(k)!.map((m) => motMuc(m, k)),
            ])}
          </ul>
        )}
      {!xemTatCa && tb.data && ds.length > 0 && (
        <div className="tbc-chan">
          <span className="lb">{conLai > 0 ? t('+{n} tin cũ', { n: conLai }) : ''}</span>
          <button type="button" className="tbc-nut-chu" onClick={() => doiMan(true)} ref={nutTatCa}>{t('Xem tất cả')} <Ic d={IC_PHAI} /></button>
        </div>
      )}
      <GoiYDay />
    </div>
  );
}

/** S5 PR 2 (mockup ①): dòng gợi ý bật thông báo đẩy ở đáy hộp chuông — chỉ khi máy này chưa bật, chưa chặn, chưa ẩn. iPhone chưa thêm vào Màn hình chính → "Bật" mở Hồ sơ (có hướng dẫn). */
function GoiYDay() {
  const { session } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const uid = session?.authenticated ? session.user?.id : undefined;
  const tt = useDayTin(uid);
  const [an, setAn] = useState(daAnGoiY);
  if (an || !uid || (tt !== 'chua' && tt !== 'ios' && tt !== 'loi' && tt !== 'dang')) return null;
  const bat = () => {
    if (tt === 'ios') { navigate('/ho-so-ca-nhan'); return; }
    void batDay(uid).then((v) => {
      if (v === 'bat') toast.push('ok', t('Đã bật thông báo trên máy này'));
      else if (v === 'chan' || v === 'loi') toast.push('error', v === 'chan' ? t('Trình duyệt đang chặn thông báo của PISA.') : t('Chưa bật được. Thử lại.'));
    });
  };
  return (
    <div className="chv-day">
      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
      <span>{t('Nhận thông báo cả khi không mở PISA')}</span>
      <button type="button" className="chv-day-bat" disabled={tt === 'dang'} onClick={bat}>{t('Bật')}</button>
      <button type="button" className="chv-day-x" aria-label={t('Ẩn gợi ý')} onClick={() => { anGoiY(); setAn(true); }}>✕</button>
    </div>
  );
}
