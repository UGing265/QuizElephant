# Design Guidelines — Material 3

Dựa trên [Material Design 3](https://m3.material.io/). Dùng baseline color scheme (seed tím `#6750A4`), có light + dark theo `prefers-color-scheme`.

**Tham khảo**: [material-web](https://github.com/material-components/material-web) — chỉ lấy **tên token** và spec trạng thái component, **không cài thư viện** (repo đang maintenance mode, kéo thêm dependency). Tự viết CSS nhưng đặt tên token giống material-web → sau này muốn dùng `<md-*>` component thì tự ăn theme.

## Color tokens

Khai báo CSS variables trong `css/theme-tokens.css`, mọi component chỉ dùng token, không hardcode màu. Tên đầy đủ có tiền tố `--md-sys-color-` (bảng dưới viết tắt `--md-` cho gọn, vd `--md-primary` = `--md-sys-color-primary`). Màu success tự thêm → `--md-sys-color-success*` (không có trong material-web).

| Token | Light | Dark | Dùng cho |
|---|---|---|---|
| `--md-primary` | `#6750A4` | `#D0BCFF` | nút chính, câu đang xem |
| `--md-on-primary` | `#FFFFFF` | `#381E72` | chữ trên primary |
| `--md-primary-container` | `#EADDFF` | `#4F378B` | phương án đang chọn (câu nhiều đáp án) |
| `--md-on-primary-container` | `#21005D` | `#EADDFF` | |
| `--md-secondary-container` | `#E8DEF8` | `#4A4458` | tonal button, chip chương |
| `--md-on-secondary-container` | `#1D192B` | `#E8DEF8` | |
| `--md-error` | `#B3261E` | `#F2B8B5` | viền/icon đáp án sai |
| `--md-error-container` | `#F9DEDC` | `#8C1D18` | nền đáp án sai, ô lưới sai |
| `--md-on-error-container` | `#410E0B` | `#F9DEDC` | |
| `--md-success` * | `#386A20` | `#9DD67D` | viền/icon đáp án đúng |
| `--md-success-container` * | `#B8F397` | `#205107` | nền đáp án đúng, ô lưới đúng |
| `--md-on-success-container` * | `#042100` | `#B8F397` | |
| `--md-surface` | `#FEF7FF` | `#141218` | nền trang |
| `--md-surface-container` | `#F3EDF7` | `#211F26` | card câu hỏi |
| `--md-on-surface` | `#1D1B20` | `#E6E0E9` | chữ chính |
| `--md-on-surface-variant` | `#49454F` | `#CAC4D0` | chữ phụ, số câu |
| `--md-outline` | `#79747E` | `#938F99` | viền phương án, ô chưa làm |
| `--md-outline-variant` | `#CAC4D0` | `#49454F` | divider |

\* M3 không có màu success mặc định → thêm custom color xanh lá theo cách M3 sinh custom color.

## Typography

Font `Roboto` (Google Fonts, có tiếng Việt). Theo M3 type scale:

| Role | Size / line-height / weight | Dùng cho |
|---|---|---|
| Headline Small | 24/32, 400 | tiêu đề màn |
| Title Medium | 16/24, 500 | nội dung câu hỏi |
| Body Large | 16/24, 400 | phương án |
| Label Large | 14/20, 500 | nút |
| Label Medium | 12/16, 500 | số ô lưới, chip |

## Shape & spacing

- Radius qua token `--md-sys-shape-corner-small` `8px` (ô lưới), `-medium` `12px` (card), `-full` `9999px` (nút, chip).
- Spacing bội số `4px`; padding card `16px`, khoảng cách phương án `8px`.
- Elevation: dùng tonal surface (surface-container), hạn chế shadow.

## Component

| Component | M3 tương ứng | Ghi chú |
|---|---|---|
| Chọn môn VNR202 / HCM202 | Segmented button | ở Home, nhớ lựa chọn cuối |
| Phương án | Outlined card / list item | trạng thái: mặc định, hover (state layer 8%), đúng, sai, disabled |
| Nút ← / → | Icon button (filled tonal) | disabled ở câu đầu/cuối |
| Kiểm tra, Nộp bài, Tạo đề | Filled button | |
| Thoát / Lưới | Icon button | |
| Ô lưới tổng quan | Small card 40×40 | chưa làm: viền outline; đúng: success-container; sai: error-container; đang xem: viền primary 2px |
| Tiến độ | Linear progress indicator | |
| Lọc chương (VNR luyện tập) | Filter chip | 1 chip chọn tại 1 thời điểm |
| Đồng hồ đề 50 câu | Text Title Medium + icon | `mm:ss`, đếm lên, góc trên phải |
| Xác nhận nộp bài | Dialog | báo số câu chưa làm |
| Xác nhận làm lại | Dialog | |

## Trạng thái đáp án

- Đúng: nền `success-container`, viền `success`, icon ✓.
- Chọn sai: nền `error-container`, viền `error`, icon ✗.
- **Đề 50 câu trước khi nộp**: chỉ có trạng thái "đã chọn" = nền `primary-container`, viền `primary`. Ô lưới đã chọn = `primary-container`. Không lộ đúng/sai.
- Không dùng **chỉ màu** để báo đúng/sai — luôn kèm icon (người mù màu đỏ-xanh).

## Responsive & a11y

- Mobile-first, max-width nội dung `720px`, gutter `16px`.
- Vùng bấm ≥ 48×48px.
- Phím tắt: `←`/`→` chuyển câu, `1–4` hoặc `A–D` chọn phương án, `Enter` kiểm tra.
- Contrast chữ ≥ 4.5:1 (token M3 đã đạt).
