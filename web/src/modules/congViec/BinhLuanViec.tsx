/**
 * N194 (chủ SP 10/12, mockup `thiet-ke/v38/binh-luan.html`): BÌNH LUẬN + TRẢ LỜI trong MỌI panel việc — một khối, đặt ngay trên Nhật ký (panel lô: cuối thân).
 * Ai mở được việc thì đọc + viết (máy chủ cùng cổng đọc việc). Trả lời MỘT tầng. Sửa (N635): chỉ của mình, Huỷ · Lưu;
 * rời ô không lưu, không đóng, chữ dở giữ như ô bình luận mới. Lưu kèm `suaLuc` đã thấy, nơi khác vừa sửa → 409, chữ dở còn. "đã sửa" bấm được → các lần sửa.
 * Xoá mềm + Hoàn tác (người viết · Quản trị). Gửi lỗi → chữ còn nguyên, "Gửi lại". `?bl=<id>` (chuông) → cuộn tới + tô nhẹ.
 * Tốc độ: MỘT GET khi mở panel; gửi / sửa / xoá chỉ thay dòng vừa đổi (không tải lại danh sách, không đụng `/my-work`).
 * N197: gõ "@" (ô mới · trả lời · sửa) → danh sách người nhắc được (MỘT GET lần đầu gõ "@", lọc không dấu ở web); ↑↓ Enter chọn, Esc đóng. Tên chèn ĐẬM
 * ("**@Tên**" — đọc lại tự đậm). Gửi kèm `nhac`; người chưa xem được việc vào Theo dõi → "Đã thêm {tên} vào theo dõi · Hoàn tác" dưới ô.
 */
import { createContext, useContext, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { boDau } from '@shared/huongDan/kieu.ts';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { AnhNguoi } from '../../ui/AnhNguoi.tsx';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { useSearchParams } from 'react-router-dom';
import { CAM_XUC, ROLE_LABEL, TRAN_CHU_DAI, noiCau, type CamXuc, type LoaiCamXuc, type Role } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { ApiError, api } from '../../lib/api.ts';
import { useApi, ngheBanMoi } from '../../lib/useApi.ts';
import { ChuNhe, OSoan } from '../../ui/ChuDinhDang.tsx';
import { HangAnh, boAnhVuaDan, useAnhO, type AnhO, type TepO } from '../../ui/HangAnh.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { MenuDong, MucDauPanel } from '../../ui/MenuDong.tsx';
import { traLaiO, useNhap } from '../../ui/KhungPanel.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { NUT_DONG } from '../../ui/khungPanelChung.ts';
import { lucVn } from './gioVn.ts';
import { soDong } from './soDong.ts';
import { CamXucBinhLuan } from './CamXucBinhLuan.tsx';
/** Ref ổn định: chỉ cuộn một lần khi câu lỗi hiện (không cuộn lại mỗi lần vẽ). */
const cuonVaoTam = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });

export type LoaiBinhLuan = string;   // khoá việc máy chủ: loại khối giao việc · 'van_hanh' · 'case'
type Dong = {
  id: number; chaId: number | null; nguoi: { id: number; ten: string | null; vai: string | null };
  noiDung: string | null; taoLuc: string; suaLuc: string | null; traLoi: string | null; cuaToi: boolean; xoaDuoc: boolean;
  /** N244: ảnh của bình luận (`task_comment`, khối `noi_dung`) — cùng lượt đọc danh sách. */ tep: TepO[];
  /** N360 */ camXuc: CamXuc[];
  /** N635: có bản cũ để xem lại (nội dung chỉ tải khi bấm "đã sửa"). */ coBanCu: boolean;
};
/** Chữ sửa dở của một bình luận + `suaLuc` lúc bắt đầu sửa. */
type NhapSua = { chu: string; suaLuc: string | null };
/** N360: danh sách cảm xúc sau khi CHÍNH MÌNH thả / bỏ `loai` — hiện ngay, trước khi máy chủ trả lời. */
const datToi = (cx: readonly CamXuc[], loai: LoaiCamXuc, bat: boolean): CamXuc[] => CAM_XUC.flatMap(([k]) => {
  const x = cx.find((y) => y.loai === k) ?? { loai: k, n: 0, toi: false, ten: [] };
  const y = k !== loai || x.toi === bat ? x : { ...x, toi: bat, n: x.n + (bat ? 1 : -1) };
  return y.n ? [y] : [];
});

/** N244: hàng ảnh của MỘT bình luận (hook theo dòng) — `children` nhận ô ảnh để ô sửa dùng chung. */
function AnhDong({ d, onDoi, children }: { d: Dong; onDoi: () => void; children: (o: AnhO) => ReactNode }) {
  const o = useAnhO({ ownerType: 'task_comment', ownerId: d.id, khoi: 'noi_dung', tenO: t('Bình luận'), tep: d.tep, onDoi });
  return <>{children(o)}</>;
}
const goCuaToi = (d: Dong) => () => d.cuaToi;   // gỡ ảnh bình luận: chỉ người viết (máy chủ kiểm lại)

const VAI_NGAN: Record<string, string> = { system_admin: t('Quản trị'), teacher: t('GV'), consultant: t('TVV'), scheduler: 'CVXL' };
const vaiNgan = (v: string | null) => (v ? VAI_NGAN[v] ?? ROLE_LABEL[v as Role] ?? '' : '');
const luc = (iso: string) => {
  const s = lucVn(iso);
  return s.slice(0, 8) === lucVn(new Date().toISOString()).slice(0, 8) ? `${t('Hôm nay')} ${s.slice(9)}` : s;
};
const trong = (s: string) => !s.trim();

type Nguoi = { id: number; ten: string | null; vai?: string | null };
type O = 'moi' | 'tra' | `sua-${number}`;
/** Chữ ngay trước con trỏ có dạng "…@abc" (đầu ô / sau khoảng trắng)? → { nút chữ, vị trí "@", chữ lọc }. */
function timAt(): { node: Text; tu: number; q: string } | null {
  const s = window.getSelection();
  if (!s?.isCollapsed || s.anchorNode?.nodeType !== Node.TEXT_NODE) return null;
  const node = s.anchorNode as Text;
  const m = /(?:^|\s)@([^@\n]{0,30})$/.exec(node.data.slice(0, s.anchorOffset));
  return m ? { node, tu: s.anchorOffset - m[1].length - 1, q: m[1] } : null;
}
const loc = (ds: readonly Nguoi[], q: string) => {
  const k = boDau(q).toLowerCase().trim();
  return ds.filter((n) => !k || boDau(n.ten ?? '').toLowerCase().includes(k)).slice(0, 8);
};
/** Người đã chọn mà tên còn trong chữ → id gửi máy chủ. */
const nhacCua = (chu: string, chon: readonly Nguoi[]) => [...new Set(chon.filter((n) => n.ten && chu.includes(`@${n.ten}`)).map((n) => n.id))];

/** N635: các lần sửa của một bình luận, mới nhất trên cùng; mỗi lần so bản trước với bản sau theo dòng. Tải khi mở. */
function CacLanSua({ id, neo, onDong }: { id: number; neo: RefObject<HTMLElement | null>; onDong: () => void }) {
  const { data, error, reload } = useApi<{ hien: string; ban: { chu: string; luc: string }[] }>(`/binh-luan/${id}/ban-cu`);
  const than = useRef<HTMLDivElement>(null);
  useEffect(() => { than.current?.focus({ preventScroll: true }); }, []);
  const ban = data?.ban ?? [];
  return (
    <HopNeo neo={neo} nhan={t('Các lần sửa')} rong={480} lop="bl-su" ngayDuoi onNgoai={onDong}>
      <div ref={than} tabIndex={0} role="group" aria-label={t('Các lần sửa')} className="bl-su-than">
        {error && !data ? <p className="bl-goi" role="alert">{t('Chưa tải được các lần sửa.')} <button type="button" className="link" onClick={reload}>{t('Thử lại')}</button></p>
          : !data ? <p className="bl-goi" role="status">{t('Đang tải…')}</p>
          : ban.map((b, i) => (
            <section key={b.luc}>
              <h5><time dateTime={b.luc}>{luc(b.luc)}</time></h5>
              {soDong(b.chu, ban[i + 1]?.chu ?? data.hien).filter((x) => x.chu.trim()).map((x, j) => (
                <div key={j} className={`bl-su-dong ${x.k}`}><span aria-hidden>{x.k === 'bo' ? '−' : x.k === 'them' ? '+' : ''}</span>
                  <div>{x.k !== 'giu' && <span className="sr-only">{x.k === 'bo' ? t('Bỏ') : t('Thêm')}: </span>}<ChuNhe chu={x.chu} /></div></div>))}
            </section>)).reverse()}
      </div>
    </HopNeo>
  );
}
/** "đã sửa" bấm được: hộp ngay dưới chữ. */
function NutDaSua({ id }: { id: number }) {
  const [mo, setMo] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  return <><button ref={nut} type="button" className="link bl-da-sua" aria-haspopup="dialog" aria-expanded={mo} onClick={() => setMo((x) => !x)}>{t('đã sửa')}</button>
    {mo && <CacLanSua id={id} neo={nut} onDong={() => setMo(false)} />}</>;
}

/** N635: ô sửa một bình luận (kể cả trả lời). Nơi gọi giữ chữ dở; ô này chỉ giữ "đang lưu" và câu lỗi. */
function OSua({ d, ao, chu, onChu, onLuu, onHuy, phim, roi, children }: {
  d: Dong; ao: AnhO; chu: string; onChu: (v: string) => void; onLuu: () => Promise<void>; onHuy: () => void;
  /** Phím của danh sách "@"; true = đã xử lý. */ phim: (e: KeyboardEvent<HTMLDivElement>) => boolean; roi: () => void; children: ReactNode;
}) {
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const o = useId();
  useEffect(() => { const x = document.getElementById(o); if (x) { x.focus({ preventScroll: true }); window.getSelection()?.selectAllChildren(x); window.getSelection()?.collapseToEnd(); } }, [o]);
  const doi = chu !== d.noiDung;
  const luuDuoc = (doi ? !trong(chu) && chu.length <= TRAN_CHU_DAI : ao.coMoi) && !ao.dang.some((x) => x.tt === 'tai') && !dang;
  const luu = async () => {
    if (!luuDuoc) return;
    setDang(true); setLoi(null);
    try { await onLuu(); } catch (e) { setLoi((e as Error).message || t('Không lưu được.')); setDang(false); }
  };
  return (<>
    <OSoan id={o} anh={{ o: ao, coTheGo: goCuaToi(d) }} value={chu} onChange={(v) => { onChu(v); setLoi(null); }} ariaLabel={t('Sửa bình luận')} thap toiDa={TRAN_CHU_DAI} readOnly={dang}
      invalid={!!loi} describedBy={loi ? `${o}-loi` : undefined} onBlur={roi}
      onKeyDown={(e) => {
        if (phim(e)) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!dang) onHuy(); }
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); void luu(); }
      }}
      cuoiThanh={<><button type="button" className="btn btn-sm" disabled={dang} onClick={onHuy}>{t('Huỷ')}</button>
        <button type="button" className="btn btn-primary btn-sm" disabled={!luuDuoc} aria-busy={dang || undefined} onClick={() => void luu()}>{dang ? t('Đang lưu…') : t('Lưu')}</button></>} />
    {loi && <p className="bl-loi" id={`${o}-loi`} role="alert" ref={cuonVaoTam}>{noiCau(loi, t('Chữ còn nguyên.'))}</p>}
    {children}
  </>);
}

/** `id` null (việc chưa có / đang tải) → không vẽ. */
/** N368 ④: hồ sơ "Chỉ xem" — trong lúc chờ danh sách thì chưa vẽ ô viết. Viết được hay không do máy chủ trả theo từng việc (`chiDoc`). */
export const BinhLuanChiDoc = createContext(false);
export function BinhLuanViec({ loai, id }: { loai: LoaiBinhLuan; id: number | null | undefined }) {
  return id ? <KhoiBinhLuan key={`${loai}:${id}`} loai={loai} id={id} /> : null;
}

function KhoiBinhLuan({ loai, id }: { loai: string; id: number }) {
  const { data, error, setData: setKq, reload } = useApi<{ chiDoc: boolean; ds: Dong[] }>(`/binh-luan/${loai}/${id}`);
  const choDoc = useContext(BinhLuanChiDoc), chiDoc = data?.chiDoc ?? choDoc;
  const setDs = (f: (ds: Dong[]) => Dong[]) => setKq((d) => ({ chiDoc: d?.chiDoc ?? choDoc, ds: f(d?.ds ?? []) }), true);
  const toast = useToast();
  const [params] = useSearchParams();
  const [to, setTo] = useState<number | null>(() => Number(params.get('bl')) || null);
  const [moi, setMoi, daGuiMoi] = useNhap<string>(`bl-moi`, '');
  const [tra, setTra] = useState<{ luong: number; dong: number; ten: string | null } | null>(null);
  const [chuTra, setChuTra, daGuiTra] = useNhap<string>(`bl-tra`, '');
  /* N244: ảnh dán vào ô bình luận đang soạn — chờ tới khi gửi (bình luận có id) rồi tải lên. */
  const anhMoi = useAnhO({ ownerType: 'task_comment', ownerId: null, khoi: 'noi_dung', tenO: t('Bình luận'), onDoi: reload });
  const anhTra = useAnhO({ ownerType: 'task_comment', ownerId: null, khoi: 'noi_dung', tenO: t('Trả lời'), onDoi: reload });
  const [dang, setDang] = useState<'moi' | 'tra' | null>(null);
  const [loi, setLoi] = useState<{ o: 'moi' | 'tra'; chu: string } | null>(null);
  /* N635: nhiều ô sửa mở cùng lúc được. Nháp chỉ có khi chữ đã đổi; còn nháp thì ô tự mở lại. */
  const khoaSua = `bl-sua:${loai}:${id}`;
  const [moSua, setMoSua] = useState<ReadonlySet<number>>(new Set());
  const [nhapSua, setNhapSua] = useNhap<Record<number, NhapSua>>(khoaSua, {});
  const conMo = useRef(true);
  useEffect(() => { conMo.current = true; return () => { conMo.current = false; }; }, []);
  const khoi = useRef<HTMLElement>(null);
  /* N197: danh sách "@" (tải một lần) · ô đang gợi ý · người đã chọn theo ô · người vừa vào Theo dõi (dòng Hoàn tác dưới ô). */
  const [nguoi, setNguoi] = useState<Nguoi[] | 'dang' | 'loi' | null>(null);
  const [goi, setGoi] = useState<{ o: O; q: string; i: number } | null>(null);
  const chon = useRef<Partial<Record<O, Nguoi[]>>>({});
  const [daThem, setDaThem] = useState<{ o: O; blId: number; ds: Nguoi[] } | null>(null);
  const neo = useRef<HTMLDivElement | null>(null);
  useEffect(() => ngheBanMoi(`/binh-luan/${loai}/${id}`, (d) => setKq(d as { chiDoc: boolean; ds: Dong[] })), [loai, id, setKq]);

  /* `true`: khối khác cùng việc đang mở (Case ở thân trang + panel) nhận luôn bản mới, không gọi thêm. */
  const thay = (d: Dong) => setDs((ds) => (ds.some((x) => x.id === d.id) ? ds.map((x) => (x.id === d.id ? d : x)) : [...ds, d]));

  /* Chuông → cuộn tới dòng, tô nhẹ rồi tắt. */
  useEffect(() => {
    if (!to || !data) return undefined;
    khoi.current?.querySelector(`#bl-${to}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const h = setTimeout(() => setTo(null), 2600);
    return () => clearTimeout(h);
  }, [to, !!data]);   // eslint-disable-line react-hooks/exhaustive-deps

  /* N197: gõ trong ô `o` → mở / lọc / đóng gợi ý "@"; tải danh sách lần đầu. */
  const xetAt = (o: O) => {
    const a = timAt();
    if (!a) { if (goi) setGoi(null); return; }
    if (nguoi === null) {
      setNguoi('dang');
      api.get<Nguoi[]>(`/binh-luan/${loai}/${id}/nguoi`).then(setNguoi, () => setNguoi('loi'));
    }
    setGoi((g) => (g?.o === o && g.q === a.q ? g : { o, q: a.q, i: 0 }));
  };
  const dsGoi = goi && Array.isArray(nguoi) ? loc(nguoi, goi.q) : [];
  const chonNguoi = (n: Nguoi) => {
    const a = timAt();
    if (!a || !goi) return;
    const r = document.createRange();
    r.setStart(a.node, a.tu); r.setEnd(a.node, a.tu + a.q.length + 1);
    const s = window.getSelection()!;
    s.removeAllRanges(); s.addRange(r);
    const ten = (n.ten ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    document.execCommand('insertHTML', false, `<b>@${ten}</b>&nbsp;`);   // bắn input → ô đọc lại chữ ("**@Tên** ")
    chon.current[goi.o] = [...(chon.current[goi.o] ?? []).filter((x) => x.id !== n.id), n];
    setGoi(null);
  };
  /* ↑↓ Enter / Tab chọn · Esc đóng — chỉ khi danh sách đang mở; còn lại để ô xử lý (Ctrl + Enter gửi…). Trả true = đã xử lý. */
  const phimGoi = (o: O, e: KeyboardEvent<HTMLDivElement>): boolean => {
    if (goi?.o !== o || e.nativeEvent.isComposing) return false;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setGoi(null); return true; }
    if (!dsGoi.length) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setGoi({ ...goi, i: (goi.i + (e.key === 'ArrowDown' ? 1 : dsGoi.length - 1)) % dsGoi.length });
      return true;
    }
    if ((e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey) || e.key === 'Tab') { e.preventDefault(); chonNguoi(dsGoi[Math.min(goi.i, dsGoi.length - 1)]); return true; }
    return false;
  };
  const boThem = async () => {
    if (!daThem) return;
    const x = daThem;
    setDaThem(null);
    try {
      await api.post(`/binh-luan/${x.blId}/bo-nhac`, { userIds: x.ds.map((n) => n.id) });
      toast.push('ok', t('Đã bỏ {ten} khỏi theo dõi', { ten: x.ds.map((n) => n.ten ?? '').join(', ') }));
    } catch (e) { setDaThem(x); toast.push('error', (e as Error).message || t('Chưa hoàn tác được.')); }
  };

  /* N244 ⑤ (PR-39): có ảnh chờ gửi → Gửi được khi chữ trống (máy chủ kiểm chữ HOẶC ảnh). */
  const coAnhCho = (o: 'moi' | 'tra') => (o === 'moi' ? anhMoi : anhTra).dang.some((d) => d.tt === 'cho' || d.tt === 'loi');
  const gui = async (o: 'moi' | 'tra') => {
    const chu = o === 'moi' ? moi : chuTra;
    if ((trong(chu) && !coAnhCho(o)) || dang) return;
    setDang(o); setLoi(null); setGoi(null);
    try {
      const nhac = nhacCua(chu, chon.current[o] ?? []);
      const d = await api.post<Dong & { daThem?: Nguoi[] }>(`/binh-luan/${loai}/${id}`, { noiDung: chu, traLoiId: o === 'tra' ? tra?.dong : undefined, ...(nhac.length && { nhac }), ...(coAnhCho(o) && { coAnh: true }) });
      thay(d); setTo(d.id);
      chon.current[o] = [];
      const conLoi = await (o === 'moi' ? anhMoi : anhTra).taiLen(d.id);   // ảnh lỗi ở lại ô + Thử lại; chữ đã gửi
      if (conLoi) toast.push('error', trong(chu) ? t('{n} ảnh chưa tải được — bấm Thử lại trên ảnh.', { n: conLoi }) : t('Bình luận đã gửi; {n} ảnh chưa tải được — bấm Thử lại trên ảnh.', { n: conLoi }));
      setDaThem(d.daThem?.length ? { o: 'moi', blId: d.id, ds: d.daThem } : null);
      if (o === 'moi') { daGuiMoi(chu); setMoi(''); } else { daGuiTra(chu); setChuTra(''); setTra(null); }
    } catch (e) {
      setLoi({ o, chu: (e as Error).message || t('Chưa gửi được') });
    } finally { setDang(null); }
  };

  const datNhap = (blId: number, n: NhapSua | null) => setNhapSua((m) => { const k = { ...m }; if (n) k[blId] = n; else delete k[blId]; return k; });
  const dongSua = (blId: number) => { setMoSua((s) => new Set([...s].filter((x) => x !== blId))); datNhap(blId, null); delete chon.current[`sua-${blId}`]; setGoi(null); };
  const luuSua = async (d: Dong, ao: AnhO) => {
    const n = nhapSua[d.id], bao = t('Đã lưu sửa bình luận'), key = `bl-sua-${d.id}`;
    if (!n) { const anh = ao.chot(); dongSua(d.id); toast.hoanTac(bao, () => hoanTacBao(async () => { await boAnhVuaDan(anh); reload(); }), { key }); return; }
    const nhac = nhacCua(n.chu, chon.current[`sua-${d.id}`] ?? []);
    let moiLuu: Dong & { daThem?: Nguoi[] };
    try { moiLuu = await api.patch(`/binh-luan/${d.id}`, { noiDung: n.chu, suaLuc: n.suaLuc, ...(nhac.length && { nhac }) }); } catch (e) {
      /* Nơi khác vừa sửa: lấy bản mới nhất, chữ dở giữ nguyên; bấm Lưu lần nữa là lưu đè lên bản đó (bản đó vào các lần sửa). */
      if (e instanceof ApiError && e.status === 409) {
        const kq = await api.get<{ chiDoc: boolean; ds: Dong[] }>(`/binh-luan/${loai}/${id}`).catch(() => null), x = kq?.ds.find((y) => y.id === d.id);
        if (kq) setKq(kq);
        if (x?.noiDung != null) datNhap(d.id, { chu: n.chu, suaLuc: x.suaLuc }); else if (kq) toast.push('error', e.message);
      }
      throw e;
    }
    const anh = ao.chot();
    dongSua(d.id); thay(moiLuu);
    if (moiLuu.daThem?.length) setDaThem({ o: 'moi', blId: d.id, ds: moiLuu.daThem });
    toast.hoanTac(bao, () => hoanTacBao(async () => { thay(await api.patch<Dong>(`/binh-luan/${d.id}`, { hoanTac: true, suaLuc: moiLuu.suaLuc })); if (anh.length) { await boAnhVuaDan(anh); reload(); } }), { key });
  };
  const huySua = (d: Dong, ao: AnhO) => {
    const n = nhapSua[d.id];
    dongSua(d.id); void ao.huyMoi();
    if (n) toast.hoanTac(t('Đã bỏ sửa'), () => { if (conMo.current) datNhap(d.id, n); else traLaiO(khoaSua, { [d.id]: n }); }, { key: `bl-huy-${d.id}` });   // panel đã đóng: lần mở việc kế điền lại
  };

  /* N360: các lượt thả xếp hàng (bấm nhanh hai lần vẫn đúng thứ tự); chỉ lượt cuối nhận số của máy chủ, hỏng thì trả lại đúng loại đó. */
  const hangCx = useRef<{ cho: Promise<unknown>; luot: number }>({ cho: Promise.resolve(), luot: 0 });
  const datCx = (blId: number, loaiCx: LoaiCamXuc, bat: boolean) => {
    const doi = (f: (cx: CamXuc[]) => CamXuc[]) => setDs((ds) => ds.map((x) => (x.id === blId ? { ...x, camXuc: f(x.camXuc) } : x)));
    const h = hangCx.current, luot = ++h.luot;
    doi((cx) => datToi(cx, loaiCx, bat));
    h.cho = h.cho.then(() => api.put<CamXuc[]>(`/binh-luan/${blId}/cam-xuc/${loaiCx}`, { bat })).then(
      (moiNhat) => { if (h.luot === luot) doi(() => moiNhat as CamXuc[]); },
      (e) => { doi((cx) => datToi(cx, loaiCx, !bat)); toast.push('error', (e as Error).message || t('Không lưu được cảm xúc.')); });
  };

  /* K5: Hoàn tác hỏng (mạng, quyền…) phải báo, không im lặng như đã xong. */
  const hoanTacBao = (lam: () => Promise<void>) => { lam().catch((e) => toast.push('error', (e as Error).message || t('Chưa hoàn tác được.'))); };
  const xoa = async (d: Dong) => {
    try {
      thay(await api.del<Dong>(`/binh-luan/${d.id}`));
      toast.hoanTac(t('Đã xoá bình luận'), () => hoanTacBao(async () => thay(await api.post<Dong>(`/binh-luan/${d.id}/khoi-phuc`))), { key: `bl-xoa-${d.id}` });
    } catch (e) { toast.push('error', (e as Error).message || t('Chưa xoá được.')); }
  };

  /* N212: không quyền đọc bình luận (người ngoài hệ việc) → không vẽ khối, không báo lỗi giả "Thử lại". */
  if (error && !data && (error as { status?: number }).status === 403) return null;
  if (error && !data) return (
    <section className="bl muc-pn" aria-label={t('Bình luận')}>
      <DauMuc cap={4} chu={t('Bình luận')} />
      <p className="bl-goi" role="alert">{t('Chưa tải được bình luận.')} <button type="button" className="link" onClick={reload}>{t('Thử lại')}</button></p>
    </section>
  );
  const ds = data?.ds ?? [];
  const goc = ds.filter((d) => d.chaId == null);
  const con = (cha: number) => ds.filter((d) => d.chaId === cha && d.noiDung != null);
  const n = ds.filter((d) => d.noiDung != null).length;

  /* N197: danh sách "@" nổi dưới ô `o` (cùng kiểu danh sách chọn người `oc-ds`). */
  const goiY = (o: O) => goi?.o === o && (
    <NoiTren neo={neo} rongNeo cach={4} role="listbox" id={`bl-goi-${o}`} aria-label={t('Nhắc người')} className="oc-ds bl-goi-y"
      onMouseDown={(e) => e.preventDefault()}>
      {nguoi === 'dang' || nguoi === null ? <div className="oc-rong" role="status">{t('Đang tải…')}</div>
        : nguoi === 'loi' ? <div className="oc-rong" role="alert">{t('Chưa tải được danh sách người.')}</div>
        : !dsGoi.length ? <div className="oc-rong" role="status">{goi.q ? t('Không thấy ai tên "{q}"', { q: goi.q }) : t('Chưa có người khác xem được việc này')}</div>
        : dsGoi.map((n, i) => (
          <button key={n.id} id={`bl-goi-${o}-${i}`} type="button" role="option" aria-selected={i === goi.i} tabIndex={-1}
            className={`oc-muc${i === goi.i ? ' re' : ''}`} onMouseEnter={() => setGoi({ ...goi, i })} onClick={() => chonNguoi(n)}>
            <AnhNguoi id={n.id} ten={n.ten} /><span className="t">{n.ten ?? '?'}</span>{vaiNgan(n.vai ?? null) && <span className="p">{vaiNgan(n.vai ?? null)}</span>}
          </button>
        ))}
    </NoiTren>
  );
  const dongThem = (o: O) => daThem?.o === o && (
    <p className="bl-them-td" role="status">
      {t('Đã thêm {ten} vào theo dõi', { ten: daThem.ds.map((n) => n.ten ?? '').join(', ') })} · <button type="button" className="link" onClick={() => void boThem()}>{t('Hoàn tác')}</button>
    </p>
  );
  const ganNeo = (o: O) => (el: HTMLDivElement | null) => { if (el && goi?.o === o) neo.current = el; };

  const oSoan = (o: 'moi' | 'tra', nhan: string) => {
    const chu = o === 'moi' ? moi : chuTra;
    const doi = o === 'moi' ? setMoi : setChuTra;
    const l = loi?.o === o ? loi.chu : null;
    return (
      <div className={`bl-o${trong(chu) && !(o === 'moi' ? anhMoi : anhTra).coAnh ? '' : ' mo'}`} ref={ganNeo(o)}>
        <OSoan anh={{ o: o === 'moi' ? anhMoi : anhTra, coTheGo: () => true }} value={chu} onChange={(v) => { doi(v); if (l) setLoi(null); xetAt(o); }} ariaLabel={nhan} placeholder={`${nhan}…`} thap toiDa={TRAN_CHU_DAI}
          invalid={!!l} describedBy={l ? `bl-loi-${o}` : undefined} onBlur={() => { if (goi?.o === o) setGoi(null); }}
          onKeyDown={(e) => {
            if (phimGoi(o, e)) return;
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); void gui(o); }
          }}
          cuoiThanh={<button type="button" className="btn btn-primary btn-sm" disabled={(trong(chu) && !coAnhCho(o)) || !!dang} aria-busy={dang === o || undefined} onClick={() => void gui(o)}>
            {dang === o ? t('Đang gửi…') : t('Gửi')}</button>} />
        {/* PR-36 (PR-47 báo): câu lỗi cuộn vào tầm nhìn trên chân panel, có nút thật Thử lại (K5). */}
        {l && <p className="bl-loi" id={`bl-loi-${o}`} role="alert" ref={cuonVaoTam}>{noiCau(l, t('Chữ còn nguyên.'))}{' '}
          <button type="button" className="link font-semibold" disabled={!!dang} onClick={() => void gui(o)}>{t('Thử lại')}</button></p>}
        {goiY(o)}
        {dongThem(o)}
      </div>
    );
  };

  const dong = (d: Dong, luong: number) => {
    if (d.noiDung == null) return (
      <div className="bl-dong xoa" id={`bl-${d.id}`} key={d.id}><span className="bl-av rong" aria-hidden="true" /><p className="bl-xoa">{t('Bình luận đã xoá')}</p></div>
    );
    const dangSua = d.cuaToi && !chiDoc && (moSua.has(d.id) || !!nhapSua[d.id]), oS = `sua-${d.id}` as const;
    const muc = [
      ...(d.cuaToi ? [{ key: 'sua', nhan: t('Sửa'), onChon: () => setMoSua((s) => new Set(s).add(d.id)) }] : []),
      ...(d.xoaDuoc ? [{ key: 'xoa', nhan: t('Xoá'), nguyHiem: true, onChon: () => void xoa(d) }] : []),
    ];
    return (
      <div className={`bl-dong${to === d.id ? ' to' : ''}`} id={`bl-${d.id}`} key={d.id}>
        <AnhNguoi id={d.nguoi.id} ten={d.nguoi.ten} co={d.chaId != null ? 24 : 28} />
        <div className="bl-than">
          <div className="bl-tren">
            <b className="bl-ten">{d.nguoi.ten ?? t('Tài khoản đã xoá')}</b>
            {vaiNgan(d.nguoi.vai) && <span className="bl-vai">{vaiNgan(d.nguoi.vai)}</span>}
            {d.chaId != null && <span className="bl-tra-ai"><span className="bl-mui" aria-hidden="true">↳</span> {t('trả lời')} <b>{d.traLoi ?? ds.find((x) => x.id === d.chaId)?.nguoi.ten ?? ''}</b></span>}
            <span className="bl-luc"><time dateTime={d.taoLuc}>{luc(d.taoLuc)}</time>{d.suaLuc && <> · {d.coBanCu ? <NutDaSua id={d.id} /> : t('đã sửa')}</>}</span>
            {!dangSua && muc.length > 0 && <span className="bl-them"><MenuDong muc={muc} giuMenu nhan={t('Thao tác với bình luận')} /></span>}
          </div>
          <AnhDong d={d} onDoi={reload}>{(ao) => (dangSua
            ? <div className="bl-o mo dang-sua" ref={ganNeo(oS)}>
                <OSua d={d} ao={ao} chu={nhapSua[d.id]?.chu ?? d.noiDung!} onLuu={() => luuSua(d, ao)} onHuy={() => huySua(d, ao)} phim={(e) => phimGoi(oS, e)} roi={() => { if (goi?.o === oS) setGoi(null); }}
                  onChu={(v) => { setMoSua((s) => (s.has(d.id) ? s : new Set(s).add(d.id))); datNhap(d.id, v === d.noiDung ? null : { chu: v, suaLuc: nhapSua[d.id] ? nhapSua[d.id].suaLuc : d.suaLuc }); xetAt(oS); }}>{goiY(oS)}</OSua>
              </div>
            : <div className="bl-nd"><ChuDich chu={d.noiDung!} nguon={{ bang: 'viec_binh_luan', id: d.id, cot: 'noi_dung' }} /><HangAnh o={ao} coTheGo={goCuaToi(d)} /></div>)}</AnhDong>
          {!dangSua && <div className="bl-duoi">
            <CamXucBinhLuan blId={d.id} cx={d.camXuc} onDat={chiDoc ? null : (l, bat) => datCx(d.id, l, bat)} />
            {!chiDoc && <button type="button" className="link" onClick={() => { setTra({ luong, dong: d.id, ten: d.nguoi.ten }); setLoi(null); requestAnimationFrame(() => khoi.current?.querySelector<HTMLElement>('.bl-tra [role=textbox]')?.focus()); }}>{t('Trả lời')}</button>}
            {d.chaId == null && con(d.id).length > 0 && <span className="bl-dem">{t('{n} trả lời', { n: con(d.id).length })}</span>}
          </div>}
        </div>
      </div>
    );
  };

  if (chiDoc && !goc.length) return null;
  return (
    <MucDauPanel.Provider value={[]}>
      {/* Bấm nút không cướp focus của ô đang gõ: ô rỗng mất focus thì co lại → panel đang cuộn đáy dịch, cú bấm trượt (bấm thử 10/12). */}
      <section ref={khoi} className="bl muc-pn" aria-labelledby={`bl-dau-${loai}-${id}`} data-bl-khoi=""
        onMouseDown={(e) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); }}>
        <DauMuc cap={4} id={`bl-dau-${loai}-${id}`} chu={t('Bình luận')} so={n} />
        {goc.length > 0 && <ol className="bl-ds">
          {goc.map((g) => {
            const cs = con(g.id);
            if (g.noiDung == null && !cs.length) return null;
            const moTra = tra?.luong === g.id;
            return (
              <li className="bl-luong" key={g.id}>
                {dong(g, g.id)}
                {(cs.length > 0 || moTra) && <div className="bl-con">
                  {cs.map((c) => dong(c, g.id))}
                  {moTra && <div className="bl-tra">
                    <div className="bl-tra-dau"><span>{t('Trả lời')} <b>{tra.ten ?? ''}</b></span>
                      <button type="button" className={`${NUT_DONG} -my-1.5 max-sm:-my-2.5`} aria-label={t('Đóng ô trả lời (giữ nháp)')} onClick={() => setTra(null)}>✕</button></div>
                    {oSoan('tra', t('Trả lời {ten}', { ten: tra.ten ?? '' }))}
                  </div>}
                </div>}
              </li>
            );
          })}
        </ol>}
        {!chiDoc && oSoan('moi', t('Viết bình luận'))}
      </section>
    </MucDauPanel.Provider>
  );
}
