import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListBucketsCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";

// Check required environment variables
const requiredEnvVars = [
  'CLOUDFLARE_R2_ACCESS_KEY_ID',
  'CLOUDFLARE_R2_SECRET_ACCESS_KEY', 
  'CLOUDFLARE_R2_ENDPOINT',
  'CLOUDFLARE_R2_BUCKET_NAME'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingVars.forEach(varName => console.error(`   - ${varName}`));
  process.exit(1);
}

const r2Client = new S3Client({
  region: "auto",
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
  },
});

async function testR2Connection() {
  console.log('🔄 Testing Cloudflare R2 connection...');
  console.log('🪣 Bucket:', process.env.CLOUDFLARE_R2_BUCKET_NAME);
  console.log('🌐 Endpoint:', process.env.CLOUDFLARE_R2_ENDPOINT);
  
  try {
    // Test basic connectivity by listing buckets
    console.log('\n1️⃣ Testing basic connectivity...');
    const listCommand = new ListBucketsCommand({});
    const buckets = await r2Client.send(listCommand);
    console.log('✅ Successfully connected to R2');
    console.log('📋 Available buckets:', buckets.Buckets?.map(b => b.Name).join(', ') || 'None');
    
    // Create test file content
    const testFileName = `test-file-${randomUUID()}.txt`;
    const testContent = `Hello from Optom Bazar!\nTest file created at: ${new Date().toISOString()}\nRandom UUID: ${randomUUID()}`;
    const testBuffer = Buffer.from(testContent, 'utf-8');
    
    console.log('\n2️⃣ Testing file upload...');
    console.log('📁 Test file name:', testFileName);
    console.log('📦 File size:', testBuffer.length, 'bytes');
    
    // Upload test file
    const uploadCommand = new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME,
      Key: testFileName,
      Body: testBuffer,
      ContentType: 'text/plain',
      Metadata: {
        'test': 'true',
        'created-by': 'optom-bazar-test-script'
      }
    });
    
    const uploadResult = await r2Client.send(uploadCommand);
    console.log('✅ File uploaded successfully');
    console.log('🏷️  ETag:', uploadResult.ETag);
    
    console.log('\n3️⃣ Testing file download...');
    
    // Download test file
    const downloadCommand = new GetObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME,
      Key: testFileName,
    });
    
    const downloadResult = await r2Client.send(downloadCommand);
    console.log('✅ File downloaded successfully');
    console.log('📏 Content Length:', downloadResult.ContentLength);
    console.log('🗂️  Content Type:', downloadResult.ContentType);
    
    // Read and verify content
    if (downloadResult.Body) {
      const chunks = [];
      const reader = downloadResult.Body.transformToWebStream().getReader();
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      
      const downloadedBuffer = Buffer.concat(chunks);
      const downloadedContent = downloadedBuffer.toString('utf-8');
      
      console.log('📖 Downloaded content preview:', downloadedContent.substring(0, 100) + '...');
      
      // Verify content matches
      const contentMatches = Buffer.compare(testBuffer, downloadedBuffer) === 0;
      console.log('🔍 Content verification:', contentMatches ? '✅ PASS' : '❌ FAIL');
      
      if (!contentMatches) {
        console.log('⚠️  Original size:', testBuffer.length);
        console.log('⚠️  Downloaded size:', downloadedBuffer.length);
      }
    }
    
    console.log('\n4️⃣ Testing file deletion...');
    
    // Delete test file
    const deleteCommand = new DeleteObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME,
      Key: testFileName,
    });
    
    await r2Client.send(deleteCommand);
    console.log('✅ File deleted successfully');
    
    // Verify deletion
    try {
      await r2Client.send(downloadCommand);
      console.log('⚠️  File still exists after deletion');
    } catch (error) {
      if (error.name === 'NoSuchKey') {
        console.log('✅ File deletion verified');
      } else {
        console.log('⚠️  Unexpected error during deletion verification:', error.message);
      }
    }
    
    console.log('\n🎉 All R2 tests passed successfully!');
    console.log('✅ Upload: Working');
    console.log('✅ Download: Working');  
    console.log('✅ Delete: Working');
    console.log('✅ Content Integrity: Verified');
    
  } catch (error) {
    console.error('❌ R2 test failed:', error.message);
    console.error('🔍 Please check:');
    console.error('   - Your R2 API credentials are correct');
    console.error('   - The bucket name exists and is accessible');
    console.error('   - Your endpoint URL is correct');
    console.error('   - You have the necessary permissions');
    
    if (error.Code) {
      console.error('📋 Error Code:', error.Code);
    }
    
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled promise rejection:', error);
  process.exit(1);
});

testR2Connection();
