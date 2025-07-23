import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, RefreshCw } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { useAdmin } from "@/hooks/useAdmin";
import { queryClient } from "@/lib/queryClient";

export default function AdminOrders() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, getAuthHeaders } = useAdmin();

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation('/admin');
    }
  }, [authLoading, isAuthenticated, setLocation]);

  const { data: ordersData, isLoading, refetch } = useQuery({
    queryKey: ['/api/admin/orders'],
    queryFn: async () => {
      const response = await fetch('/api/admin/orders', {
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error('Buyurtmalarni olishda xatolik');
      }
      
      return response.json();
    },
    enabled: isAuthenticated,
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

  if (authLoading) {
    return <div>Yuklanmoqda...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Buyurtmalar</h1>
            <p className="text-gray-600">Barcha buyurtmalarni boshqaring</p>
          </div>
          <Button onClick={() => refetch()} variant="outline" className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Yangilash
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Buyurtmalar ro'yxati</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-[250px]" />
                      <Skeleton className="h-4 w-[200px]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : ordersData?.data?.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500">Hozircha buyurtmalar yo'q</p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Buyurtma raqami</TableHead>
                      <TableHead>Mijoz ma'lumotlari</TableHead>
                      <TableHead>Jami summa</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sana</TableHead>
                      <TableHead className="text-right">Amallar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordersData?.data?.map((order: any) => {
                      const contactInfo = JSON.parse(order.contactInfo);
                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium">
                            {getOrderNumber(order.id)}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{contactInfo.fullName}</p>
                              <p className="text-sm text-gray-500">{contactInfo.phoneNumber}</p>
                            </div>
                          </TableCell>
                          <TableCell>{formatPrice(order.grandTotal)}</TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell>
                            {new Date(order.createdAt).toLocaleDateString('uz-UZ', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            <Link href={`/admin/orders/${order.id}`}>
                              <Button variant="outline" size="sm">
                                <Eye className="w-4 h-4 mr-1" />
                                Ko'rish
                              </Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}