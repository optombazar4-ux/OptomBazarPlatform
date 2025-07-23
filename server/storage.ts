import { 
  users, 
  files, 
  verificationCodes,
  categories,
  brands,
  products,
  productImages,
  deliveryMethods,
  orders,
  orderItems,
  type User, 
  type InsertUser, 
  type File, 
  type InsertFile,
  type VerificationCode,
  type InsertVerificationCode,
  type Category,
  type Brand,
  type Product,
  type ProductImage,
  type DeliveryMethod,
  type Order,
  type InsertOrder,
  type OrderItem,
  type InsertOrderItem
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gt, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByPhone(phoneNumber: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  createFile(insertFile: InsertFile): Promise<File>;
  createVerificationCode(insertCode: InsertVerificationCode): Promise<VerificationCode>;
  getValidVerificationCode(phoneNumber: string, code: string): Promise<VerificationCode | undefined>;
  deleteVerificationCode(id: number): Promise<void>;
  
  // Product methods
  getAllProducts(): Promise<(Product & { category: Category | null; brand: Brand | null; images: ProductImage[] })[]>;
  getProductsByCategory(categoryId: number): Promise<(Product & { category: Category | null; brand: Brand | null; images: ProductImage[] })[]>;
  getProductById(id: number): Promise<(Product & { category: Category | null; brand: Brand | null; images: ProductImage[] }) | undefined>;
  getAllCategories(): Promise<Category[]>;
  getAllBrands(): Promise<Brand[]>;
  createProduct(productData: any): Promise<Product>;
  updateProduct(id: number, productData: any): Promise<void>;
  deleteProduct(id: number): Promise<void>;
  createProductImage(imageData: any): Promise<ProductImage>;
  deleteProductImage(imageId: number): Promise<void>;
  getOrderStats(): Promise<{ totalOrders: number; totalRevenue: string; pendingOrders: number; completedOrders: number; }>;
  
  // Delivery methods
  getDeliveryMethods(): Promise<DeliveryMethod[]>;
  
  // Order methods
  createOrder(insertOrder: InsertOrder): Promise<Order>;
  createOrderItem(insertOrderItem: InsertOrderItem): Promise<OrderItem>;
  updateOrderStatus(orderId: number, status: string): Promise<void>;
  getOrderById(orderId: number): Promise<Order | undefined>;
  getAllOrders(): Promise<Order[]>;
  getOrderItems(orderId: number): Promise<(OrderItem & { product: Product })[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByPhone(phoneNumber: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phoneNumber, phoneNumber));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createFile(insertFile: InsertFile): Promise<File> {
    const [file] = await db
      .insert(files)
      .values(insertFile)
      .returning();
    return file;
  }

  async createVerificationCode(insertCode: InsertVerificationCode): Promise<VerificationCode> {
    const [code] = await db
      .insert(verificationCodes)
      .values(insertCode)
      .returning();
    return code;
  }

  async getValidVerificationCode(phoneNumber: string, code: string): Promise<VerificationCode | undefined> {
    const [verificationCode] = await db
      .select()
      .from(verificationCodes)
      .where(
        and(
          eq(verificationCodes.phoneNumber, phoneNumber),
          eq(verificationCodes.code, code),
          gt(verificationCodes.expiresAt, new Date())
        )
      );
    return verificationCode || undefined;
  }

  async deleteVerificationCode(id: number): Promise<void> {
    await db.delete(verificationCodes).where(eq(verificationCodes.id, id));
  }

  async getAllProducts(): Promise<(Product & { category: Category | null; brand: Brand | null; images: ProductImage[] })[]> {
    const result = await db
      .select({
        product: products,
        category: categories,
        brand: brands,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(brands, eq(products.brandId, brands.id));

    // Get images for all products
    const productIds = result.map(r => r.product.id);
    let images: ProductImage[] = [];
    if (productIds.length > 0) {
      images = await db
        .select()
        .from(productImages);
    }

    return result.map(r => ({
      ...r.product,
      category: r.category,
      brand: r.brand,
      images: images.filter(img => img.productId === r.product.id),
    }));
  }

  async getProductsByCategory(categoryId: number): Promise<(Product & { category: Category | null; brand: Brand | null; images: ProductImage[] })[]> {
    const result = await db
      .select({
        product: products,
        category: categories,
        brand: brands,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(eq(products.categoryId, categoryId));

    const productIds = result.map(r => r.product.id);
    if (productIds.length === 0) return [];

    const images = await db
      .select()
      .from(productImages);

    return result.map(r => ({
      ...r.product,
      category: r.category,
      brand: r.brand,
      images: images.filter(img => img.productId === r.product.id),
    }));
  }

  async getProductById(id: number): Promise<(Product & { category: Category | null; brand: Brand | null; images: ProductImage[] }) | undefined> {
    const result = await db
      .select({
        product: products,
        category: categories,
        brand: brands,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(eq(products.id, id));

    if (result.length === 0) return undefined;

    const images = await db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id));

    const productData = result[0];
    return {
      ...productData.product,
      category: productData.category,
      brand: productData.brand,
      images,
    };
  }

  async getAllCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getAllBrands(): Promise<Brand[]> {
    return await db.select().from(brands);
  }

  async getDeliveryMethods(): Promise<DeliveryMethod[]> {
    return await db.select().from(deliveryMethods);
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db
      .insert(orders)
      .values(insertOrder)
      .returning();
    return order;
  }

  async createOrderItem(insertOrderItem: InsertOrderItem): Promise<OrderItem> {
    const [orderItem] = await db
      .insert(orderItems)
      .values(insertOrderItem)
      .returning();
    return orderItem;
  }

  async updateOrderStatus(orderId: number, status: string): Promise<void> {
    await db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, orderId));
  }

  async getOrderById(orderId: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    return order || undefined;
  }

  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrderItems(orderId: number): Promise<(OrderItem & { product: Product })[]> {
    return await db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        quantity: orderItems.quantity,
        pricePerItem: orderItems.pricePerItem,
        totalPriceForLine: orderItems.totalPriceForLine,
        product: products
      })
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, orderId));
  }

  async createProduct(productData: any): Promise<Product> {
    const [product] = await db
      .insert(products)
      .values(productData)
      .returning();
    return product;
  }

  async updateProduct(id: number, productData: any): Promise<void> {
    await db
      .update(products)
      .set(productData)
      .where(eq(products.id, id));
  }

  async deleteProduct(id: number): Promise<void> {
    await db
      .delete(products)
      .where(eq(products.id, id));
  }

  async createProductImage(imageData: any): Promise<ProductImage> {
    const [image] = await db
      .insert(productImages)
      .values(imageData)
      .returning();
    return image;
  }

  async deleteProductImage(imageId: number): Promise<void> {
    await db
      .delete(productImages)
      .where(eq(productImages.id, imageId));
  }

  async getOrderStats(): Promise<{ totalOrders: number; totalRevenue: string; pendingOrders: number; completedOrders: number; }> {
    const allOrders = await db.select().from(orders);
    
    const totalOrders = allOrders.length;
    const totalRevenue = allOrders.reduce((sum, order) => sum + parseFloat(order.grandTotal), 0).toString();
    const pendingOrders = allOrders.filter(order => order.status === 'pending_payment').length;
    const completedOrders = allOrders.filter(order => order.status === 'completed').length;

    return {
      totalOrders,
      totalRevenue,
      pendingOrders,
      completedOrders
    };
  }
}

export const storage = new DatabaseStorage();