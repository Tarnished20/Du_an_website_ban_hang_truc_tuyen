# QUY TẮC BỘ NHỚ DỰ ÁN (MEMORY BANK)

1. **Đầu phiên mới / Khi tiếp tục công việc**: Luôn đọc `memory-bank/activeContext.md` và `memory-bank/progress.md` trước khi thực hiện yêu cầu để nắm ngữ cảnh, các quyết định kỹ thuật và bước tiếp theo.
2. **Lưu tiến độ**: Sau mỗi bước sửa code quan trọng hoặc khi người dùng nhắn **"lưu tiến độ"** / **"lưu ngữ cảnh"**, tự động cập nhật ngắn gọn trạng thái hiện tại, các file vừa sửa, vấn đề còn tồn đọng và bước tiếp theo vào `memory-bank/activeContext.md` và `memory-bank/progress.md`.
3. **Quy ước dự án (Monorepo)**:
   - **Cấu trúc thư mục**: `frontend/` (Next.js 14), `backend/` (NestJS + Prisma + PostgreSQL), `nginx/` (reverse proxy), `docker-compose.yml`, `memory-bank/`.
   - **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Redux Toolkit (`redux-persist`), Radix UI. Giao diện tiếng Việt (`lang="vi"`). Font chữ: `Montserrat` (`integralCF`) và `Be_Vietnam_Pro` (`satoshi`). Giữ nguyên tên biến, hàm, component, type, route/slug trừ khi người dùng yêu cầu đổi.
   - **Tiền tệ**: Toàn bộ dùng **VNĐ** (vd: `290.000 ₫`), lưu dạng số nguyên (`Int` / `INTEGER`) trong DB và format hiển thị ở Frontend.
   - **Backend & DB**: NestJS + Prisma ORM + PostgreSQL.
   - **Thanh toán**: COD + VNPay Sandbox (kèm nút giả lập thanh toán thành công để test/demo).
   - **Upload ảnh**: Cloudinary (lưu URL `https://` vào DB), đọc `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` từ `.env`.
   - **AI Chatbot**: Google Gemini API (`gemini-2.5-flash`) với Function Calling, đọc `GEMINI_API_KEY` từ `.env`, giới hạn tư vấn trong phạm vi sản phẩm của cửa hàng.
