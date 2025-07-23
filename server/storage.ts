import { 
  users, 
  files, 
  verificationCodes,
  type User, 
  type InsertUser, 
  type File, 
  type InsertFile,
  type VerificationCode,
  type InsertVerificationCode
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gt } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByPhone(phoneNumber: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  createFile(insertFile: InsertFile): Promise<File>;
  createVerificationCode(insertCode: InsertVerificationCode): Promise<VerificationCode>;
  getValidVerificationCode(phoneNumber: string, code: string): Promise<VerificationCode | undefined>;
  deleteVerificationCode(id: number): Promise<void>;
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
}

export const storage = new DatabaseStorage();