# PISA Tracking — Prompt rà soát và sửa website

Ngày rà soát: 06/12/2026 (giờ Việt Nam).

Trạng thái: đã cập nhật 9 câu trả lời của chủ sản phẩm ngày 06/12/2026 vào yêu cầu, hướng sửa và nghiệm thu. Các điểm còn mở được liệt kê riêng ở mục 4.2. Đây là cập nhật prompt, chưa triển khai sửa website.

## 1. Mục tiêu và cách sử dụng

Hãy rà soát và sửa PISA Tracking trên nền hệ thống hiện có, bảo đảm thao tác dễ hiểu, công việc đến đúng người, lịch sử đủ để tra cứu và quy trách nhiệm, quyền nhất quán giữa giao diện và máy chủ.

Tài liệu này hợp nhất **12 yêu cầu của chủ sản phẩm**, kết quả đối chiếu mã nguồn và các đề xuất triển khai. Không xem đề xuất hoặc câu hỏi chưa được trả lời là quyết định nghiệp vụ đã duyệt.

Thứ tự ưu tiên khi thực hiện:

1. Yêu cầu mới và câu trả lời bổ sung của chủ sản phẩm.
2. Quy tắc nghiệp vụ hiện hành không mâu thuẫn với yêu cầu mới.
3. Đề xuất trong tài liệu này, sau khi phân biệt rõ phần kỹ thuật cần thiết với lựa chọn nghiệp vụ cần chốt.

Không chỉ sửa phần hiển thị. Kiểm tra xuyên suốt: dữ liệu nguồn → người chịu trách nhiệm → quyền → danh sách việc → thao tác lưu → thông báo → lịch sử → báo cáo. Không triển khai tính năng trùng với chức năng đã có nhưng đang khó tìm hoặc bị lọc mất.

## 2. Mốc mã nguồn và giới hạn của lần rà soát

- Repository: https://github.com/Pizi147/pisa-tracking
- Nhánh: `main`.
- Commit: `ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64`, ngày 03/12/2026.
- Lúc kiểm tra GitHub không có pull request đang mở. Không kết luận mọi nhánh riêng đều đã được gộp.
- Đã đọc tài liệu sản phẩm, bản đồ mã nguồn, quy tắc repo, các đường xử lý liên quan đến 12 yêu cầu; đối chiếu frontend, backend, domain và các test hiện có.
- Chưa có URL website đang dùng, phiên đăng nhập theo vai hoặc hai ảnh của mục 4. Chưa xác minh commit đang triển khai, cấu hình quyền và dữ liệu thực tế. Các kết luận dưới đây là kết luận về mã nguồn đã ghim, không phải tuyên bố đã bấm thử toàn bộ website production.
- Không sửa mã nguồn, không tạo PR, không merge, không deploy, không sửa dữ liệu thật trong lần rà soát này.
- Kết quả chạy kiểm tra tự động được ghi ở phần cuối tài liệu.

## 3. Hiểu hệ thống trước khi sửa

Đây là công cụ nội bộ theo dõi tiến độ học viên IELTS, gồm hai nhánh nghiệp vụ chính:

- **Lớp thường:** chương trình, Progress/Final Test, điểm theo môn, cuối khóa, hướng học/lớp tiếp theo và chuyển sang FT.
- **Fast Track:** lộ trình của từng học viên, MT0/Mock Test, kỳ vọng, SOS, Case và phương án hỗ trợ, thi thật và bước tiếp sau thi.

Các mảng liên kết với nhau: Học viên & Lớp; hồ sơ học viên/lớp; Test; Công việc; Case/PA; Ý thức/WL; bàn giao; báo cáo phụ huynh; Tutor; Phân tích; Lưu trữ; tài khoản/quyền/thông báo. Người dùng có thể giữ nhiều vai và phạm vi nhiều chi nhánh. `Admin` vận hành và `Quản trị hệ thống` không được mặc nhiên coi là một vai.

Rủi ro lớn nhất là một học viên chuyển lớp hoặc đổi GV nhưng công việc và lịch sử bị suy lại theo phân công hiện tại. Vì vậy phải tách rõ:

- Người phụ trách công việc hiện tại.
- Người chịu trách nhiệm ở kỳ/thời điểm phát sinh nghĩa vụ.
- Người thực sự thực hiện hoặc làm thay.
- Người được xem/theo dõi.

## 4. Quyết định đã chốt và thông tin còn thiếu

### 4.1. Các quyết định bổ sung của chủ sản phẩm

| Mã tham chiếu | Quyết định đã chốt |
|---|---|
| Q01 | Giữ mở Case cũ và giữ trách nhiệm cho GV cũ. Khi mới nhận HV, GV mới không phải thao tác Case cũ, có thể tự tạo Case mới. Chỉ bàn giao Case cũ sau khi GV cũ hoàn thành hết kỳ cuối cùng; sau bàn giao GV mới được chọn tiếp tục Case/PA hoặc dừng hẳn. |
| Q02 | Head, GĐCN, Quản trị hệ thống được chọn xem công việc của GV khác. Lead TVV và Lead BPXL được xem công việc nhân viên khác trong đội ngũ của mình. |
| Q03 | Điểm đầu vào luôn giữ trong lịch sử. Hồ sơ lớp hiển thị 3 test gần nhất, tính cả đầu vào trong tập xét. Hồ sơ HV được hiển thị đầy đủ, không áp giới hạn 3 test của hồ sơ lớp. |
| Q04 | Người phụ trách, người giao việc hoặc người bắt đầu tuyến công việc, Head và GĐCN được sửa công việc đã hoàn thành. Quản trị hệ thống có quyền tối đa theo Q05. |
| Q05 | Admin là Admin vận hành chi nhánh; Quản trị hệ thống là vai khác, có quyền tối đa. |
| Q07 | Chuyển tiếp lộ trình dành cho lớp thường chuẩn bị sang lộ trình tiếp theo, đích có thể là FT hoặc lớp thường khác. Không phải bổ sung lịch MT cho FT đang học. |
| Q08 | Task vàng theo khung quyết định đã có của web. Không đồng nhất với việc đến hạn hôm nay; không tự đặt lại ngưỡng 2, 3 hay 5 ngày. Con số 3/5 ngày người dùng nhắc là ước nhớ, không phải yêu cầu đổi luật. |
| Q04b | Bấm lại nút hoàn thành để chuyển công việc sang chưa hoàn thành và mở lại. Mở lại công việc chính không mở lại công việc con; trạng thái của chúng độc lập. Áp dụng quyền sửa đã chốt ở Q04/Q05. |
| Q09 | Khi bấm “Lưu – bài tiếp”, ưu tiên kỹ năng tiếp theo được phép chấm của cùng HV; hết các kỹ năng đó thì chuyển sang HV tiếp theo. |

### 4.2. Thông tin còn thiếu

- **Q06:** chưa có ảnh 1 và 2 để xác định hai vùng giao diện cần sửa.
- **URL:** chưa có địa chỉ website thực tế để đối chiếu bản triển khai; phần phân biệt Admin ở Q05 đã chốt, không hỏi lại.

Các điểm còn thiếu không ngăn cập nhật và chuẩn bị những yêu cầu đã rõ. Mốc “kỳ cuối cùng” phải gắn với kỳ nghiệp vụ hiện có của Case/PA; khi triển khai nếu có nhiều loại kỳ không ánh xạ được thì nêu tình huống cụ thể, không tự lấy ngày chuyển lớp làm ngày hoàn thành kỳ.

## 5. Yêu cầu nghiệp vụ được sắp xếp lại

### A. Trách nhiệm, Case và bàn giao — yêu cầu gốc 3

**Yêu cầu của chủ sản phẩm — đã chốt, thay các phương án đóng/xóa tự động trước đây**

- Không để Case/công việc cũ của lớp cũ, dù FT hay lớp thường, tự đổ sang GV lớp mới rồi biến thành quá hạn của họ.
- **Giữ mở Case cũ và để trách nhiệm cho GV cũ.** Không tự đóng, xóa khỏi việc phải làm hoặc bàn giao chỉ vì HV chuyển lớp, lớp kết thúc hay đổi GV.
- Khi mới nhận HV, GV mới không có Case cũ nào phải làm/thao tác. Không sinh yêu cầu nhận, xác nhận, cập nhật PA hoặc kết thúc Case cũ cho GV mới ở thời điểm này.
- GV mới có thể tự tạo Case mới nếu thấy cần. Case mới độc lập về người phụ trách, kỳ và hạn; cơ chế chống trùng không được chặn chỉ vì Case cũ cùng HV/kỹ năng còn mở do GV cũ giữ.
- GV cũ phải hoàn thành hết kỳ cuối cùng thuộc trách nhiệm mình thì Case cũ mới được bàn giao. Đến ngày cuối kỳ nhưng chưa làm xong không được coi là đủ điều kiện bàn giao.
- Sau khi bàn giao hợp lệ, GV mới được lựa chọn **tiếp tục Case/PA** hoặc **dừng lại hẳn**. Không mặc định buộc tiếp tục hoặc tự khởi động kỳ PA mới trước lựa chọn này.
- Case/PA cần kết thúc khi lên FT từ BE/ELE vẫn do GV cũ xử lý/kết thúc; không chuyển phần còn thiếu đó sang GV mới. Quyết định mới giữ mở thay thế khả năng cho việc biến mất khi chưa làm trong prompt ban đầu.
- Tuyến Case phải tuân thủ cùng nguyên tắc trách nhiệm với hệ thống Công việc. Lịch sử người cũ chưa làm/quá hạn phải được giữ; không chuyển trách nhiệm lịch sử sang người nhận.

**Đề xuất triển khai**

- Mỗi nghĩa vụ có định danh ổn định và kỳ riêng; lưu người chịu trách nhiệm, lớp nguồn, hạn gốc, mốc bàn giao, người nhận, người thực hiện và lý do đóng.
- Không tính lại chủ thể lịch sử chỉ từ lớp/phân công hôm nay. Nếu có dữ liệu sổ nghĩa vụ hiện hữu thì mở rộng/dùng lại, không dựng hệ thống song song.
- Người cũ nghỉ việc hoặc mất quyền: không tự chuyển nghĩa vụ sang GV mới. Cần cơ chế người quản lý có quyền xử lý thay và ghi rõ người thực hiện; trách nhiệm đã phát sinh vẫn thuộc bản ghi cũ. Đây là đề xuất xử lý ngoại lệ, không thay đổi quy tắc bàn giao đã chốt. Không cấp quyền trở lại cho tài khoản đã bị khóa chỉ để giữ trách nhiệm.
- Chặn đường tự đóng Case còn nghĩa vụ của GV cũ trong các luồng chuyển lớp/kết thúc lớp liên quan. Với dữ liệu đã bị máy đóng trước đây, giữ lý do lịch sử, đối chiếu phần chưa làm để đề xuất khôi phục; không tự coi là GV đã hoàn thành.
- Quyền GV cũ phải đủ để xử lý Case/PA và kỳ mình giữ sau chuyển lớp, không mở rộng thành quyền sửa mọi dữ liệu ở lớp mới. Người quản lý làm thay phải ghi đúng danh tính người thực hiện.
- Khi bàn giao, lưu kỳ đã hoàn thành, thời điểm, người giao/nhận và lựa chọn tiếp tục/dừng. Không dùng lại hạn đã quá của kỳ cũ làm hạn mới của GV nhận.
- Lập báo cáo đối chiếu các trường hợp bị gán sai trước khi sửa dữ liệu cũ. Không có đủ dấu vết thì đánh dấu cần kiểm tra, không tự quy lỗi một cá nhân.

**Nghiệm thu**

1. A có PA quá hạn rồi HV chuyển sang lớp của B: B không nhận nợ quá hạn cũ; lịch sử vẫn chỉ rõ A.
2. A không còn vai tại chi nhánh: nợ cũ không tự biến thành quá hạn của B.
3. Chuyển lớp trước hạn nhưng vẫn trong kỳ của A: A giữ mở và xử lý hết kỳ cuối cùng; B không có thao tác bắt buộc với Case cũ.
4. FT → FT, BE/ELE → FT, đổi GV trong cùng lớp, chuyển chi nhánh, chuyển nhiều lần, kết thúc lớp, hoàn tác chuyển lớp đều có kết quả nhất quán.
5. A hoàn thành hết kỳ cuối cùng mới được bàn giao; B được chọn tiếp tục hoặc dừng. Không tự tính B quá hạn trong thời gian A chưa hoàn tất.
6. B tạo Case mới cho cùng HV/kỹ năng được dù Case cũ còn mở. Case mới không nhận nợ hoặc bị gộp sai với Case cũ.
7. GV mới ghi kết quả cho kỳ mới không bị trộn với kỳ cũ. Làm thay không làm mất danh tính người chịu trách nhiệm ban đầu.

### B. Công việc: đủ việc, theo dõi và tra cứu — yêu cầu gốc 5, 8, 11

#### B1. Theo dõi việc của GV hoặc nhân viên khác

- Khôi phục lối vào dễ thấy để chọn GV và theo dõi đúng danh sách công việc của GV đó trong phạm vi quyền được cấp.
- Không chỉ có “Của GV” gộp mọi GV hoặc buộc người dùng tìm qua màn khác/đường dẫn có sẵn.
- Hiển thị rõ đang xem công việc của ai. Quyền xem và quyền làm thay là hai quyền khác nhau; xem dưới tên GV không có nghĩa đăng nhập hay thực hiện thao tác bằng danh tính của họ.
- Head và GĐCN được xem công việc GV trong phạm vi quản lý; Quản trị hệ thống có quyền tối đa.
- Lead TVV được chọn xem công việc nhân viên trong đội TVV của mình; Lead BPXL được chọn xem công việc nhân viên trong đội BPXL của mình. Không mở xem mọi nhân viên chỉ vì cùng chi nhánh.
- Bộ chọn người phải hỗ trợ đúng loại nhân sự theo vai, không chỉ hỗ trợ GV. Kiểm phạm vi đội ngũ tại API và danh sách chọn, bao gồm trường hợp người dùng nhập trực tiếp ID ngoài đội.

#### B2. Ghi tiếp lộ trình và các công việc còn bị bỏ sót

- Đưa việc **chuyển tiếp lộ trình cho lớp thường chuẩn bị sang lộ trình kế tiếp** vào trang Công việc; lớp đích có thể là FT hoặc lớp thường khác. Không bắt người dùng vào sâu hồ sơ lớp mới phát hiện.
- Rà soát mọi đầu ra bắt buộc ở hồ sơ lớp/HV và các module khác: đầu ra nào còn thiếu nhưng chưa sinh việc thì phải bổ sung vào nguồn Công việc đúng người, đúng thời điểm.
- Đối chiếu việc “Chốt lộ trình” đã có với cả hai hướng lớp thường → FT và lớp thường → lớp thường. Tìm nguyên nhân trường hợp cần chuyển tiếp không hiện: quyền, người được giao, ngưỡng sinh việc, loại lớp, trạng thái hoặc bản deploy. Không thay yêu cầu này bằng việc xếp lịch MT, xét kỳ vọng sau FT hay bước tiếp sau thi.
- Mỗi công việc phải mở được đúng thao tác cần thực hiện, ưu tiên tại chỗ; làm xong thì cập nhật đồng bộ danh sách và số đếm.

#### B3. Công việc đã hoàn thành

**Yêu cầu giữ nguyên:** việc đã hoàn thành phải tìm lại và sửa được; nằm dưới cùng mỗi đầu mục công việc, vẫn chia các mục nhỏ tương ứng; có lọc theo lịch và tìm theo tên HV, lớp, tên công việc. Phần việc đang mở bên trên cũng cần ô tìm kiếm và bộ lọc theo lớp.

**Phương án đề xuất để thực hiện yêu cầu:**

1. Trong mỗi nhóm nghiệp vụ, phần đang làm ở trên; phần “Đã hoàn thành” gập mặc định ở cuối, giữ các nhóm con tương ứng.
2. Thanh lọc chung: tìm kiếm tên HV/mã HV/lớp/tên việc; lớp; loại việc; người phụ trách khi có quyền. Từ khóa tìm kiếm không làm mất quyền hoặc phạm vi đang chọn.
3. Phần hoàn thành có khoảng ngày “Từ ngày – Đến ngày”, mặc định gần đây để tải nhanh nhưng có thể tìm quá 7 ngày. Ghi rõ đang lọc theo ngày hoàn thành.
4. Khi mở một việc cũ, thấy nội dung tại thời điểm hoàn thành, người chịu trách nhiệm lúc đó, người thực hiện, hạn, ngày hoàn thành và nhật ký sửa.
5. Người phụ trách, người giao việc hoặc người bắt đầu tuyến công việc, Head, GĐCN được sửa việc đã hoàn thành; Quản trị hệ thống có quyền tối đa. Lead được xem đội không tự có quyền sửa nếu không thuộc một trong các điều kiện này. Bấm lại nút hoàn thành sẽ chuyển đúng công việc đó sang chưa hoàn thành và mở lại, theo cùng phạm vi quyền đã chốt. Mở lại công việc chính không đổi trạng thái công việc con; trạng thái chính/con độc lập, không lan truyền thao tác mở lại. Giữ nguyên định danh việc, ghi nhật ký thay đổi trạng thái, không xóa lịch sử hoàn thành/quá hạn và không sinh nghĩa vụ trùng. Việc mở lại trở về danh sách đang làm; số đếm cập nhật theo luật hạn hiện hành.
6. Tìm kiếm/lọc/phân trang ở máy chủ; chỉ tải phần lịch sử khi mở. Không tải toàn bộ lịch sử nhiều năm mỗi lần vào trang Công việc.
7. Bộ lọc lớp/chi nhánh/FT–lớp thường/người đang chọn phải áp cho cả phần đang làm và đã hoàn thành.

**Nghiệm thu:** tải lại trang vẫn tìm được việc cũ; tìm được việc cách đây hơn 7 ngày; quản lý xem đúng lịch sử của GV được chọn; tìm theo HV/lớp/tên việc cho kết quả đúng; sửa theo quyền và có nhật ký; số việc đang làm không cộng việc đã hoàn thành.

### C. Chấm test và điểm đầu vào — yêu cầu gốc 1, 6

#### C1. “Lưu · bài tiếp”

- Sau khi lưu, ưu tiên kỹ năng tiếp theo của **cùng học viên**, nếu GV được giao/quyền chấm kỹ năng đó.
- Không mặc định nhảy sang HV khác cùng kỹ năng như hiện tại.
- Chỉ chuyển sau khi máy chủ xác nhận lưu thành công; nếu lỗi, giữ nguyên bài và dữ liệu đang nhập.
- Bỏ qua kỹ năng không học, không được chấm hoặc không còn bài cần xử lý. Xác định rõ W1/W2 và bài của các lượt khác nhau để không nhảy nhầm kỳ test.
- Giữ thứ tự HV ổn định trong phiên; tải lại dữ liệu không mở lại ô vừa lưu.
- Sau khi lưu thành công bằng “Lưu – bài tiếp”, nếu HV hiện tại không còn kỹ năng tiếp theo được phép chấm thì chuyển sang HV tiếp theo theo thứ tự ổn định trong phiên. Không tự chuyển khi chỉ bấm “Lưu” hoặc lưu thất bại. Khi không còn bài hợp lệ tiếp theo, thông báo đã hết danh sách, không quay vòng gây chấm trùng.
- Kiểm tra đồng thời lưới FT, lớp thường, màn một kỹ năng, hồ sơ một lượt, Speaking chéo và màn điện thoại.

#### C2. Grammar và W1/W2 ở đầu vào

- Thêm trường điểm Grammar khi ghi điểm đầu vào. Người nhập được ghi theo cách họ muốn, ví dụ `35/50`, `70%`; không ép trường này thành band IELTS.
- Ở lớp thường, điểm Grammar được hiển thị thay vị trí W khi quan sát điểm đầu vào. Ở lớp FT, ưu tiên hiển thị điểm theo band IELTS, không đưa Grammar vào chỗ W.
- Điểm đầu vào **luôn được giữ trong lịch sử**. Trong hồ sơ lớp, lấy 3 test gần nhất và tính điểm đầu vào như một mốc trong tập xét: đầu vào + 1 test thì hiện 2 mốc; đầu vào + 2 test thì hiện 3; khi có 3 test mới hơn, đầu vào rời phần tóm tắt nhưng vẫn còn lịch sử.
- Trong hồ sơ HV, hiển thị đầy đủ điểm đầu vào và các test để GV theo dõi tiến độ; không áp giới hạn 3 test của hồ sơ lớp. Nếu MT0 chính là mốc đầu vào đã liên kết thì không hiển thị/đếm trùng cùng một lượt thành hai test.
- Điểm đầu vào/MT0 hiển thị trong hồ sơ phải tách W1 và W2.
- Không tự tách một điểm W gộp cũ thành hai điểm W1/W2 giống nhau. Dữ liệu chỉ có W gộp phải được nhận diện trung thực và có đường bổ sung.
- Giữ cách nhập và đơn vị Grammar; không đưa `35/50` vào tính Overall/band hoặc đồ thị band nếu chưa có quy tắc quy đổi được chốt.
- Đồng bộ: thêm HV, nhập hàng loạt, sửa hồ sơ, hồ sơ GV xem, bảng lớp, biểu đồ và xuất dữ liệu. Không chỉ thêm ô ở một form.

### D. Ý thức và bằng chứng WL — yêu cầu gốc 2

- Các bước nâng bậc có WL bắt buộc có **tệp đính kèm hoặc liên kết** thì mới được đi qua/hoàn tất bước đó.
- Kiểm tra cả nâng bậc thông thường, vượt bậc/đề xuất, người có quyền áp trực tiếp và xử lý nhiều HV. Không để một đường gọi khác bỏ qua điều kiện.
- Kiểm ở máy chủ trong thao tác chốt trạng thái; giao diện thông báo thiếu bằng chứng ngay tại nơi làm việc.
- Cho phép lưu nháp để đính kèm, nhưng không nâng bậc/chốt thành công trước khi tệp hoặc link được lưu thành công.
- Link rỗng, chỉ khoảng trắng, tệp tải thất bại hoặc đã bị gỡ không được tính là bằng chứng.
- Không mở rộng yêu cầu bắt buộc bằng chứng sang mọi Report hoặc nghiệp vụ không có WL.
- Trước khi triển khai, xác nhận phạm vi áp dụng cho WL 1/2/3, khai bậc quá khứ và bằng chứng dùng chung trong thao tác hàng loạt nếu dữ liệu cũ chưa quyết định được. Không tự buộc các bản ghi lịch sử đã chốt quay về lỗi.

### E. Thao tác và giao diện — yêu cầu gốc 4, 7, 9

#### E1. Hai vùng giao diện trong ảnh

- Sửa bố cục, phân cấp, khoảng cách, căn chỉnh và cách bố trí thao tác tại đúng hai vùng của ảnh 1/2.
- **Chờ ảnh Q06.** Không tự chọn màn khác để thay thế yêu cầu này.
- Giữ chức năng đã có; làm rõ phần chính/phụ, giảm thao tác dư, dùng tốt trên desktop và màn 375 px.

#### E2. Đổi hạn lưu ngay

- Chọn ngày hạn mới thì lưu luôn, bỏ bước bấm “Lưu hạn”.
- Vẫn hỗ trợ gõ ngày. Chỉ lưu khi ngày hợp lệ và người dùng đã hoàn tất thao tác nhập; không gửi yêu cầu theo từng ký tự.
- Có trạng thái đang lưu/đã lưu/lỗi rõ ràng. Lưu thất bại không báo thành công hoặc âm thầm bỏ ngày người dùng vừa chọn.
- Tránh đáp ứng cũ ghi đè lựa chọn mới khi đổi ngày nhanh. Giữ xử lý xung đột hiện có.
- Đồng bộ hạn ở Công việc, Case/PA, hồ sơ, chuông và báo cáo; giữ lịch sử đổi hạn và đường hoàn tác phù hợp.

#### E3. Menu “…” trên dòng HV trong hồ sơ lớp

- Có các thao tác tương ứng với khi mở hẳn hồ sơ HV, trong hình thức gọn hơn và theo đúng quyền/trạng thái của HV.
- Dùng chung nguồn quy tắc hành động để menu hai nơi không tiếp tục lệch nhau. Không sao chép một danh sách nút rồi duy trì riêng.
- Rà các nhóm: sửa thông tin; lịch MT/lộ trình; bước tiếp; chuyển lớp/đề xuất chuyển lớp; kết quả thi; Case/Ý thức; tạm dừng/kết thúc/quay lại học; lịch sử; thao tác xóa theo quyền.
- Có thể nhóm mục thường dùng và ít dùng, nhưng không bỏ hành động hợp lệ chỉ vì menu cần gọn.
- Mở đúng HV ngay tại lớp khi phù hợp; đóng panel vẫn giữ bộ lọc và vị trí đang xem.

### F. Chuông thông báo — yêu cầu gốc 10

- Số trên chuông bằng tổng task vàng + đỏ, gộp một số.
- Có ít nhất một task quá hạn thì badge đỏ; không có quá hạn nhưng có task vàng thì badge vàng.
- Không lấy số thông báo chưa đọc thay số công việc. Không cộng trùng dòng cha/con hoặc việc hiện ở nhiều nhóm.
- Dùng đúng quy tắc phân loại task vàng/đỏ đã có của web và cùng phạm vi với danh sách mở từ chuông. Tra nguồn luật/cấu hình và hàm tính trạng thái thực tế, kể cả khác biệt theo loại việc nếu có; tái sử dụng nguồn đó để đếm. **Không tự đặt ngưỡng 2/3/5 ngày, không thu hẹp vàng thành hôm nay.** Con số 3/5 ngày người dùng nhắc chỉ là ước nhớ.
- Phát hiện màu vàng của ô hạn trong snapshot mã nguồn chỉ là bằng chứng về hàm hiển thị đó; không được lấy nó làm quy tắc mới cho toàn bộ task nếu nguồn nghiệp vụ khác. Nếu nguồn luật và code mâu thuẫn, trình bày rõ sai khác để sửa theo luật hiện hành.
- Lưu xong, đổi hạn, bàn giao, hoàn tác, đổi vai và đổi phạm vi phải cập nhật số/màu tương ứng.

### G. Rà soát quyền toàn hệ thống — yêu cầu gốc 12

- Lập một ma trận theo **vai × hành động × phạm vi × trạng thái dữ liệu**, gồm quyền xem, tạo, sửa, xóa, làm thay, chuyển lớp, chọn nhiều, xem lưu trữ, sửa lịch sử, đổi hạn và xuất dữ liệu.
- Kiểm tra ít nhất: GV/GVCN/GVBM, GV Speaking chéo, Head/QL, Quản trị, Admin vận hành, TVV, CX và các vai lead/kiêm nhiệm liên quan.
- Kiểm chứng phản ánh TVV chuyển lớp/cập nhật sau thi được nhưng không xem Lưu trữ; không mặc định cho rằng TVV báo nhầm.
- Kiểm chứng Admin quản lý lớp/HV nhưng không có Chọn nhiều/Chuyển lớp. Admin ở đây là **Admin vận hành chi nhánh**; sửa quyền Chọn nhiều/Chuyển lớp phù hợp trong phạm vi chi nhánh. **Quản trị hệ thống là vai riêng có quyền tối đa**; không biến Admin vận hành thành Quản trị chỉ để giải quyết thiếu một nút.
- Giao diện lấy khả năng thao tác từ cùng quy tắc backend. Tránh kiểm tên vai ở một nơi và kiểm quyền ở nơi khác gây mất lối vào dù API cho phép.
- Chọn nhiều là cơ chế chọn đối tượng; từng hành động hàng loạt phải có quyền riêng. Không buộc có quyền sửa lộ trình chỉ để xuất hoặc thao tác khác đã được phép.
- Kiểm trực tiếp API với đối tượng ngoài phạm vi, không chỉ thử nút đã hiện. Quyền xem không tự kéo theo quyền sửa/làm thay.
- Thử tài khoản nhiều vai, đổi góc nhìn, chuyển chi nhánh, GV cũ/người nhận bàn giao, HV lưu trữ và lớp kết thúc. Thu quyền phải có hiệu lực ở lần gọi tiếp theo.

## 6. Kết quả đối chiếu mã nguồn

Quy ước: **Xác nhận** = nhìn thấy đường xử lý trong mã nguồn; **chênh yêu cầu** = hành vi hiện tại khác yêu cầu mới, không nhất thiết lỗi so với quy tắc cũ; **cần tái hiện** = cần dữ liệu/phiên thực tế. P1 ưu tiên cao do trách nhiệm/quyền hoặc chặn nghiệp vụ; P2 ưu tiên tiếp theo về thao tác/khả năng tra cứu. Không coi các mục đã kiểm là danh sách đầy đủ mọi lỗi có thể tồn tại.

### F01 — “Bài tiếp” đang đi theo cột kỹ năng trước, không theo HV — P1

- **Xác nhận, chênh yêu cầu 1.** `shared/domain/baiKeTiep.ts:30–38` duyệt HV khác cùng kỹ năng trước, rồi mới xét kỹ năng khác.
- Tái hiện trực tiếp bằng hàm của repo: hàng 1 còn Reading, hàng 2 còn Listening; đang lưu Listening của hàng 1 → trả `{khoa:2, kyNang:'listening'}`.
- Cần sửa thuật toán dùng chung và test `server/src/tests/r1LuuTiep.tests.ts`, không chỉ đổi nhãn nút. Test cũ hiện bảo vệ thứ tự cũ.

### F02 — WL có thể chốt mà chưa có bằng chứng — P1

- **Xác nhận, chênh yêu cầu 2.** `server/src/yThuc/xuLy.ts:232–266` ghi bước xử lý thành `done` không có điều kiện bắt buộc tệp/link cho WL; `guiDeXuat` từ khoảng dòng 934 đọc tệp nhưng không chặn danh sách rỗng, kể cả nhánh quản lý áp trực tiếp.
- Luồng hàng loạt ở `server/src/yThuc/lo.ts` dùng chung `luuXuLy`; phải sửa đồng bộ nháp, gửi, duyệt và chốt, tránh chỉ chặn một form.

### F03 — Khi GV cũ mất vai, việc quá hạn có thể quay về GV hiện tại — P1

- **Xác nhận đường xử lý; ảnh hưởng dữ liệu thật cần tái hiện.** `server/src/cases/lucHan.ts:12–33` chỉ giữ người lúc hạn nếu còn làm ở chi nhánh. `server/src/cases/giuKetQua.ts:68–71` dùng người hiện tại khi không có người lúc hạn.
- `server/src/tests/prN83ViecCu.tests.ts` có test N83VC-2 khẳng định GV cũ hết vai thì người giữ chuyển sang GV hôm nay. Đây là hành vi được test cũ chấp nhận.
- Không kết luận sổ KPI đã sai trong mọi trường hợp; cần đối chiếu cả `/my-work`, sổ nghĩa vụ và báo cáo. Tuy nhiên nó tạo đường gán việc quá hạn cho người mới trái nguyên tắc yêu cầu 3 nếu không tách trách nhiệm lịch sử.

### F04 — Giữ việc cũ dựa trên “đã quá hạn”, chưa dựa trên toàn bộ kỳ trách nhiệm — P1

- **Xác nhận, trái quyết định Q01 đã chốt.** `giuKetQua.ts`/`lucHan.ts` chỉ kích hoạt quy tắc người cũ khi hạn trước hôm nay. `server/src/classes/luatLoTrinh.ts:505–526` trì hoãn đổi chủ Case khi có bước đã quá hạn trước mốc chuyển; các trường hợp khác có thể đổi chủ/tính lại hạn.
- Điều này không tương đương “GV cũ phụ trách tới hết kỳ”, nhất là chuyển lớp trước hạn nhưng trong kỳ đang làm. Cần khóa trách nhiệm theo kỳ đã chốt, không chỉ theo trạng thái đỏ.

### F05 — Lịch sử PA đã xong suy người phụ trách theo hôm nay — P1

- **Xác nhận.** `server/src/phanTich/viecDaXong.ts:291–328` lấy PA hoàn thành trong 7 ngày rồi gọi `nguoiGiuKetQua(..., homNay)` với lớp hiện tại, không truyền người/kỳ lịch sử.
- A làm xong, sau đó đổi sang B: kết quả có thể rời lịch sử của A và xuất hiện dưới B. Không được dùng phép suy này làm bằng chứng ai đã thực hiện.
- Sửa bằng thông tin nghĩa vụ/người thực hiện đã lưu ở thời điểm hoàn thành; không đơn thuần kéo dài cửa sổ 7 ngày.

### F06 — Công việc đã xong bị giới hạn ở 7 ngày và thiếu tìm/lọc lịch sử — P2

- **Xác nhận, chênh yêu cầu 11.** `server/src/phanTich/viecDaXong.ts:291–305` dùng cửa sổ 7 ngày; `web/src/modules/congViec/DanhSachViec.tsx:285–309` gọi `/my-work/vua-xong` không có tham số ngày/tìm kiếm.
- `HoTroHocVienTab.tsx:602` không tải lịch sử máy chủ khi quản lý đang xem người khác. Vì vậy không nên kết luận “không có lịch sử”, mà là lịch sử hiện có chưa đáp ứng phạm vi, thời gian và thao tác cần thiết.

### F07 — Lọc phần vừa xong chưa đồng bộ bộ lọc đang xem — P2

- **Xác nhận tại đường truyền bộ lọc.** `HoTroHocVienTab.tsx:822` truyền cho lịch sử máy chủ điều kiện `tabCua(x) === tab`; không truyền đầy đủ lớp/chi nhánh/khung đang lọc.
- Tình huống: chọn một lớp hoặc FT/lớp thường, mở Vừa xong; có khả năng thấy việc cùng nhóm nhưng ngoài bộ lọc đó. Đây là vấn đề nhất quán hiển thị, không tự suy là rò dữ liệu vượt quyền.
- Dùng một đối tượng bộ lọc chung cho phần đang làm và lịch sử; giữ kiểm quyền máy chủ độc lập.

### F08 — Backend xem một GV vẫn còn, giao diện Công việc thiếu bộ chọn trực tiếp — P2

- **Xác nhận trong màn Công việc đã đọc.** `server/src/worklist/mywork.ts` có `viecCuaNguoi`/`gvDangXem`; frontend đọc tham số `nguoi=<id>`. Tuy nhiên vùng điều khiển `HoTroHocVienTab.tsx:695–710` chỉ có các lựa chọn Của tôi/Của GV/Tất cả, không có bộ tìm chọn một GV.
- Một số đường dẫn từ Tổng quan vẫn dẫn tới một GV. Cần khôi phục khả năng chọn ngay tại Công việc, không dựng lại endpoint đã có.
- “Của GV” hiện còn dùng `viecGapCuaGv`, chỉ lấy việc gần hạn/quá hạn; phải phân biệt với danh sách đầy đủ của một GV.

### F09 — Điểm đầu vào vẫn chỉ hỗ trợ L/R/W/S theo band — P1

- **Xác nhận, chênh yêu cầu 6.** `server/src/students/students.ts:897–912` chỉ đọc Listening/Reading/Writing/Speaking, kiểm 0–9 bước 0.5. Form `StudentManagePanel.tsx:365–393` gửi cùng cấu trúc.
- `server/src/students/profile.ts:666–690` trả baseline theo W gộp; đường nhập tay hiện chưa có Grammar/W1/W2 độc lập. Không được tuyên bố toàn bộ dữ liệu MT0 gốc không có W1/W2: cần giữ và khai thác dữ liệu chi tiết đã có của lượt test.
- Sửa mô hình, API và các cách xem cùng nhau; không dùng cột W band để chứa chuỗi Grammar.

### F10 — Đổi hạn đang cần nút lưu riêng — P2

- **Xác nhận.** `web/src/ui/DongHan.tsx:71–76` chỉ đổi state khi chọn ngày; nút “Lưu hạn” mới gọi lưu.
- Dùng component chung để bỏ bước thừa trên toàn bộ nơi sử dụng; giữ xử lý lỗi/xung đột/hoàn tác đang có.

### F11 — TVV/CX bị ẩn lối vào Lưu trữ theo tên vai — P1

- **Xác nhận sự lệch lối vào, cần tài khoản thật để xác định phạm vi dữ liệu.** `StudentsPage.tsx:120,501–506` đặt `laVai` cho TVV/CX và chỉ hiện link Lưu trữ khi `!laVai`.
- Route frontend vẫn tồn tại; `server/src/routes/index.ts:2007–2009` gọi danh sách Lưu trữ; `server/src/classes/luuTru.ts` lọc lớp/HV theo quyền xem.
- Do đó phản ánh TVV không tìm thấy Lưu trữ có cơ sở ở UI. Không thể từ đây kết luận mọi TVV đều có quyền xem mọi hồ sơ lưu trữ hoặc chuyển lớp.

### F12 — “Chọn nhiều” bị buộc vào quyền lộ trình — P1

- **Xác nhận.** `web/src/modules/classes/TabHocVienLop.tsx:68–73` yêu cầu đồng thời `canPlanWeek`, `CYCLE_EDIT` và chế độ điểm mới bật Chọn nhiều.
- Admin thiếu `cycle.edit` sẽ không có nút dù có quyền khác với lớp/HV. Chuyển lớp lại dùng `CLASS_EDIT` ở `server/src/classes/quyenChuyenLop.ts:10`.
- Tách điều kiện chọn và quyền từng hành động; ma trận quyền phải phân biệt Admin vận hành chi nhánh với Quản trị hệ thống theo Q05 đã chốt. Không mở CYCLE_EDIT rộng chỉ để làm nút hiện.

### F13 — Số chuông bỏ sót task vàng tương lai; màu không quá hạn chưa là vàng — P2

- **Xác nhận.** `web/src/App.tsx:371–372` dùng `summary.canLamNgay` (= quá hạn + hôm nay). Trong khi `shared/domain/hienThiNgay.ts:25` coi hạn ngày mai/ngày kia là mức `sap` (vàng).
- Tái hiện bằng domain của repo: hạn 07/12 khi hôm nay 06/12 → `mucHan='sap'`, nhưng một dòng việc này có `canLamNgay=0`.
- `web/src/index.css:1247–1251` dùng màu điều hướng cho badge thường và biến thể quá hạn; chưa có nhánh vàng rõ ràng như yêu cầu mới.
- Q08 đã chốt dùng luật task vàng hiện hữu: tìm đúng nguồn luật/cấu hình để đếm; không biến ngưỡng của hàm màu hạn trong snapshot thành ngưỡng mới toàn hệ thống. Kiểm cả số của danh sách mở từ chuông.

### F14 — Hai menu HV có tập thao tác khác nhau — P2

- **Xác nhận, chênh yêu cầu 9.** `shared/domain/hocVienLop.ts:439–478` định nghĩa menu dòng; `shared/domain/quanLyHocVien.ts:8–24,56–100` định nghĩa menu hồ sơ riêng, gồm thêm Lịch MT, Bước tiếp, Tạm dừng/Kết thúc, Quay lại, Lịch sử, Xóa… theo quyền/trạng thái.
- Cần dùng chung quy tắc hành động. Không yêu cầu hiện mọi mục cho mọi vai hoặc cho HV không đủ điều kiện.

### F15 — Việc lộ trình không hoàn toàn thiếu; phải điều tra điều kiện sinh việc — P1 cần tái hiện

- `server/src/worklist/mywork.ts:1400–1423` đã sinh “Chốt lộ trình” cho lớp thường ở giai đoạn cuối khóa; `PanelViec.tsx:277–278` mở panel tại chỗ.
- Q07 đã xác định phạm vi: lớp thường chuẩn bị chuyển tiếp sang FT hoặc lớp thường khác. Tái hiện cả hai nhánh và điều kiện sinh việc “Chốt lộ trình”; không nhầm với `ky_vong_dau_ra`, `buoc_tiep` hay lịch MT trong `missing_data`.
- Không lập một loại task mới trước khi biết nghiệp vụ bị thiếu; ưu tiên sửa điều kiện hoặc lối vào của công việc có sẵn.

### F16 — Đóng Case bằng hệ thống không đồng nghĩa GV đã hoàn thành — P1 cần đối chiếu báo cáo

- `server/src/cases/systemClose.ts:79–140,259–265` đóng Case bằng trạng thái `done`, `closed_by=NULL`, có `system_close_reason`; PA đang chạy chuyển `cancelled`.
- Dữ liệu đã có dấu phân biệt đóng tự động, vì vậy không kết luận hệ thống hiện xóa sạch lịch sử. Nhưng mọi báo cáo/truy vấn chỉ đếm `status='done'` mà bỏ lý do/nghĩa vụ còn nợ sẽ có nguy cơ coi máy đóng là hoàn thành.
- Rà từng chỉ số và lịch sử trên dữ liệu thật. Theo Q01 mới, Case cũ chưa hoàn thành kỳ cuối phải giữ mở ở GV cũ; không cho đường tự đóng khi chuyển/kết thúc lớp làm biến mất trách nhiệm. Dấu đóng hệ thống ở dữ liệu cũ phải được phân biệt với GV hoàn thành.

## 7. Phạm vi rà soát còn phải hoàn tất trên website thực tế

Không đánh dấu toàn website “không còn lỗi” chỉ vì các test hiện hành qua. Bảng dưới là ma trận cần kiểm xuyên suốt, không phải danh sách khẳng định mỗi module đang có lỗi.

| Mảng | Kịch bản cần kiểm | Bằng chứng cần ghi |
|---|---|---|
| Đăng nhập, tài khoản, góc nhìn | Đổi vai, hết quyền, tài khoản bị khóa, nhiều chi nhánh | Quyền API và nút thực tế, không dùng dữ liệu cache của vai trước. |
| Học viên & Lớp | Thêm/sửa một HV, nhập nhiều, chọn nhiều, lọc lớp | Lỗi một phần, bảo toàn nội dung nhập, cùng quyền ở menu và hồ sơ. |
| Test FT và lớp thường | Lưu điểm, W1/W2, vắng, dời lịch, khôi phục điểm, lưu tiếp | Điểm lưu, người chấm, bài tiếp, công việc còn thiếu và số chuông. |
| Kế hoạch Test | Tạo/dời lịch theo lớp và theo em, thiếu lịch, lịch tương lai | Không phát sinh bài/việc trùng, không báo hoàn thành khi thiếu đầu ra. |
| Case/PA và Mini Test | Tạo, mô tả, xác nhận, kết quả nhiều kỳ, khép, mở lại | Người/kỳ/hạn/đầu ra và lịch sử thống nhất giữa các màn. |
| Chuyển lớp/đổi GV | Trước hạn, đúng ngày hạn, sau hạn, chuyển nhiều lần, hoàn tác | Trách nhiệm lịch sử không đổi sai; người mới chỉ có phần tiếp nhận hợp lệ. |
| Ý thức/WL | Nâng thường, vượt bậc, áp trực tiếp, duyệt, nhiều HV | Không chốt WL thiếu bằng chứng, không có tác dụng phụ khi lưu thất bại. |
| Công việc | Xem cá nhân/GV khác, tìm kiếm, lọc, làm thay, lịch sử | Đúng danh sách, đúng số đếm, không trộn lịch sử giữa người/kỳ. |
| Lộ trình/sau thi | Chốt hướng, lớp đích, thi thật, bước tiếp, mở lộ trình mới | Mỗi đầu ra còn thiếu có việc; không có bước kẹt chỉ mở được từ hồ sơ. |
| Báo cáo PH, Tutor, Phối hợp | Giao việc, ghi kết quả, quá hạn, kết thúc | Trạng thái nguồn và Công việc khớp, không gán việc cũ cho người mới. |
| Lưu trữ, ngừng/quay lại học | Lớp kết thúc, HV tạm dừng/kết thúc, mở lại | Vai được xem tìm thấy dữ liệu; quyền sửa từng hành động đúng. |
| Phân tích, xuất dữ liệu | Theo GV/lớp/kỳ, trước/sau bàn giao | Tách đóng hệ thống và hoàn thành, lịch sử không bị tính lại theo GV hiện tại. |
| Thông báo | Số vàng/đỏ, đọc thông báo, mở việc, lưu xong | Cùng tập việc và cùng phạm vi, không báo số cũ sau thao tác. |
| Giao diện và độ bền | 1440/375 px, bàn phím, mạng chậm/lỗi, gửi lại | Không mất nháp, không lưu hai lần, không phản hồi thành công giả. |

## 8. Trình tự triển khai đề xuất

1. Chốt câu hỏi ảnh hưởng nghiệp vụ, ghi rõ câu trả lời và thay các đoạn CHỜ TRẢ LỜI. Các mục độc lập vẫn được chuẩn bị bình thường.
2. Chốt ma trận quyền và mô hình trách nhiệm theo kỳ; dựng kịch bản tái hiện F03–F05 trước khi sửa hiển thị.
3. Sửa các đường ghi quan trọng: WL, bàn giao/trách nhiệm, lịch sử người thực hiện; kiểm dữ liệu cũ và khả năng hoàn tác.
4. Sửa trải nghiệm chấm tiếp, đầu vào Grammar/W1/W2, đổi hạn; cập nhật test đang bảo vệ quy tắc cũ.
5. Hoàn thiện Công việc: bộ chọn GV, tìm/lọc, đủ đầu ra, lịch sử có phân trang và sửa theo quyền.
6. Đồng bộ menu, Lưu trữ, chọn nhiều, badge; xử lý hai ảnh sau khi nhận được.
7. Kiểm xuyên suốt tất cả vai và hành trình; báo cáo lỗi còn lại cùng giới hạn kiểm chứng.

**Tốc độ + compute:** dùng lại nguồn dữ liệu và quy tắc đang có; tránh một request/một HV hoặc quét toàn bộ lịch sử khi chỉ cần một trang. Đo số request, số truy vấn và thời gian phản hồi của Công việc, chuông, hồ sơ lớp/HV, lịch sử trước/sau. Không vì tối ưu mà bỏ quyền kiểm ở backend hoặc che việc còn nợ.

**Quy tắc làm việc:** tuân thủ `CLAUDE.md`, `DESIGN.md` và `karpathy-guidelines` hiện có trong repo khi áp dụng; yêu cầu mới trong tài liệu này thắng quy tắc cũ mâu thuẫn. Với đổi bố cục, chuẩn bị bản xem trước theo quy trình dự án. Phân chia thay đổi theo chức năng đủ nhỏ để kiểm và hoàn tác; không tự thêm tính năng ngoài yêu cầu.

## 9. Bộ nghiệm thu tối thiểu

| Mã | Tình huống | Kết quả cần đạt |
|---|---|---|
| T01 | GV dạy L và R của A, B; lưu L của A | Sang R của A trước L của B. |
| T02 | A có W1/W2 nhưng GV chỉ được chấm W1 | Không mở W2 trái quyền; bấm “Lưu – bài tiếp” lưu thành công W1 rồi chuyển sang HV tiếp theo. |
| T03 | Lưu điểm lỗi/mạng chậm | Không chuyển bài, không báo xong, không mất nội dung. |
| T04 | WL không tệp/link, link trắng, upload lỗi | Máy chủ chặn chốt; nháp còn nguyên. |
| T05 | WL hợp lệ qua lẻ/lô/duyệt/áp thẳng | Chỉ chốt khi bằng chứng hợp lệ; không có đường bỏ qua. |
| T06 | PA cũ quá hạn, chuyển A → B | Trách nhiệm kỳ cũ vẫn A; B không bị quy quá hạn cũ. |
| T07 | GV A bị gỡ vai/nghỉ sau khi có nợ | Nợ lịch sử không đổi sang B; người xử lý tiếp tách riêng. |
| T08 | Chuyển giữa kỳ trước hạn | Case vẫn mở ở GV cũ đến khi hoàn thành hết kỳ cuối; GV mới không phải thao tác Case cũ. |
| T09 | BE/ELE → FT, Case cần khép | Khép đúng người/lý do; phần chưa làm còn dấu vết. |
| T10 | A làm xong PA, sau đó đổi GV B | Lịch sử vẫn xác định A, không tính B là người đã làm. |
| T11 | Tìm việc xong hơn 7 ngày, tải lại trang | Tìm lại được theo ngày/HV/lớp/tên việc. |
| T12 | Lọc một lớp rồi mở Đã hoàn thành | Không lẫn lớp/khung/chi nhánh ngoài bộ lọc. |
| T13 | Sửa việc đã hoàn thành | Người phụ trách/người giao hoặc bắt đầu tuyến/Head/GĐCN và Quản trị hệ thống được sửa theo phạm vi; có nhật ký. Bấm lại nút hoàn thành mở lại đúng việc, giữ lịch sử và không tạo bản sao. |
| T14 | Chọn xem công việc GV khác | Đúng GV, đúng phạm vi; không mạo danh thao tác. |
| T15 | Grammar `35/50` hoặc `70%`, W1/W2 | Giữ cách nhập, lớp thường/FT hiển thị đúng; không ép band. |
| T16 | Điểm W gộp cũ, chuyển sang mô hình mới | Không bịa W1/W2; vẫn tra được dữ liệu gốc. |
| T17 | Đổi hạn bằng lịch/gõ ngày, đổi liên tiếp | Lưu ngay khi hợp lệ, không cần nút Lưu hạn, không bị phản hồi cũ ghi đè. |
| T18 | Cùng HV, cùng vai, menu dòng và hồ sơ | Các hành động hợp lệ tương ứng; cùng endpoint/quyền. |
| T19 | Chỉ có task vàng, rồi thêm task đỏ | Tổng đúng, màu vàng rồi đỏ; mở chuông ra đúng tập việc. |
| T20 | TVV/Admin/Quản trị vào Lưu trữ/Chọn nhiều/Chuyển lớp | Theo ma trận đã chốt; giao diện và API nhất quán. |
| T21 | Gọi API với HV/lớp ngoài phạm vi | Bị chặn, không dựa riêng vào ẩn nút. |
| T22 | Việc lộ trình còn thiếu đầu ra | Xuất hiện đúng người ở Công việc, làm được tại chỗ hoặc có lối vào rõ ràng. |
| T23 | Hoàn tác chuyển lớp/đổi hạn/sửa điểm | Khôi phục đúng dữ liệu, người, kỳ, số đếm; không tạo bản trùng. |
| T24 | Chuyển/kết thúc lớp khi Case còn nợ kỳ cuối | Không tự đóng hoặc xóa việc của GV cũ, không chuyển sang GV mới. |
| T25 | GV cũ xong hết kỳ cuối và bàn giao | GV mới được chọn tiếp tục Case/PA hoặc dừng hẳn; không tự khởi động kỳ mới trước lựa chọn. |
| T26 | GV mới tạo Case khi Case cũ cùng HV/kỹ năng còn mở | Cho phép tạo Case mới độc lập; không nhận nợ cũ, không bị chống trùng chặn sai. |
| T27 | Lead TVV/Lead BPXL chọn người xem việc | Chỉ nhân viên thuộc đội mình; ID ngoài đội bị chặn. Quyền xem không tự thành quyền sửa. |
| T28 | Đầu vào + 0/1/2/3 test mới hơn | Hồ sơ lớp lấy tối đa 3 mốc gần nhất tính cả đầu vào; hồ sơ HV và lịch sử vẫn giữ đầy đủ. |
| T29 | Task vàng trước ngày hạn theo luật hiện hữu | Có trong tổng chuông, đúng ranh giới luật/cấu hình; không giới hạn chỉ hôm nay hoặc hard-code ngưỡng mới. |
| T30 | Lớp thường → FT và lớp thường → lớp thường | Cả hai hướng chuyển tiếp có việc đúng người và đúng thời điểm, không cần tìm sâu trong hồ sơ lớp. |
| T31 | Mở lại công việc chính có việc con đã hoàn thành và chưa hoàn thành | Bấm lại nút hoàn thành của việc chính: chỉ việc chính mở lại; mọi việc con giữ trạng thái cũ. Tải lại trang vẫn đúng, có nhật ký và không sinh việc trùng. |
| T32 | Lưu – bài tiếp tại kỹ năng cuối được phép của HV hiện tại | Lưu thành công rồi chuyển sang HV tiếp theo; nếu còn kỹ năng hợp lệ của cùng HV thì ưu tiên kỹ năng đó. Lưu thất bại không chuyển; hết danh sách thì thông báo, không quay vòng. |

## 10. Bảng truy vết đủ 12 yêu cầu gốc

| Yêu cầu gốc | Vị trí trong prompt | Đối chiếu mã nguồn |
|---|---|---|
| 1. Lưu–bài tiếp sang kỹ năng của cùng HV | C1 | F01 |
| 2. Nâng bậc có WL bắt buộc tệp hoặc link | D | F02 |
| 3. Case/công việc cũ không quy trách nhiệm GV mới; giữ vết không làm | A | F03, F04, F05, F16 |
| 4. Sửa hai vùng giao diện ảnh 1/2 | E1 | Chờ Q06 |
| 5. Xem công việc với tư cách GV khác | B1 | F08 |
| 6. Grammar tùy cách nhập, hiển thị lớp thường/FT, điểm đầu vào, W1/W2 | C2 | F09 |
| 7. Chọn hạn là thay luôn, bỏ Lưu hạn | E2 | F10 |
| 8. Ghi tiếp lộ trình vào Công việc, rà các việc đang thiếu | B2 | F15 |
| 9. Menu dòng HV tương ứng menu trong hồ sơ | E3 | F14 |
| 10. Chuông tổng task vàng/đỏ và màu tương ứng | F | F13 |
| 11. Xem/sửa công việc cũ, dưới mỗi mục, chia mục con, tìm và lọc ngày/lớp | B3 | F06, F07, F05 |
| 12. Rà quyền toàn web, TVV/Lưu trữ, Admin/Chọn nhiều/Chuyển lớp | G | F11, F12 và ma trận quyền |

## 11. Kết quả kiểm tra và bàn giao

- Kết quả từ lần rà soát mã nguồn ban đầu (không chạy lại khi chỉ cập nhật prompt): đã cài dependency theo lockfile và chạy `npm run check` trên bản clone ở commit nêu trên; lệnh kết thúc với mã 0.
- **6.704 phép kiểm nghiệp vụ đều đạt; 93 phép kiểm tốc độ đều đạt.** Kiểm kiểu TypeScript và các kiểm tra tĩnh tiếp theo trong lệnh cũng hoàn tất; esbuild không có cảnh báo.
- **Giới hạn:** runner SQLD tự bỏ qua vì máy không có `sqld`; các ca Hrana chưa chạy. Chưa bấm thử production, chưa kiểm dữ liệu thật hay hai ảnh còn thiếu. Kết quả này không chứng nhận website không có lỗi.
- Đã chạy riêng hai tình huống bằng các hàm domain được build từ repo: (1) L của HV 1 đang lưu, HV 1 còn R và HV 2 còn L → bài tiếp hiện tại là L của HV 2; (2) việc hạn ngày mai có màu hạn `sap` nhưng `canLamNgay=0`, nên không góp vào số chuông hiện tại.
- Trong lần rà soát mã nguồn ban đầu đã kiểm lại `main`: vẫn là `ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64`. Working tree của repo không có thay đổi được theo dõi.
- File có đủ 12 dòng truy vết yêu cầu gốc, 16 điểm đối chiếu (gồm cả điểm cần xác minh, không phải 16 lỗi production đã tái hiện) và 32 kịch bản nghiệm thu sau cập nhật quyết định. Các đường dẫn nguồn đầy đủ đã được kiểm tra tồn tại.

Khi triển khai xong, báo cáo theo mẫu: vấn đề → nguyên nhân → thay đổi → bằng chứng kiểm thử → hạn chế còn lại. Với mỗi lỗi phải ghi nguồn file/dòng hoặc bước tái hiện. Phân biệt rõ lỗi xác nhận, phản ánh người dùng chưa tái hiện, yêu cầu mới và đề xuất chưa duyệt. Không dùng kết quả test cũ để phủ nhận yêu cầu mới.

## 12. Liên kết mã nguồn đã đối chiếu

Các liên kết ghim đúng commit đã rà soát, tránh nhầm với thay đổi về sau.

- [shared/domain/baiKeTiep.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/shared/domain/baiKeTiep.ts)
- [server/src/tests/r1LuuTiep.tests.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/tests/r1LuuTiep.tests.ts)
- [server/src/yThuc/xuLy.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/yThuc/xuLy.ts)
- [server/src/yThuc/lo.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/yThuc/lo.ts)
- [server/src/cases/lucHan.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/cases/lucHan.ts)
- [server/src/cases/giuKetQua.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/cases/giuKetQua.ts)
- [server/src/tests/prN83ViecCu.tests.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/tests/prN83ViecCu.tests.ts)
- [server/src/classes/luatLoTrinh.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/classes/luatLoTrinh.ts)
- [server/src/phanTich/viecDaXong.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/phanTich/viecDaXong.ts)
- [web/src/modules/congViec/DanhSachViec.tsx](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/web/src/modules/congViec/DanhSachViec.tsx)
- [server/src/worklist/mywork.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/worklist/mywork.ts)
- [server/src/students/students.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/students/students.ts)
- [server/src/students/profile.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/students/profile.ts)
- [web/src/ui/DongHan.tsx](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/web/src/ui/DongHan.tsx)
- [server/src/routes/index.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/routes/index.ts)
- [server/src/classes/luuTru.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/classes/luuTru.ts)
- [web/src/modules/classes/TabHocVienLop.tsx](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/web/src/modules/classes/TabHocVienLop.tsx)
- [server/src/classes/quyenChuyenLop.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/classes/quyenChuyenLop.ts)
- [web/src/App.tsx](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/web/src/App.tsx)
- [shared/domain/hienThiNgay.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/shared/domain/hienThiNgay.ts)
- [web/src/index.css](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/web/src/index.css)
- [shared/domain/hocVienLop.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/shared/domain/hocVienLop.ts)
- [shared/domain/quanLyHocVien.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/shared/domain/quanLyHocVien.ts)
- [server/src/cases/systemClose.ts](https://github.com/Pizi147/pisa-tracking/blob/ceea0d1835cf3da991d75b982d5e6f1fbfcf7b64/server/src/cases/systemClose.ts)
