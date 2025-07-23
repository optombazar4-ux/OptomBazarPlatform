import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { 
  Package,
  ShoppingCart,
  Truck,
  Shield,
  TrendingUp,
  Users,
  Star,
  ChevronRight
} from "lucide-react";

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  const features = [
    {
      icon: Package,
      title: "Keng Assortiment",
      description: "Minglab mahsulotlar, turli kategoriyalar va brendlar bilan"
    },
    {
      icon: TrendingUp,
      title: "Optom Narxlar",
      description: "Ko'proq xarid qiling, ko'proq tejang va foyda oling"
    },
    {
      icon: Truck,
      title: "Tez Yetkazish",
      description: "Toshkent va viloyatlarga tez va ishonchli yetkazib berish"
    },
    {
      icon: Shield,
      title: "Ishonchli Xizmat",
      description: "Sifatli mahsulotlar va professional yondashuv"
    }
  ];

  const stats = [
    { number: "5000+", label: "Mahsulotlar" },
    { number: "1000+", label: "Mijozlar" },
    { number: "50+", label: "Brendlar" },
    { number: "24/7", label: "Qo'llab-quvvatlash" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <div className="max-w-4xl mx-auto">
            <Badge variant="outline" className="mb-4">
              O'zbekiston #1 Optom Platformasi
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Optom Bazar
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              O'zbekistonda eng yirik ulgurji savdo platformasi. 
              Sifatli mahsulotlarni eng qulay narxlarda xarid qiling.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/products">
                <Button size="lg" className="w-full sm:w-auto">
                  <Package className="w-5 h-5 mr-2" />
                  Mahsulotlarni ko'rish
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              
              {!isAuthenticated && (
                <Link href="/auth">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Ro'yxatdan o'tish
                  </Button>
                </Link>
              )}
            </div>

            {isAuthenticated && user && (
              <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-green-800">
                  Xush kelibsiz, <span className="font-semibold">{user.fullName}</span>! 
                  Xaridni boshlash uchun mahsulotlar katalogiga o'ting.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Nima uchun Optom Bazar?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Bizning platformamiz sizga eng yaxshi xarid tajribasini taqdim etadi
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader className="text-center">
                    <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-4">
                      <Icon className="w-8 h-8 text-blue-600" />
                    </div>
                    <CardTitle className="text-xl mb-2">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-center">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-green-600">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Bugunoq xaridni boshlang!
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Minglab sifatli mahsulotlar, qulay narxlar va tez yetkazish. 
              O'zbekistondagi eng ishonchli optom platformasi.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/products">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Hoziroq xarid qilish
                </Button>
              </Link>
              
              {!isAuthenticated && (
                <Link href="/auth">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent border-white text-white hover:bg-white hover:text-blue-600">
                    Ro'yxatdan o'tish
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories Preview */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Mashhur Kategoriyalar
            </h2>
            <p className="text-xl text-gray-600">
              Eng ko'p sotilayotgan mahsulot kategoriyalari
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Link href="/products?category=1">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 mx-auto bg-orange-100 rounded-full flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Oziq-ovqat</h3>
                  <p className="text-gray-600">Sifatli oziq-ovqat mahsulotlari</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/products?category=2">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Ichimliklar</h3>
                  <p className="text-gray-600">Turli xil ichimliklar</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/products?category=3">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Uy-ro'zg'or</h3>
                  <p className="text-gray-600">Uy uchun kerakli buyumlar</p>
                </CardContent>
              </Card>
            </Link>
          </div>

          <div className="text-center mt-12">
            <Link href="/products">
              <Button size="lg" variant="outline">
                <Package className="w-5 h-5 mr-2" />
                Barcha kategoriyalarni ko'rish
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}