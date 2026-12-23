/** N360 (chủ SP 23/12, khung v59 `cx`): năm cảm xúc thả được cho một bình luận, đúng thứ tự hiện. */
export const CAM_XUC = [['dong_y', '👍', 'Đồng ý'], ['thich', '❤️', 'Thích'], ['vui', '😄', 'Vui'], ['chuc_mung', '🎉', 'Chúc mừng'], ['cam_on', '🙏', 'Cảm ơn']] as const;
export type LoaiCamXuc = (typeof CAM_XUC)[number][0];
/** Một ô dưới bình luận: `n` người (kể cả mình), `ten` = tên những người KHÁC theo giờ thả; mình thì `toi`. */
export type CamXuc = { loai: LoaiCamXuc; n: number; toi: boolean; ten: string[] };
