import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/Header";
import { useCart } from "@/hooks/useCart";
import { 
  ShoppingCart, 
  Eye, 
  Package, 
  Tags,
  Grid3X3,
  List,
  Search,
  Filter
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

interface Category {
  id: number;
  nameUz: string;
  nameRu: string;
}

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const { toast } = useToast();
  const { addToCart } = useCart();

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const response = await fetch('/api/categories');
      return await response.json();
    },
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['/api/products', selectedCategory],
    queryFn: async () => {
      const url = selectedCategory 
        ? `/api/products?category=${selectedCategory}`
        : '/api/products';
      const response = await fetch(url);
      return await response.json();
    },
  });

  const categories: Category[] = categoriesData?.data || [];
  const products: Product[] = productsData?.data || [];

  const formatPrice = (price: string) => {
    return new Intl.NumberFormat('uz-UZ').format(parseFloat(price)) + ' so\'m';
  };

  const getMainImage = (product: Product) => {
    const mainImage = product.images.find(img => img.isMain);
    return mainImage?.imageUrl || product.images[0]?.imageUrl || '/placeholder-product.jpg';
  };

  if (categoriesLoading || productsLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1">
              <Card>
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-32 mb-4" />
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-8 w-full" />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <Skeleton className="h-48 w-full mb-4" />
                      <Skeleton className="h-6 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Mahsulotlar Katalogi</h1>
              <p className="text-gray-600 mt-1">
                {selectedCategory 
                  ? `${categories.find(c => c.id === selectedCategory)?.nameUz} kategoriyasi`
                  : `Jami ${products.length} ta mahsulot`
                }
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Categories */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <Filter className="w-5 h-5 text-gray-600" />
                  <h3 className="font-semibold">Kategoriyalar</h3>
                </div>
                
                <div className="space-y-2">
                  <Button
                    variant={selectedCategory === null ? 'default' : 'ghost'}
                    className="w-full justify-start"
                    onClick={() => setSelectedCategory(null)}
                  >
                    <Tags className="w-4 h-4 mr-2" />
                    Barcha mahsulotlar
                  </Button>
                  
                  {categories.map((category) => (
                    <Button
                      key={category.id}
                      variant={selectedCategory === category.id ? 'default' : 'ghost'}
                      className="w-full justify-start"
                      onClick={() => setSelectedCategory(category.id)}
                    >
                      <Package className="w-4 h-4 mr-2" />
                      {category.nameUz}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Products Grid */}
          <div className="lg:col-span-3">
            {products.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Mahsulotlar topilmadi
                  </h3>
                  <p className="text-gray-600">
                    Bu kategoriyada hozircha mahsulotlar mavjud emas.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className={`grid gap-6 ${
                viewMode === 'grid' 
                  ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                  : 'grid-cols-1'
              }`}>
                {products.map((product) => (
                  <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className={viewMode === 'list' ? 'flex' : ''}>
                      {/* Product Image */}
                      <div className={`relative ${viewMode === 'list' ? 'w-48 flex-shrink-0' : 'aspect-square'}`}>
                        <img
                          src={getMainImage(product)}
                          alt={product.nameUz}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400';
                          }}
                        />
                        {product.brand && (
                          <Badge 
                            variant="secondary" 
                            className="absolute top-2 left-2 bg-white/90"
                          >
                            {product.brand.name}
                          </Badge>
                        )}
                      </div>

                      {/* Product Info */}
                      <CardContent className={`${viewMode === 'list' ? 'flex-1' : ''} p-4`}>
                        <div className="space-y-3">
                          <div>
                            <h3 className="font-semibold text-lg leading-tight line-clamp-2">
                              {product.nameUz}
                            </h3>
                            {product.category && (
                              <p className="text-sm text-gray-600 mt-1">
                                {product.category.nameUz}
                              </p>
                            )}
                          </div>

                          {product.descriptionUz && (
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {product.descriptionUz}
                            </p>
                          )}

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">Donabay:</span>
                              <span className="font-semibold text-lg text-primary">
                                {formatPrice(product.priceDona)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">
                                Korobka ({product.quantityInKorobka} dona):
                              </span>
                              <span className="font-medium text-green-600">
                                {formatPrice(product.priceKorobka)}
                              </span>
                            </div>
                          </div>

                          <div className="flex space-x-2 pt-2">
                            <Link href={`/products/${product.id}`} className="flex-1">
                              <Button variant="outline" className="w-full">
                                <Eye className="w-4 h-4 mr-2" />
                                Batafsil
                              </Button>
                            </Link>
                            <Button 
                              className="flex-1"
                              onClick={() => {
                                const mainImage = getMainImage(product);
                                addToCart(product.id, 1, {
                                  productName: product.nameUz,
                                  productImage: mainImage,
                                  priceDona: product.priceDona,
                                  priceKorobka: product.priceKorobka,
                                  quantityInKorobka: product.quantityInKorobka
                                });
                              }}
                            >
                              <ShoppingCart className="w-4 h-4 mr-2" />
                              Savat
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}