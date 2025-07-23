import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, MapPin, Phone, User, Package, Calendar } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function AdminOrderDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, getAuthHeaders } = useAdmin();
  const { toast } = useToast();
  const orderId = params.id;

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation('/admin');
    }
  }, [authLoading, isAuthenticated, setLocation]);

  const { data: orderData, isLoading } = useQuery({
    queryKey: ['/api/admin/orders', orderId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error('Buyurtma ma\'lumotlarini olishda xatolik');
      }
      
      return response.json();
    },
    enabled: isAuthenticated && !!orderId,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      const response = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (!response.ok) {
        throw new Error('Status yangilashda xatolik');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Muvaffaqiyat",
        description: "Buyurtma statusi yangilandi",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/orders', orderId] });
    },
    onError: (error: any) => {
      toast({
        title: "Xatolik",
        description: error.message || "Status yangilashda xatolik yuz berdi",
        variant: "destructive",
      });
    },
  });

  const formatPrice = (price: string | number) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('uz-UZ').format(numPrice) + ' so\'m';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'pending_payment': { label: 'To\'lov kutilmoqda', variant: 'secondary' as const },
      'processing': { label: 'Ishlanmoqda', variant: 'default' as const },
      'completed': { label: 'Yakunlandi', variant: 'outline' as const },
      'cancelled': { label: 'Bekor qilindi', variant: 'destructive' as const },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || {
      label: status,
      variant: 'secondary' as const
    };

    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getOrderNumber = (id: number) => {
    return `ORD-${id.toString().padStart(6, '0')}`;
  };

  if (authLoading || isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!orderData?.success || !orderData.data) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-700">Buyurtma topilmadi</h2>
          <Link href="/admin/orders">
            <Button className="mt-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Buyurtmalarga qaytish
            </Button>
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const order = orderData.data;
  const contactInfo = JSON.parse(order.contactInfo);
  const deliveryAddress = JSON.parse(order.deliveryAddress);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/admin/orders">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Orqaga
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Buyurtma {getOrderNumber(order.id)}
              </h1>
              <p className="text-gray-600">Buyurtma tafsilotlari va boshqaruv</p>
            </div>
          </div>
          {getStatusBadge(order.status)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Mijoz ma'lumotlari
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-3">
                <User className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">{contactInfo.fullName}</p>
                  <p className="text-sm text-gray-600">Mijoz ismi</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">{contactInfo.phoneNumber}</p>
                  <p className="text-sm text-gray-600">Telefon raqami</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">
                    {deliveryAddress.region}, {deliveryAddress.district}
                  </p>
                  <p className="text-gray-600">{deliveryAddress.address}</p>
                  {deliveryAddress.additionalInfo && (
                    <p className="text-sm text-gray-500">{deliveryAddress.additionalInfo}</p>
                  )}
                  <p className="text-sm text-gray-600">Yetkazib berish manzili</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="font-medium">
                    {new Date(order.createdAt).toLocaleDateString('uz-UZ', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                  <p className="text-sm text-gray-600">Buyurtma sanasi</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Management */}
          <Card>
            <CardHeader>
              <CardTitle>Buyurtma boshqaruvi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Status o'zgartirish</label>
                <Select
                  value={order.status}
                  onValueChange={(value) => updateStatusMutation.mutate(value)}
                  disabled={updateStatusMutation.isPending}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending_payment">To'lov kutilmoqda</SelectItem>
                    <SelectItem value="processing">Ishlanmoqda</SelectItem>
                    <SelectItem value="completed">Yakunlandi</SelectItem>
                    <SelectItem value="cancelled">Bekor qilindi</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-4 border-t">
                <h4 className="font-medium mb-2">To'lov ma'lumotlari</h4>
                <p className="text-sm text-gray-600">
                  <strong>To'lov usuli:</strong> {order.paymentMethod === 'naqd' ? 'Naqd pul (kuryerga to\'lash)' : order.paymentMethod}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Buyurtma mahsulotlari
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium">{item.product.nameUz}</h4>
                    <p className="text-sm text-gray-600">
                      {item.quantity} dona × {formatPrice(item.pricePerItem)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatPrice(item.totalPriceForLine)}</p>
                  </div>
                </div>
              ))}

              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Mahsulotlar summasi:</span>
                    <span>{formatPrice(order.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Yetkazib berish:</span>
                    <span>
                      {parseFloat(order.deliveryCost) === 0 
                        ? "Bepul" 
                        : formatPrice(order.deliveryCost)
                      }
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Jami:</span>
                    <span>{formatPrice(order.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}