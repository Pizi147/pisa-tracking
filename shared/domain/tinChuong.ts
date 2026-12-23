/** ĐỢT 23 (N397): loại của một tin chuông và hình một tin máy chủ trả về web. */
export type LoaiTinChuong =
  // của bạn
  | 'giao' | 'viec_moi' | 'den_luot' | 'con_xong' | 'xin_han' | 'qua_han_toi' | 'hv_vao' | 'sap_nhan' | 'nx_speaking' | 'chuyen_luot'
  | 'khan' | 'nhac_ten' | 'binh_luan' | 'yc_kq' | 'tra_lai' | 'da_sua_vp' | 'sos' | 'xu_ly_vp' | 'head_duyet' | 'tinh_hinh' | 'lam_lai_bg'
  | 'loi_may' | 'cho_duyet' | 'sap_gio'
  // để biết
  | 'bao_ph' | 'xong' | 'dung' | 'doi_nguoi' | 'hop_kq' | 'hop_doi' | 'hop_huy' | 'qua_han' | 'vi_pham' | 'vp_doi' | 'hv_moi_lop'
  | 'nghi_hoc' | 'tam_dung' | 'quay_lai' | 'case_dong' | 'hoc_tiep' | 'co_bg' | 'bc_ph_dot' | 'bc_ph_han' | 'tvv_moi' | 'khong_toi'
  | 'vang_test' | 'cam_xuc' | 'sua_xong' | 'khac';

/** Một tin của `/notifications` và `tinMoi.ds`. */
export type TinDoc = {
  id: number; kind: string; title: string; body: string | null; dedup_key: string | null; duong: string | null;
  entity_type: string | null; entity_id: number | null; created_at: string; read_at: string | null; danh_dau: number;
  theo_doi?: number; con_viec?: number | null; student_id: number | null; ten_hv: string | null; lop: string | null; han: string | null;
  loai: LoaiTinChuong; cua_ban: 0 | 1; gop: string | null; boi: number | null; ten_boi: string | null; hv: { id: number; ten: string }[] | null;
};
