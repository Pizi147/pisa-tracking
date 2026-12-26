/* 8 · Hồ sơ Lớp: đầu trang, Công việc ở cột trái, dòng Sắp chuyển, Tổng hợp, Mock Test, Tình hình học tập. Màn 7 dùng chung hàm này. Dữ liệu giả.
   Tiến độ trên lớp, Báo cáo, Kết quả đầu ra, Phân tích lớp: b-3-tien-do.js, b-3-bao-cao.js, b-3-dau-ra.js, b-3-phan-tich.js */
const B = CHUNG.b, MT = ['MT1', 'MT2', 'MT3', 'MT4'], gon = (n) => n.split(' ').at(-1), C = () => CHUNG.c;
const DS_HV = () => Object.values(B.HV).filter((h) => h.ten !== 'Đinh Gia Huy');
const no = (l, k) => !l.kn[k].diem && !l.kn[k].tt && (l.so < B.NAY || (l.so === B.NAY && k === 'S')), thieu = (l) => l.so < B.NAY && B.KN.some((k) => no(l, k));
const hvThieu = (m) => DS_HV().filter((h) => h.luot.some((l) => l.mt === m && thieu(l)));
Object.assign(B, { no, thieu, hvThieu });
/* W ở mức SOS gồm hai bài, Case chỉ mở ở bài dưới kỳ vọng */
const caseCua = (h) => { if (B.viec.some((v) => v.viec === 'Chọn bước SOS' && v.hv.some(([t]) => t === h.ten))) return []; /* chưa chọn bước thì chưa có Case */ const l = h.luot.find((x) => x.mt === B.ketQua(h)?.mt), s = new Set(h.sosKn.flatMap((k) => (k === 'W' ? ['W1', 'W2'].filter((w) => !(+l?.kn[w].diem >= +l?.kv)) : [k]))); B.viec.forEach((v) => { if (v.mo === 'case' && v.hv.some(([t]) => t === h.ten)) v.kn.forEach((k) => s.add(k)); }); return B.KN.filter((k) => s.has(k)); };
B.caseCua = caseCua;
/* cột Kết quả nói về MT gần nhất đã qua, cùng nhãn với bảng Mock Test; HV đang SOS thì giữ mức SOS */
const oKq = (h) => { const k = B.ketQua(h), cuoi = h.luot.filter((l) => l.so < B.NAY && (B.coDiem(l) || thieu(l))).at(-1), cho = !h.sos && cuoi && thieu(cuoi) ? cuoi : null, t = h.luot.filter((l) => l !== cho && thieu(l)).map((l) => l.mt).join(', '); if (cho) return `${B.nhanThieu(cho)}<small>${[cho.mt, t ? `thiếu điểm ${t}` : k && `${k.mt} ${k.dat ? 'đạt' : 'dưới kỳ vọng'}`].filter(Boolean).join(' · ')}</small>`; return !k ? '<span class="text-faint">Chưa thi</span>' : `${k.sos ? `<span class="b-s nho ${S_LOP[k.sos]}">SOS ${k.sos}</span>` : k.dat ? '<b class="text-kq-bang">✓ Đạt</b>' : '<b class="text-kq-duoi">Dưới kỳ vọng</b>'}<small>${k.mt}${t ? ` · thiếu điểm ${t}` : ''}</small>`; };
B.oKq = oKq;
/* bảng: [tên cột, rộng, căn] */
const bang = (cot, dong, them = '') => `<div class="b-cuon"><table class="b-bang ${them}"><colgroup>${cot.map((c) => `<col${c[1] ? ` style="width:${c[1]}px"` : ''}>`).join('')}</colgroup><thead><tr>${cot.map((c) => `<th scope="col" class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${dong}</tbody></table></div>`;
B.bang = bang;
const oTen = (h, roi, toi) => { const moi = B.nhanMoiVao?.(h.ten, toi) || ''; return `<th scope="row"><button type="button" class="b-ten" data-hs="${h.ten}">${h.ten}</button>${moi || `<small>${roi ? `<span class="b3-roi">${roi}</span>` : h.sinh}</small>`}</th>`; };

/* HV chuyển đến, chuyển đi (N494 6 ④): lượt chuyển và bàn giao đọc từ nhóm A, thêm ba lượt để đủ hai chiều ; Danh sách Học Viên đọc cùng bản này */
const A = CHUNG.A, THEM_CL = { 'Tạ Minh Quân': { [LINH]: '14/09/26' }, 'Ngô Gia Hân': { [LINH]: '13/09/26' }, 'Hồ Thu Trang': { [LINH]: '13/09/26', [KHOA]: '14/09/26' }, 'Lương Gia Bảo': { [LINH]: '13/09/26' } };
/* đã vào lớp từ tuần này */
const DA_VAO = { 'Lương Gia Bảo': { tu: 'MB FT 102', sang: 'MB FT 101', tuan: 'W3 SEP', tich: 1, ly: 'Trùng lịch học ở trường.', khop: 1 } };
if (A) { const goc1 = A.chuyen; A.chuyen = () => [...goc1(), ...Object.entries(THEM_CL).flatMap(([ten, xn]) => { A.moi(ten); if (DA_VAO[ten]) A.ST[ten].cl ||= DA_VAO[ten]; (A.ST[ten].bg ||= { [ten]: { nx: 'Học đều, PH nghe máy buổi tối.', mon: Object.fromEntries(['L', 'R', 'W1', 'W2', 'S'].map((k) => [k, { chu: 'Theo kịp bài trên lớp, làm bài tập đều.' }])), xn: { ...xn } } }); const r = A.luot(ten); return [[r.tu, 'Chuyển đi', `sang ${r.sang}`], [r.sang, 'Chuyển đến', `từ ${r.tu}`]].map(([lop, nhan, chu1]) => ({ lop, ten, nhan, chu: `${chu1} · ${r.tuan}` })); })]; }
const gon2 = (n) => n.split(' ').slice(-2).join(' ');
const dsChuyen = () => (!A ? [] : [...new Set([...A.chuyen().filter((x) => x.lop === B.LOP).map((x) => A.khoaCl(x.ten)), ...Object.keys(A.ST).filter((t) => A.ST[t].cl && !A.ST[t].cl.khop)])].map((k) => [k, A.luot(k)]).filter(([, r]) => !r.huy && (r.tu === B.LOP || r.sang === B.LOP) && B.soTuan(r.tuan) > B.NAY).flatMap(([k, r]) => r.ds.map((ten) => {
  const b = r.bg[ten], g = {}; if (r.tich && !b.khong) [...r.doi.map(([m, ai]) => [m, ai]), ...(r.doiCn ? [['Nhận xét', r.lop1.gvcn]] : [])].forEach(([m, ai]) => (g[ai] ||= []).push(m));
  return { ten, k, den: r.sang === B.LOP, kia: r.sang === B.LOP ? `từ ${r.tu}` : `sang ${r.sang}`, tuan: r.tuan, han: r.han, qua: r.qua, phan: Object.entries(g).map(([ai, m]) => ({ ai, m, xong: !!b.xn[ai] })) };
})));
/* ‹ › sang lớp khác, cùng dáng ‹ › của Hồ sơ HV */
B.latLop = (ma, vai, toi) => { const ds = C().LOP.filter((l) => l.ma === ma || !/^GV/.test(vai) || l.gvcn === toi || Object.values(l.day).includes(toi)), i = ds.findIndex((l) => l.ma === ma); return `<span class="b-lat k-moi"><button type="button" class="nut-mui" data-latlop="${ds[i - 1]?.ma || ''}" aria-label="Lớp trước" ${i ? '' : 'disabled'}>‹</button><span class="tabular-nums">${i + 1}/${ds.length}</span><button type="button" class="nut-mui" data-latlop="${ds[i + 1]?.ma || ''}" aria-label="Lớp sau" ${i < ds.length - 1 ? '' : 'disabled'}>›</button></span>`; };
B.sangLop = (b, vai, toi) => CHUNG.moLop({ lop: b.dataset.latlop, vai, toi });
/* cách đang xem của lớp, để từ Hồ sơ HV quay về đúng chỗ */
let NHO = null;
/* khung Công việc: một trạng thái cho mọi tab, mở sẵn, không bao giờ tự thu (N496 ⑧) ; nhớ cả khi mở lại trang */
const CV = 'v75-lop-cong-viec', moCv = () => { try { return localStorage.getItem(CV) !== 'thu'; } catch { return true; } }, datCv = (m) => { try { localStorage.setItem(CV, m ? 'mo' : 'thu'); } catch { /* trình duyệt chặn thì chỉ không nhớ */ } };
function manLop(g, { nho, vai, toi = TOI[vai], tab = 'hv', cach = 0, mt = '', khongVp, giu } = {}) {
  B.datLai(giu); if (khongVp) { B.xoaHetVp(); khiRoi(() => B.datLai()); } B.navDs(g);
  let loc = 'tat', cay = '', ng = '', chua = true, xo = new Set(), lichMt = new Set(), moKn = '', soDong = 12, cvHet = false, cuon = 0, moCl = false;
  if (nho) ({ tab, cach, loc, cay, ng, chua, xo, lichMt, moKn, soDong, cvHet, cuon, moCl } = nho);
  NHO = () => ({ vai, toi, tab, cach, loc, cay, ng, chua, xo, lichMt, moKn, soDong, cvHet, cuon, moCl });
  const het = B.thayHet(vai), laQl = !['GV', 'TVV'].includes(vai), coMenu = !['GV', 'BPXL'].includes(vai), page = $('main > .page', g) || $('main', g).firstElementChild;
  const gvs = `<span class="nv"><u>TVV</u><b>${MAI}</b><b>Lê Thu</b></span><span class="b-vach"></span><span class="nv"><u>GVCN · L R</u><b>${HA}</b></span><span class="nv"><u>W1</u><b>${KHOA}</b></span><span class="nv"><u>W2</u><b>${LINH}</b></span><span class="nv"><u>S</u><b>${THUTRANG}</b></span>`;
  $('main', g).className = 'relative flex-1 overflow-y-auto p-5 outline-none'; $('main', g).addEventListener('scroll', (e) => { cuon = e.target.scrollTop; });
  page.className = 'page b-trang'; page.innerHTML = `<div class="b-dautrang"><button type="button" class="nut-ve" data-ve><span aria-hidden="true">‹</span><span class="ten-hv min-w-0">Danh sách Học Viên</span></button><h1>${B.LOP}</h1>${B.latLop(B.LOP, vai, toi)}<span class="b-phu">Fast Track · 33 HV · tuần 16</span><span class="flex-1"></span>${vai === 'BPXL' ? '' : '<button type="button" class="btn btn-primary" data-task aria-haspopup="menu">+ Task</button>'}${laQl ? '<button type="button" class="btn b-vuong" data-khac aria-label="Thao tác khác">⋯</button>' : ''}</div>
    <section class="card hs-dau b-the" aria-label="Thông tin chung"><div class="hs-tt">${gvs}</div><div data-dau></div></section>
    <div role="tablist" aria-label="Hồ sơ lớp" class="b-tabs" data-tabs></div><div class="b3-hai" data-hai><aside data-cv></aside><div id="ho-so-lop-vung" role="tabpanel" class="min-w-0" data-vung></div></div>`;
  const oDau = $('[data-dau]', page), oCv = $('[data-cv]', page), vung = $('[data-vung]', page);

  const veDau = () => {
    const ds = DS_HV(), kq = ds.filter((h) => h.luot.some((l) => l.ov && B.daDen(l) && l.kv)), dat = kq.filter((h) => { const l = h.luot.filter((x) => x.ov && B.daDen(x)).at(-1); return +l.ov >= +l.kv; }).length, s = [1, 2, 3].map((n) => ds.filter((h) => h.sos === n).length), can = B.demVp(), bac = ds.filter((h) => B.bacCua(h.ten)).length, th = MT.slice().reverse().map((m) => [m, hvThieu(m).length]).filter((x) => x[1]), nTh = ds.filter((h) => h.luot.some(thieu)).length, n2 = ds.filter((h) => h.luot.filter(thieu).length > 1).length;
    oDau.innerHTML = `<dl class="b-bon"><div><dt>Mock Test</dt><dd><button type="button" data-cachx="2"><b>${dat}/${kq.length}</b> đạt kỳ vọng</button></dd></div><div><dt>SOS</dt><dd><button type="button" data-locsos><b>${s[0] + s[1] + s[2]}</b> HV</button>${s.map((n, i) => (n ? `<span class="b-s nho ${S_LOP[i + 1]}">S${i + 1} · ${n}</span>` : '')).join('')}</dd></div><div><dt>Mock Test kế</dt><dd><span class="b-o"><b>MT4</b> W2 OCT</span></dd></div>${vai === 'BPXL' ? '' : `<div><dt>Ý thức</dt><dd><button type="button" data-tabx="vp"><b>${bac}</b> HV có bậc${can ? `<span class="text-soon font-semibold">${can} cần xử lý</span>` : ''}</button></dd></div>`}</dl>
      ${laQl && vai !== 'BPXL' && th.length ? `<p class="b-thieu"><button type="button" class="tong" data-thieu="">Thiếu điểm <b>${nTh} HV</b></button>${th.map(([m, n]) => `<button type="button" data-thieu="${m}">${m} · ${n} HV ›</button>`).join('')}${n2 ? `<span>${n2} HV thiếu từ 2 MT</span>` : ''}</p>` : ''}`;
    danhLoc();
  };
  /* MT đang lọc: sáng ở thẻ đầu, vì chip trên bảng chỉ có một số chung */
  const danhLoc = () => oDau.querySelectorAll('[data-thieu]').forEach((b) => b.setAttribute('aria-pressed', tab === 'hv' && loc === 'th' + b.dataset.thieu));
  /* n = số HV × việc, cùng cách đếm với trang Công việc (N409) ; Chấm Test là một việc Học thuật, mỗi tuần một dòng, đếm bài. GVCN: Của bạn trước ; vai khác một loạt, hạn gần nhất trước */
  const viecCham = () => C().conCham(toi).filter((x) => x.lop === B.LOP && x.n).map((x) => ({ cham: x.tuan, viec: 'Chấm Test', luot: x.tuan, kn: [], cay: 'ht', ai: toi, han: x.han, n: x.n, hv: [] }));
  const viecBg = () => (vai === 'BPXL' ? [] : dsChuyen().flatMap((x) => x.phan.filter((p) => !p.xong && (het || p.ai === toi)).map((p) => ({ bg: x, viec: 'Bàn giao', luot: 'Chuyển lớp', kn: [], cay: 'hs', ai: p.ai, han: x.han, hv: [[x.ten]] }))));
  const veCv = () => {
    const v = [...viecCham(), ...viecBg(), ...B.viecThay(vai, toi)].sort(B.sapTheoHan), xx = B.daXong.filter((x) => (het || B.cuaToi(x, toi)) && B.thayCay(vai, x)), so = (ds) => ds.reduce((s, x) => s + (x.n || x.hv.length), 0), nguon = chua ? v : [...v, ...xx], hai = $('[data-hai]', page), qh = so(v.filter((x) => B.mucHan(x.han) === 'text-late')), mui = B.MUI, mo1 = moCv();
    hai.className = `b3-hai ${mo1 ? '' : 'thu'}`; if (!v.length && !xx.length) { oCv.innerHTML = ''; hai.className = ''; return; }
    const mot = ['GV', 'TVV'].includes(vai), f = (x) => (!cay || x.cay === cay) && (!ng || x.ai === ng), ten = `<b>Công việc</b><span>${so(v)}</span>${qh ? `<span class="text-late">${qh} quá hạn</span>` : ''}`;
    if (!mo1) { oCv.innerHTML = `<button type="button" class="b3-dai k-moi" data-mocv aria-expanded="false">${ten}${mui}</button>`; return; }
    const chonO = (ma, nhan, ds, gt) => `<select class="field ${gt ? 'dang' : ''}" data-${ma} aria-label="${nhan}"><option value="">${nhan}</option>${ds.map(([k, t, n]) => `<option value="${k}" ${k === gt ? 'selected' : ''}>${t} · ${n}</option>`).join('')}</select>`;
    const hms = Object.entries(B.CAY).map(([k, t]) => [k, t, so(nguon.filter((x) => x.cay === k && (!ng || x.ai === ng)))]).filter((x) => x[2] || x[0] === cay), ngs = [...new Set(nguon.map((x) => x.ai))].sort((a, b) => (b === toi) - (a === toi)).map((n) => [n, n === toi ? 'Bạn' : n, so(nguon.filter((x) => x.ai === n && (!cay || x.cay === cay)))]).filter((x) => x[2] || x[0] === ng);
    const loc1 = v.filter(f), da = chua ? [] : xx.filter(f), nhom = [...(vai === 'GVCN' && !ng ? [['Của bạn', loc1.filter((x) => x.ai === toi)], ['Người khác', loc1.filter((x) => x.ai !== toi)]] : [['', loc1]]), ['Đã xong', da]].filter((n) => n[1].length), chia = nhom.map(([t, d]) => Math.min(d.length, cvHet ? 999 : nhom.length < 2 ? 8 : { 'Của bạn': 5, 'Đã xong': 2 }[t] || 3));
    if (!cvHet) nhom.forEach(([, d], i) => { chia[i] += Math.max(0, Math.min(8 - chia.reduce((a, b) => a + b, 0), d.length - chia[i])); });
    /* mỗi việc hai dòng: việc + hạn, rồi HV + người phụ trách */
    const dong = (x) => { const nhieu = x.hv.length > 1, i = x.cham || x.bg ? -1 : (x.xong ? B.daXong : B.tatCa()).indexOf(x), ai = x.ai === toi ? '' : x.ai === B.CHUA_TVV ? (vai === 'Head' ? `${B.CHUA_TVV} · Bạn gán` : B.CHUA_GAN) : x.ai, moX = nhieu && xo.has(x), [t1, t2] = C().tenViec({ viec: x.viec, luot: x.luot || '', ds: nhieu ? ['', ''] : [x.hv[0]?.[0] || ''] }), dai = t2 && `${t1} ${t2}`.length > 24 /* tên dài thì phần sau xuống dòng hai */, hv = x.cham ? `${x.n} bài` : nhieu ? `${x.hv.length} HV${mui}` : x.hv[0][0];
      return `<li><button type="button" class="b3-v" ${x.cham ? `data-chamo="${x.cham}"` : x.bg ? (x.ai === toi ? `data-bangiao="${x.bg.k}"` : `data-xembg="${x.bg.ten}"`) : nhieu ? `data-xo="${i}" aria-expanded="${moX}"` : `data-viec="${x.xong ? 'x' : ''}${i}" data-ten="${x.hv[0][0]}"`}><span class="b3-v-t"><span class="b-viec" data-ten="1">${t1}${t2 && !dai ? ` <b>${t2}</b>` : ''}</span></span>${x.xong ? `<em class="b-han"><span class="text-kq-bang">✓</span> ${x.han}</em>` : B.chuHan(x.han)}<span class="b3-v-p"><span class="b3-v-h">${hv}${dai ? `<span>· ${t2}</span>` : ''}${x.kn.length ? kn(...x.kn) : ''}</span>${ai ? `<span class="b3-v-a">${ai}</span>` : ''}</span></button>${moX ? `<div class="b3-v-con">${x.hv.map(([t, s]) => `<button type="button" data-viec="${i}" data-ten="${t}">${t}${s ? sos(s) : ''}</button>`).join('')}</div>` : ''}</li>`; };
    const conLai = so(nhom.flatMap(([, d], i) => d.slice(chia[i])));
    oCv.innerHTML = `<section class="b3-cv k-moi" aria-label="Công việc" id="b-cv"><button type="button" class="b3-cv-ten" data-mocv aria-expanded="true" aria-label="Thu gọn Công việc">${ten}${mui}</button>
      <div class="b3-loc ${mot ? 'mot' : ''}">${chonO('hm', 'Hạng mục', hms, cay)}${mot ? '' : chonO('ng', 'Người phụ trách', ngs, ng)}<label class="b-gat"><span>Chưa làm</span><input type="checkbox" role="switch" ${chua ? 'checked' : ''} data-chua></label></div>
      ${nhom.map(([t, d], i) => (chia[i] ? `${t ? `<h4>${t}<b>${so(d)}</b></h4>` : ''}<ul>${d.slice(0, chia[i]).map(dong).join('')}</ul>` : '')).join('') || '<p class="b-rong">Không có việc nào</p>'}${conLai || cvHet ? `<button type="button" class="b-them" data-cvhet aria-expanded="${cvHet}">${cvHet ? 'Thu gọn' : `Xem thêm ${conLai}`}${mui}</button>` : ''}</section>`;
  };
  const TAB = [['hv', 'Học viên'], ...(vai === 'BPXL' ? [] : [['vp', 'Ý thức - Vi phạm'], ['th', 'Tình hình học tập - SOS']]), ...(vai === 'BPXL' ? [] : [...(vai === 'TVV' ? [] : [['pt', 'Phân tích lớp']]), ['bc', 'Báo cáo tháng/tuần']])];
  const veTabs = () => { $('[data-tabs]', page).innerHTML = TAB.map(([k, t]) => B.nutTab(k, t, k === tab, k === 'vp' && laQl ? B.demVp() || '' : '')).join(''); };

  /* ---- Tab Học viên: bốn cách xem ---- */
  const CACH = ['Tổng hợp', 'Tiến độ trên lớp', 'Mock Test', 'Kết quả đầu ra LT Normal'], dsCach = vai === 'Admin' ? [0, 2] : [0, 1, 2, 3], hop = (h) => loc === 'tat' || (loc === 'sos' ? h.sos : thieuLoc(h).length);
  /* Mock Test: mỗi HV một dòng, dòng chính là MT gần nhất đã thi; lọc trúng MT cũ thì mở sẵn HV đó */
  const thieuLoc = (h) => h.luot.filter((l) => thieu(l) && (loc === 'th' || l.mt === loc.slice(2))), mtCua = (h) => h.luot.filter((l) => l.so < B.NAY || (l.so === B.NAY && B.coDiem(l))).reverse(), datLoc = (l) => { loc = l; soDong = 12; lichMt = new Set(l.startsWith('th') ? DS_HV().filter((h) => { const x = thieuLoc(h); return x.length && !x.includes(mtCua(h)[0]); }).map((h) => h.ten) : []); };
  const monToi = vai === 'GV' ? B.KN.filter((k) => B.GV_KN[k] === toi) : [], COT = [...new Set([...monToi, ...B.KN].map((k) => k[0]))];
  if (mt) datLoc('th' + mt);
  const phieu = (h, l, k) => `data-phieu="${h.ten}|${l.mt}|${k}"`, oDiem = (h, l, k) => { const x = l.kn[k], m = B.mauKq(x.diem, l.kv); if (x.diem) return `<button type="button" class="b-od ${m}" ${phieu(h, l, k)} aria-label="${B.TEN_KN[k]} ${x.diem}, ${h.ten}, ${l.mt}">${x.diem}</button>`; if (x.tt) return `<span class="text-dim">${x.tt === 'huy' ? 'Đã huỷ' : 'Vắng'}</span>`; if (!no(l, k)) return '<span class="text-faint">–</span>'; const cu = l.so <= B.QUA_30; return B.GV_KN[k] === toi && !cu ? `<button type="button" class="link" data-chamo="${l.tuan}">Chấm ›</button>` : `<span class="b-no">${B.GV_KN[k] === toi ? 'Bạn' : gon(B.GV_KN[k])}<small>${cu ? 'chưa chấm' : 'giữ bài'}</small></span>`; };
  /* W một cột: điểm W, dưới là từng bài ; bấm số nào sửa đúng bài đó */
  const oW = (h, l) => { const w = B.W(l), bai = (k) => { const x = l.kn[k], cu = l.so <= B.QUA_30, minh = B.GV_KN[k] === toi; if (x.diem) return `<button type="button" ${phieu(h, l, k)} aria-label="${B.TEN_KN[k]} ${x.diem}, ${h.ten}, ${l.mt}">${k} <b class="${B.mauKq(x.diem, l.kv)}">${x.diem}</b></button>`; if (x.tt) return `<span>${k} ${x.tt === 'huy' ? 'đã huỷ' : 'vắng'}</span>`; if (!no(l, k)) return ''; return minh && !cu ? `<button type="button" class="link" data-chamo="${l.tuan}">Chấm ${k} ›</button>` : `<span class="b-no">${k} ${cu ? 'chưa chấm' : `${minh ? 'bạn' : gon(B.GV_KN[k])} giữ`}</span>`; }, ds = ['W1', 'W2'].map(bai).filter(Boolean); return !ds.length ? '<span class="text-faint">–</span>' : `<div class="b3-w">${w ? `<b class="${B.mauKq(w, l.kv)}">${w}</b>` : ''}<div>${ds.join('')}</div></div>`; };
  const dongTest = (h, l, con) => { const kq = l.so > B.NAY || !(B.coDiem(l) || thieu(l)) ? '<span class="text-faint">Chưa thi</span>' : thieu(l) || (l.so === B.NAY && !l.ov) ? B.nhanThieu(l) : h.sos && l === mtCua(h).find((x) => B.coDiem(x) && !thieu(x)) ? `<span class="b-s nho ${S_LOP[h.sos]}">SOS ${h.sos}</span>` : l.ov && l.kv ? (+l.ov >= +l.kv ? '<b class="text-kq-bang">✓ Đạt</b>' : '<b class="text-kq-duoi">Dưới kỳ vọng</b>') : '<span class="text-faint">–</span>'; const nhieu = !con && mtCua(h).length > 1, cho1 = con ? 0 : h.luot.find((x) => x.so === B.NAY && x !== l), lech = l.ov && l.kv ? +l.ov - +l.kv : 0;
    return `<tr class="${con ? 'con' : nhieu ? 'bam' : ''}" ${nhieu ? `data-luotx="${h.ten}"` : ''}>${con ? '<td></td>' : `<th scope="row"><span class="b-xo">${nhieu ? `<button type="button" class="b-mui" data-luotx="${h.ten}" aria-expanded="${lichMt.has(h.ten)}" aria-label="MT cũ của ${h.ten}">${B.MUI}</button>` : ''}<button type="button" class="b-ten" data-hs="${h.ten}">${h.ten}</button></span></th>`}<td>${B.coDiem(l) ? `<button type="button" class="link" data-phieu="${h.ten}|${l.mt}">${l.mt}</button>` : `<span>${l.mt}</span>`}<small>${l.tuan}</small></td>${COT.map((k) => `<td class="g">${k === 'W' ? oW(h, l) : oDiem(h, l, k)}</td>`).join('')}<td class="g">${l.ov ? `<b class="${B.mauKq(l.ov, l.kv)}">${l.ov}</b>` : '<span class="text-faint">–</span>'}</td><td class="g">${l.kv || '–'}${lech ? `<small><span class="${lech < 0 ? 'text-kq-duoi' : 'text-kq-vuot'}">${lech < 0 ? '−' : '+'}${Math.abs(lech).toFixed(1)}</span></small>` : ''}</td><td>${kq}${cho1 ? `<small>${cho1.mt} tuần này</small>` : ''}</td></tr>`; };
  /* HV chưa thi MT nào: điểm đầu vào ở cột Overall */
  const dongChua = (h) => { const x = h.luot[0], g = '<td class="g"><span class="text-faint">–</span></td>'; return `<tr><th scope="row"><span class="b-xo"><button type="button" class="b-ten" data-hs="${h.ten}">${h.ten}</button></span></th><td class="b-chuamt">Chưa có MT</td>${g.repeat(4)}<td class="g">${h.vao === '–' ? '<span class="text-faint">–</span>' : `${h.vao}<small>Đầu vào</small>`}</td><td class="g">${x?.kv || '<span class="text-faint">–</span>'}</td><td>${x ? `<span class="text-dim">${x.mt} ${x.so === B.NAY ? 'tuần này' : `· ${x.tuan}`}</span>` : '<span class="text-faint">–</span>'}</td></tr>`; };
  /* dải riêng, gập sẵn ; tuần vào lớp bắt đầu thì HV rời dải này. Không có ai sắp chuyển thì không có dải */
  const veCl = (cl) => { const no1 = cl.filter((x) => x.phan.some((p) => !p.xong)).length;
    return `<div class="b3-cl ${moCl ? 'mo' : ''}"><button type="button" class="b3-cl-dau" data-mocl aria-expanded="${moCl}">${B.MUI}<b>Sắp chuyển</b>${[['Đến', 1], ['Đi', 0]].map(([t, d]) => [t, cl.filter((x) => +x.den === d).length]).filter((x) => x[1]).map(([t, n]) => `<span>${t} <b>${n}</b></span>`).join('')}${no1 ? `<span class="cho">${no1} chờ bàn giao</span>` : '<span class="text-kq-vuot">✓ Đã bàn giao</span>'}</button>${moCl ? bang([['Học viên', 200], ['Từ / Sang', 180], ['Tuần', 100], ['Bàn giao'], ['', 140]], cl.map((x) => { const con = x.phan.filter((p) => !p.xong), minh = con.some((p) => p.ai === toi); return `<tr class="con"><th scope="row">${x.ten}</th><td>${x.kia}</td><td class="tabular-nums">${x.tuan}</td><td>${!x.phan.length ? '<span class="text-dim">Không cần</span>' : !con.length ? '<span class="text-kq-vuot">✓ Đủ</span>' : `<span class="cho">Chờ ${con.map((p) => (p.ai === toi ? 'bạn' : gon2(p.ai))).join(', ')}</span>`}</td><td class="nut">${minh ? `<button type="button" class="btn btn-primary" data-bangiao="${x.k}">Viết bàn giao</button>` : x.phan.length ? `<button type="button" class="btn" data-xembg="${x.ten}">Đọc bàn giao</button>` : ''}</td></tr>`; }).join('')) : ''}</div>`; };
  function veHv(o) {
    const ds = DS_HV(), sosN = ds.filter((h) => h.sos).length, nTh = ds.filter((h) => h.luot.some(thieu)).length, xem = ds.filter(hop), cat = xem.slice(0, soDong);
    const chips = [['tat', `Tất cả <b>${ds.length}</b>`], ['sos', `SOS <b>${sosN}</b>`], ...(['TVV', 'BPXL'].includes(vai) || !nTh ? [] : [['th', `Thiếu điểm <b>${nTh}</b>`]])];
    const cl = cach ? [] : dsChuyen(), roi = Object.fromEntries(cl.filter((x) => !x.den).map((x) => [x.ten, `Chuyển đi ${x.tuan}`])); let than = '';
    if (cach === 0) than = bang([['Học viên'], ['Đầu vào', 72, 'g'], ['Target', 66, 'g'], ['Kết quả'], ...(vai === 'BPXL' ? [] : [['Case đang mở', 152]]), ['Ngày thi', 102, 'g'], ['TVV', 124], ...(coMenu ? [['', 44]] : [])], cat.map((h) => { const c = caseCua(h); return `<tr>${oTen(h, roi[h.ten], toi)}<td class="g">${h.vao}</td><td class="g">${h.tg}</td><td class="b-kq">${oKq(h)}</td>${vai === 'BPXL' ? '' : `<td>${c.length ? `<button type="button" class="b-case" data-case="${h.ten}|${c[0]}" aria-label="Mở Case của ${h.ten}">${kn(...c)}</button>` : '<span class="text-faint">–</span>'}</td>`}<td class="g">${h.thi || '<span class="text-faint">–</span>'}</td><td>${h.tvv || `<span class="b-notvv">${B.CHUA_TVV}</span>`}</td>${coMenu ? `<td class="g"><button type="button" class="b-mui" data-hvk="${h.ten}" aria-label="Thao tác khác với ${h.ten}">⋯</button></td>` : ''}</tr>`; }).join(''));
    if (cach === 2) than = bang([['Học viên', 0], ['MT gần nhất', 104], ...COT.map((k) => [k, k === 'W' ? 0 : 70, 'g']), ['Overall', 72, 'g'], ['Kỳ vọng', 72, 'g'], ['Kết quả', 124]], cat.map((h) => { const [l, ...cu] = mtCua(h); return !l ? dongChua(h) : dongTest(h, l) + (lichMt.has(h.ten) ? cu.map((x) => dongTest(h, x, 1)).join('') : ''); }).join(''), 'hep');
    const rieng = cach === 1 || cach === 3;
    o.innerHTML = `<section class="card b-ds k-moi"><div class="b-hangloc dau">${doan('Cách xem', dsCach.map((i) => CACH[i]), dsCach.indexOf(cach), 'cach')}${rieng ? '' : `<span class="b-chips">${chips.map(([k, t]) => `<button type="button" class="b-chip" aria-pressed="${loc === k}" data-loc="${k}">${t}</button>`).join('')}</span>`}</div>${rieng ? '<div data-rieng></div>' : `${cl.length ? veCl(cl) : ''}${xem.length ? than : '<p class="b-rong">Không có HV nào</p>'}`}${!rieng && xem.length > cat.length ? `<button type="button" class="b-them" data-hethv>Xem thêm ${xem.length - cat.length} HV${B.MUI}</button>` : ''}</section>`;
    if (cach === 1) B.veTienDo($('[data-rieng]', o), { vai, toi }); if (cach === 3) B.veDauRa($('[data-rieng]', o), { vai, toi });
  }
  /* ---- Tab Tình hình học tập - SOS ---- */
  function veTh(o) {
    const viecSos = (h) => B.viec.filter((x) => x.hv.some(([t]) => t === h.ten) && ['case', 'sos', 'ph'].includes(x.mo)).sort(B.sapTheoHan)[0], ds = DS_HV(), s = ds.filter((h) => h.sos).sort((a, b) => b.sos - a.sos);
    /* bấm dòng nào mở thẳng tuyến SOS của HV đó ; đợt đã qua nằm cả trong một thanh SOS cũ */
    o.innerHTML = `<section class="card b-ds k-moi" aria-label="SOS"><h3 class="b-tdau">SOS<b>${s.length}</b></h3>${bang([['Học viên', 200], ['Mức'], ['Kỹ năng', 150], ['MT'], ['Overall', 0, 'g'], ['Kỳ vọng', 0, 'g'], ['Hạn gần nhất', 0, 'g']], s.map((h) => { const l = mtCua(h).find((x) => B.coDiem(x) && !thieu(x)), v = viecSos(h); return `<tr class="bam" data-tuyen="${h.ten}" tabindex="0" role="button" aria-label="Mở tuyến SOS của ${h.ten}"><th scope="row">${h.ten}</th><td><span class="b-s nho ${S_LOP[h.sos]}">SOS ${h.sos}</span></td><td>${kn(...h.sosKn)}</td><td>${l ? `<b class="b3-mt">${l.mt}</b><small>${l.tuan}</small>` : '–'}</td><td class="g">${l?.ov ? `<b class="${B.mauKq(l.ov, l.kv)}">${l.ov}</b>` : '<span class="text-faint">–</span>'}</td><td class="g"><span class="text-dim">${l?.kv || '–'}</span></td><td class="g">${v ? B.chuHan(v.han) : '<em class="b-han text-faint">–</em>'}</td></tr>`; }).join(''))}${B.thanhSosCu?.({ ds: ds.map((h) => h.ten), toi }) || ''}</section>
      <section class="card b-ds k-moi" aria-label="Tình hình học tập"><h3 class="b-tdau">Tình hình học tập</h3>${B.bangTinhHinh(B.THHT, { vai, toi, coHv: 1 })}</section>`;
  }
  const veVung = () => {
    vung.setAttribute('aria-label', TAB.find((t) => t[0] === tab)?.[1] || ''); const o = document.createElement('div'); o.className = 'b-o-tab'; vung.replaceChildren(o);
    if (tab === 'hv') veHv(o); if (tab === 'th') veTh(o); if (tab === 'pt') { o.classList.add('k-moi'); B.vePhanTich(o, { mo: moKn }); } if (tab === 'vp') B.veTang(o, { vai, toi });
    danhLoc(); if (tab === 'bc') { o.innerHTML = '<section class="card b-ds k-moi"><div></div></section>'; B.veBaoCao($('div', o), { vai, toi }); }
  };
  const ve = () => { veDau(); veCv(); veTabs(); if (tab !== 'vp' && tab !== 'bc' && !(tab === 'hv' && cach % 2)) veVung(); };
  const sangTab = (t, c, l) => { tab = t; if (c != null) cach = c; if (l) datLoc(l); soDong = 12; veTabs(); veCv(); veVung(); $('[data-tabs]', page).scrollIntoView({ block: 'nearest' }); };
  page.addEventListener('click', (e) => {
    const t = (s) => e.target.closest(s), d = (s) => t(`[data-${s}]`)?.dataset[s.replace(/-(.)/g, (_, x) => x.toUpperCase())];
    if (t('[data-ve]')) return goi('moDanhSach', { lop: B.LOP });
    if (t('[data-mocv]')) { datCv(!moCv()); veCv(); return $('[data-mocv]', page)?.focus(); }
    if (t('[data-latlop]')) return B.sangLop(t('[data-latlop]'), vai, toi);
    if (t('[data-bangiao]')) return CHUNG.moBanGiao({ ten: d('bangiao'), vai, toi }); if (t('[data-xembg]')) return B.docBanGiao(d('xembg'), toi); if (t('[data-mocl]')) { moCl = !moCl; return veVung(); }
    if (t('[data-cvhet]')) { cvHet = !cvHet; return veCv(); }
    if (t('[data-xo]')) { const v = B.tatCa()[+d('xo')]; xo.has(v) ? xo.delete(v) : xo.add(v); return veCv(); }
    if (t('[data-chamo]')) return goi('moTest', { lop: B.LOP, tuan: d('chamo') });
    if (t('[data-viec]')) { const m = d('viec'), v = m[0] === 'x' ? B.daXong[+m.slice(1)] : B.tatCa()[+m]; return B.moViec(v, d('ten'), vai, toi); }
    if (t('[data-tab]')) return sangTab(d('tab')); if (t('[data-tabx]')) return sangTab(d('tabx')); if (t('[data-cachx]')) return sangTab('hv', +d('cachx'), 'tat'); if (t('[data-locsos]')) return sangTab('hv', 0, 'sos'); if (t('[data-thieu]')) return sangTab('hv', 2, t('[aria-pressed=true]') ? 'tat' : 'th' + d('thieu'));
    if (t('[data-cach]')) { cach = dsCach[+d('cach')]; if (cach % 2 && loc.startsWith('th')) datLoc('tat'); soDong = 12; veCv(); return veVung(); } if (t('[data-loc]')) { datLoc(d('loc')); return veVung(); } if (t('[data-hethv]')) { soDong = 99; return veVung(); }
    if (t('[data-mokn]') && (t('.b-moknd') || !t('button'))) { moKn = moKn === d('mokn') ? '' : d('mokn'); return veVung(); }
    if (t('[data-luotx]') && (t('.b-mui') || !t('button'))) { const x = d('luotx'); lichMt.has(x) ? lichMt.delete(x) : lichMt.add(x); return veVung(); }
    if (t('[data-phieu]')) { const [ten, m, k] = d('phieu').split('|'); CHUNG.moPhieu({ ten, mt: m, vai, toi, ds: DS_HV().filter((h) => hop(h) && h.luot.some(B.coDiem)).map((h) => h.ten) }); return k && $(`.k-pn [data-d="${k}"]`, goc)?.click(); }
    if (t('[data-case]')) { const [ten, k] = d('case').split('|'); return goi('moCase', { ten, kn: k, vai, toi }); } if (t('[data-tuyen]')) return B.moTuyen( { ten: d('tuyen'), vai, toi });
    if (t('[data-hs]') && tab !== 'vp') return CHUNG.moHoSo({ ten: d('hs'), vai, toi });
    if (t('[data-hvk]')) return B.menuHv(t('[data-hvk]'), d('hvk'), vai, toi);
    if (t('[data-task]')) return menuTask(t('[data-task]'), vai, toi); if (t('[data-khac]') && t('.b-dautrang')) return menu(t('[data-khac]'), [['Thông tin lớp', () => bao('Thông tin lớp: giữ như web nay')], ['Lịch Mock Test', () => goi('moTest', { lop: B.LOP })]]);
  });
  page.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-tuyen]')) { e.preventDefault(); e.target.click(); } });
  page.addEventListener('change', (e) => { const x = e.target; if (x.matches('[data-hm]')) cay = x.value; else if (x.matches('[data-ng]')) ng = x.value; else if (x.matches('[data-chua]')) chua = x.checked; else return; cvHet = false; veCv(); $(`[data-${Object.keys(x.dataset)[0]}]`, page)?.focus(); });
  B.dangKy(ve); ve(); if (tab === 'vp' || tab === 'bc' || (tab === 'hv' && cach % 2)) veVung(); if (nho) $('main', g).scrollTop = nho.cuon;
}
function menu(neo, ds) { const h = hopNho(neo, { nhan: 'Thao tác', rong: 220, than: `<div class="grid p-1.5">${ds.map(([t], i) => `<button type="button" class="b-m" data-i="${i}">${t}</button>`).join('')}</div>` }); h.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { h.dong(); ds[+b.dataset.i][1](); } }); }
/* + Task của lớp: cùng nút + Task ở trang Công việc */
const menuTask = (neo, vai, toi) => (A?.moTask ? A.moTask(neo, vai, toi) : menu(neo, [['Vi phạm', () => B.formGhi({ vai, toi })]]));
Object.assign(B, { manLop, menu, menuTask });
CHUNG.moLop = ({ lop = B.LOP, vai = 'GVCN', toi, tab, mt, cach, nho } = {}) => { if (lop === 'MB FOU 14' && /^(Head|GĐCN)/.test(vai)) return mo('8', 'dr-head'); if (lop !== B.LOP) return bao(`${lop}: bản vẽ thử chỉ có lớp ${B.LOP} và MB FOU 14`); const n = nho && NHO?.(); if (n && n.vai === vai && n.toi === (toi || TOI[vai])) return mo('8', { GVCN: 'gvcn', GV: 'gv', TVV: 'tvv', Head: 'head', BPXL: 'bpxl', Admin: 'admin', 'GĐCN / CX': 'gdcn' }[vai], { toi, giu: true, nho: n }); mo('8', { GVCN: 'gvcn', GV: 'gv', TVV: 'tvv', Head: 'head', BPXL: 'bpxl', Admin: 'admin', 'GĐCN / CX': 'gdcn' }[vai], { toi, tab, mt, giu: true, cach: mt ? 2 : cach }); };
const v = (o) => (g, bu = {}) => manLop(g, { ...o, ...Object.fromEntries(Object.entries(bu || {}).filter(([, x]) => x != null)) });
MAN('8', [
  { id: 'gvcn', ten: 'Hồ sơ Lớp', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GVCN' }) },
  { id: 'sos', ten: 'Tình hình học tập - SOS', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GVCN', tab: 'th' }) },
  { id: 'td', ten: 'Tiến độ trên lớp', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GVCN', cach: 1 }) },
  { id: 'test', ten: 'Mock Test', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GVCN', cach: 2 }) },
  { id: 'bc', ten: 'Báo cáo tháng', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GVCN', tab: 'bc' }) },
  { id: 'pt', ten: 'Phân tích lớp', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GVCN', tab: 'pt' }) },
  { id: 'gv', ten: 'Hồ sơ Lớp', vai: 'GV', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GV' }) },
  { id: 'gv-td', ten: 'Tiến độ, ghi môn mình', vai: 'GV', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GV', cach: 1 }) },
  { id: 'gv-test', ten: 'Mock Test, môn mình trước', vai: 'GV', nen: 'lop-ft-gvcn-hocvien', ve: v({ vai: 'GV', cach: 2 }) },
  { id: 'tvv', ten: 'Hồ sơ Lớp', vai: 'TVV', nen: 'z-hv70-tvv', ve: v({ vai: 'TVV' }) },
  { id: 'head', ten: 'Hồ sơ Lớp', vai: 'Head', nen: 'lop-ft-head-hocvien', ve: v({ vai: 'Head' }) },
  { id: 'head-dr', ten: 'Kết quả đầu ra, lớp FT', vai: 'Head', nen: 'lop-ft-head-hocvien', ve: v({ vai: 'Head', cach: 3 }) },
  { id: 'dr-head', ten: 'Kết quả đầu ra, lớp thường', vai: 'Head', nen: 'lop-ft-head-hocvien', ve: B.manThuong('Head', 'hv') },
  { id: 'dr-gvcn', ten: 'Kết quả đầu ra, lớp thường', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: B.manThuong('GVCN', 'hv') },
  { id: 'bc-final', ten: 'Báo cáo Final, lớp thường', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: B.manThuong('GVCN', 'bc') },
  { id: 'gdcn', ten: 'Hồ sơ Lớp', vai: 'GĐCN / CX', nen: 'lop-ft-head-hocvien', ve: v({ vai: 'GĐCN / CX' }) },
  { id: 'bpxl', ten: 'Hồ sơ Lớp', vai: 'BPXL', nen: 'cv-bpxl', ve: v({ vai: 'BPXL' }) },
  { id: 'admin', ten: 'Hồ sơ Lớp', vai: 'Admin', nen: 'a-ds-head', ve: v({ vai: 'Admin' }) },
]);
