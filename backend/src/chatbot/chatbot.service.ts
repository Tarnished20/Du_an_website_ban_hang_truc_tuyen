import type { Content, FunctionDeclaration, Part } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DressStyle, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatMessageDto } from './dto/chat-message.dto';

export interface SuggestedProductItem {
  id: number;
  title: string;
  slug: string;
  price: number;
  finalPrice: number;
  discountPercentage: number;
  srcUrl: string;
  rating: number;
}

const SYSTEM_INSTRUCTION = `Bạn là trợ lý tư vấn bán hàng chính thức của cửa hàng thời trang MONOA.
Quy tắc bắt buộc:
1. Chỉ trả lời bằng tiếng Việt, thân thiện, ngắn gọn và chính xác.
2. CHỈ tư vấn các vấn đề liên quan đến sản phẩm thời trang, danh mục, kích cỡ (S, M, L, XL), màu sắc, giá bán (đơn vị VNĐ), tình trạng còn hàng, tra cứu mã vận đơn/trạng thái đơn hàng, hướng dẫn hoàn/đổi hàng, và chính sách của MONOA.
3. Nếu người dùng hỏi về chủ đề ngoài phạm vi cửa hàng (lập trình, chính trị, y tế, bài tập, đối thủ cạnh tranh, v.v.), hãy lịch sự từ chối và hướng họ quay lại việc mua sắm hoặc hỗ trợ đơn hàng tại MONOA.
4. Luôn sử dụng các hàm (Function Calling) được cung cấp để tra cứu dữ liệu thật từ cơ sở dữ liệu trước khi báo giá, màu sắc, kích cỡ, gợi ý sản phẩm hoặc tra cứu đơn hàng. Tuyệt đối không tự bịa tên sản phẩm, giá tiền hay mã vận đơn.
5. Khi báo giá, luôn định dạng rõ bằng VNĐ (ví dụ: 290.000 ₫).
6. Khi khách hỏi về trạng thái đơn hàng hoặc mã vận đơn: nếu khách cung cấp mã đơn hàng (ví dụ ORD...), hãy gọi hàm lookup_order_tracking để tra cứu mã vận đơn (GHN-...) và trạng thái giao hàng; nếu chưa có mã đơn, hướng dẫn khách vào mục "Tài khoản -> Lịch sử đơn hàng" để xem mã vận đơn chi tiết.
7. Khi khách hỏi về hoàn hàng / đổi hàng: hướng dẫn khách vào mục "Tài khoản -> Lịch sử đơn hàng" (Đơn đã mua), bấm nút "Yêu cầu Hoàn / Đổi hàng" ngay cạnh đơn hàng cần xử lý để điền form xác nhận thông tin sản phẩm, size/màu và lý do gửi lên bộ phận CSKH duyệt.
8. Chính sách cửa hàng mặc định: Giao hàng toàn quốc 2–5 ngày làm việc (miễn phí vận chuyển); hỗ trợ thanh toán COD và VNPay; đổi trả trong 7 ngày nếu còn nguyên tem mác.`;

const loadGenAI = () =>
  Function('return import("@google/genai")')() as Promise<
    typeof import('@google/genai')
  >;

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async chat(
    dto: ChatMessageDto,
    authUser: { userId?: number; role?: string } = {},
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    if (!apiKey || apiKey.startsWith('your_')) {
      this.logger.warn('GEMINI_API_KEY chưa được cấu hình hợp lệ trong .env');
      return {
        reply:
          'Chatbot AI hiện chưa được cấu hình GEMINI_API_KEY hợp lệ trong file .env. Bạn vẫn có thể duyệt toàn bộ sản phẩm tại trang Cửa hàng.',
        suggestedProducts: [] as SuggestedProductItem[],
      };
    }

    const configuredModel = this.configService
      .get<string>('GEMINI_MODEL')
      ?.trim();
    const modelCandidates = Array.from(
      new Set(
        [
          configuredModel,
          'gemini-3.1-flash-lite',
          'gemini-3-flash-preview',
          'gemini-flash-lite-latest',
        ].filter((m): m is string => Boolean(m)),
      ),
    );

    try {
      const { GoogleGenAI, Type } = await loadGenAI();
      const ai = new GoogleGenAI({ apiKey });

      const functionDeclarations: FunctionDeclaration[] = [
        {
          name: 'search_products',
          description:
            'Tìm kiếm sản phẩm thời trang trong cửa hàng MONOA theo từ khóa, danh mục, phong cách hoặc khoảng giá VNĐ.',
          parameters: {
            type: Type.OBJECT,
            properties: {
              keyword: {
                type: Type.STRING,
                description:
                  'Từ khóa tên hoặc mô tả sản phẩm (ví dụ: áo thun, quần jeans, sơ mi, polo, short)',
              },
              categorySlug: {
                type: Type.STRING,
                description:
                  'Slug danh mục: ao-thun, quan-short, ao-so-mi, ao-hoodie, quan-jeans',
              },
              dressStyle: {
                type: Type.STRING,
                description:
                  'Phong cách trang phục: CASUAL, FORMAL, PARTY, hoặc GYM',
              },
              minPrice: {
                type: Type.INTEGER,
                description: 'Giá tối thiểu (VNĐ)',
              },
              maxPrice: {
                type: Type.INTEGER,
                description: 'Giá tối đa (VNĐ)',
              },
              limit: {
                type: Type.INTEGER,
                description: 'Số lượng kết quả tối đa (mặc định 5)',
              },
            },
          },
        },
        {
          name: 'get_product_detail',
          description:
            'Lấy thông tin chi tiết của một sản phẩm cụ thể bao gồm mô tả, giá VNĐ, màu sắc, kích cỡ còn hàng và đánh giá.',
          parameters: {
            type: Type.OBJECT,
            properties: {
              productId: {
                type: Type.INTEGER,
                description: 'ID của sản phẩm nếu đã biết',
              },
              keyword: {
                type: Type.STRING,
                description: 'Tên sản phẩm cần xem chi tiết nếu chưa có ID',
              },
            },
          },
        },
        {
          name: 'get_categories',
          description:
            'Lấy danh sách toàn bộ danh mục sản phẩm và phong cách thời trang hiện có tại MONOA.',
          parameters: {
            type: Type.OBJECT,
            properties: {},
          },
        },
        {
          name: 'lookup_order_tracking',
          description:
            'Tra cứu trạng thái đơn hàng và mã vận đơn giả định (GHN-...) theo mã đơn hàng (ví dụ: ORD...).',
          parameters: {
            type: Type.OBJECT,
            properties: {
              orderCode: {
                type: Type.STRING,
                description: 'Mã đơn hàng khách hàng cung cấp (ví dụ: ORD17...)',
              },
            },
          },
        },
      ];

      const contents: Content[] = [
        ...(dto.history ?? []).slice(-8).map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
        {
          role: 'user',
          parts: [{ text: dto.message }],
        },
      ];

      const suggestedMap = new Map<number, SuggestedProductItem>();
      const toolsCalled: string[] = [];
      let promptTokens = 0;
      let completionTokens = 0;
      let totalTokens = 0;
      let modelUsed = modelCandidates[0] || 'gemini-3.1-flash-lite';

      for (let step = 0; step < 4; step++) {
        const { response, model } = await this.generateWithFallback(
          ai,
          modelCandidates,
          contents,
          functionDeclarations,
        );
        modelUsed = model;
        if (response.usageMetadata) {
          promptTokens += response.usageMetadata.promptTokenCount ?? 0;
          completionTokens += response.usageMetadata.candidatesTokenCount ?? 0;
          totalTokens += response.usageMetadata.totalTokenCount ?? 0;
        }

        const calls = response.functionCalls;
        const modelContent = response.candidates?.[0]?.content;

        if (!calls || calls.length === 0) {
          const reply =
            response.text?.trim() ||
            'Xin lỗi, tôi chưa thể xử lý yêu cầu này. Bạn có thể mô tả rõ hơn sản phẩm bạn đang tìm tại MONOA nhé.';
          await this.saveChatLog({
            userId: authUser.userId ?? null,
            userMessage: dto.message,
            botReply: reply,
            modelUsed,
            toolsCalled,
            promptTokens,
            completionTokens,
            totalTokens,
          });
          return {
            reply,
            suggestedProducts: Array.from(suggestedMap.values()).slice(0, 4),
          };
        }

        if (modelContent) {
          contents.push(modelContent);
        }

        const functionResponseParts: Part[] = [];
        for (const call of calls) {
          const fnName = call.name || '';
          if (fnName && !toolsCalled.includes(fnName)) {
            toolsCalled.push(fnName);
          }
          const args = (call.args || {}) as Record<string, unknown>;
          const result = await this.executeTool(
            fnName,
            args,
            suggestedMap,
            authUser,
          );
          functionResponseParts.push({
            functionResponse: {
              ...(call.id ? { id: call.id } : {}),
              name: fnName,
              response: { result },
            },
          });
        }

        contents.push({
          role: 'user',
          parts: functionResponseParts,
        });
      }

      const fallbackReply =
        'Tôi đã tra cứu thông tin sản phẩm cho bạn. Bạn có thể xem các gợi ý bên dưới hoặc cho tôi biết thêm về phong cách/tầm giá mong muốn nhé!';
      await this.saveChatLog({
        userId: authUser.userId ?? null,
        userMessage: dto.message,
        botReply: fallbackReply,
        modelUsed,
        toolsCalled,
        promptTokens,
        completionTokens,
        totalTokens,
      });
      return {
        reply: fallbackReply,
        suggestedProducts: Array.from(suggestedMap.values()).slice(0, 4),
      };
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      console.error(
        '[ChatbotService] Lỗi gọi Gemini API:',
        error?.status ?? 'UNKNOWN_STATUS',
        errorMessage,
      );
      this.logger.error(
        `Lỗi gọi Gemini API (status=${error?.status ?? 'unknown'}): ${errorMessage}`,
        error?.stack,
      );
      return {
        reply:
          'Hiện tại trợ lý AI đang bận hoặc kết nối tới Gemini API gặp gián đoạn. Vui lòng thử lại sau ít phút.',
        suggestedProducts: [] as SuggestedProductItem[],
      };
    }
  }

  async getLogs() {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayCalls, monthCalls, totalAgg, logs] =
      await this.prisma.$transaction([
        this.prisma.chatLog.count({
          where: { createdAt: { gte: startOfToday } },
        }),
        this.prisma.chatLog.count({
          where: { createdAt: { gte: startOfMonth } },
        }),
        this.prisma.chatLog.aggregate({
          _sum: { totalTokens: true, promptTokens: true, completionTokens: true },
          _count: { id: true },
        }),
        this.prisma.chatLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
      ]);

    return {
      todayCalls,
      monthCalls,
      totalCalls: totalAgg._count.id,
      totalTokens: totalAgg._sum.totalTokens ?? 0,
      promptTokens: totalAgg._sum.promptTokens ?? 0,
      completionTokens: totalAgg._sum.completionTokens ?? 0,
      logs,
    };
  }

  private async saveChatLog(data: {
    userId: number | null;
    userMessage: string;
    botReply: string;
    modelUsed: string;
    toolsCalled: string[];
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  }) {
    try {
      await this.prisma.chatLog.create({ data });
    } catch (err) {
      this.logger.warn('Không thể lưu ChatLog', err);
    }
  }

  private async generateWithFallback(
    ai: InstanceType<Awaited<ReturnType<typeof loadGenAI>>['GoogleGenAI']>,
    modelCandidates: string[],
    contents: Content[],
    functionDeclarations: FunctionDeclaration[],
  ) {
    let lastError: any;
    for (const model of modelCandidates) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            tools: [{ functionDeclarations }],
            temperature: 0.4,
          },
        });
        return { response, model };
      } catch (err: any) {
        lastError = err;
        const status = err?.status;
        const msg = err?.message || String(err);
        console.error(
          `[ChatbotService] Model "${model}" thất bại (status=${status}): ${msg}`,
        );
        this.logger.warn(
          `Model "${model}" thất bại (status=${status}): ${msg}`,
        );
        if (status !== 404 && status !== 503 && status !== 429) {
          throw err;
        }
      }
    }
    throw lastError;
  }

  private async executeTool(
    name: string,
    args: Record<string, unknown>,
    suggestedMap: Map<number, SuggestedProductItem>,
    authUser: { userId?: number; role?: string },
  ) {
    switch (name) {
      case 'search_products':
        return this.toolSearchProducts(args, suggestedMap);
      case 'get_product_detail':
        return this.toolGetProductDetail(args, suggestedMap);
      case 'get_categories':
        return this.toolGetCategories();
      case 'lookup_order_tracking':
        return this.toolLookupOrderTracking(args, authUser);
      default:
        return { error: `Không hỗ trợ hàm ${name}` };
    }
  }

  private async toolSearchProducts(
    args: Record<string, unknown>,
    suggestedMap: Map<number, SuggestedProductItem>,
  ) {
    const keyword =
      typeof args.keyword === 'string' ? args.keyword.trim() : undefined;
    const categorySlug =
      typeof args.categorySlug === 'string'
        ? args.categorySlug.trim()
        : undefined;
    const rawStyle =
      typeof args.dressStyle === 'string'
        ? args.dressStyle.toUpperCase()
        : undefined;
    const dressStyle =
      rawStyle && Object.values(DressStyle).includes(rawStyle as DressStyle)
        ? (rawStyle as DressStyle)
        : undefined;
    const minPrice =
      typeof args.minPrice === 'number' ? args.minPrice : undefined;
    const maxPrice =
      typeof args.maxPrice === 'number' ? args.maxPrice : undefined;
    const limit =
      typeof args.limit === 'number' ? Math.min(Math.max(args.limit, 1), 8) : 5;

    const where: Prisma.ProductWhereInput = { isActive: true };
    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    if (categorySlug) {
      where.category = { slug: categorySlug };
    }
    if (dressStyle) {
      where.dressStyle = dressStyle;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }

    const products = await this.prisma.product.findMany({
      where,
      take: limit,
      orderBy: { rating: 'desc' },
      include: {
        category: { select: { name: true, slug: true } },
        variants: true,
      },
    });

    const formatted = products.map((p) => {
      const finalPrice = this.calcFinalPrice(
        p.price,
        p.discountPercentage,
        p.discountAmount,
      );
      suggestedMap.set(p.id, {
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        finalPrice,
        discountPercentage: p.discountPercentage,
        srcUrl: p.srcUrl,
        rating: p.rating,
      });

      return {
        id: p.id,
        title: p.title,
        category: p.category.name,
        dressStyle: p.dressStyle,
        originalPriceVnd: p.price,
        finalPriceVnd: finalPrice,
        discountPercentage: p.discountPercentage,
        rating: p.rating,
        availableColors: Array.from(
          new Set(p.variants.filter((v) => v.stock > 0).map((v) => v.colorName)),
        ),
        availableSizes: Array.from(
          new Set(p.variants.filter((v) => v.stock > 0).map((v) => v.size)),
        ),
        url: `/shop/product/${p.id}/${p.slug}`,
      };
    });

    return {
      totalFound: formatted.length,
      products: formatted,
    };
  }

  private async toolGetProductDetail(
    args: Record<string, unknown>,
    suggestedMap: Map<number, SuggestedProductItem>,
  ) {
    const productId =
      typeof args.productId === 'number' ? args.productId : undefined;
    const keyword =
      typeof args.keyword === 'string' ? args.keyword.trim() : undefined;

    const product = await this.prisma.product.findFirst({
      where: {
        isActive: true,
        ...(productId
          ? { id: productId }
          : keyword
            ? { title: { contains: keyword, mode: 'insensitive' } }
            : {}),
      },
      include: {
        category: { select: { name: true, slug: true } },
        variants: true,
        _count: { select: { reviews: true } },
      },
    });

    if (!product) {
      return { found: false, message: 'Không tìm thấy sản phẩm phù hợp' };
    }

    const finalPrice = this.calcFinalPrice(
      product.price,
      product.discountPercentage,
      product.discountAmount,
    );

    suggestedMap.set(product.id, {
      id: product.id,
      title: product.title,
      slug: product.slug,
      price: product.price,
      finalPrice,
      discountPercentage: product.discountPercentage,
      srcUrl: product.srcUrl,
      rating: product.rating,
    });

    return {
      found: true,
      id: product.id,
      title: product.title,
      description: product.description,
      category: product.category.name,
      dressStyle: product.dressStyle,
      originalPriceVnd: product.price,
      finalPriceVnd: finalPrice,
      discountPercentage: product.discountPercentage,
      rating: product.rating,
      reviewCount: product._count.reviews,
      variants: product.variants.map((v) => ({
        colorName: v.colorName,
        size: v.size,
        stock: v.stock,
      })),
      url: `/shop/product/${product.id}/${product.slug}`,
    };
  }

  private async toolGetCategories() {
    const categories = await this.prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { id: 'asc' },
    });

    return {
      categories: categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        productCount: c._count.products,
      })),
      dressStyles: ['CASUAL', 'FORMAL', 'PARTY', 'GYM'],
    };
  }

  private async toolLookupOrderTracking(
    args: Record<string, unknown>,
    authUser: { userId?: number; role?: string },
  ) {
    if (!authUser.userId) {
      return {
        found: false,
        requiresLogin: true,
        message:
          'Vui lòng đăng nhập để tra cứu trạng thái và mã vận đơn nhằm bảo mật thông tin đơn hàng.',
      };
    }

    const orderCode =
      typeof args.orderCode === 'string'
        ? args.orderCode.trim().toUpperCase()
        : '';
    if (!orderCode) {
      return {
        found: false,
        message: 'Khách hàng chưa cung cấp mã đơn hàng (ORD...).',
      };
    }

    const order = await this.prisma.order.findUnique({
      where: { orderCode },
      select: {
        userId: true,
        orderCode: true,
        trackingCode: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        totalAmount: true,
        createdAt: true,
      },
    });

    if (!order) {
      return {
        found: false,
        message: `Không tìm thấy đơn hàng với mã "${orderCode}".`,
      };
    }

    const isStaffOrAdmin =
      authUser.role === Role.ADMIN || authUser.role === Role.STAFF;
    if (order.userId !== authUser.userId && !isStaffOrAdmin) {
      return {
        found: false,
        message: 'Bạn không có quyền tra cứu thông tin của đơn hàng này.',
      };
    }

    return {
      found: true,
      orderCode: order.orderCode,
      trackingCode: order.trackingCode || 'Đang cập nhật mã vận đơn',
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmountVnd: order.totalAmount,
      createdAt: order.createdAt,
    };
  }

  private calcFinalPrice(
    price: number,
    discountPercentage: number,
    discountAmount: number,
  ): number {
    if (discountPercentage > 0) {
      return Math.round((price * (100 - discountPercentage)) / 100);
    }
    if (discountAmount > 0) {
      return Math.max(0, price - discountAmount);
    }
    return price;
  }
}
