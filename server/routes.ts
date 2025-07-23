import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertUserSchema, type User } from "@shared/schema";
import multer from "multer";
import { uploadToR2, downloadFromR2, deleteFromR2 } from "./services/r2";
import { randomUUID } from "crypto";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Test database connection
  app.get("/api/test/db", async (req, res) => {
    try {
      const testUser = await storage.createUser({
        username: `test_${Date.now()}`,
        email: `test_${Date.now()}@example.com`,
        password: "test_password"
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

  // User management endpoints
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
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

  const httpServer = createServer(app);
  return httpServer;
}
