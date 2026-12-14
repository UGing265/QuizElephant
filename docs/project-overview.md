# QuizElephant — Project Overview

Web quiz ôn thi trắc nghiệm 2 môn: **VNR202** (Lịch sử Đảng) và **HCM202** (Tư tưởng Hồ Chí Minh). HTML/CSS/JS thuần, deploy GitHub Pages. Không backend, không AI.

## Nguồn dữ liệu

- File gốc: `docs/Bản sao của TỔNG HỢP KÌ 9 (1).docx` — chứa **cả 2 môn**, nhiều đoạn bị dán lặp.
- Format mỗi câu:
  ```
  Question 12: <nội dung>
  A. ...
  B. ...
  C. ...
  D. ...
  Đáp án: B*
  ```

### Cấu trúc docx (đã khảo sát)

| Đoạn | Môn | Số dòng Question | Sau bỏ trùng |
|---|---|---|---|
| Đầu file → hết "Question 301-429" (bộ 429 câu lặp nhiều lần) | VNR | 1058 | 430 |
| 60 câu tiếp theo (không tiêu đề, tạm xếp VNR) | VNR | 60 | 52 |
| Từ "Question 1: Hồ Chí Minh yêu cầu: phải phát huy hết..." → cuối (bộ 423 câu × 2) | HCM | 846 | 419 |
| **Tổng** | | 1964 | **~900** (VNR ~482, HCM ~419) |

- Docx **không có tiêu đề** đánh dấu chỗ bắt đầu HCM → script dùng marker (xem `system-architecture.md`).
- **Chương chỉ có ở VNR**, đánh dấu bằng màu nền dòng `Question`:
  | Màu nền (shading) | Chương VNR |
  |---|---|
  | `4a86e8` xanh dương | Chương 1 |
  | `b6d7a8` xanh lá | Chương 2 |
  | `c27ba0` hồng | Chương 3 |
  | không màu (~106 dòng) | Chưa phân loại |
- HCM không tô màu → không chia chương.
- Ngoại lệ cần xử lý: đáp án nhiều lựa chọn (`AB*`, `ABC*`, `A/B/C*`), đáp án kèm ghi chú, câu thiếu đáp án (`[Nguồn chưa cung cấp]`, `CẦN KIỂM TRA LẠI`), câu thiếu phương án.

Docx được chuyển **một lần** sang `data/vnr202-questions.json` và `data/hcm202-questions.json` bằng script. Web chỉ đọc JSON.

## Chức năng

Màn Home: chọn **môn** (VNR202 / HCM202) → chọn **Luyện tập** hoặc **Tạo đề 50 câu**. Tiến độ mỗi môn lưu riêng.

### F1 — Luyện tập (Practice)

Một màn hình làm bài, đi qua toàn bộ câu của môn đã chọn:
- **Lọc theo chương** (chỉ VNR): chip Tất cả / Ch1 / Ch2 / Ch3 / Chưa phân loại. Đổi bộ lọc không mất kết quả đã làm.
- Hiện 1 câu hỏi + các phương án.
- Bấm phương án → **hiện ngay đúng/sai**: phương án đúng tô xanh, phương án chọn sai tô đỏ. Khóa câu sau khi trả lời.
- Câu nhiều đáp án: chọn nhiều phương án rồi bấm **Kiểm tra**.
- Nút mũi tên **← / →** (và phím ←/→) chuyển câu.
- Thanh tiến độ: `Câu 12 / 482`.

Màn tổng quan (khi bấm thoát / nút lưới):
- Lưới số thứ tự tất cả câu.
- Câu đã làm được **highlight**: đúng = xanh, sai = đỏ. Câu chưa làm = viền xám.
- Bấm ô số → nhảy tới câu đó.
- Tiến độ lưu `localStorage`, tải lại trang không mất.
- Nút **Làm lại từ đầu** (xóa tiến độ, có xác nhận).

### F2 — Đề ngẫu nhiên 50 câu (Exam)

- Bấm **Tạo đề** → thuật toán chọn 50 câu từ ngân hàng của môn đang chọn (không AI).
- Dùng chung giao diện làm bài + lưới tổng quan như F1, **khác**:
  - **Không hiện đúng/sai khi chọn** (như thi thật). Chọn xong vẫn đổi được đáp án.
  - Lưới tổng quan chỉ phân biệt đã chọn / chưa chọn.
  - **Đồng hồ đếm lên** (`mm:ss`), không giới hạn thời gian.
- Bấm **Nộp bài** (dialog xác nhận, báo số câu chưa làm) → màn kết quả: điểm `x/50`, %, thời gian làm bài, danh sách câu sai.
- Sau khi nộp: xem lại từng câu, lúc này mới tô đúng/sai.
- Mỗi lần tạo đề mới ra bộ câu khác.

Thuật toán chi tiết: `system-architecture.md` → mục "Sinh đề 50 câu".

## Ngoài phạm vi (YAGNI)

Đăng nhập, leaderboard, chia sẻ link, import file từ UI, backend, trộn 2 môn trong 1 đề.

## Tài liệu liên quan

- `docs/design-guidelines.md` — màu sắc Material 3, component
- `docs/system-architecture.md` — cấu trúc code, data, thuật toán
- `docs/plan/implementation-plan.md` — các bước làm
