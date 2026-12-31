import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

const INFO_PAGES: Record<
  string,
  { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }
> = {
  "ve-chung-toi": {
    title: "Về chúng tôi",
    subtitle: "MONOA — Nền tảng mua sắm thời trang hiện đại dành cho giới trẻ Việt Nam.",
    sections: [
      {
        heading: "Sứ mệnh của MONOA",
        body: "Chúng tôi mang đến những thiết kế tối giản, trẻ trung, chất liệu cotton thoáng mát với mức giá hợp lý và trải nghiệm mua sắm trực tuyến minh bạch.",
      },
      {
        heading: "Công nghệ & Trải nghiệm",
        body: "Hệ thống tích hợp trợ lý AI tư vấn sản phẩm thông minh, thanh toán trực tuyến VNPay Sandbox an toàn và theo dõi vận đơn trực tuyến.",
      },
    ],
  },
  "tinh-nang": {
    title: "Tính năng nổi bật",
    subtitle: "Những tiện ích giúp bạn mua sắm nhanh chóng và an tâm tại MONOA.",
    sections: [
      {
        heading: "Tìm kiếm & Lọc thông minh",
        body: "Lọc sản phẩm theo danh mục, phong cách (Thường ngày, Trang trọng, Dự tiệc, Thể thao), màu sắc, kích cỡ S/M/L/XL và khoảng giá VNĐ.",
      },
      {
        heading: "Trợ lý AI & Đổi trả trực tuyến",
        body: "Chatbot AI hỗ trợ tra cứu mẫu mã, tồn kho, mã vận đơn và gửi yêu cầu hoàn/đổi hàng ngay trong trang Tài khoản.",
      },
    ],
  },
  "du-an": {
    title: "Dự án & Kiến trúc hệ thống",
    subtitle: "Đề tài Khóa luận Tốt nghiệp: Hệ thống thương mại điện tử ứng dụng Containerization & CI/CD.",
    sections: [
      {
        heading: "Công nghệ cốt lõi",
        body: "Frontend Next.js 14 + Tailwind CSS, Backend NestJS + Prisma ORM + PostgreSQL (Neon), Cloudinary, VNPay Sandbox và Google Gemini Function Calling.",
      },
    ],
  },
  "tuyen-dung": {
    title: "Tuyển dụng tại MONOA",
    subtitle: "Gia nhập đội ngũ trẻ trung, đam mê thời trang và công nghệ.",
    sections: [
      {
        heading: "Vị trí đang mở",
        body: "Hiện MONOA đang tìm kiếm cộng tác viên Chăm sóc khách hàng, Nhân viên kho vận và Content Creator. Liên hệ: tuyendung@shopco.vn.",
      },
    ],
  },
  "cham-soc-khach-hang": {
    title: "Chăm sóc khách hàng",
    subtitle: "Đội ngũ CSKH MONOA luôn sẵn sàng hỗ trợ bạn mỗi ngày.",
    sections: [
      {
        heading: "Kênh liên hệ",
        body: "Hotline: 1900 6868 (8:00 - 21:00 hàng ngày) | Email: hotro@shopco.vn | Hoặc trò chuyện trực tiếp với Trợ lý AI ở góc dưới màn hình.",
      },
      {
        heading: "Chính sách hoàn / đổi hàng",
        body: "Khách hàng có thể gửi yêu cầu Hoàn / Đổi hàng trong vòng 7 ngày kể từ khi nhận hàng tại mục Tài khoản -> Lịch sử đơn hàng.",
      },
    ],
  },
  "giao-hang": {
    title: "Thông tin giao hàng",
    subtitle: "Giao hàng nhanh toàn quốc, kiểm tra mã vận đơn minh bạch.",
    sections: [
      {
        heading: "Thời gian & Phí vận chuyển",
        body: "Nội thành Hà Nội & TP.HCM: 1–2 ngày làm việc. Các tỉnh thành khác: 2–5 ngày làm việc. Hiện đang áp dụng miễn phí vận chuyển toàn quốc.",
      },
      {
        heading: "Tra cứu vận đơn",
        body: "Mỗi đơn hàng đều được cấp mã vận đơn (GHN-...) hiển thị ngay trong chi tiết đơn hàng của bạn.",
      },
    ],
  },
  "dieu-khoan": {
    title: "Điều khoản & Điều kiện",
    subtitle: "Quy định sử dụng dịch vụ tại website thương mại điện tử MONOA.",
    sections: [
      {
        heading: "Quyền và trách nhiệm",
        body: "Khách hàng cung cấp thông tin người nhận chính xác (số điện thoại chuẩn +84 và địa chỉ cụ thể) để đảm bảo giao nhận đúng hẹn.",
      },
      {
        heading: "Thanh toán & Đơn hàng",
        body: "MONOA hỗ trợ thanh toán khi nhận hàng (COD) và thanh toán trực tuyến qua cổng VNPay Sandbox.",
      },
    ],
  },
  "chinh-sach-bao-mat": {
    title: "Chính sách bảo mật",
    subtitle: "Cam kết bảo vệ tuyệt đối thông tin cá nhân của khách hàng.",
    sections: [
      {
        heading: "Thu thập & Mã hóa dữ liệu",
        body: "Mật khẩu người dùng được mã hóa an toàn bằng bcrypt, xác thực phiên bằng JWT và hỗ trợ xác minh email qua mã OTP Supabase.",
      },
      {
        heading: "Phạm vi sử dụng",
        body: "Thông tin số điện thoại và địa chỉ chỉ phục vụ cho việc giao hàng và hỗ trợ đổi trả, không chia sẻ cho bên thứ ba.",
      },
    ],
  },
  ebook: {
    title: "Ebook phối đồ miễn phí",
    subtitle: "Cẩm nang chọn trang phục tối giản theo dáng người và hoàn cảnh.",
    sections: [
      {
        heading: "Nội dung cẩm nang",
        body: "Tổng hợp 20+ công thức phối áo thun, sơ mi kẻ sọc, quần jeans và quần short Bermuda cho đi học, đi làm và dạo phố cuối tuần.",
      },
    ],
  },
  "huong-dan": {
    title: "Hướng dẫn mua hàng & chọn Size",
    subtitle: "Các bước đặt hàng nhanh chóng và bảng quy đổi kích cỡ S / M / L / XL.",
    sections: [
      {
        heading: "Bảng quy đổi kích cỡ tham khảo",
        body: "Size S: 48–56kg | Size M: 57–65kg | Size L: 66–74kg | Size XL: 75–85kg.",
      },
      {
        heading: "Quy trình đặt hàng",
        body: "Chọn màu sắc & kích cỡ -> Thêm vào giỏ hàng -> Chọn Voucher ưu đãi -> Nhập địa chỉ nhận hàng -> Chọn COD hoặc VNPay.",
      },
    ],
  },
  blog: {
    title: "Blog thời trang MONOA",
    subtitle: "Cập nhật xu hướng ăn mặc tối giản và mẹo bảo quản quần áo bền đẹp.",
    sections: [
      {
        heading: "Cách giữ áo thun 100% Cotton luôn mới",
        body: "Lộn trái áo khi giặt ở nhiệt độ dưới 30°C, hạn chế chất tẩy mạnh và phơi ở nơi thoáng mát tránh nắng gắt trực tiếp.",
      },
    ],
  },
  "hoi-dap": {
    title: "Câu hỏi thường gặp (FAQ)",
    subtitle: "Giải đáp nhanh các thắc mắc phổ biến khi mua sắm tại MONOA.",
    sections: [
      {
        heading: "Làm sao để nhận ưu đãi giảm 20% đơn đầu tiên?",
        body: "Bạn chỉ cần đăng ký tài khoản mới, sau đó chọn voucher WELCOME20 ở mục Chọn Voucher tại Giỏ hàng hoặc trang Thanh toán.",
      },
      {
        heading: "Tôi có thể đổi size nếu mặc không vừa không?",
        body: "Có. Bạn vào Tài khoản -> Lịch sử đơn hàng -> bấm nút Yêu cầu Hoàn / Đổi hàng ngay cạnh đơn hàng đã nhận.",
      },
    ],
  },
};

export default function InfoStaticPage({
  params,
}: {
  params: { slug: string };
}) {
  const page = INFO_PAGES[params.slug];
  if (!page) {
    notFound();
  }

  return (
    <main className="max-w-frame mx-auto px-4 xl:px-0 py-12 pb-20">
      <div className="max-w-3xl mx-auto border border-black/10 rounded-[24px] p-6 sm:p-10 bg-white space-y-6">
        <div>
          <h1
            className={cn([
              integralCF.className,
              "text-2xl sm:text-4xl uppercase mb-2",
            ])}
          >
            {page.title}
          </h1>
          <p className="text-sm sm:text-base text-black/60">{page.subtitle}</p>
        </div>
        <hr className="border-t-black/10" />
        <div className="space-y-6">
          {page.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="text-lg font-bold text-black">{sec.heading}</h2>
              <p className="text-sm sm:text-base text-black/75 leading-relaxed">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
        <div className="pt-4 flex flex-wrap gap-3">
          <Button asChild className="rounded-full bg-black px-6">
            <Link href="/shop">Khám phá sản phẩm</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full px-6">
            <Link href="/">Về trang chủ</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
