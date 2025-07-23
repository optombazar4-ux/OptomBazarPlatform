import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { phoneSchema, verifyCodeSchema, type User } from "@shared/schema";
import multer from "multer";
import { uploadToR2, downloadFromR2, deleteFromR2 } from "./services/r2";
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { smsService, generateVerificationCode } from "./services/sms";
import { telegramService } from "./services/telegram";
import { randomUUID } from "crypto";
import session from "express-session";

const upload = multer({ storage: multer.memoryStorage() });

// S3 client for Cloudflare R2
const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'optom-bazar-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: false, // Set to true in production with HTTPS
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    }
  }));

  // Authentication routes
  app.post("/api/auth/request-code", async (req, res) => {
    try {
      const { phoneNumber } = phoneSchema.parse(req.body);
      
      // Generate and save verification code
      const code = generateVerificationCode();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
      
      await storage.createVerificationCode({
        phoneNumber,
        code,
        expiresAt
      });
      
      // Send SMS
      const smsResult = await smsService.sendVerificationCode(phoneNumber, code);
      
      if (smsResult) {
        res.json({
          success: true,
          message: "Tasdiqlash kodi yuborildi"
        });
      } else {
        res.status(500).json({
          success: false,
          message: "SMS yuborishda xatolik yuz berdi"
        });
      }
    } catch (error) {
      res.status(400).json({
        success: false,
        message: "Telefon raqami noto'g'ri formatda",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/auth/verify-code", async (req, res) => {
    try {
      const { phoneNumber, code } = verifyCodeSchema.parse(req.body);
      
      // Verify code
      const verificationCode = await storage.getValidVerificationCode(phoneNumber, code);
      
      if (!verificationCode) {
        return res.status(400).json({
          success: false,
          message: "Tasdiqlash kodi noto'g'ri yoki muddati tugagan"
        });
      }
      
      // Delete used verification code
      await storage.deleteVerificationCode(verificationCode.id);
      
      // Check if user exists, if not create new user
      let user = await storage.getUserByPhone(phoneNumber);
      if (!user) {
        user = await storage.createUser({
          phoneNumber,
          fullName: null
        });
      }
      
      // Create session
      (req.session as any).userId = user.id;
      (req.session as any).phoneNumber = user.phoneNumber;
      
      res.json({
        success: true,
        message: "Muvaffaqiyatli tizimga kirdingiz",
        user: {
          id: user.id,
          phoneNumber: user.phoneNumber,
          fullName: user.fullName
        }
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: "Ma'lumotlar noto'g'ri",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        res.status(500).json({
          success: false,
          message: "Tizimdan chiqishda xatolik"
        });
      } else {
        res.json({
          success: true,
          message: "Muvaffaqiyatli tizimdan chiqdingiz"
        });
      }
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    const userId = (req.session as any)?.userId;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Tizimga kirmagan"
      });
    }
    
    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Foydalanuvchi topilmadi"
        });
      }
      
      res.json({
        success: true,
        user: {
          id: user.id,
          phoneNumber: user.phoneNumber,
          fullName: user.fullName
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Server xatoligi"
      });
    }
  });

  // Test database connection
  app.get("/api/test/db", async (req, res) => {
    try {
      const testUser = await storage.createUser({
        phoneNumber: `+998${Date.now().toString().slice(-9)}`,
        fullName: "Test User"
      });
      
      const retrievedUser = await storage.getUser(testUser.id);
      
      res.json({
        success: true,
        message: "Database connection successful",
        data: {
          created: testUser,
          retrieved: retrievedUser
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Database connection failed",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Test R2 connection
  app.post("/api/test/r2", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No file provided for testing"
        });
      }

      const key = `test/${randomUUID()}_${req.file.originalname}`;
      
      // Upload test file
      const uploadResult = await uploadToR2(key, req.file.buffer, req.file.mimetype);
      
      // Download test file
      const downloadResult = await downloadFromR2(key);
      
      // Clean up test file
      await deleteFromR2(key);
      
      res.json({
        success: true,
        message: "R2 connection successful",
        data: {
          upload: uploadResult,
          downloadSize: downloadResult?.length || 0,
          fileMatches: Buffer.compare(req.file.buffer, downloadResult || Buffer.alloc(0)) === 0
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "R2 connection failed",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Calculate cart prices
  app.post('/api/calculate-cart', async (req, res) => {
    try {
      const cartItems = req.body;
      
      if (!Array.isArray(cartItems)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Savat ma\'lumotlari noto\'g\'ri formatda' 
        });
      }

      const calculations = [];
      let subtotal = 0;
      let totalSavings = 0;

      for (const item of cartItems) {
        const { productId, quantity } = item;
        
        if (!productId || !quantity || quantity <= 0) {
          continue;
        }

        // Get product details from database
        const product = await storage.getProductById(productId);
        if (!product) {
          continue;
        }

        const priceDona = parseFloat(product.priceDona);
        const priceKorobka = parseFloat(product.priceKorobka);
        const quantityInKorobka = product.quantityInKorobka;

        // Calculate optimal pricing
        const boxCount = Math.floor(quantity / quantityInKorobka);
        const remainingItems = quantity % quantityInKorobka;
        
        // Calculate final price
        const boxPrice = boxCount * priceKorobka;
        const remainingPrice = remainingItems * priceDona;
        const finalPrice = boxPrice + remainingPrice;
        
        // Calculate if buying all individually vs mixed
        const allIndividualPrice = quantity * priceDona;
        const savings = allIndividualPrice - finalPrice;
        
        // Determine if this is wholesale pricing
        const isWholesale = boxCount > 0;
        
        let message = '';
        if (isWholesale) {
          if (boxCount === 1) {
            message = `Siz 1 ta korobka uchun chegirmaga ega bo'ldingiz!`;
          } else {
            message = `Siz ${boxCount} ta korobka uchun chegirmaga ega bo'ldingiz!`;
          }
        }

        const calculation = {
          productId,
          quantity,
          finalPrice: Math.round(finalPrice),
          savings: Math.round(savings),
          isWholesale,
          boxCount,
          remainingItems,
          unitPrice: priceDona,
          message
        };

        calculations.push(calculation);
        subtotal += allIndividualPrice;
        totalSavings += savings;
      }

      const total = subtotal - totalSavings;

      res.json({
        success: true,
        data: {
          items: calculations,
          subtotal: Math.round(subtotal),
          totalSavings: Math.round(totalSavings),
          total: Math.round(total)
        }
      });

    } catch (error) {
      console.error('Calculate cart error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Savat hisobida xatolik yuz berdi' 
      });
    }
  });

  // Product endpoints
  app.get("/api/products", async (req, res) => {
    try {
      const categoryId = req.query.category ? parseInt(req.query.category as string) : null;
      
      let products;
      if (categoryId) {
        products = await storage.getProductsByCategory(categoryId);
      } else {
        products = await storage.getAllProducts();
      }
      
      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Mahsulotlarni yuklashda xatolik",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProductById(id);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Mahsulot topilmadi"
        });
      }
      
      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Mahsulotni yuklashda xatolik",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getAllCategories();
      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Kategoriyalarni yuklashda xatolik",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/brands", async (req, res) => {
    try {
      const brands = await storage.getAllBrands();
      res.json({
        success: true,
        data: brands
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Brendlarni yuklashda xatolik",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // User management endpoints
  app.post("/api/users", async (req, res) => {
    try {
      const userData = req.body;
      const user = await storage.createUser(userData);
      res.json({ success: true, data: user });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: "Failed to create user",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUser(id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }
      
      res.json({ success: true, data: user });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to get user",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // File upload endpoint
  app.post("/api/files/upload", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No file provided"
        });
      }

      const key = `uploads/${randomUUID()}_${req.file.originalname}`;
      
      // Upload to R2
      await uploadToR2(key, req.file.buffer, req.file.mimetype);
      
      // Save file metadata to database
      const fileRecord = await storage.createFile({
        filename: req.file.originalname,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        r2Key: key,
        uploadedBy: null // TODO: Add user authentication
      });
      
      res.json({
        success: true,
        message: "File uploaded successfully",
        data: fileRecord
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "File upload failed",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get delivery methods by region
  app.get('/api/delivery-methods/:region?', async (req, res) => {
    try {
      const region = req.params.region;
      
      // Get all delivery methods
      const allDeliveryMethods = await storage.getDeliveryMethods();
      
      if (!region) {
        return res.json({
          success: true,
          data: allDeliveryMethods
        });
      }
      
      // Filter by region logic
      let availableMethods = [];
      
      if (region === 'Toshkent') {
        // Toshkent: city delivery + pickup
        availableMethods = allDeliveryMethods.filter((method: any) => 
          method.region === 'Toshkent' || method.region === 'Olib ketish'
        );
      } else {
        // Other regions: regional delivery + pickup
        availableMethods = allDeliveryMethods.filter((method: any) => 
          method.region === 'Viloyat' || method.region === 'Olib ketish'
        );
      }
      
      res.json({
        success: true,
        data: availableMethods
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Yetkazib berish usullarini olishda xatolik yuz berdi',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Create order endpoint
  app.post('/api/orders', async (req, res) => {
    try {
      const {
        cartItems,
        cartCalculation,
        deliveryMethod,
        contactInfo,
        deliveryAddress
      } = req.body;

      if (!cartItems || !cartCalculation || !deliveryMethod || !contactInfo || !deliveryAddress) {
        return res.status(400).json({
          success: false,
          message: 'Buyurtma ma\'lumotlari to\'liq emas'
        });
      }

      // Create order
      const orderData = {
        userId: null, // Guest order for now
        totalAmount: cartCalculation.total.toString(),
        deliveryCost: deliveryMethod.price.toString(),
        grandTotal: (parseFloat(cartCalculation.total.toString()) + parseFloat(deliveryMethod.price)).toString(),
        status: 'completed', // Since no payment system, mark as completed
        deliveryAddress: JSON.stringify(deliveryAddress),
        contactInfo: JSON.stringify(contactInfo),
        paymentMethod: 'naqd', // Cash payment
      };

      const order = await storage.createOrder(orderData);

      // Create order items and collect product details for notification
      const orderItemsForNotification = [];
      for (const item of cartItems) {
        const calculation = cartCalculation.items.find((calc: any) => calc.productId === item.productId);
        if (calculation) {
          await storage.createOrderItem({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            pricePerItem: calculation.unitPrice.toString(),
            totalPriceForLine: calculation.finalPrice.toString(),
          });

          // Get product details for notification
          const product = await storage.getProductById(item.productId);
          if (product) {
            orderItemsForNotification.push({
              productName: product.nameUz,
              quantity: item.quantity,
              price: new Intl.NumberFormat('uz-UZ').format(parseFloat(calculation.finalPrice.toString())) + ' so\'m'
            });
          }
        }
      }

      // Send Telegram notification
      try {
        await telegramService.sendOrderNotification({
          orderNumber: `ORD-${order.id.toString().padStart(6, '0')}`,
          customerName: contactInfo.fullName,
          customerPhone: contactInfo.phoneNumber,
          totalAmount: new Intl.NumberFormat('uz-UZ').format(parseFloat(order.grandTotal)) + ' so\'m',
          deliveryAddress: `${deliveryAddress.region}, ${deliveryAddress.district}, ${deliveryAddress.address}`,
          paymentMethod: 'Naqd pul (kuryerga to\'lash)',
          orderItems: orderItemsForNotification
        });
      } catch (error) {
        console.error('Telegram notification error:', error);
        // Don't fail the order if notification fails
      }

      res.json({
        success: true,
        message: 'Buyurtma muvaffaqiyatli yaratildi',
        data: {
          orderId: order.id,
          orderNumber: `ORD-${order.id.toString().padStart(6, '0')}`,
          grandTotal: order.grandTotal
        }
      });

    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({
        success: false,
        message: 'Buyurtma yaratishda xatolik yuz berdi',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get order by ID
  app.get('/api/orders/:id', async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const order = await storage.getOrderById(orderId);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Buyurtma topilmadi'
        });
      }

      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Buyurtmani olishda xatolik yuz berdi',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Test Telegram notification
  app.post('/api/test/telegram', async (req, res) => {
    try {
      const success = await telegramService.sendTestMessage();
      res.json({
        success,
        message: success ? 'Test xabar yuborildi' : 'Telegram bot konfiguratsiya qilinmagan'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Test xabar yuborishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Admin authentication middleware
  const adminAuth = (req: any, res: any, next: any) => {
    const adminPassword = process.env.ADMIN_PASSWORD;
    const providedPassword = req.headers.authorization?.replace('Bearer ', '');
    
    if (!adminPassword || providedPassword !== adminPassword) {
      return res.status(401).json({
        success: false,
        message: 'Admin autentifikatsiyasi talab qilinadi'
      });
    }
    next();
  };

  // Admin login
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { password } = req.body;
      const adminPassword = process.env.ADMIN_PASSWORD;
      
      if (!adminPassword || password !== adminPassword) {
        return res.status(401).json({
          success: false,
          message: 'Noto\'g\'ri parol'
        });
      }
      
      res.json({
        success: true,
        message: 'Muvaffaqiyatli kirdingiz',
        token: adminPassword // Using password as token for simplicity
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Login xatoligi',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Admin routes
  app.get('/api/admin/orders', adminAuth, async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json({
        success: true,
        data: orders
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Buyurtmalarni olishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get('/api/admin/orders/:id', adminAuth, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const order = await storage.getOrderById(orderId);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Buyurtma topilmadi'
        });
      }

      const orderItems = await storage.getOrderItems(orderId);
      
      res.json({
        success: true,
        data: {
          ...order,
          items: orderItems
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Buyurtma tafsilotlarini olishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.patch('/api/admin/orders/:id/status', adminAuth, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!['pending_payment', 'processing', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Noto\'g\'ri status qiymati'
        });
      }
      
      await storage.updateOrderStatus(orderId, status);
      
      res.json({
        success: true,
        message: 'Buyurtma statusi yangilandi'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Status yangilashda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Admin product management
  app.get('/api/admin/products', adminAuth, async (req, res) => {
    try {
      const products = await storage.getAllProducts();
      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Mahsulotlarni olishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post('/api/admin/products', adminAuth, async (req, res) => {
    try {
      const { nameUz, nameRu, descriptionUz, descriptionRu, price, wholesalePrice, categoryId, brandId } = req.body;
      
      // Validate required fields
      if (!nameUz || !nameRu || !price || !wholesalePrice) {
        return res.status(400).json({
          success: false,
          message: 'Barcha majburiy maydonlarni to\'ldiring'
        });
      }
      
      const productData = {
        nameUz,
        nameRu,
        descriptionUz: descriptionUz || '',
        descriptionRu: descriptionRu || '',
        price: price.toString(),
        wholesalePrice: wholesalePrice.toString(),
        categoryId: categoryId === 'none' ? null : parseInt(categoryId),
        brandId: brandId === 'none' ? null : parseInt(brandId)
      };

      const product = await storage.createProduct(productData);
      
      res.json({
        success: true,
        data: product,
        message: 'Mahsulot muvaffaqiyatli qo\'shildi'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Mahsulot qo\'shishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.put('/api/admin/products/:id', adminAuth, async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const { nameUz, nameRu, descriptionUz, descriptionRu, price, wholesalePrice, categoryId, brandId } = req.body;
      
      const productData = {
        nameUz,
        nameRu,
        descriptionUz,
        descriptionRu,
        price: price.toString(),
        wholesalePrice: wholesalePrice.toString(),
        categoryId: categoryId === 'none' ? null : parseInt(categoryId),
        brandId: brandId === 'none' ? null : parseInt(brandId)
      };

      await storage.updateProduct(productId, productData);
      
      res.json({
        success: true,
        message: 'Mahsulot muvaffaqiyatli yangilandi'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Mahsulot yangilashda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.delete('/api/admin/products/:id', adminAuth, async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      await storage.deleteProduct(productId);
      
      res.json({
        success: true,
        message: 'Mahsulot muvaffaqiyatli o\'chirildi'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Mahsulot o\'chirishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Admin dashboard stats
  app.get('/api/admin/stats', adminAuth, async (req, res) => {
    try {
      const stats = await storage.getOrderStats();
      const products = await storage.getAllProducts();
      const categories = await storage.getAllCategories();
      const brands = await storage.getAllBrands();

      res.json({
        success: true,
        data: {
          ...stats,
          totalProducts: products.length,
          totalCategories: categories.length,
          totalBrands: brands.length
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Statistikalarni olishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // File upload for product images
  app.post('/api/admin/products/:id/images', adminAuth, upload.single('image'), async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Rasm fayli yuklanmadi'
        });
      }

      // Upload to Cloudflare R2
      const key = `products/${productId}/${Date.now()}-${req.file.originalname}`;
      
      const command = new PutObjectCommand({
        Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      });

      await s3.send(command);
      
      const imageUrl = `${process.env.CLOUDFLARE_R2_ENDPOINT}/${process.env.CLOUDFLARE_R2_BUCKET_NAME}/${key}`;
      
      // Save to database
      const imageData = {
        productId,
        imageUrl,
        altText: req.body.altText || `${req.file.originalname} rasmi`
      };

      const image = await storage.createProductImage(imageData);
      
      res.json({
        success: true,
        data: image,
        message: 'Rasm muvaffaqiyatli yuklandi'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Rasm yuklashda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Delete product image
  app.delete('/api/admin/products/images/:imageId', adminAuth, async (req, res) => {
    try {
      const imageId = parseInt(req.params.imageId);
      await storage.deleteProductImage(imageId);
      
      res.json({
        success: true,
        message: 'Rasm muvaffaqiyatli o\'chirildi'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Rasm o\'chirishda xatolik',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
