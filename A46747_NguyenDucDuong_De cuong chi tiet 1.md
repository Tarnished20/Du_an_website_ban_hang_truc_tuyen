### TRƯỜNG ĐẠI HỌC THĂNG LONG **CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM KHOA CÔNG NGHỆ THÔNG TIN Độc lập - Tự do - Hạnh phúc** 

# **ĐỀ CƯƠNG CHI TIẾT** 

**KHÓA LUẬN / CHUYÊN ĐỀ TỐT NGHIỆP** 

## **1. Thông tin chung** 

- **Tên đề tài (Dự kiến):** Xây dựng hệ thống thương mại điện tử ứng dụng containerization và tự động hóa triển khai. 

- **Sinh viên thực hiện:** Nguyễn Đức Dương **MSSV:** A46747 

- **Giảng viên hướng dẫn:** ThS Ngô Mạnh Cường 

- **Hướng đề tài:** Xây dựng ứng dụng web. 

### **2. Lý do chọn đề tài (Tính cấp thiết)** 

- Thương mại điện tử hiện nay không chỉ yêu cầu đầy đủ chức năng bán hàng mà còn đòi hỏi khả năng triển khai nhanh, môi trường ổn định và trải nghiệm người dùng tốt. Việc phát triển theo cách truyền thống thường gặp vấn đề về sự khác biệt môi trường giữa máy local và server thật, cùng với quy trình cập nhật thủ công dễ phát sinh lỗi. 

- Containerization giúp đóng gói ứng dụng cùng môi trường chạy, đảm bảo tính nhất quán. Kết hợp với CI/CD, hệ thống có thể tự động kiểm tra và triển khai mỗi khi có thay đổi mã nguồn. Đồng thời, việc tích hợp chatbot sử dụng Function Calling giúp hỗ trợ tư vấn sản phẩm tự động, chỉ trả lời trong phạm vi cửa hàng, nâng cao trải nghiệm khách hàng. 

- Đề tài hướng đến xây dựng một hệ thống thương mại điện tử hoàn chỉnh (cả phía người dùng và quản trị), đồng thời áp dụng các kỹ thuật DevOps cơ bản và trí tuệ nhân tạo ở mức độ phù hợp với đồ án tốt nghiệp. 

### **3. Mục tiêu và Phạm vi nghiên cứu** 

- **Mục tiêu:** Xây dựng hệ thống website thương mại điện tử đầy đủ chức năng phía người dùng và quản trị, được đóng gói bằng Docker, tự động triển khai thông qua CI/CD, và tích hợp chatbot hỗ trợ tư vấn sản phẩm bằng Function Calling. 

- **Trong phạm vi:** 

   - Xây dựng đầy đủ website phía người dùng và trang quản trị. 

      - Đóng gói hệ thống bằng Docker và Docker Compose. 

      - Xây dựng pipeline CI/CD (GitHub Actions). 

      - Triển khai lên VPS. 

      - Tích hợp chatbot tư vấn sản phẩm sử dụng Function Calling. 

- **Ngoài phạm vi:** 

   - Không làm ứng dụng di động. 

   - Không tích hợp cổng thanh toán thật (chỉ dùng sandbox). 

      - Không sử dụng Kubernetes hoặc kiến trúc microservices phức tạp. 

   - Không xây dựng hệ thống gợi ý sản phẩm nâng cao. 

### **4. Phương pháp nghiên cứu và Công nghệ sử dụng** 

- **Quy trình thực hiện:** Nghiên cứu tài liệu → Phân tích yêu cầu & thiết kế → Xây dựng Backend & Frontend → Tích hợp chatbot Function Calling → Docker hóa → Xây dựng CI/CD → Triển khai lên VPS → Kiểm thử & viết báo cáo. **Công nghệ dự kiến:** 

   - Ngôn ngữ:  TypeScript 

   - Frontend: Next.js, React, Tailwind CSS 

   - Backend: NestJS 

   - ORM: Prisma 

   - Cơ sở dữ liệu: PostgresSQL 

   - AI: Function Calling với mô hình ngôn ngữ lớn (Groq / Gemini / OpenAI) 

   - Công cụ DevOps cơ bản: Docker, Docker Compose, GitHub Actions, Nginx 

   - Công cụ hỗ trợ: Git, GitHub, Postman, VS Code 

   - Môi trường triển khai: VPS (Ubuntu) + Let’s Encrypt 

### **5. Cấu trúc nội dung dự kiến (Các chương)** 

- **Chương 1:** Giới thiệu: Phát biểu bài toán, mục tiêu, phạm vi, phương pháp tiếp cận, đóng góp, cấu trúc khóa luận. 

- **Chương 2:** Cơ sở lý thuyết và công nghệ liên quan: Tổng quan thương mại điện tử, Containerization, CI/CD, Function Calling, các công nghệ sử dụng, hệ thống tương tự. 

- **Chương 3:** Phân tích và Thiết kế: Phân tích yêu cầu, Use Case, Activity Diagram, kiến trúc hệ thống, ERD, thiết kế giao diện. 

- **Chương 4:** Triển khai hệ thống và Thực nghiệm: Môi trường phát triển, cài đặt & Docker hóa, xây dựng CI/CD, triển khai lên VPS, Kiểm thử, Đánh giá. 

- **Chương 5:** Kết luận, hạn chế và Hướng phát triển. 

### **6. Kế hoạch thực hiện chi tiết (Timeline)** 

|**Tuần**|**Nội dung công việc**<br>|**Kết quả đạt được**<br>|
|---|---|---|
|1|- Tìm hiểu tổng quan về thương mại điện tử, Docker,<br>CI/CD, Function Calling<br>- Nghiên cứu các hệ thống tương tự (Shopee, Tiki…)<br>-Xác định rõ yêu cầu chức năng và phi chức năng<br>|Bản phân tích yêu cầu sơ bộ<br>|
|2|- Thiết kế Use Case Diagram (người dùng + admin)<br>- Thiết kế ERD (cơ sở dữ liệu)<br>- Thiết kế kiến trúc tổng thể hệ thống<br>-Thiết kế luồng chatbot Function Calling|Use Case, ERD, kiến trúc hệ<br>thống|
|3|- Khởi tạo dự án Backend bằng NestJS<br>- Cấu hình Prisma + PostgreSQL<br>-Xây dựng module User (đăng ký, đăng nhập, JWT)<br>|Module xác thực hoàn chỉnh<br>|
|4|- Xây dựng module Product (CRUD sản phẩm, danh<br>mục)<br>- Xây dựng module Upload ảnh<br>-Viết API cơ bản|API quản lý sản phẩm hoàn<br>chỉnh|
|5|- Xây dựng module Cart (giỏ hàng)<br>- Xây dựng module Order (đặt hàng, quản lý đơn<br>hàng)<br>-Kiểm thử API bằng Postman|API giỏ hàng + đơn hàng hoàn<br>chỉnh|
|6|- Khởi tạo dự án Frontend bằng Next.js + Tailwind<br>- Xây dựng layout chung (Header, Footer, Navbar)<br>-Làm trang chủ+trang danh mục sản phẩm|Giao diện cơ bản + trang chủ|
|7|- Làm trang chi tiết sản phẩm<br>- Làm trang tìm kiếm<br>-Tích hợp API lấy danh sách và chi tiết sản phẩm|Các trang sản phẩm hoạt động<br>|
|8|- Làm trang giỏ hàng + đặt hàng<br>- Làm trang đăng ký / đăng nhập<br>-Làm trang tài khoản+lịch sử đơn hàng|Hoàn thiện luồng mua hàng<br>phía User|
|9|- Xây dựng trang Admin (Dashboard, quản lý sản<br>phẩm, danh mục, đơn hàng, người dùng)<br>-Phân quyền Admin / User|Trang quản trị hoàn chỉnh|
|10|- Xây dựng chatbot sử dụng Function Calling<br>- Định nghĩa các function (search_products,<br>get_product_detail…)<br>-Tích hợp chatbot vào giao diện|Chatbot tư vấn sản phẩm hoạt<br>động|
|11|<br>- Viết Dockerfile cho Backend và Frontend - Viết file<br>docker-compose.yml (Backend, Frontend,<br>PostgreSQL, Nginx) - Chạy thử toàn bộ hệ thống<br>bằng Docker Compose|Hệ thống chạy được hoàn toàn<br>bằng Docker|
|12|- Tối ưu Docker (multi-stage build, .dockerignore…)<br>-Viết tài liệu hướng dẫn chạy local bằng Docker|Docker ổn định, dễ triển khai|



||- Kiểm thử lại toàn bộ chức năng trên môi trường<br>Docker<br>||
|---|---|---|
|13|- Viết pipeline GitHub Actions (CI): tự động build và<br>đẩy image lên Docker Hub/GitHub Container<br>Registry<br>-Kiểm tra pipeline chạy thành công|Pipeline CI hoạt động|
|14|- Thuê VPS (Ubuntu)<br>- Cài Docker + Docker Compose trên VPS<br>- Cấu hình GitHub Actions để tự động deploy lên VPS<br>-Cài Nginx+Let’s Encrypt (HTTPS)<br>|Website chạy thật trên VPS với<br>HTTPS<br>|
|15|- Kiểm thử toàn diện (chức năng, giao diện, chatbot,<br>CI/CD)<br>- Sửa lỗi phát sinh<br>-Chuẩn bị dữ liệu demo<br>|Hệ thống ổn định, sẵn sàng<br>demo<br>|
|16|- Viết báo cáo khóa luận hoàn chỉnh<br>- Hoàn thiện slide bảo vệ<br>- Quay video demo (nếu cần)<br>-Nộp sản phẩm và báo cáo|Hoàn thành đề tài|



### **7. Sản phẩm cuối cùng** 

Sản phẩm là hệ thống **website thương mại điện tử hoàn chỉnh** , bao gồm: 

### **A. Phía người dùng (User):** 

- Trang chủ (Homepage) 

- Trang danh mục sản phẩm 

- Trang chi tiết sản phẩm 

- Trang tìm kiếm sản phẩm 

- Giỏ hàng 

- Trang đặt hàng / thanh toán 

- Trang đăng ký / đăng nhập 

- Trang thông tin tài khoản 

- Trang lịch sử đơn hàng 

- Chatbot tư vấn sản phẩm (Function Calling) 

### **B. Phía quản trị (Admin):** 

- Đăng nhập quản trị 

- Dashboard tổng quan 

- Quản lý sản phẩm 

- Quản lý danh mục 

- Quản lý đơn hàng 

- Quản lý người dùng 

### **C. Phần kỹ thuật:** 

- Đóng gói toàn bộ hệ thống bằng Docker + Docker Compose 

- Pipeline CI/CD tự động build và triển khai lên VPS 

- Chatbot chỉ trả lời trong phạm vi sản phẩm của cửa hàng 

### **8. Tài liệu tham khảo dự kiến** 

- Merkel, D. (2014). Docker: Lightweight Linux Containers for Consistent Development and Deployment. Linux Journal, 2014(239), 2. 

- Shahin, M., Babar, M. A., & Zhu, L. (2017). Continuous Integration, Delivery and Deployment: A Systematic Review on Approaches, Tools, Challenges and Practices. IEEE Access, 5, 3909–3943. 

- OpenAI. (2023). Function calling. OpenAI Documentation. https://platform.openai.com/docs/guides/function-calling 

- NestJS Documentation. (n.d.). NestJS - A progressive Node.js framework. https://docs.nestjs.com/ 

- Docker Documentation. (n.d.). Docker Docs. https://docs.docker.com/ 

- Next.js Documentation. (n.d.). Next.js by Vercel. https://nextjs.org/docs 

**SINH VIÊN 1** 

_(Ký và ghi rõ họ tên)_ 

**SINH VIÊN 2** 

**Giảng viên Hướng dẫn** 

_(Ký và ghi rõ họ tên) (Ký và ghi rõ họ tên)_ 

### **_Ghi chú dành cho sinh viên:_** 

- _Đề cương cần được Giảng viên hướng dẫn thông qua trước khi bắt đầu viết code._ 

- _Nên tập trung vào việc giải quyết triệt để một bài toán cụ thể thay vì làm quá rộng nhưng hời hợt._ 

