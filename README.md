# MONOA — Hệ thống Thương mại Điện tử (KLTN)

> **Đề tài:** Xây dựng hệ thống thương mại điện tử ứng dụng containerization và tự động hóa triển khai.  
> **Sinh viên thực hiện:** Nguyễn Đức Dương (A46747) — Đại học Thăng Long.

## Kiến trúc Monorepo

| Thư mục / File | Công nghệ & Vai trò |
| :--- | :--- |
| `frontend/` | Next.js 14 (App Router), TypeScript, Tailwind CSS, Redux Toolkit (`redux-persist`), Radix UI |
| `backend/` | NestJS, TypeScript, Prisma ORM, PostgreSQL, Swagger (`/api/docs`), Gemini AI Function Calling |
| `nginx/` | Reverse proxy định tuyến `/api/*` → Backend (`3001`) và `/*` → Frontend (`3000`) |
| `docker-compose.yml` | Điều phối 4 service: `postgres`, `backend`, `frontend`, `nginx` |
| `.github/workflows/ci-cd.yml` | Pipeline CI/CD (Build, Test, Typecheck, push Docker image lên GHCR, deploy VPS qua SSH) |

## Chạy toàn bộ hệ thống bằng Docker Compose (Khuyên dùng)

### 1. Chuẩn bị biến môi trường

Sao chép file mẫu `.env.example` thành `.env` ở thư mục gốc và điền các khóa API cần thiết:

```bash
cp .env.example .env
```

Khi chạy qua Docker + Nginx (cổng `80`), `docker-compose.yml` mặc định tự dùng URL cổng `80` (`http://localhost`, `http://localhost/api`, `http://localhost/checkout/vnpay-return`) nên không xung đột với cấu hình chạy local (`:3000` / `:3001`) trong `.env`. Nếu triển khai lên VPS/domain thật, thêm các biến sau vào `.env`:

```env
DOCKER_FRONTEND_URL=https://ten-mien-cua-ban.com
DOCKER_API_URL=https://ten-mien-cua-ban.com/api
DOCKER_VNPAY_RETURN_URL=https://ten-mien-cua-ban.com/checkout/vnpay-return
ENABLE_MOCK_PAYMENT=false
```

### 2. Khởi chạy các container

Đảm bảo **Docker Desktop** đang mở, sau đó chạy:

```bash
docker compose up -d --build
```

Container `backend` sẽ tự động chạy `npx prisma migrate deploy` để tạo toàn bộ bảng trên PostgreSQL (từ `backend/prisma/migrations/0_init`) trước khi khởi động server.

### 3. Nạp dữ liệu mẫu (chạy 1 lần khi dùng DB trắng)

```bash
docker compose exec backend npx ts-node prisma/seed.ts
```

### 4. Truy cập ứng dụng

- **Cửa hàng (qua Nginx):** http://localhost
- **API Backend:** http://localhost/api (healthcheck: http://localhost/api/health)
- **Tài liệu Swagger OpenAPI:** http://localhost/api/docs

### 5. Các lệnh Docker thường dùng

```bash
# Xem trạng thái các container
docker compose ps

# Xem log realtime
docker compose logs -f backend

# Dừng toàn bộ hệ thống
docker compose down

# Dừng và xóa dữ liệu PostgreSQL volume (cẩn thận)
docker compose down -v
```

## Tài khoản demo (sau khi chạy seed)

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| **ADMIN** | `admin@shopco.vn` | `Admin@123` |
| **STAFF** | `staff@shopco.vn` | `Staff@123` |
| **USER** | `user@shopco.vn` | `User@123` |

## Chạy phát triển Local (không dùng Docker)

```bash
# Backend (cổng 3001)
cd backend
npm install
npx prisma generate
npm run start:dev

# Frontend (cổng 3000)
cd frontend
npm install
npm run dev
```

## Kiểm thử Backend Unit Tests

```bash
cd backend
npm test
```

## Lưu ý nếu đã có DB cũ tạo bằng `prisma db push`

Nếu bạn kết nối Docker vào một database PostgreSQL có sẵn (ví dụ Neon) đã có bảng trước đó, hãy đánh dấu migration `0_init` đã áp dụng thay vì chạy lại từ đầu:

```bash
cd backend
npx prisma migrate resolve --applied 0_init
```
