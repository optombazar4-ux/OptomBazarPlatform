import { useState, useRef } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { 
  CheckCircle, 
  Circle, 
  Database, 
  Cloud, 
  Key, 
  Github, 
  Code, 
  Upload,
  AlertCircle,
  ExternalLink,
  Play,
  Clock,
  LogIn,
  LogOut,
  User,
  Package
} from "lucide-react";

interface TestResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export default function Home() {
  const { toast } = useToast();
  const { user, isAuthenticated, logout, isLoggingOut } = useAuth();
  const [testResults, setTestResults] = useState<{
    database: TestResult | null;
    r2: TestResult | null;
  }>({
    database: null,
    r2: null,
  });
  const [testing, setTesting] = useState<{
    database: boolean;
    r2: boolean;
  }>({
    database: false,
    r2: false,
  });
  const [completedTasks, setCompletedTasks] = useState<boolean[]>([false, false, false, false]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const testDatabase = async () => {
    setTesting(prev => ({ ...prev, database: true }));
    try {
      const response = await fetch('/api/test/db');
      const result = await response.json();
      setTestResults(prev => ({ ...prev, database: result }));
      
      if (result.success) {
        toast({
          title: "Database Test Successful",
          description: "Neon PostgreSQL connection is working properly.",
        });
      } else {
        toast({
          title: "Database Test Failed",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      const failResult = {
        success: false,
        message: "Connection failed",
        error: error instanceof Error ? error.message : "Unknown error"
      };
      setTestResults(prev => ({ ...prev, database: failResult }));
      toast({
        title: "Database Test Error",
        description: "Failed to connect to test endpoint.",
        variant: "destructive",
      });
    } finally {
      setTesting(prev => ({ ...prev, database: false }));
    }
  };

  const testR2 = async () => {
    if (!fileInputRef.current?.files?.[0]) {
      toast({
        title: "File Required",
        description: "Please select a file to test R2 upload functionality.",
        variant: "destructive",
      });
      return;
    }

    setTesting(prev => ({ ...prev, r2: true }));
    try {
      const formData = new FormData();
      formData.append('file', fileInputRef.current.files[0]);

      const response = await fetch('/api/test/r2', {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();
      setTestResults(prev => ({ ...prev, r2: result }));
      
      if (result.success) {
        toast({
          title: "R2 Test Successful",
          description: "Cloudflare R2 storage is working properly.",
        });
      } else {
        toast({
          title: "R2 Test Failed",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      const failResult = {
        success: false,
        message: "Connection failed",
        error: error instanceof Error ? error.message : "Unknown error"
      };
      setTestResults(prev => ({ ...prev, r2: failResult }));
      toast({
        title: "R2 Test Error",
        description: "Failed to connect to test endpoint.",
        variant: "destructive",
      });
    } finally {
      setTesting(prev => ({ ...prev, r2: false }));
    }
  };

  const toggleTask = (index: number) => {
    setCompletedTasks(prev => {
      const newTasks = [...prev];
      newTasks[index] = !newTasks[index];
      return newTasks;
    });
  };

  const progress = (completedTasks.filter(Boolean).length / completedTasks.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm"></div>
                </div>
                <h1 className="text-xl font-bold text-gray-900">Optom Bazar</h1>
              </div>
              <div className="hidden md:block">
                <span className="text-sm text-gray-500">Loyiha Qurish Jarayoni</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {/* Authentication Section */}
              {isAuthenticated ? (
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Salom,</p>
                    <p className="font-medium">{user?.fullName || user?.phoneNumber}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={logout} 
                    disabled={isLoggingOut}
                    size="sm"
                  >
                    {isLoggingOut ? (
                      <Clock className="w-4 h-4 mr-2" />
                    ) : (
                      <LogOut className="w-4 h-4 mr-2" />
                    )}
                    Chiqish
                  </Button>
                </div>
              ) : (
                <Link href="/login">
                  <Button size="sm">
                    <LogIn className="w-4 h-4 mr-2" />
                    Tizimga kirish
                  </Button>
                </Link>
              )}
              
              <Link href="/products">
                <Button variant="outline" size="sm" className="mr-3">
                  <Package className="w-4 h-4 mr-2" />
                  Mahsulotlar
                </Button>
              </Link>
              
              <Badge variant="secondary" className="flex items-center space-x-1">
                <Circle className="w-3 h-3" />
                <span>3-Topshiriq</span>
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-gray-900">Loyiha Rivojlanishi</h2>
            <span className="text-sm text-gray-500">Bosqich 0/4</span>
          </div>
          <Progress value={progress} className="h-2 mb-2" />
          <div className="flex justify-between text-xs text-gray-500">
            <span className="font-medium text-primary">Poydevor</span>
            <span>Autentifikatsiya</span>
            <span>Asosiy Funksiya</span>
            <span>Deploy</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="bg-gradient-to-br from-primary to-blue-600 rounded-2xl p-8 text-white mb-8">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">2-Topshiriq: Foydalanuvchi Autentifikatsiyasi</h1>
              <p className="text-blue-100 text-lg mb-4">Telefon raqami orqali SMS tasdiqlash tizimini yaratish</p>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-blue-200" />
                  <span className="text-sm text-blue-100">Taxminan 30-45 daqiqa</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-blue-200 rounded-full" />
                  <span className="text-sm text-blue-100">Bosqich 0</span>
                </div>
              </div>
            </div>
            <div className="hidden md:block">
              <div className="w-16 h-16 bg-blue-200 rounded-full flex items-center justify-center">
                <Code className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-base">Bosqichlar</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center space-x-3 p-2 rounded-lg bg-primary/10 text-primary">
                  <Code className="w-4 h-4" />
                  <span className="text-sm font-medium">Replit Loyihasi</span>
                </div>
                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 text-gray-600">
                  <Github className="w-4 h-4" />
                  <span className="text-sm">GitHub Setup</span>
                </div>
                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 text-gray-600">
                  <Database className="w-4 h-4" />
                  <span className="text-sm">Neon Database</span>
                </div>
                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 text-gray-600">
                  <Cloud className="w-4 h-4" />
                  <span className="text-sm">Cloudflare R2</span>
                </div>
                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 text-gray-600">
                  <Key className="w-4 h-4" />
                  <span className="text-sm">Secrets Management</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            {/* Database Test Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <Database className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle>Neon PostgreSQL Test</CardTitle>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">PostgreSQL</Badge>
                    <Badge variant="outline" className="bg-green-50 text-green-700">Serverless</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600">
                  Test database connection and verify that Neon PostgreSQL is properly configured.
                </p>
                
                <div className="flex items-center space-x-4">
                  <Button 
                    onClick={testDatabase} 
                    disabled={testing.database}
                    className="flex items-center space-x-2"
                  >
                    <Play className="w-4 h-4" />
                    <span>{testing.database ? 'Testing...' : 'Test Database'}</span>
                  </Button>
                  
                  {testResults.database && (
                    <div className={`flex items-center space-x-2 ${testResults.database.success ? 'text-green-600' : 'text-red-600'}`}>
                      {testResults.database.success ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        <AlertCircle className="w-5 h-5" />
                      )}
                      <span className="text-sm font-medium">
                        {testResults.database.message}
                      </span>
                    </div>
                  )}
                </div>

                {testResults.database?.data && (
                  <div className="bg-gray-50 rounded-lg p-4 text-sm">
                    <div className="font-mono text-gray-800">
                      <div>User Created: {testResults.database.data.created?.username}</div>
                      <div>User Retrieved: {testResults.database.data.retrieved?.username}</div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* R2 Test Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center">
                      <Cloud className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle>Cloudflare R2 Test</CardTitle>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="bg-orange-50 text-orange-700">Object Storage</Badge>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700">S3-Compatible</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600">
                  Test file upload and download functionality with Cloudflare R2 storage.
                </p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select test file:
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <Button 
                      onClick={testR2} 
                      disabled={testing.r2}
                      className="flex items-center space-x-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{testing.r2 ? 'Testing...' : 'Test R2 Storage'}</span>
                    </Button>
                    
                    {testResults.r2 && (
                      <div className={`flex items-center space-x-2 ${testResults.r2.success ? 'text-green-600' : 'text-red-600'}`}>
                        {testResults.r2.success ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : (
                          <AlertCircle className="w-5 h-5" />
                        )}
                        <span className="text-sm font-medium">
                          {testResults.r2.message}
                        </span>
                      </div>
                    )}
                  </div>

                  {testResults.r2?.data && (
                    <div className="bg-gray-50 rounded-lg p-4 text-sm">
                      <div className="font-mono text-gray-800 space-y-1">
                        <div>Upload ETag: {testResults.r2.data.upload?.etag || 'N/A'}</div>
                        <div>Download Size: {testResults.r2.data.downloadSize} bytes</div>
                        <div>File Integrity: {testResults.r2.data.fileMatches ? '✅ Verified' : '❌ Failed'}</div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Success Criteria */}
            <Card className="bg-green-50 border-green-200">
              <CardHeader className="bg-green-100 border-b border-green-200">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <CardTitle className="text-green-900">"Bajarildi" Deb Hisoblash Uchun Kriteriylar</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {[
                  'Neon ma\'lumotlar bazasiga muvaffaqiyatli ulanish',
                  'Cloudflare R2\'ga fayl yuklash va olish',
                  'Barcha kalitlar xavfsiz saqlangan',
                  'GitHub\'ga birinchi commit yuborilgan'
                ].map((criterion, index) => (
                  <div key={index} className="flex items-start space-x-4">
                    <button
                      onClick={() => toggleTask(index)}
                      className="flex-shrink-0 mt-1"
                    >
                      {completedTasks[index] ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-gray-400 hover:text-green-600" />
                      )}
                    </button>
                    <div className="flex-1">
                      <h4 className={`font-medium ${completedTasks[index] ? 'text-green-900 line-through' : 'text-green-900'}`}>
                        {criterion}
                      </h4>
                    </div>
                  </div>
                ))}

                <div className="mt-6 p-4 bg-white border border-green-200 rounded-lg">
                  <div className="text-center">
                    <Button 
                      className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6"
                      disabled={completedTasks.filter(Boolean).length < 4}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      1-Topshiriq Bajarildi
                    </Button>
                    <p className="text-green-700 text-sm mt-2">
                      Barcha kriteriyalar bajarilganidan so'ng keyingi bosqichga o'ting
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Next Steps Preview */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <ExternalLink className="w-6 h-6 text-blue-600 mt-1" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-2">Keyingi bosqich: 2-Topshiriq</h3>
                    <p className="text-blue-700 mb-4">Foydalanuvchi avtentifikatsiyasi (Login/Register) tizimini sozlash</p>
                    <div className="flex items-center space-x-4 text-sm text-blue-600">
                      <span className="flex items-center space-x-1">
                        <Key className="w-4 h-4" />
                        <span>NextAuth.js</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Database className="w-4 h-4" />
                        <span>User Schema</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Key className="w-4 h-4" />
                        <span>JWT Tokens</span>
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
