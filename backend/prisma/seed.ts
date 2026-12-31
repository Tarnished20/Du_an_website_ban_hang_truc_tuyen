import { DiscountType, DressStyle, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const prisma = new PrismaClient();

const DEFAULT_COLORS = [
  { colorName: 'Nâu', colorCode: 'bg-[#4F4631]' },
  { colorName: 'Xanh rêu', colorCode: 'bg-[#314F4A]' },
  { colorName: 'Xanh navy', colorCode: 'bg-[#31344F]' },
];

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL'];

async function main() {
  console.log('Bắt đầu seed dữ liệu mẫu SHOP.CO (VNĐ)...');

  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const staffPasswordHash = await bcrypt.hash('Staff@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@shopco.vn' },
    update: { isVerified: true, isActive: true, phone: '+84901234567' },
    create: {
      name: 'Quản trị viên SHOP.CO',
      email: 'admin@shopco.vn',
      passwordHash: adminPasswordHash,
      phone: '+84901234567',
      address: 'Hà Nội, Việt Nam',
      role: Role.ADMIN,
      isVerified: true,
      isActive: true,
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: 'staff@shopco.vn' },
    update: {
      isVerified: true,
      isActive: true,
      role: Role.STAFF,
      phone: '+84905556667',
    },
    create: {
      name: 'Nhân viên bán hàng',
      email: 'staff@shopco.vn',
      passwordHash: staffPasswordHash,
      phone: '+84905556667',
      address: 'Hà Nội, Việt Nam',
      role: Role.STAFF,
      isVerified: true,
      isActive: true,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'user@shopco.vn' },
    update: { isVerified: true, isActive: true, phone: '+84987654321' },
    create: {
      name: 'Nguyễn Đức Dương',
      email: 'user@shopco.vn',
      passwordHash: userPasswordHash,
      phone: '+84987654321',
      address: 'Thanh Xuân, Hà Nội',
      role: Role.USER,
      isVerified: true,
      isActive: true,
    },
  });

  // Chuẩn hóa size cũ (nếu có) sang S, M, L, XL
  const sizeMapping: Record<string, string> = {
    Nhỏ: 'S',
    Vừa: 'M',
    Lớn: 'L',
    'Rất lớn': 'XL',
  };
  for (const [oldSize, newSize] of Object.entries(sizeMapping)) {
    await prisma.productVariant.updateMany({
      where: { size: oldSize },
      data: { size: newSize },
    });
  }

  const categoryDefs = [
    { name: 'Áo thun', slug: 'ao-thun', description: 'Áo thun cotton thoáng mát, năng động' },
    { name: 'Quần short', slug: 'quan-short', description: 'Quần short mặc nhà và dạo phố' },
    { name: 'Áo sơ mi', slug: 'ao-so-mi', description: 'Áo sơ mi thanh lịch, trẻ trung' },
    { name: 'Áo hoodie', slug: 'ao-hoodie', description: 'Áo hoodie nỉ ấm áp, cá tính' },
    { name: 'Quần jeans', slug: 'quan-jeans', description: 'Quần jeans denim bền đẹp nhiều dáng' },
  ];

  const categories: Record<string, number> = {};
  for (const cat of categoryDefs) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
    categories[cat.slug] = saved.id;
  }

  const productsSeed = [
    {
      title: 'Áo thun phối viền tay',
      description: 'Áo thun cotton 100% mềm mịn với đường viền phối tay trẻ trung, phù hợp mặc hàng ngày.',
      price: 290000,
      discountPercentage: 0,
      rating: 4.5,
      dressStyle: DressStyle.CASUAL,
      isNewArrival: true,
      isBestSeller: false,
      srcUrl: '/images/pic1.png',
      gallery: ['/images/pic1.png', '/images/pic10.png', '/images/pic11.png'],
      categorySlug: 'ao-thun',
    },
    {
      title: 'Quần jeans dáng ôm',
      description: 'Quần jeans co giãn nhẹ, tôn dáng hiện đại, dễ phối cùng áo thun và sơ mi.',
      price: 650000,
      discountPercentage: 20,
      rating: 3.5,
      dressStyle: DressStyle.CASUAL,
      isNewArrival: true,
      isBestSeller: false,
      srcUrl: '/images/pic2.png',
      gallery: ['/images/pic2.png'],
      categorySlug: 'quan-jeans',
    },
    {
      title: 'Áo sơ mi kẻ caro',
      description: 'Áo sơ mi kẻ caro phom rộng vừa vặn, chất vải cotton dệt thoáng khí.',
      price: 450000,
      discountPercentage: 0,
      rating: 4.5,
      dressStyle: DressStyle.CASUAL,
      isNewArrival: true,
      isBestSeller: false,
      srcUrl: '/images/pic3.png',
      gallery: ['/images/pic3.png'],
      categorySlug: 'ao-so-mi',
    },
    {
      title: 'Áo thun sọc tay áo',
      description: 'Thiết kế sọc thể thao nổi bật ở phần tay, mang lại vẻ khỏe khoắn năng động.',
      price: 390000,
      discountPercentage: 30,
      rating: 4.5,
      dressStyle: DressStyle.GYM,
      isNewArrival: true,
      isBestSeller: false,
      srcUrl: '/images/pic4.png',
      gallery: ['/images/pic4.png', '/images/pic10.png', '/images/pic11.png'],
      categorySlug: 'ao-thun',
    },
    {
      title: 'Áo sơ mi kẻ sọc dọc',
      description: 'Áo sơ mi kẻ sọc dọc thanh lịch giúp tạo hiệu ứng vóc dáng cân đối, phù hợp đi làm và đi chơi.',
      price: 580000,
      discountPercentage: 20,
      rating: 5.0,
      dressStyle: DressStyle.FORMAL,
      isNewArrival: false,
      isBestSeller: true,
      srcUrl: '/images/pic5.png',
      gallery: ['/images/pic5.png', '/images/pic10.png', '/images/pic11.png'],
      categorySlug: 'ao-so-mi',
    },
    {
      title: 'Áo thun họa tiết Courage',
      description: 'Áo thun in họa tiết Courage sắc nét, chất vải dày dặn giữ phom tốt.',
      price: 350000,
      discountPercentage: 0,
      rating: 4.0,
      dressStyle: DressStyle.CASUAL,
      isNewArrival: false,
      isBestSeller: true,
      srcUrl: '/images/pic6.png',
      gallery: ['/images/pic6.png', '/images/pic10.png', '/images/pic11.png'],
      categorySlug: 'ao-thun',
    },
    {
      title: 'Quần short Bermuda dáng rộng',
      description: 'Quần short denim lửng dáng rộng thoải mái, thích hợp dạo phố mùa hè.',
      price: 250000,
      discountPercentage: 0,
      rating: 3.0,
      dressStyle: DressStyle.CASUAL,
      isNewArrival: false,
      isBestSeller: true,
      srcUrl: '/images/pic7.png',
      gallery: ['/images/pic7.png'],
      categorySlug: 'quan-short',
    },
    {
      title: 'Quần jeans ôm wash bạc',
      description: 'Quần jeans xử lý wash bạc thời thượng, đường may chắc chắn.',
      price: 550000,
      discountPercentage: 0,
      rating: 4.5,
      dressStyle: DressStyle.PARTY,
      isNewArrival: false,
      isBestSeller: true,
      srcUrl: '/images/pic8.png',
      gallery: ['/images/pic8.png'],
      categorySlug: 'quan-jeans',
    },
    {
      title: 'Áo polo phối viền tương phản',
      description: 'Áo polo cổ bẻ thanh lịch với đường viền cổ và tay áo tương phản nổi bật.',
      price: 590000,
      discountPercentage: 20,
      rating: 4.0,
      dressStyle: DressStyle.FORMAL,
      isNewArrival: false,
      isBestSeller: false,
      srcUrl: '/images/pic12.png',
      gallery: ['/images/pic12.png', '/images/pic10.png', '/images/pic11.png'],
      categorySlug: 'ao-thun',
    },
    {
      title: 'Áo thun họa tiết chuyển màu',
      description: 'Họa tiết gradient hiện đại, chất liệu cotton thoáng mát cả ngày dài.',
      price: 360000,
      discountPercentage: 0,
      rating: 3.5,
      dressStyle: DressStyle.PARTY,
      isNewArrival: false,
      isBestSeller: false,
      srcUrl: '/images/pic13.png',
      gallery: ['/images/pic13.png', '/images/pic10.png', '/images/pic11.png'],
      categorySlug: 'ao-thun',
    },
    {
      title: 'Áo polo viền cổ nổi bật',
      description: 'Phom dáng gọn gàng, chất vải pique thấm hút mồ hôi tốt.',
      price: 450000,
      discountPercentage: 0,
      rating: 4.5,
      dressStyle: DressStyle.FORMAL,
      isNewArrival: false,
      isBestSeller: false,
      srcUrl: '/images/pic14.png',
      gallery: ['/images/pic14.png'],
      categorySlug: 'ao-thun',
    },
    {
      title: 'Áo thun sọc đen trắng',
      description: 'Thiết kế kẻ ngang cổ điển đen trắng dễ phối với mọi loại quần.',
      price: 380000,
      discountPercentage: 30,
      rating: 5.0,
      dressStyle: DressStyle.CASUAL,
      isNewArrival: false,
      isBestSeller: false,
      srcUrl: '/images/pic15.png',
      gallery: ['/images/pic15.png'],
      categorySlug: 'ao-thun',
    },
  ];

  for (const item of productsSeed) {
    const slug = slugify(item.title);
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) {
      if (!existing.material) {
        await prisma.product.update({
          where: { id: existing.id },
          data: {
            material: item.categorySlug === 'quan-jeans' ? '98% Cotton, 2% Spandex' : '100% Cotton',
            careInstructions: 'Giặt máy nước lạnh/ấm nhẹ, không dùng thuốc tẩy',
            fitType: item.title.toLowerCase().includes('ôm')
              ? 'Dáng ôm (Slim Fit)'
              : item.title.toLowerCase().includes('rộng')
                ? 'Dáng rộng (Relaxed Fit)'
                : 'Dáng suông cổ điển (Classic Fit)',
            pattern: item.title.toLowerCase().includes('sọc')
              ? 'Kẻ sọc'
              : item.title.toLowerCase().includes('caro')
                ? 'Kẻ caro'
                : item.title.toLowerCase().includes('họa tiết')
                  ? 'In họa tiết'
                  : 'Trơn',
          },
        });
      }
      continue;
    }

    const product = await prisma.product.create({
      data: {
        title: item.title,
        slug,
        description: item.description,
        price: item.price,
        discountPercentage: item.discountPercentage,
        rating: 5.0,
        dressStyle: item.dressStyle,
        isNewArrival: item.isNewArrival,
        isBestSeller: item.isBestSeller,
        srcUrl: item.srcUrl,
        gallery: item.gallery,
        material: item.categorySlug === 'quan-jeans' ? '98% Cotton, 2% Spandex' : '100% Cotton',
        careInstructions: 'Giặt máy nước lạnh/ấm nhẹ, không dùng thuốc tẩy',
        fitType: item.title.toLowerCase().includes('ôm')
          ? 'Dáng ôm (Slim Fit)'
          : item.title.toLowerCase().includes('rộng')
            ? 'Dáng rộng (Relaxed Fit)'
            : 'Dáng suông cổ điển (Classic Fit)',
        pattern: item.title.toLowerCase().includes('sọc')
          ? 'Kẻ sọc'
          : item.title.toLowerCase().includes('caro')
            ? 'Kẻ caro'
            : item.title.toLowerCase().includes('họa tiết')
              ? 'In họa tiết'
              : 'Trơn',
        categoryId: categories[item.categorySlug],
        variants: {
          create: DEFAULT_COLORS.flatMap((c) =>
            DEFAULT_SIZES.map((size) => ({
              colorName: c.colorName,
              colorCode: c.colorCode,
              size,
              stock: 25,
            })),
          ),
        },
      },
    });

    await prisma.review.create({
      data: {
        userId: customer.id,
        productId: product.id,
        rating: 5,
        content:
          'Chất vải mềm mịn, mặc rất thoáng và đúng phom dáng như mô tả của shop.',
      },
    });
  }

  // Đồng bộ lại điểm rating thực tế từ bảng Review cho tất cả sản phẩm
  const allProducts = await prisma.product.findMany({ select: { id: true } });
  for (const p of allProducts) {
    const agg = await prisma.review.aggregate({
      where: { productId: p.id },
      _avg: { rating: true },
    });
    await prisma.product.update({
      where: { id: p.id },
      data: { rating: Number((agg._avg.rating ?? 0).toFixed(1)) },
    });
  }

  // Seed Voucher chào mừng 20% đơn đầu tiên + Voucher giảm trực tiếp 50.000 ₫
  await prisma.voucher.upsert({
    where: { code: 'WELCOME20' },
    update: {
      description: 'Giảm 20% cho đơn hàng đầu tiên',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20,
      isFirstOrderOnly: true,
      isActive: true,
    },
    create: {
      code: 'WELCOME20',
      description: 'Giảm 20% cho đơn hàng đầu tiên',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20,
      minOrderAmount: 0,
      isFirstOrderOnly: true,
      isActive: true,
    },
  });

  await prisma.voucher.upsert({
    where: { code: 'SHOPCO50K' },
    update: {
      description: 'Giảm trực tiếp 50.000 ₫ cho đơn từ 300.000 ₫',
      discountType: DiscountType.FIXED,
      discountValue: 50000,
      minOrderAmount: 300000,
      isFirstOrderOnly: false,
      isActive: true,
    },
    create: {
      code: 'SHOPCO50K',
      description: 'Giảm trực tiếp 50.000 ₫ cho đơn từ 300.000 ₫',
      discountType: DiscountType.FIXED,
      discountValue: 50000,
      minOrderAmount: 300000,
      isFirstOrderOnly: false,
      isActive: true,
    },
  });

  // Backfill mã vận đơn cho các đơn hàng cũ chưa có trackingCode
  const ordersWithoutTracking = await prisma.order.findMany({
    where: { trackingCode: null },
    select: { id: true },
  });
  const year = new Date().getFullYear();
  for (const ord of ordersWithoutTracking) {
    await prisma.order.update({
      where: { id: ord.id },
      data: {
        trackingCode: `GHN-${year}${String(100000 + ord.id).slice(-6)}`,
      },
    });
  }

  console.log(`Seed hoàn tất! Admin: ${admin.email} / Admin@123 | Staff: ${staff.email} / Staff@123 | User: ${customer.email} / User@123`);
}

main()
  .catch((e) => {
    console.error('Lỗi seed dữ liệu:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
