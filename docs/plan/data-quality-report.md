# Báo cáo chất lượng dữ liệu docx (14/12/2026)

Nguồn: `docs/Bản sao của TỔNG HỢP KÌ 9 (1).docx`. Script phân tích chạy tạm ở scratchpad, chưa đưa vào repo.

## Tổng quan

| | VNR202 | HCM202 |
|---|---|---|
| Dòng `Question` | 1121 | 846 |
| Câu khác nhau (câu hỏi + bộ phương án) | 483 | 423 |
| Số bản sao mỗi câu | 1 (48 câu), 2 (235), 3 (200) | đúng 2 (toàn bộ) |
| Câu nhiều đáp án | 5 | 2 |
| Câu không có màu chương | 70 | 423 (HCM không chia chương) |
| Đáp án mâu thuẫn giữa các bản sao | **4** | **4** (+ Q276 tự giải = A) |
| Gần trùng (khác chữ, cùng câu) — giữ cả 2 | 3 (script chỉ liệt kê 2 cặp ≥ 0.98; Q312/Q421 giống ~0.97 vì phương án khác chữ "có động lực"/"đó là động lực" → giữ riêng, id 308 và 417) | 0 |
| Lỗi / không dùng được | 1 | 1 (lấy được từ bản còn lại) |
| **Kết quả script (chưa có override)** | **478** (loại 4 mâu thuẫn + Q54 + 3 dòng chú thích) | **419** (loại 4 mâu thuẫn) |

Tiêu đề `HCM 202 – CÂU HỎI TRẮC NGHIỆM` đã có trong docx → tách môn theo tiêu đề được.

## Phát hiện 1 — Không được bỏ trùng chỉ theo nội dung câu hỏi

Nhiều câu có **cùng câu hỏi nhưng khác phương án** = câu khác nhau. Ví dụ HCM: "Hồ Chí Minh cho rằng:" là **4 câu khác nhau** (Q38, Q109, Q291, Q421); "Đâu là nguyên tắc đoàn kết quốc tế…" là 2 câu (Q286, Q287).

→ Khóa bỏ trùng = **câu hỏi + tập phương án** (chuẩn hóa, không quan tâm thứ tự). Nếu chỉ dùng câu hỏi sẽ mất câu.

## Phát hiện 2 — Đáp án mâu thuẫn giữa các bản sao (cần bạn chốt)

Cùng câu, cùng phương án nhưng các bản dán khác nhau ghi khác đáp án. **Không lấy đa số được**: các bản là bản dán lại của nhau, đa số chưa chắc đúng.

| # | Môn | Câu | Các đáp án đang có | Chọn |
|---|---|---|---|---|
| 1 | VNR | Q29 Vì sao Mỹ buộc phải tuyên bố ngừng hẳn ném bom miền Bắc lần thứ nhất? | B (1 bản), A (2 bản) | ? |
| 2 | VNR | Q110 Hội nghị thành lập Đảng thông qua mấy văn kiện do Nguyễn Ái Quốc soạn thảo? | B (2 bản), C (1 bản) | ? |
| 3 | VNR | Q194 Nội dung Cương lĩnh chính trị đầu tiên (2/1930) thể hiện trong: (2/3/4/5 văn kiện) | C (2 bản), B (1 bản) | ? |
| 4 | VNR | Q203 Nhiệm vụ cách mạng VN trong Cương lĩnh chính trị đầu tiên? | C, D | ? |
| 5 | HCM | Q233 Để kiểm soát quyền lực nhà nước trước tiên cần làm gì? | A, B | ? |
| 6 | HCM | Q276 Phương án chính xác và đầy đủ nhất về văn hóa? | bản 1: `[Nguồn chưa cung cấp]`, bản 2: A (thiếu `*`) | A? |
| 7 | HCM | Q277 Chế độ xã hội… theo Hồ Chí Minh đó là: | C, A | ? |
| 8 | HCM | Q325 Sức mạnh dân tộc gồm những thành tố nào? | A, D | ? |
| 9 | HCM | Q353 Ưu điểm lớn nhất của chủ nghĩa Mác? | B, C | ? |

Ghi chú thêm:
- Q110 và Q194 có cùng bộ phương án "2/3/4/5 văn kiện" và đáp án bị **đảo chéo** giữa các bản. Có thể lúc dán đã nhầm đáp án của 2 câu với nhau.
- Q325 phương án A bị dính 2 câu vào nhau ("…văn hóa truyền thống Việt Nam Chủ nghĩa yêu nước và truyền thống…"). Nên sửa luôn chữ trong docx.
- Q276 có cụm "Điều chỉnh lại câu hỏi:" lẫn vào nội dung câu hỏi. Nên sửa trong docx.

## Phát hiện 3 — Gần trùng (cùng câu, khác vài chữ) → KHÔNG tự gộp

Quyết định (14/12/2026): chỉ bỏ bản sao **giống hệt** (câu hỏi + bộ phương án). Gần trùng giữ nguyên cả 2, chỉ liệt kê để bạn tự sửa docx nếu muốn.

| Môn | Câu | Khác biệt |
|---|---|---|
| VNR | Q16 "Theo lời kêu gọi của Chủ tịch Hồ Chí Minh, quân dân miền Bắc…" | khác 1–2 ký tự, cùng đáp án |
| VNR | Q310 Nghị quyết 36-NQ/TW | "Trung ương **VII**" vs "**VIII**" khóa XII |
| VNR | Q312 và Q421 "Tại sao cần cải cách chính sách tiền lương…" | phương án khác vài chữ ("kinh tế - xã hội" / "kinh tế-xã hội"), cùng đáp án C |

Câu **khác nghĩa nhưng na ná** (vd "Ngày 2/9/1945…" vs "Ngày 23-9-1945…", NQ 27 vs NQ 28, "Hồ Chí Minh cho rằng:" ×4) luôn là câu riêng.

## Phát hiện 4 — Dòng rác / lỗi

| Vị trí | Vấn đề | Xử lý |
|---|---|---|
| Đầu file: "Question 1: MÀU XANH LÀ CHƯƠNG 1", "Question 5:…", "Question 3:…" + ghi chú tay | chú thích màu, không phải câu hỏi | bỏ (không có phương án) |
| Dòng tiêu đề `VNR 202 – 100 CÂU…`, `HCM 202 – …` | tiêu đề phần | nhận là tiêu đề, không nối vào câu trước |
| VNR Q54 "Mùa khô 1966–1967 có bao nhiêu quân chư hầu…" | đáp án `CẦN KIỂM TRA LẠI` | loại, trừ khi bạn chốt đáp án |
| HCM Q423, dòng thừa `yp` | gõ nhầm | bỏ dòng |
| Mã màu chương trong docx viết **hoa** (`4A86E8`) | script phải so khớp không phân biệt hoa/thường | đã xử lý trong script |

## Quy tắc cho script chuyển đổi (cập nhật)

1. Tách môn theo tiêu đề `HCM 202`.
2. Bỏ dòng không phải câu hỏi: không có phương án, tiêu đề, dòng rác.
3. Khóa bỏ trùng = câu hỏi + tập phương án, chuẩn hóa: lowercase, bỏ dấu câu, gộp khoảng trắng, `-` coi như khoảng trắng.
4. **Không** gộp gần trùng. Chỉ in danh sách gần trùng (độ giống ≥ 0.98) vào báo cáo.
5. Đáp án mâu thuẫn giữa các bản: lấy từ file `tools/answer-overrides.json` (bạn chốt). Câu nào chưa chốt thì **loại ra** và in cảnh báo, không tự đoán.
6. Chương = màu nền của bất kỳ bản sao nào (không có mâu thuẫn chương giữa các bản).

## Cần bạn làm

1. Điền cột **Chọn** cho 9 câu ở Phát hiện 2. Tôi không tự chọn vì không có nguồn chuẩn để đối chiếu.
2. Q54 VNR: chốt đáp án hoặc bỏ câu.
3. Tùy chọn: sửa chữ trong docx cho Q325 (A bị dính câu) và Q276 (cụm "Điều chỉnh lại câu hỏi").
