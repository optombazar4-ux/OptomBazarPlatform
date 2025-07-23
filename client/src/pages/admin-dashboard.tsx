import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Package, 
  ShoppingCart, 
  DollarSign, 
  TrendingUp,
  Users,
  Archive,
  CheckCircle,
  Clock
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { useAdmin } from "@/hooks/useAdmin";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, getAuthHeaders } = useAdmin();

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation('/admin');
    }
  }, [authLoading, isAuthenticated, setLocation]);

  const { data: statsData, isLoading } = useQuery({
    queryKey: ['/api/admin/stats'],
    queryFn: async () => {
      const response = await fetch('/api/admin/stats', {
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error('Statistikalarni olishda xatolik');
      }
      
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const formatPrice = (price: string | number) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('uz-UZ').format(numPrice) + ' so\'m';
  };

  if (authLoading) {
    return <div>Yuklanmoqda...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  const stats = statsData?.data;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Boshqaruv Paneli</h1>
          <p className="text-gray-600">Optom Bazar statistikalari va ko'rsatkichlari</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Jami Buyurtmalar</CardTitle>
              <ShoppingCart className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalOrders || 0}</div>
              )}
              <p className="text-xs text-gray-600">Barcha buyurtmalar soni</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Jami Daromad</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold">
                  {stats?.totalRevenue ? formatPrice(stats.totalRevenue) : "0 so'm"}
                </div>
              )}
              <p className="text-xs text-gray-600">Barcha buyurtmalar summasi</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Kutilayotgan</CardTitle>
              <Clock className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.pendingOrders || 0}</div>
              )}
              <p className="text-xs text-gray-600">To'lov kutilayotgan buyurtmalar</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Yakunlangan</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.completedOrders || 0}</div>
              )}
              <p className="text-xs text-gray-600">Muvaffaqiyatli yakunlangan buyurtmalar</p>
            </CardContent>
          </Card>
        </div>

        {/* Secondary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mahsulotlar Soni</CardTitle>
              <Package className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalProducts || 0}</div>
              )}
              <p className="text-xs text-gray-600">Katalogdagi mahsulotlar</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Kategoriyalar</CardTitle>
              <Archive className="h-4 w-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalCategories || 0}</div>
              )}
              <p className="text-xs text-gray-600">Mahsulot kategoriyalari</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Brendlar</CardTitle>
              <TrendingUp className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalBrands || 0}</div>
              )}
              <p className="text-xs text-gray-600">Hamkor brendlar</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Tezkor Harakatlar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
                <ShoppingCart className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                <p className="text-sm font-medium">Yangi Buyurtma</p>
              </div>
              <div className="text-center p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
                <Package className="h-8 w-8 mx-auto mb-2 text-green-600" />
                <p className="text-sm font-medium">Mahsulot Qo'shish</p>
              </div>
              <div className="text-center p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
                <Users className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                <p className="text-sm font-medium">Mijozlar</p>
              </div>
              <div className="text-center p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
                <TrendingUp className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                <p className="text-sm font-medium">Hisobotlar</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}