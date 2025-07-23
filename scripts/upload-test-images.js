import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Cloudflare R2 client
const s3Client = new S3Client({
  region: "auto",
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || "",
  },
});

// SVG rasm yaratish funksiyasi
function createProductSVG(productName, brandName, color = "#2563eb") {
  return `<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
    <rect width="400" height="300" fill="${color}"/>
    <rect width="360" height="260" x="20" y="20" fill="white" rx="15"/>
    <text x="200" y="150" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="${color}">${productName}</text>
    <text x="200" y="180" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" fill="#666">${brandName}</text>
    <circle cx="80" cy="80" r="25" fill="${color}" opacity="0.1"/>
    <circle cx="320" cy="220" r="35" fill="${color}" opacity="0.1"/>
  </svg>`;
}

async function uploadTestImages() {
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || "optombazar-files";
  
  const products = [
    { id: 1, name: "Coca-Cola Classic", brand: "Coca-Cola", color: "#dc2626" },
    { id: 2, name: "Nestle Chocolate", brand: "Nestle", color: "#7c2d12" },
    { id: 3, name: "Ariel Detergent", brand: "Ariel", color: "#2563eb" },
    { id: 4, name: "Coca-Cola Zero", brand: "Coca-Cola", color: "#1f2937" },
    { id: 5, name: "Nestle KitKat", brand: "Nestle", color: "#dc2626" },
    { id: 6, name: "Dove Soap", brand: "Dove", color: "#0ea5e9" },
    { id: 7, name: "Fanta Orange", brand: "Fanta", color: "#ea580c" },
    { id: 8, name: "Nestle Crunch", brand: "Nestle", color: "#92400e" }
  ];

  console.log("📸 Test rasmlarini Cloudflare R2 ga yuklayapman...");

  for (const product of products) {
    try {
      // Har bir mahsulot uchun 3 ta rasm yaratish
      for (let i = 1; i <= 3; i++) {
        const svg = createProductSVG(product.name, product.brand, product.color);
        const key = `products/${product.id}/image-${i}.svg`;
        
        const command = new PutObjectCommand({
          Bucket: bucketName,
          Key: key,
          Body: svg,
          ContentType: "image/svg+xml",
        });

        await s3Client.send(command);
        
        const imageUrl = `https://${bucketName}.${process.env.CLOUDFLARE_R2_ENDPOINT?.replace('https://', '')}/products/${product.id}/image-${i}.svg`;
        
        console.log(`✅ Yuklandi: ${product.name} - Rasm ${i}`);
        console.log(`   URL: ${imageUrl}`);
      }
    } catch (error) {
      console.error(`❌ Xatolik: ${product.name}`, error.message);
    }
  }
  
  console.log("🎉 Barcha test rasmlari muvaffaqiyatli yuklandi!");
}

// Agar script to'g'ridan-to'g'ri ishga tushirilsa
if (import.meta.url === `file://${process.argv[1]}`) {
  uploadTestImages().catch(console.error);
}

export { uploadTestImages };