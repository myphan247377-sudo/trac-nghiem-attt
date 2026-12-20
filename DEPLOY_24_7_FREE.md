# Hướng dẫn đưa web chạy **24/24 hoàn toàn miễn phí**

## Vì sao web này chạy 24/24 miễn phí được?

Trang web này được thiết kế dạng **Static Web App** (chỉ gồm HTML, CSS và JavaScript thuần), toàn bộ 273 câu hỏi đã được nhúng sẵn trong `questions.js`.

- Không cần thuê VPS / máy chủ backend.
- Không bao giờ bị **"ngủ đông" (sleep)** như các gói miễn phí của Render hay Glitch.
- Không cần gắn thẻ Visa/tín dụng.
- Được phân phối qua CDN toàn cầu nên tốc độ mở rất nhanh và hoạt động **24/24**.

Bạn chỉ cần upload **4 file chính** lên hosting:
1. `index.html`
2. `styles.css`
3. `app.js`
4. `questions.js`

*(Không cần upload file `.docx` hay `.py` lên web.)*

---

## Cách 1: GitHub Pages (Khuyên dùng — Miễn phí mãi mãi, ổn định nhất)

1. Tạo tài khoản miễn phí tại https://github.com (nếu chưa có).
2. Bấm nút **New repository**:
   - **Repository name**: đặt tên bất kỳ, ví dụ `trac-nghiem-attt`.
   - Chọn **Public**.
   - Bấm **Create repository**.
3. Trong repository vừa tạo, bấm **uploading an existing file** (hoặc dùng nút **Add file → Upload files**).
4. Kéo thả 4 file `index.html`, `styles.css`, `app.js`, `questions.js` vào → bấm **Commit changes**.
5. Vào mục **Settings** → chọn **Pages** ở menu bên trái:
   - **Source**: `Deploy from a branch`.
   - **Branch**: chọn `main` và `/ (root)`.
   - Bấm **Save**.
6. Chờ khoảng **1 phút**, tải lại trang Settings → Pages. Bạn sẽ nhận được đường link dạng:
   ```
   https://<ten-github-cua-ban>.github.io/trac-nghiem-attt/
   ```
   Link này hoạt động **24/24 miễn phí**, chia sẻ cho bạn bè dùng ngay trên cả điện thoại và máy tính.

---

## Cách 2: Cloudflare Pages (Nhanh nhất — Kéo thả trong 30 giây, băng thông không giới hạn)

1. Đăng ký / đăng nhập miễn phí tại https://dash.cloudflare.com.
2. Ở menu trái, chọn **Workers & Pages** → bấm **Create** → chuyển sang tab **Pages** → chọn **Upload assets** (hoặc **Direct Upload**).
3. Đặt tên dự án (ví dụ: `trac-nghiem-attt`).
4. Tạo một thư mục tạm chỉ chứa 4 file (`index.html`, `styles.css`, `app.js`, `questions.js`), sau đó kéo thả thư mục đó lên → bấm **Deploy site**.
5. Sau vài giây, bạn có ngay link HTTPS:
   ```
   https://trac-nghiem-attt.pages.dev
   ```
   Chạy 24/24, miễn phí băng thông không giới hạn.

---

## Cách 3: Vercel hoặc Netlify Drop (Thay thế nhanh)

- **Netlify Drop**: vào https://app.netlify.com/drop, kéo thả thư mục chứa 4 file web vào → nhận link `*.netlify.app` ngay lập tức (nên đăng nhập tài khoản miễn phí để giữ link cố định 24/24).
- **Vercel**: đăng nhập https://vercel.com, kết nối với GitHub repository ở Cách 1 → bấm **Deploy** → nhận link `*.vercel.app` tự cập nhật mỗi khi bạn sửa file trên GitHub.

---

## Lưu ý về dữ liệu tài khoản & lịch sử làm bài

- Tài khoản đăng ký và toàn bộ lịch sử làm bài được lưu trong **`localStorage` của trình duyệt** (riêng biệt cho từng tài khoản, không bị mất khi tắt tab hay tải lại trang).
- Vì dữ liệu nằm trên trình duyệt hiện tại:
  - Khi đổi từ **máy tính sang điện thoại** (hoặc xóa sạch dữ liệu trình duyệt), hãy vào mục **Lịch sử** → bấm **Xuất sao lưu (.json)**.
  - Trên thiết bị mới, đăng nhập (hoặc tạo) tài khoản rồi bấm **Nhập sao lưu (.json)** để gộp lại toàn bộ lịch sử.
- *(Nâng cấp tùy chọn về sau)*: Nếu sau này bạn muốn nhiều thiết bị tự động đồng bộ tài khoản thời gian thực không cần xuất/nhập JSON, có thể kết nối thêm cơ sở dữ liệu miễn phí như **Supabase Free Tier** (miễn phí 500 MB database).
