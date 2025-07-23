import { useState } from "react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import Header from "@/components/Header";
import { useCart } from "@/hooks/useCart";
import { 
  ShoppingCart, 
  ArrowLeft, 
  Package, 
  Tag,
  Info,
  Star,
  Truck,
  Shield,
  Heart,
  Share2,
  Plus,
  Minus
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Product {
  id: number;
  nameUz: string;
  nameRu: string;
  descriptionUz: string | null;
  descriptionRu: string | null;
  priceDona: string;
  priceKorobka: string;
  quantityInKorobka: number;
  sku: string;
  categoryId: number | null;
  brandId: number | null;
  createdAt: string;
  category: {
    id: number;
    nameUz: string;
    nameRu: string;
  } | null;
  brand: {
    id: number;
    name: string;
  } | null;
  images: {
    id: number;
    productId: number;
    imageUrl: string;
    isMain: boolean;
  }[];
}

export default function ProductDetail() {
  const params = useParams();
  const productId = parseInt(params.id as string);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { toast } = useToast();
  const { addToCart } = useCart();

  const { data: productData, isLoading, error } = useQuery({
    queryKey: ['/api/products', productId],
    queryFn: async () => {
      const response = await fetch(`/api/products/${productId}`);
      if (!response.ok) {
        throw new Error('Mahsulot topilmadi');
      }
      return await response.json();
    },
    enabled: !isNaN(productId),
  });

  const product: Product | null = productData?.data || null;

  const formatPrice = (price: string) => {
    return new Intl.NumberFormat('uz-UZ').format(parseFloat(price)) + ' so\'m';
  };

  const calculateSavings = () => {
    if (!product) return 0;
    const donaPrice = parseFloat(product.priceDona);
    const korobkaPrice = parseFloat(product.priceKorobka);
    const donaTotal = donaPrice * product.quantityInKorobka;
    return donaTotal - korobkaPrice;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto py-8">
          <Skeleton className="h-10 w-32 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <Skeleton className="aspect-square w-full" />
              <div className="flex space-x-2">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="w-20 h-20" />
                ))}
              </div>
            </div>
            <div className="space-y-6">
              <div className="space-y-4">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-20 w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card>
          <CardContent className="p-12 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Mahsulot topilmadi
            </h3>
            <p className="text-gray-600 mb-6">
              Izlayotgan mahsulot mavjud emas yoki o'chirilgan.
            </p>
            <Link href="/products">
              <Button>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Katalogga qaytish
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentImage = product.images?.[selectedImageIndex] || product.images?.[0];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto py-4">
          <nav className="flex items-center space-x-2 text-sm">
            <Link href="/products" className="text-primary hover:underline">
              Mahsulotlar
            </Link>
            <span className="text-gray-500">/</span>
            {product.category && (
              <>
                <Link 
                  href={`/products?category=${product.category.id}`}
                  className="text-primary hover:underline"
                >
                  {product.category.nameUz}
                </Link>
                <span className="text-gray-500">/</span>
              </>
            )}
            <span className="text-gray-900 font-medium">{product.nameUz}</span>
          </nav>
        </div>
      </div>

      <div className="container mx-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="aspect-square bg-white rounded-lg overflow-hidden border border-gray-200">
              <img
                src={currentImage?.imageUrl || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600'}
                alt={product.nameUz}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600';
                }}
              />
            </div>

            {/* Thumbnail Images */}
            {product.images && product.images.length > 1 && (
              <div className="flex space-x-2 overflow-x-auto">
                {product.images.map((image, index) => (
                  <button
                    key={image.id}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 transition-colors ${
                      selectedImageIndex === index
                        ? 'border-primary'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <img
                      src={image.imageUrl}
                      alt={`${product.nameUz} - ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=80';
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {product.brand && (
                    <Badge variant="secondary">{product.brand.name}</Badge>
                  )}
                  {product.category && (
                    <Badge variant="outline">{product.category.nameUz}</Badge>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm">
                    <Heart className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {product.nameUz}
              </h1>
              
              <p className="text-sm text-gray-600">
                Artikul: {product.sku}
              </p>
            </div>

            {/* Description */}
            {product.descriptionUz && (
              <div>
                <h3 className="font-semibold mb-2 flex items-center">
                  <Info className="w-4 h-4 mr-2" />
                  Tavsif
                </h3>
                <p className="text-gray-700 leading-relaxed">
                  {product.descriptionUz}
                </p>
              </div>
            )}

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Tag className="w-5 h-5 mr-2" />
                  Narxlar
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Donabay narxi:</span>
                  <span className="text-2xl font-bold text-primary">
                    {formatPrice(product.priceDona)}
                  </span>
                </div>
                
                <Separator />
                
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-green-800 font-medium">
                      Korobka narxi ({product.quantityInKorobka} dona):
                    </span>
                    <span className="text-2xl font-bold text-green-600">
                      {formatPrice(product.priceKorobka)}
                    </span>
                  </div>
                  <div className="text-sm text-green-700">
                    Tejash: {formatPrice(calculateSavings().toString())} 
                    ({((calculateSavings() / (parseFloat(product.priceDona) * product.quantityInKorobka)) * 100).toFixed(1)}%)
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quantity Selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Miqdori:
              </label>
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="font-semibold text-lg min-w-[3rem] text-center">
                  {quantity}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                size="lg" 
                className="w-full bg-green-600 hover:bg-green-700"
                onClick={() => {
                  const mainImage = product.images?.find(img => img.isMain)?.imageUrl || product.images?.[0]?.imageUrl;
                  
                  addToCart(product.id, quantity, {
                    productName: product.nameUz,
                    productImage: mainImage,
                    priceDona: product.priceDona,
                    priceKorobka: product.priceKorobka,
                    quantityInKorobka: product.quantityInKorobka
                  });
                }}
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                Savatga qo'shish - {formatPrice((parseFloat(product.priceDona) * quantity).toString())}
              </Button>
              
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  variant="outline" 
                  size="lg"
                  onClick={() => {
                    const savings = calculateSavings();
                    toast({
                      title: "Korobka narxi",
                      description: `${product.quantityInKorobka} dona uchun ${formatPrice(product.priceKorobka)}. ${formatPrice(savings.toString())} tejaysiz!`,
                    });
                  }}
                >
                  <Package className="w-4 h-4 mr-2" />
                  Korobka narxi
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  onClick={() => {
                    toast({
                      title: "Yetkazib berish ma'lumoti",
                      description: "Toshkent bo'ylab 1-2 kun, boshqa viloyatlarga 3-5 kun",
                    });
                  }}
                >
                  <Truck className="w-4 h-4 mr-2" />
                  Yetkazish
                </Button>
              </div>
              
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => {
                    toast({
                      title: "Sevimlilar ro'yxatiga qo'shildi",
                      description: "Keyinroq ko'rish uchun saqlandı"
                    });
                  }}
                >
                  <Heart className="w-4 h-4 mr-2" />
                  Sevimlilar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: product.nameUz,
                        text: product.descriptionUz || "Optom Bazar mahsuloti",
                        url: window.location.href,
                      });
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      toast({
                        title: "Havola nusxalandi",
                        description: "Mahsulot havolasi clipboard'ga nusxalandi"
                      });
                    }
                  }}
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Ulashish
                </Button>
              </div>
            </div>

            {/* Product Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Package className="w-5 h-5 mr-2" />
                  Mahsulot haqida
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-600">Brend:</span>
                    <p className="font-medium">
                      {product.brand?.name || "Ko'rsatilmagan"}
                    </p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Kategoriya:</span>
                    <p className="font-medium">
                      {product.category?.nameUz || "Ko'rsatilmagan"}
                    </p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Artikul (SKU):</span>
                    <p className="font-medium font-mono text-sm">
                      {product.sku}
                    </p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Korobkadagi soni:</span>
                    <p className="font-medium">
                      {product.quantityInKorobka} dona
                    </p>
                  </div>
                </div>
                
                <Separator />
                
                <div>
                  <h4 className="font-medium mb-2">Narxlar taqqoslash:</h4>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span>1 dona narxi:</span>
                        <span className="font-medium">{formatPrice(product.priceDona)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{product.quantityInKorobka} dona (korobka):</span>
                        <span className="font-medium text-green-600">{formatPrice(product.priceKorobka)}</span>
                      </div>
                      <div className="flex justify-between text-green-700 font-medium">
                        <span>Har bir dona uchun tejash:</span>
                        <span>
                          {formatPrice((calculateSavings() / product.quantityInKorobka).toString())}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Additional Info */}
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">
                    Sifat kafolati
                  </h4>
                  <p className="text-sm text-blue-700">
                    Barcha mahsulotlarimiz asl va sifatli. 30 kunlik qaytarish kafolati.
                  </p>
                </div>
              </div>
            </div>

            {/* Delivery Info */}
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Truck className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-green-900 mb-1">
                    Yetkazib berish
                  </h4>
                  <p className="text-sm text-green-700 mb-2">
                    Toshkent bo'ylab 1-2 kun ichida, boshqa viloyatlarga 3-5 kun.
                  </p>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• 500,000 so'mdan yuqori buyurtmalar uchun bepul</li>
                    <li>• Korobka bo'yicha buyurtmalarda 20% chegirma</li>
                    <li>• Naqd va plastik karta orqali to'lash</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Back to Products */}
        <div className="mt-12 text-center">
          <Link href="/products">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Katalogga qaytish
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}