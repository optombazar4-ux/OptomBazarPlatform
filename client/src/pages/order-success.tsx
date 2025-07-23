import { useEffect } from "react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Package, Phone, MapPin, Calendar } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/Header";

export default function OrderSuccess() {
  const params = useParams();
  const orderId = params.orderId;

  const { data: orderData, isLoading } = useQuery({
    queryKey: ["/api/orders", orderId],
    enabled: !!orderId,
  });

  const formatPrice = (price: string | number) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('uz-UZ').format(numPrice) + ' so\'m';
  };

  const getOrderNumber = (id: number) => {
    return `ORD-${id.toString().padStart(6, '0')}`;
  };

  if (isLoading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50">
          <div className="container mx-auto py-8 max-w-2xl">
            <Card>
              <CardHeader>
                <Skeleton className="h-8 w-48" />
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </>
    );
  }

  if (!orderData?.success || !orderData.data) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50">
          <div className="container mx-auto py-8 max-w-2xl">
            <Card>
              <CardContent className="text-center py-12">
                <h1 className="text-xl font-semibold text-gray-700 mb-4">
                  Buyurtma topilmadi
                </h1>
                <Link href="/products">
                  <Button>
                    Xaridni davom ettirish
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </>
    );
  }

  const order = orderData.data;
  const contactInfo = JSON.parse(order.contactInfo);
  const deliveryAddress = JSON.parse(order.deliveryAddress);

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto py-8 max-w-2xl">
          {/* Success Message */}
          <Card className="mb-6">
            <CardContent className="text-center py-12">
              <div className="flex justify-center mb-6">
                <div className="rounded-full bg-green-100 p-4">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
              </div>
              
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Rahmat! Buyurtmangiz qabul qilindi
              </h1>
              
              <p className="text-gray-600 mb-6">
                Buyurtmangiz muvaffaqiyatli yaratildi va tez orada qayta ishlanadi.
              </p>

              <div className="bg-blue-50 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-center space-x-2">
                  <Package className="w-5 h-5 text-blue-600" />
                  <span className="text-lg font-semibold text-blue-900">
                    Buyurtma raqami: {getOrderNumber(order.id)}
                  </span>
                </div>
              </div>

              <div className="text-left space-y-4">
                {/* Contact Info */}
                <div className="flex items-start space-x-3">
                  <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="font-medium">{contactInfo.fullName}</p>
                    <p className="text-gray-600">{contactInfo.phoneNumber}</p>
                  </div>
                </div>

                {/* Delivery Address */}
                <div className="flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="font-medium">Yetkazib berish manzili:</p>
                    <p className="text-gray-600">
                      {deliveryAddress.region}, {deliveryAddress.district}
                    </p>
                    <p className="text-gray-600">{deliveryAddress.address}</p>
                    {deliveryAddress.additionalInfo && (
                      <p className="text-gray-500 text-sm">
                        {deliveryAddress.additionalInfo}
                      </p>
                    )}
                  </div>
                </div>

                {/* Order Date */}
                <div className="flex items-start space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="font-medium">Buyurtma sanasi:</p>
                    <p className="text-gray-600">
                      {new Date(order.createdAt).toLocaleDateString('uz-UZ', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Buyurtma tafsilotlari</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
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
                <div className="border-t pt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Jami:</span>
                    <span>{formatPrice(order.grandTotal)}</span>
                  </div>
                </div>
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                  <strong>To'lov usuli:</strong> {order.paymentMethod === 'naqd' ? 'Naqd pul (yetkazib berishda to\'lov)' : order.paymentMethod}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card>
            <CardHeader>
              <CardTitle>Keyingi qadamlar</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-gray-600">
                <li>• Bizning xodimlarimiz tez orada siz bilan bog'lanadi</li>
                <li>• Buyurtmangiz 1-2 ish kuni ichida qayta ishlanadi</li>
                <li>• Yetkazib berish vaqti haqida alohida xabar beramiz</li>
                <li>• Savollaringiz bo'lsa, bizga qo'ng'iroq qiling</li>
              </ul>
              
              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <Link href="/products">
                  <Button className="w-full sm:w-auto">
                    Xaridni davom ettirish
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="w-full sm:w-auto">
                    Bosh sahifaga qaytish
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}