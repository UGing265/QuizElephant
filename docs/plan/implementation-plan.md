# Implementation Plan

Spec: `docs/project-overview.md` · Design: `docs/design-guidelines.md` · Kiến trúc: `docs/system-architecture.md`

| # | Phase | Status |
|---|---|---|
| 1 | Chuyển docx → JSON | ⬜ |
| 2 | Khung trang + theme M3 | ⬜ |
| 3 | F1 Luyện tập: màn làm bài | ⬜ |
| 4 | F1 Luyện tập: lưới tổng quan + lưu tiến độ | ⬜ |
| 5 | F2 Đề ngẫu nhiên 50 câu | ⬜ |
| 6 | Kiểm thử + deploy GitHub Pages | ⬜ |

## Phase 1 — Chuyển docx → JSON

- [x] Viết `tools/convert-docx-to-questions-json.py` theo các bước trong kiến trúc
- [x] Tách 2 môn VNR202 / HCM202 theo marker
- [x] Xử lý: đa đáp án, ghi chú sau `*`, chương theo màu nền (VNR), bỏ trùng trong từng môn
- [x] In báo cáo: số câu mỗi môn/chương, số câu bị loại/trùng, câu trùng nội dung nhưng khác đáp án
- [x] Sinh `data/vnr202-questions.json`, `data/hcm202-questions.json`; kiểm tra ngẫu nhiên ~10 câu mỗi môn so với docx

- [ ] `tools/answer-overrides.json` với 8 câu đáp án mâu thuẫn (xem `data-quality-report.md`; HCM Q276 tự giải = A)

**Kết quả thực tế**: VNR 478, HCM 419 (đã trừ 4+4 câu đáp án mâu thuẫn chờ chốt).

**Xong khi**: VNR ≈ 482, HCM = 423, không câu nào có `answers` rỗng, không câu HCM lọt vào VNR và ngược lại.

## Phase 2 — Khung trang + theme

- [ ] `index.html` với 4 vùng màn: home / quiz / grid / result
- [ ] `css/theme-tokens.css` (light + dark), `css/app-styles.css`
- [ ] Home: chọn môn (VNR202 / HCM202, segmented button M3) + 2 nút **Luyện tập**, **Tạo đề 50 câu**
- [ ] `question-bank-loader.js`, báo lỗi rõ khi không tải được JSON

## Phase 3 — Màn làm bài

- [ ] Render câu, phương án, thanh tiến độ, chip chương
- [ ] Chọn → tô đúng/sai ngay + icon, khóa câu
- [ ] Câu nhiều đáp án: chọn nhiều + nút **Kiểm tra**
- [ ] Nút ←/→ + phím tắt, disabled ở đầu/cuối

## Phase 4 — Lưới tổng quan + lưu tiến độ

- [ ] Filter chip lọc chương (chỉ VNR), không mất kết quả khi đổi
- [ ] Lưới số câu: chưa làm / đúng / sai / đang xem
- [ ] Bấm ô → nhảy tới câu
- [ ] Lưu/khôi phục `localStorage`, nút **Làm lại** có dialog xác nhận

## Phase 5 — Đề 50 câu

- [ ] `exam-generator.js`: lọc → bỏ trùng → phân bổ theo chương → Fisher–Yates → xáo phương án
- [ ] Dùng lại màn làm bài + lưới (mode `exam`): ẩn đúng/sai, cho đổi đáp án, lưới chỉ đã chọn/chưa chọn
- [ ] Đồng hồ đếm lên từ `startedAt` (tải lại trang không reset)
- [ ] **Nộp bài** (dialog báo số câu chưa làm) → màn kết quả: điểm, %, thời gian, danh sách câu sai
- [ ] Sau nộp: xem lại từng câu có tô đúng/sai
- [ ] **Tạo đề mới**

## Phase 6 — Kiểm thử + deploy

- [ ] Test tay: mobile + desktop, light + dark, phím tắt
- [ ] Test generator: luôn 50 câu, không trùng, đáp án map đúng sau khi xáo
- [ ] Push GitHub, bật Pages, kiểm tra bản live

## Quyết định đã chốt (14/12/2026)

1. Đề 50 câu: **không** hiện đúng/sai khi chọn, chỉ hiện sau khi **nộp bài**.
2. Luyện tập VNR: **có** lọc theo chương.
3. Câu VNR không màu → nhóm "Chưa phân loại".
4. Đề 50 câu: **đồng hồ đếm lên**, không giới hạn thời gian.
5. 60 câu không tiêu đề → tạm xếp **VNR**.
6. User thêm dòng tiêu đề `HCM 202 – ...` vào docx trước câu đầu bộ HCM; script vẫn giữ marker fallback.
7. Bỏ trùng: chỉ bỏ bản sao giống hệt (câu hỏi + bộ phương án). Gần trùng giữ cả 2, câu khác nghĩa luôn giữ riêng.
8. Design: tự viết CSS, đặt tên token theo material-web (`--md-sys-color-*`), không cài thư viện.
