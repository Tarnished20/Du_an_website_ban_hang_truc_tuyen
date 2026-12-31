"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import { IoChatbubbleEllipsesOutline, IoClose, IoSend } from "react-icons/io5";

interface SuggestedProduct {
  id: number;
  title: string;
  slug: string;
  price: number;
  finalPrice: number;
  discountPercentage: number;
  srcUrl: string;
  rating: number;
}

interface ChatMessage {
  role: "user" | "model";
  text: string;
  suggestedProducts?: SuggestedProduct[];
}

const QUICK_PROMPTS = [
  "Tìm áo thun dưới 400.000đ",
  "Có quần jeans nào bán chạy?",
  "Chính sách giao hàng và đổi trả?",
];

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "model",
      text: "Xin chào! Tôi là trợ lý tư vấn thời trang MONOA. Bạn đang tìm mẫu áo, quần hay phong cách nào để tôi hỗ trợ nhé?",
    },
  ]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", text: content },
    ];
    setMessages(nextMessages);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<{
        reply: string;
        suggestedProducts?: SuggestedProduct[];
      }>("/chat", {
        method: "POST",
        body: JSON.stringify({ message: content, history }),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: res.reply,
          suggestedProducts: res.suggestedProducts || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: "Hiện chưa kết nối được tới máy chủ tư vấn AI. Bạn vui lòng thử lại khi Backend đang hoạt động nhé.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[340px] sm:w-[390px] h-[520px] bg-white border border-black/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-black text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-bold text-sm">Trợ lý MONOA (AI)</p>
              <p className="text-[11px] text-white/70">
                Tư vấn sản phẩm cửa hàng • Gemini AI
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
              className="p-1 hover:bg-white/10 rounded-full"
            >
              <IoClose className="text-xl" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F9F9F9]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-black text-white rounded-br-sm"
                      : "bg-white border border-black/10 text-black rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {msg.suggestedProducts && msg.suggestedProducts.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {msg.suggestedProducts.map((p) => (
                      <Link
                        key={p.id}
                        href={`/shop/product/${p.id}/${p.slug}`}
                        className="flex items-center gap-2.5 bg-white border border-black/10 rounded-xl p-2 hover:border-black transition-colors"
                      >
                        <Image
                          src={p.srcUrl}
                          alt={p.title}
                          width={44}
                          height={44}
                          className="w-11 h-11 rounded-lg object-cover bg-[#F0EEED]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {p.title}
                          </p>
                          <p className="text-xs font-bold text-black">
                            {formatVND(p.finalPrice)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-black/50 italic">
                Trợ lý đang tra cứu sản phẩm...
              </div>
            )}
          </div>

          <div className="px-3 pt-2 pb-1 flex gap-1.5 overflow-x-auto bg-white border-t border-black/5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-[#F0F0F0] hover:bg-black hover:text-white transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-black/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về sản phẩm, giá, size..."
              className="flex-1 text-sm bg-[#F0F0F0] rounded-full px-4 py-2 outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center disabled:opacity-40"
            >
              <IoSend className="text-sm" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 bg-black text-white px-4 py-3 rounded-full shadow-lg hover:bg-black/85 transition-all"
        >
          <IoChatbubbleEllipsesOutline className="text-xl" />
          <span className="text-sm font-medium">Tư vấn AI</span>
        </button>
      )}
    </div>
  );
}
