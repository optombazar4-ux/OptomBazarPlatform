import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/Header";
import { useCart } from "@/hooks/useCart";
import { 
  ShoppingCart, 
  ArrowLeft, 
  Plus, 
  Minus, 
  Trash2,
  Package,
  Tag,
  AlertCircle,
  CheckCircle
} from "lucide-react";

export default function Cart() {
  const { 
    items, 
    calculation, 
    isLoading, 
    updateQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto py-8 max-w-4xl">
          {/* Header */}
          <div className="flex items-center space-x-4 mb-8">
            <Link href="/products">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Mahsulotlarga qaytish
              </Button>
            </Link>
            <h1 className="text-3xl font-bold flex items-center">
              <ShoppingCart className="w-8 h-8 mr-3" />
              Savat
            </h1>
          </div>

          {/* Empty Cart */}
          <Card className="text-center py-16">
            <CardContent>
              <ShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-600 mb-2">
                Savat bo'sh
              </h2>
              <p className="text-gray-500 mb-6">
                Hali hech qanday mahsulot qo'shilmagan
              </p>
              <Link href="/products">
                <Button>
                  <Package className="w-4 h-4 mr-2" />
                  Mahsulotlarni ko'rish
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Link href="/products">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Mahsulotlarga qaytish
              </Button>
            </Link>
            <h1 className="text-3xl font-bold flex items-center">
              <ShoppingCart className="w-8 h-8 mr-3" />
              Savat ({items.length} xil mahsulot)
            </h1>
          </div>
          
          <Button 
            variant="outline" 
            onClick={clearCart}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Savatni tozalash
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const itemCalc = calculation?.items.find(calc => calc.productId === item.productId);
              
              return (
                <Card key={item.productId}>
                  <CardContent className="p-6">
                    <div className="flex space-x-4">
                      {/* Product Image */}
                      <div className="w-24 h-24 bg-gray-200 rounded-lg flex-shrink-0">
                        {item.productImage && (
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold text-lg">
                              {item.productName || `Mahsulot #${item.productId}`}
                            </h3>
                            <div className="flex items-center space-x-4 mt-2">
                              <span className="text-sm text-gray-600">
                                Dona narxi: {item.priceDona ? formatPrice(parseFloat(item.priceDona)) : 'N/A'}
                              </span>
                              {item.quantityInKorobka && (
                                <span className="text-sm text-gray-600">
                                  Korobka ({item.quantityInKorobka} dona): {item.priceKorobka ? formatPrice(parseFloat(item.priceKorobka)) : 'N/A'}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFromCart(item.productId)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>

                        <Separator className="my-4" />

                        {/* Quantity Controls */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <span className="font-semibold text-lg min-w-[3rem] text-center">
                              {item.quantity}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>

                          {/* Price Display */}
                          <div className="text-right">
                            {isLoading ? (
                              <Skeleton className="h-6 w-24" />
                            ) : itemCalc ? (
                              <div>
                                <div className="text-lg font-bold">
                                  {formatPrice(itemCalc.finalPrice)}
                                </div>
                                {itemCalc.savings > 0 && (
                                  <div className="text-sm text-green-600">
                                    {formatPrice(itemCalc.savings)} tejash
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="text-lg font-bold text-gray-400">
                                Hisoblanmoqda...
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Wholesale Message */}
                        {itemCalc?.isWholesale && (
                          <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="w-4 h-4 text-green-600" />
                              <span className="text-sm text-green-700 font-medium">
                                {itemCalc.message}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Tag className="w-5 h-5 mr-2" />
                  Buyurtma xulosasi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-6 w-full" />
                  </div>
                ) : calculation ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Oraliq summa:</span>
                        <span>{formatPrice(calculation.subtotal)}</span>
                      </div>
                      {calculation.totalSavings > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Jami tejash:</span>
                          <span>-{formatPrice(calculation.totalSavings)}</span>
                        </div>
                      )}
                    </div>
                    
                    <Separator />
                    
                    <div className="flex justify-between text-lg font-bold">
                      <span>Jami:</span>
                      <span>{formatPrice(calculation.total)}</span>
                    </div>

                    {calculation.totalSavings > 0 && (
                      <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-700">
                            Siz jami {formatPrice(calculation.totalSavings)} tejadingiz!
                          </span>
                        </div>
                      </div>
                    )}

                    <Link href="/checkout">
                      <Button className="w-full" size="lg">
                        Buyurtmani rasmiylashtirish
                      </Button>
                    </Link>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">
                      Narxlar hisoblanmoqda...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}