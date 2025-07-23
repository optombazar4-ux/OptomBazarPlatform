import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "../shared/schema.js";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema });

async function testDatabaseConnection() {
  console.log('🔄 Testing database connection...');
  
  try {
    // Test basic connection
    const result = await pool.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('✅ Database connected successfully!');
    console.log('📅 Current time:', result.rows[0].current_time);
    console.log('🐘 PostgreSQL version:', result.rows[0].pg_version.split(' ')[0]);
    
    // Test table creation (this will only work if migrations have been run)
    try {
      const userCount = await db.$count(schema.users);
      console.log('📊 Current user count:', userCount);
      
      // Test creating a test user
      const testUser = {
        username: `test_user_${Date.now()}`,
        email: `test_${Date.now()}@example.com`,
        password: 'test_password_hash'
      };
      
      const [newUser] = await db.insert(schema.users).values(testUser).returning();
      console.log('👤 Test user created:', { id: newUser.id, username: newUser.username });
      
      // Clean up test user
      await db.delete(schema.users).where(schema.users.id.eq(newUser.id));
      console.log('🧹 Test user cleaned up');
      
    } catch (error) {
      console.log('⚠️  Table operations failed (might need to run migrations):', error.message);
      console.log('💡 Run: npm run db:push');
    }
    
    console.log('\n✅ Database test completed successfully!');
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('🔍 Check your DATABASE_URL and network connection');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled promise rejection:', error);
  process.exit(1);
});

testDatabaseConnection();
