# Data Plan

## Context provenance
- `Làm bản khung đầy đủ tính năng trước` (yêu cầu hiện tại; chọn phương án khung đầy đủ tính năng thay vì MVP)
- `99% tính năng và cảm giác sử dụng: khả thi cao. Khung bản đồ học tập, hồ sơ bé, cấp độ, xu/sao/vé, điểm danh, thú cưng, Góc bố mẹ, shop` (đề xuất của trợ lý được người dùng chấp nhận bằng lựa chọn trên)
- `mỗi bài 6–8 câu, có giọng đọc và nút nghe lại, sai thì gợi ý và làm lại, đúng thì khen và giải thích, tối đa 3 sao` (cơ chế engine bài học từ phần phân tích, áp dụng nguyên trạng)
- `Giống hệt từng câu chữ, hình vẽ, giọng đọc của họ: mình sẽ không sao chép nguyên trạng vì đó là nội dung của họ` (nội dung, hình và giọng đều tự tạo; chỉ giữ cấu trúc/cơ chế/trải nghiệm)
- Bé nhà là học sinh lớp 1 (hồ sơ mặc định cấp Lớp 1, vẫn đổi được Mầm/Chồi/Lớp 1/Lớp 2)

## Tested sources
Không có nguồn dữ liệu ngoài: toàn bộ bài học là nội dung gốc tự biên soạn + bộ sinh câu hỏi theo mẫu (toán, chữ cái, đếm số, ghép vần, tiếng Anh cơ bản, kỹ năng sống...) nằm trong mã nguồn dạng dữ liệu tách khỏi engine, đúng hướng 'nhà máy nội dung' đã đề xuất. Tiến trình của bé (hồ sơ, xu/sao/vé, sao từng bài, điểm danh, thú cưng, shop, lịch sử học, câu hay nhầm) lưu trong DB của artifact qua server actions, không seed lịch sử giả; hồ sơ mặc định tạo khi mở lần đầu.

Giọng đọc (sửa 2026-12-14 sau phản hồi "âm thanh không chuẩn"): nguyên nhân là giọng speechSynthesis của từng máy — máy không có giọng tiếng Việt sẽ đọc tiếng Việt bằng giọng tiếng Anh, chữ cái/số bị đọc sai. Nay câu cố định (chữ cái, tiếng ghép, từ tiếng Anh, câu khen, câu hỏi cố định — 333 clip) dùng giọng thu sẵn bằng công cụ tts đóng gói (nữ tiếng Việt + Aria tiếng Anh, nén MP3 40kbps, lưu client/src/assets/audio/, sinh bằng scripts/gen-audio.ts). Câu sinh ngẫu nhiên (toán, đếm…) vẫn dùng giọng thiết bị nhưng đã chuẩn hoá (số viết thành chữ, tên chữ cái lớp 1, bỏ emoji) và tự chọn giọng tiếng Việt tốt nhất của máy; bố mẹ đổi giọng/tốc độ, nghe thử trong Góc bố mẹ, có hướng dẫn tải giọng tiếng Việt nếu máy chưa có.

## Image slots
- Hero trang chủ: minh họa phẳng tự tạo bằng media.generate_image (bé và các bạn thú học tập trên đảo mây, không chữ, không logo) lưu tại client/src/assets/, import vào client.
- Phòng thú cưng / thú cưng: vẽ bằng SVG + emoji phụ kiện trong mã để đổi màu/phụ kiện/trang trí theo lựa chọn của bé (không dùng ảnh tĩnh).
- Hình trong câu hỏi (con vật, trái cây, đồ vật): emoji hệ thống làm pictogram nội dung cho trẻ, không tải ảnh ngoài.

## Long-term data behavior
- **Refresh policy**: không có dữ liệu ngoài cần làm mới; trạng thái đọc từ DB mỗi lần mở, ghi ngay sau mỗi bài/điểm danh/mua sắm.
- **Growth**: lịch sử buổi học và câu hay nhầm tăng theo lượt chơi; báo cáo bố mẹ tổng hợp từ các bảng này.
- **Ordering**: bài học mở khóa tuần tự trong từng môn; câu hay nhầm mới nhất trước.
- **Time semantics**: điểm danh theo ngày lịch địa phương của thiết bị (client gửi ngày YYYY-MM-DD), chu kỳ 7 ngày; thời gian buổi học lưu timestamp và hiển thị giờ địa phương.

## Rejected approaches
- **Tried**: sao chép nội dung/hình/giọng của vuihochocvui.com để giống 99% nội dung.
  **Why rejected**: nội dung của bên thứ ba; người dùng đã chấp nhận phương án giữ cấu trúc/cơ chế, tự tạo nội dung.
- **Tried**: lưu tiến trình localStorage như web gốc.
  **Why rejected**: DB phía server bền hơn, không mất khi xóa dữ liệu trình duyệt — cải tiến so với bản gốc.
