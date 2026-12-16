# System Architecture

Static site: HTML/CSS/JS thuần (ES modules), không build step, không framework. Deploy GitHub Pages.

## Cấu trúc thư mục

```
QuizElephant/
├── index.html                          # 1 trang, đổi màn bằng JS (home / quiz / grid / result)
├── css/
│   ├── theme-tokens.css                # M3 color tokens light/dark
│   ├── app-styles.css                  # layout + component dùng chung
│   └── quiz-components.css             # câu hỏi, phương án, lưới, kết quả
├── js/
│   ├── main.js                         # khởi động, điều hướng màn
│   ├── question-bank-loader.js         # fetch data/questions.json
│   ├── quiz-session-state.js           # state phiên: thứ tự câu, câu trả lời, vị trí hiện tại
│   ├── session-storage-persistence.js  # lưu/đọc localStorage
│   ├── exam-generator.js               # thuật toán sinh đề 50 câu
│   ├── exam-elapsed-timer.js           # đồng hồ đếm lên
│   ├── answer-checker.js               # so đáp án (1 hoặc nhiều)
│   └── views/
│       ├── question-view.js            # render câu + phương án + feedback
│       ├── overview-grid-view.js       # lưới tổng quan
│       └── result-view.js              # kết quả đề 50 câu
├── data/
│   ├── vnr202-questions.json           # sinh từ docx
│   ├── hcm202-questions.json
│   └── hcm202-quizlet-questions.json   # nguồn 2 của HCM, sinh từ PDF Quizlet
├── tools/convert-docx-to-questions-json.py
├── tools/convert-quizlet-pdf-to-questions-json.py
└── docs/
```

Mỗi file < 200 dòng.

## Data model — `data/<subject>-questions.json`

Mỗi môn 1 file, cùng schema. Web chỉ tải file của môn đang chọn.

```json
{
  "subject": "VNR202",
  "title": "Lịch sử Đảng Cộng sản Việt Nam",
  "questions": [
    {
      "id": 1,
      "chapter": 1,
      "text": "Đại biểu của tổ chức cộng sản nào ...?",
      "options": ["Đông Dương cộng sản liên đoàn", "An Nam cộng sản Đảng", "..."],
      "answers": [0],
      "note": null
    }
  ]
}
```

- `id`: số thứ tự trong môn, đánh lại sau khi bỏ trùng (docx đánh số lại từng phần).
- `chapter`: `1 | 2 | 3 | null` (HCM luôn `null`).
- `answers`: mảng index phương án đúng; >1 phần tử = câu nhiều đáp án.
- `note`: ghi chú sau đáp án (vd "cả A và B đều đúng").
- `warning` (tùy chọn): câu nguồn có vấn đề, giữ nguyên chữ; web hiện nút `!` đỏ, rê chuột/chạm để xem ghi chú. Quizlet: `tools/quizlet-question-warnings.json` (danh sách: `docs/plan/hcm202-quizlet-flagged-questions.txt`). Tổng hợp kì 9: `tools/docx-question-warnings.json` (10 câu HCM lệch đáp án với Quizlet; thêm `note` = ý kiến đối chiếu giáo trình).
- `acceptAny` (tùy chọn): câu mà các bản docx ghi đáp án khác nhau (còn 2 câu: VNR 29, HCM 277; `tools/docx_conflict_questions.py`. 6 câu khác đã chốt theo giáo trình trong `tools/answer-overrides.json`, trích dẫn trang ở `note`). `answers` = mọi đáp án các bản đã chọn, chọn 1 trong số đó là đúng; `warning` ghi bao nhiêu bản chọn gì. Điền `tools/answer-overrides.json` để chốt 1 đáp án.

## Script chuyển đổi docx → JSON

`tools/convert-docx-to-questions-json.py` (Python + `python-docx`), chạy tay khi docx đổi:

1. Duyệt paragraph; bắt đầu với môn = `VNR202`.
2. **Tách môn**: gặp dòng khớp marker → chuyển môn = `HCM202`.
   - Chính: dòng tiêu đề bắt đầu bằng `HCM 202` (user thêm tay vào docx, ngay trước câu đầu bộ HCM).
   - Fallback khi chưa có tiêu đề: câu `Question 1: Hồ Chí Minh yêu cầu: “phải phát huy hết`. Marker để ở hằng số đầu script.
3. Dòng `Question N:` mở câu mới.
4. Chương (chỉ VNR): đọc `w:shd fill` của run trong dòng Question (`4a86e8`→1, `b6d7a8`→2, `c27ba0`→3).
5. Dòng `A.`–`F.` → phương án.
6. Dòng `Đáp án:` → tách chữ cái (`AB*`, `A/B/C*`) thành index; phần sau `*` → `note`.
7. Bỏ qua dòng ngoài format (tiêu đề phần, ghi chú tay đầu file).
8. **Loại** câu không hợp lệ: không có đáp án hợp lệ, < 2 phương án, đáp án trỏ tới phương án không tồn tại.
9. **Bỏ trùng trong từng môn**: khóa = câu hỏi + **tập phương án** (chuẩn hóa: lowercase, bỏ dấu câu, gộp khoảng trắng). Chỉ dùng câu hỏi là **sai**: nhiều câu chung câu hỏi nhưng khác phương án (vd "Hồ Chí Minh cho rằng:" là 4 câu khác nhau).
   - Gần trùng (khác vài chữ): **không gộp**, chỉ in báo cáo. Câu khác nghĩa nhưng na ná luôn là câu riêng.
   - Chương: lấy từ bất kỳ bản sao nào có màu.
   - Đáp án mâu thuẫn giữa các bản → lấy từ `tools/answer-overrides.json` (user chốt); chưa chốt thì loại câu đó + cảnh báo.
   - Chi tiết: `docs/plan/data-quality-report.md`.
10. Ghi `data/vnr202-questions.json`, `data/hcm202-questions.json` (UTF-8). In báo cáo: số câu mỗi môn, mỗi chương, số bị loại/trùng + lý do.

Kết quả thực tế: VNR 478 câu, HCM 419 câu (sau khi loại câu mâu thuẫn).

## Nhiều nguồn cho 1 môn

Một môn có thể có nhiều nguồn, **không gộp, không bỏ trùng chéo nguồn**. Khai báo ở `SUBJECTS[].sources` trong `js/question-bank-loader.js`. Môn có >1 nguồn thì trang chủ hiện thêm hàng chọn nguồn. Mỗi nguồn có `key` riêng, dùng làm namespace localStorage (`quizElephant.<key>.<mode>`); nguồn đầu giữ `key` = mã môn để không mất tiến độ cũ.

| Môn | Nguồn | File | Số câu |
|---|---|---|---|
| VNR202 | Tổng hợp kì 9 (docx) | `vnr202-questions.json` | 482 |
| HCM202 | Tổng hợp kì 9 (docx) | `hcm202-questions.json` | 423 |
| HCM202 | Quizlet 675 câu (PDF) | `hcm202-quizlet-questions.json` | 675 |

`tools/convert-quizlet-pdf-to-questions-json.py` (Python + `pymupdf`), cho PDF in từ Quizlet (2 cột):
- Cột phải dòng chỉ có chữ cái (`A`, `c`, `AB`…) = đáp án, đánh dấu đầu thẻ. Cột trái từ đó tới thẻ sau = câu hỏi + phương án.
- Chữ còn lại ở cột phải (vd "Kiểu hỏi khác: …") → `note`, hiện sau khi trả lời.
- Bỏ watermark trong câu hỏi: `(NHUNG HOÀNG)`, số điện thoại. Sửa lỗi gõ nguồn: chữ Cyrillic giống Latin (`В`), thiếu dấu chấm sau chữ cái.
- Giữ nguyên câu dù nguồn lỗi (vd thẻ chỉ có 2 phương án); file PDF không commit (`docs/*.pdf` trong `.gitignore`).

## State phiên (session)

```js
{
  mode: "practice" | "exam",
  questionIds: [12, 87, ...],      // thứ tự câu trong phiên
  bankSize: 482,                   // số câu của bộ lúc tạo phiên; bộ đổi số câu => bỏ phiên cũ (id = vị trí, có thể lệch)
  optionOrder: { 12: [2,0,3,1] },  // chỉ exam: thứ tự phương án đã xáo
  responses: { 12: [1] },          // id → index đã chọn (practice: khóa ngay; exam: sửa được tới khi nộp)
  currentIndex: 0,
  chapterFilter: "all",            // chỉ practice VNR: "all" | 1 | 2 | 3 | "none"
  startedAt: 1765700000000,        // chỉ exam: mốc bắt đầu, đồng hồ đếm lên = now - startedAt
  submittedAt: null                // chỉ exam: khác null = đã nộp, khóa toàn bộ, hiện đúng/sai
}
```

- Lọc chương chỉ đổi danh sách câu hiển thị; `responses` khóa theo `id` nên kết quả không mất khi đổi bộ lọc.
- Đồng hồ tính từ `startedAt` → tải lại trang vẫn đúng giờ.

- Lưu localStorage key `quizElephant.<subject>.<mode>` (vd `quizElephant.VNR202.practice`) → mỗi môn, mỗi chế độ riêng, không ghi đè nhau.
- Đọc lỗi/hỏng JSON → bỏ qua, tạo phiên mới (try/catch).

## Luồng F1 — Luyện tập

```
Home → chọn môn → [Luyện tập] → load <subject>-questions.json → khôi phục phiên practice (nếu có)
  → Question view: chọn → answer-checker → tô đúng/sai, khóa → lưu
  → ←/→ đổi currentIndex
  → [Lưới] → Overview grid: tô ô theo responses → bấm ô → về Question view
```

## Sinh đề 50 câu (F2)

Thuật toán xác định, không AI:

Đầu vào: ngân hàng của 1 môn (đã lọc + bỏ trùng sẵn ở bước chuyển docx).

1. **Chia nhóm theo `chapter`**: VNR → Ch1/Ch2/Ch3/chưa phân loại; HCM → 1 nhóm duy nhất (tất cả `null`).
2. **Phân bổ** (stratified): số câu mỗi nhóm tỉ lệ với kích thước nhóm, làm tròn theo largest remainder để tổng đúng 50. HCM chỉ 1 nhóm → thành random thuần.
3. **Chọn ngẫu nhiên** trong mỗi nhóm: Fisher–Yates shuffle rồi lấy k câu đầu.
4. **Xáo thứ tự** 50 câu đã chọn (Fisher–Yates).
5. **Xáo phương án** từng câu, lưu `optionOrder` để map lại đáp án khi chấm.
6. Nếu ngân hàng < 50 câu → lấy hết.

Cùng 1 hàm cho cả 2 môn, không code riêng.

Random dùng `crypto.getRandomValues` (đều hơn `Math.random`).

## Chấm điểm

- Câu 1 đáp án: đúng khi index chọn = `answers[0]`.
- Câu nhiều đáp án: đúng khi **tập** chọn = **tập** `answers` (không chấm điểm từng phần).
- Kết quả exam: `đúng / tổng`, %, danh sách id câu sai.

## Mascot voi 3D

Con voi 3D ("An elephant never forgets") là bạn đồng hành, không ảnh hưởng logic làm bài.

| File | Vai trò |
|---|---|
| `assets/quiz-elephant-mascot.glb` | Model đã nén (meshopt + webp), 1.31MB |
| `js/mascot/elephant-mascot-renderer.js` | three.js: scene, camera, ánh sáng, tải GLB, AnimationMixer |
| `js/mascot/elephant-mascot-dock.js` | Khung voi hero/góc dưới phải, nút ẩn/hiện, lazy load, reduced-motion |
| `js/mascot/elephant-mascot-reactions.js` | Logic thuần: sự kiện app → động tác (test: `tests/elephant-mascot-reactions.test.mjs`) |
| `css/elephant-mascot.css` | Style khung voi |

Sự kiện → động tác (`home`, `poke`, `start`, `answered{correct}`, `examAnswered`, `submitted{ratio}`): bảng đầy đủ ở [docs/plans/261216-1730-elephant-mascot/story-and-design.md](plans/261216-1730-elephant-mascot/story-and-design.md).

- Tải trễ: trang hiện xong mới `import()` three.js + model; lỗi tải hoặc không có WebGL → ẩn voi im lặng, app vẫn chạy bình thường.
- `prefers-reduced-motion: reduce`: voi đứng yên 1 khung Idle, bỏ qua sự kiện.
- Nút ẩn/hiện lưu ở localStorage key `quizElephant.mascot.hidden`.
- Ghi công model (bắt buộc theo CC BY-NC 4.0, chỉ dùng phi thương mại): tooltip khi rê chuột vào voi + comment đầy đủ link trong `index.html`. "Elephant - Stylized 3D Model" của AnimalMesh 3D (Sketchfab).

## Deploy

GitHub Pages từ nhánh `main`, thư mục gốc. Không build. Mở local cần server tĩnh (vì `fetch` JSON không chạy với `file://`): `npx serve .` hoặc VS Code Live Server.

## Cách chạy local

`fetch` JSON không chạy với `file://` → cần server tĩnh (chạy ở thư mục gốc repo):

```
npx --yes serve -l 5173 .        # hoặc: python -m http.server 5173
```

Mở `http://localhost:5173/`. Mọi đường dẫn trong code là tương đối nên chạy được cả dưới subpath GitHub Pages.

Test logic thuần (không cần cài gì): `npm test` hoặc `node --test tests/*.test.mjs`. (`package.json` chỉ có `"type": "module"` để Node đọc được `js/*.js`; Node 24 không nhận `node --test tests/`.)
