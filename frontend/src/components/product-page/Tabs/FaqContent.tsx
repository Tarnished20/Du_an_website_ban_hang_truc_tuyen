import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type FaqItem = {
  question: string;
  answer: string;
};

const faqsData: FaqItem[] = [
  {
    question: "Chất liệu của áo thun là gì?",
    answer:
      "Áo được may từ vải 100% cotton thoáng mát, mềm mại, thấm hút mồ hôi tốt và giữ phom ổn định sau nhiều lần giặt.",
  },
  {
    question: "Hướng dẫn bảo quản áo thun như thế nào?",
    answer:
      "Nên giặt máy với nước ấm hoặc nước lạnh ở chế độ nhẹ, lộn trái áo khi giặt và sấy ở nhiệt độ thấp hoặc phơi nơi thoáng mát.",
  },
  {
    question: "Họa tiết hoặc hình in trên áo được làm bằng gì?",
    answer:
      "Họa tiết sử dụng công nghệ in lụa và thêu chất lượng cao, có độ bền màu tốt và hạn chế bong tróc khi sử dụng đúng cách.",
  },
  {
    question: "Áo thun này là dáng unisex hay dành riêng cho nam/nữ?",
    answer:
      "Thiết kế có phom dáng linh hoạt, phù hợp cho cả nam và nữ tùy theo sở thích phối đồ.",
  },
  {
    question: "Các tùy chọn và chi phí vận chuyển ra sao?",
    answer:
      "Cửa hàng hỗ trợ giao hàng tiêu chuẩn và giao hàng nhanh toàn quốc. Thời gian giao dự kiến từ 2–5 ngày làm việc tùy khu vực.",
  },
  {
    question: "Chính sách đổi trả đối với sản phẩm là gì?",
    answer:
      "Quý khách có thể đổi hoặc trả sản phẩm trong vòng 7 ngày kể từ khi nhận hàng nếu sản phẩm còn nguyên tem mác và chưa qua sử dụng.",
  },
];

const FaqContent = () => {
  return (
    <section>
      <h3 className="text-xl sm:text-2xl font-bold text-black mb-5 sm:mb-6">
        Câu hỏi thường gặp
      </h3>
      <Accordion type="single" collapsible>
        {faqsData.map((faq, idx) => (
          <AccordionItem key={idx} value={`item-${idx + 1}`}>
            <AccordionTrigger className="text-left">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent>{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
};

export default FaqContent;
