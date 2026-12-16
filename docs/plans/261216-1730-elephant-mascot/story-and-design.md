# QuizElephant mascot: "An elephant never forgets"

## Câu chuyện

Tục ngữ tiếng Anh: *An elephant never forgets* (voi không bao giờ quên).
Con voi là **người giữ trí nhớ** của bạn. Nó không làm bài thay bạn, nó đi cùng bạn:
bạn học tới đâu, voi đi tới đó; bạn nhớ được, voi vui; bạn quên, voi vấp nhưng đứng dậy đi tiếp.
Không phạt, không chê. Mục tiêu: ôn tập bớt khô, có "bạn đồng hành".

## Voi làm gì, khi nào

| Màn hình / sự kiện | Động tác (tên trong file .glb) | Ý nghĩa |
|---|---|---|
| Trang chủ | `ElephantALL_Idle1`, thỉnh thoảng đổi `Idle2` / `Idle3` | Voi đứng thở, chờ bạn vào học |
| Trang chủ, rê chuột / chạm vào voi | `ElephantALL_Idle3` (1 lần) | Voi để ý tới bạn |
| Vào bài (ôn tập hoặc thi) | `ElephantALL_walk` khoảng 1.5s rồi về `Idle1` | Bắt đầu hành trình |
| Thi: làm xong 1 câu | `walk` ngắn khoảng 1s | Thêm một bước. Thi KHÔNG lộ đúng/sai |
| Ôn tập: trả lời đúng | `walk` ngắn | Nhớ thêm một điều |
| Ôn tập: đúng liên tiếp 5 câu (và mỗi 5 câu tiếp theo) | `ElephantALL_Run` khoảng 2s | Đang vào guồng |
| Ôn tập: trả lời sai | `DownIn` rồi `DownOut` | Vấp nhẹ, đứng dậy. Chuỗi đúng về 0 |
| Nộp bài, điểm ≥ 80% | `ElephantALL_Firing` (dự kiến: rống mừng) | Chiến thắng |
| Nộp bài, 50–79% | `Idle3` | Ổn, cố thêm chút |
| Nộp bài, < 50% | `ElephantALL_Passout` rồi `DownOut` | Ngã lăn hài hước, đứng dậy làm lại |
| Không dùng | `TPOSE`, `Take 001`, `Die`, `Attack1/2`, `DownLoop` | `Die` quá nặng nề cho app học |

Động tác "Firing" và "Attack" chưa xem tận mắt; nếu xem thấy không hợp thì đổi trong bảng map (1 chỗ trong code).

## Thiết kế đã chốt (với user, 16/12/2026)

- Trang chủ: voi lớn ở khu vực đầu trang (hero), trên danh sách môn.
- Lúc làm bài: khung nhỏ khoảng 140px **góc dưới phải**, cố định, không che câu hỏi; có nút **ẩn/hiện**, nhớ lựa chọn (localStorage).
- Chế độ Thi: voi **chỉ đi bộ theo tiến độ**, không phản ứng đúng/sai.
- `prefers-reduced-motion`: voi đứng yên (1 khung hình Idle), không chuyển động.
- Tải chậm: trang hiện xong mới tải three.js + model; lỗi tải (mạng, WebGL không có) thì im lặng ẩn voi, app vẫn chạy bình thường.
- three.js từ CDN qua import map (không build). Model meshopt nên cần `MeshoptDecoder`.
- Ghi công: "Elephant - Stylized 3D Model" by AnimalMesh 3D (Sketchfab), CC BY-NC 4.0, ở chân trang chủ.

## Kiến trúc

- `assets/quiz-elephant-mascot.glb`: model đã nén (1.31MB, meshopt + webp, vật liệu chuyển sang metal-rough).
- `js/mascot/elephant-mascot-renderer.js`: three.js scene, camera, ánh sáng, load GLB, AnimationMixer, `play(name, {once, then})`, resize, dừng render khi tab ẩn / voi bị ẩn.
- `js/mascot/elephant-mascot-reactions.js`: logic thuần (không DOM): nhận sự kiện app (`home`, `start`, `answered{correct}`, `examAnswered`, `submitted{ratio}`), giữ chuỗi đúng, trả về động tác cần phát. Có test.
- `js/mascot/elephant-mascot-dock.js`: phần tử DOM (khung voi, nút ẩn), chuyển giữa chế độ hero và góc, lazy load, reduced-motion.
- Gắn vào app: `main.js` (home), `quiz-controller.js` (chọn đáp án, nộp bài) gọi 1 hàm `mascotEvent(type, data)`; không phụ thuộc ngược.

## Rủi ro

- Model CC-BY-NC: chỉ phi thương mại. App miễn phí, cá nhân: OK.
- 1.31MB + three.js khoảng 600KB (gzip ~150KB): chấp nhận được vì tải sau.
- Máy yếu / điện thoại: giới hạn pixel ratio ≤ 2, khung nhỏ, dừng render khi không thấy.
