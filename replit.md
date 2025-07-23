# Replit Application Architecture

## Overview

This is a full-stack Optom Bazar (wholesale marketplace) application built with React frontend and Express.js backend. The application features phone number SMS authentication, product catalog with categories and brands, shopping cart, order management system with Telegram notifications, and comprehensive admin panel. The interface is designed in Uzbek language for local market needs. The application includes complete order workflow from product browsing to order completion without payment integration as per user requirements.

## User Preferences

Preferred communication style: Simple, everyday language.
Communication language: Uzbek (O'zbek tili).

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build Tool**: Vite with React plugin

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **File Storage**: AWS S3-compatible API for Cloudflare R2
- **File Uploads**: Multer middleware for handling multipart/form-data

### Database Architecture
- **Database**: PostgreSQL (configured for Neon serverless)
- **Schema Management**: Drizzle Kit for migrations
- **Connection**: Connection pooling with @neondatabase/serverless

## Recent Changes (January 2025)

✓ Task 7 Completed: Full admin panel implementation
- Password-protected admin login at `/admin` route
- Complete order management system with status updates
- Real-time order listing and detailed order views
- Admin authentication system with token-based sessions
- Professional admin UI with sidebar navigation

✓ Complete Order Management System
- Order creation with customer contact and delivery information
- Telegram bot integration for instant admin notifications
- Status tracking (pending_payment, processing, completed, cancelled)
- Comprehensive order details with line items and pricing

✓ Full E-commerce Workflow
- Product browsing with categories and brands
- Shopping cart functionality with quantity management
- Smart wholesale pricing with bulk discounts
- Complete checkout process without payment integration
- Order success confirmation pages

## Key Components

### Database Schema
- **Users Table**: Stores user credentials and phone authentication
- **Products Table**: Complete product catalog with categories and brands
- **Categories & Brands**: Product organization and filtering
- **Orders & OrderItems**: Full order management system
- **DeliveryMethods**: Available delivery options
- **Relationships**: Complete relational structure for e-commerce operations

### File Upload System
- **Storage Provider**: Cloudflare R2 (S3-compatible)
- **Upload Flow**: Multer → Memory storage → R2 upload → Database record
- **File Management**: Upload, download, and delete operations

### API Structure
- **Test Endpoints**: Database and R2 connectivity testing
- **RESTful Design**: Planned for CRUD operations on users and files
- **Error Handling**: Centralized error middleware

### UI Components
- **Component Library**: Complete shadcn/ui component set
- **Design System**: Consistent theming with CSS variables
- **Responsive Design**: Mobile-first approach with Tailwind breakpoints

## Data Flow

1. **File Upload Process**:
   - User selects file through React form
   - Frontend sends multipart request to backend
   - Multer processes file in memory
   - Backend uploads to Cloudflare R2
   - File metadata stored in PostgreSQL
   - Success response returned to frontend

2. **Database Operations**:
   - Drizzle ORM handles all database interactions
   - Type-safe queries generated from schema
   - Connection pooling manages database connections

3. **Frontend State**:
   - TanStack Query manages server state
   - React hooks handle local component state
   - Wouter manages routing state

## External Dependencies

### Cloud Services
- **Cloudflare R2**: Object storage for file uploads
- **Neon PostgreSQL**: Serverless PostgreSQL database
- **Replit**: Development and hosting environment

### Key Libraries
- **Database**: Drizzle ORM, Neon serverless client
- **File Storage**: AWS SDK v3 for S3-compatible operations
- **UI**: Radix UI primitives, Tailwind CSS, Lucide icons
- **Forms**: React Hook Form with Zod validation
- **State**: TanStack Query for server state

### Development Tools
- **Build**: Vite for frontend, esbuild for backend
- **TypeScript**: Full type safety across the stack
- **Path Aliases**: Configured for clean imports

## Deployment Strategy

### Production Build
- **Frontend**: Vite builds optimized React bundle
- **Backend**: esbuild bundles Express server with external packages
- **Static Assets**: Served from dist/public directory

### Environment Configuration
- **Database**: DATABASE_URL for PostgreSQL connection
- **R2 Storage**: Cloudflare credentials and endpoint configuration
- **Development**: Hot reload with Vite dev server
- **Production**: Single node process serving bundled application

### Development Workflow
- **Local Development**: Concurrent frontend/backend development
- **Database Migrations**: Drizzle Kit push for schema changes
- **Testing**: Built-in test scripts for database and R2 connectivity
- **Type Checking**: TypeScript compilation verification

The application follows a monorepo structure with shared types and schemas, enabling full-stack type safety while maintaining clear separation of concerns between frontend and backend code.