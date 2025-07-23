import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useCart } from "@/hooks/useCart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { Separator } from "@/components/ui/separator";
import { Loader2 } from "lucide-react";
import Header from "@/components/Header";

// Checkout form schema
const checkoutSchema = z.object({
  fullName: z.string().min(2, "To'liq ism kamida 2 ta belgidan iborat bo'lishi kerak"),
  phoneNumber: z.string().regex(/^\+998\d{9}$/, "Telefon raqami +998XXXXXXXXX formatida bo'lishi kerak"),
  region: z.string().min(1, "Viloyatni tanlang"),
  district: z.string().min(1, "Tuman/shaharni kiriting"),
  address: z.string().min(5, "To'liq manzilni kiriting"),
  additionalInfo: z.string().optional(),
  deliveryMethodId: z.string().min(1, "Yetkazib berish usulini tanlang"),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

interface DeliveryMethod {
  id: number;
  nameUz: string;
  nameRu: string;
  price: string;
  region: string;
}

interface CartCalculation {
  items: Array<{
    productId: number;
    quantity: number;
    finalPrice: number;
    savings: number;
    isWholesale: boolean;
    boxCount: number;
    remainingItems: number;
    unitPrice: number;
    message: string;
  }>;
  subtotal: number;
  totalSavings: number;
  total: number;
}

const uzbekRegions = [
  "Toshkent",
  "Andijon",
  "Buxoro",
  "Farg'ona",
  "Jizzax",
  "Xorazm",
  "Namangan",
  "Navoiy",
  "Qashqadaryo",
  "Qoraqalpog'iston",
  "Samarqand",
  "Sirdaryo",
  "Surxondaryo",
  "Toshkent viloyati"
];

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { items: cartItems, calculation: cartCalculation, clearCart } = useCart();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState<DeliveryMethod | null>(null);

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: "",
      phoneNumber: "",
      region: "",
      district: "",
      address: "",
      additionalInfo: "",
      deliveryMethodId: "",
    },
  });

  // Get user info if logged in
  const { data: userInfo } = useQuery({
    queryKey: ["/api/auth/me"],
    enabled: true,
    retry: false,
  });

  // Get delivery methods based on selected region
  const { data: deliveryMethods = [] } = useQuery<DeliveryMethod[]>({
    queryKey: ["/api/delivery-methods", form.watch("region")],
    enabled: !!form.watch("region"),
  });

  // Redirect to cart if empty
  useEffect(() => {
    if (cartItems.length === 0) {
      setLocation("/cart");
      return;
    }
  }, [cartItems, setLocation]);

  // Auto-fill user data if logged in
  useEffect(() => {
    if (userInfo && typeof userInfo === 'object' && 'success' in userInfo && userInfo.success && 'data' in userInfo && userInfo.data) {
      const userData = userInfo.data as any;
      form.setValue("fullName", userData.fullName || "");
      form.setValue("phoneNumber", userData.phoneNumber || "");
    }
  }, [userInfo, form]);

  // Update delivery method when user selects one
  const handleDeliveryMethodChange = (value: string) => {
    const method = deliveryMethods.find(m => m.id.toString() === value);
    setSelectedDeliveryMethod(method || null);
    form.setValue("deliveryMethodId", value);
  };

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      return apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      });
    },
    onSuccess: (data) => {
      clearCart();
      toast({
        title: "Buyurtma qabul qilindi!",
        description: `Buyurtma raqami: ${data.data.orderNumber}`,
      });
      setLocation(`/order-success/${data.data.orderId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Xatolik",
        description: error.message || "Buyurtma yaratishda xatolik yuz berdi",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CheckoutFormData) => {
    if (!cartCalculation || !selectedDeliveryMethod) {
      toast({
        title: "Xatolik",
        description: "Yetkazib berish usulini tanlang",
        variant: "destructive",
      });
      return;
    }

    const orderData = {
      cartItems,
      cartCalculation,
      deliveryMethod: selectedDeliveryMethod,
      contactInfo: {
        fullName: data.fullName,
        phoneNumber: data.phoneNumber,
      },
      deliveryAddress: {
        region: data.region,
        district: data.district,
        address: data.address,
        additionalInfo: data.additionalInfo,
      },
    };

    createOrderMutation.mutate(orderData);
  };

  if (cartItems.length === 0) {
    return null; // Will redirect to cart
  }

  const finalTotal = cartCalculation 
    ? cartCalculation.total + (selectedDeliveryMethod ? parseFloat(selectedDeliveryMethod.price) : 0)
    : 0;

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Buyurtmani rasmiylashtirish</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Step 1: Contact Info */}
                    {step >= 1 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold">1. Aloqa ma'lumotlari</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="fullName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>To'liq ism</FormLabel>
                                <FormControl>
                                  <Input placeholder="Ismingizni kiriting" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="phoneNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Telefon raqami</FormLabel>
                                <FormControl>
                                  <Input placeholder="+998901234567" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <Button 
                          type="button" 
                          onClick={() => setStep(2)}
                          disabled={!form.watch("fullName") || !form.watch("phoneNumber")}
                        >
                          Keyingisi
                        </Button>
                      </div>
                    )}

                    {/* Step 2: Address */}
                    {step >= 2 && (
                      <div className="space-y-4">
                        <Separator />
                        <h3 className="text-lg font-semibold">2. Yetkazib berish manzili</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="region"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Viloyat</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Viloyatni tanlang" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {uzbekRegions.map((region) => (
                                      <SelectItem key={region} value={region}>
                                        {region}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="district"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Tuman/Shahar</FormLabel>
                                <FormControl>
                                  <Input placeholder="Tuman yoki shahar nomini kiriting" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={form.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Ko'cha va uy raqami</FormLabel>
                              <FormControl>
                                <Input placeholder="To'liq manzilni kiriting" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="additionalInfo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Qo'shimcha ma'lumot (ixtiyoriy)</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Mo'ljal yoki qo'shimcha izohlar" 
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="button" 
                          onClick={() => setStep(3)}
                          disabled={!form.watch("region") || !form.watch("district") || !form.watch("address")}
                        >
                          Keyingisi
                        </Button>
                      </div>
                    )}

                    {/* Step 3: Delivery Method */}
                    {step >= 3 && (
                      <div className="space-y-4">
                        <Separator />
                        <h3 className="text-lg font-semibold">3. Yetkazib berish usuli</h3>
                        <FormField
                          control={form.control}
                          name="deliveryMethodId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Yetkazib berish usulini tanlang</FormLabel>
                              <FormControl>
                                <RadioGroup 
                                  onValueChange={handleDeliveryMethodChange} 
                                  value={field.value}
                                  className="space-y-3"
                                >
                                  {deliveryMethods.map((method) => (
                                    <div key={method.id} className="flex items-center space-x-2 p-3 border rounded-lg">
                                      <RadioGroupItem value={method.id.toString()} id={method.id.toString()} />
                                      <Label 
                                        htmlFor={method.id.toString()} 
                                        className="flex-1 cursor-pointer"
                                      >
                                        <div className="flex justify-between items-center">
                                          <span>{method.nameUz}</span>
                                          <span className="font-semibold">
                                            {parseFloat(method.price) === 0 ? "Bepul" : `${parseFloat(method.price).toLocaleString()} so'm`}
                                          </span>
                                        </div>
                                      </Label>
                                    </div>
                                  ))}
                                </RadioGroup>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        {/* Final Submit Button */}
                        {form.watch("deliveryMethodId") && (
                          <Button 
                            type="submit" 
                            className="w-full" 
                            size="lg"
                            disabled={createOrderMutation.isPending}
                          >
                            {createOrderMutation.isPending ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Buyurtma yaratilmoqda...
                              </>
                            ) : (
                              "Buyurtma berish"
                            )}
                          </Button>
                        )}
                      </div>
                    )}
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Buyurtma xulosasi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartCalculation && (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Mahsulotlar summasi:</span>
                        <span>{cartCalculation.subtotal.toLocaleString()} so'm</span>
                      </div>
                      {cartCalculation.totalSavings > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Tejash:</span>
                          <span>-{cartCalculation.totalSavings.toLocaleString()} so'm</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span>Mahsulotlar jami:</span>
                        <span className="font-semibold">{cartCalculation.total.toLocaleString()} so'm</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-sm">
                        <span>Yetkazib berish:</span>
                        <span>
                          {selectedDeliveryMethod 
                            ? parseFloat(selectedDeliveryMethod.price) === 0 
                              ? "Bepul" 
                              : `${parseFloat(selectedDeliveryMethod.price).toLocaleString()} so'm`
                            : "Tanlanmagan"
                          }
                        </span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-lg font-bold">
                        <span>Jami to'lov:</span>
                        <span>{finalTotal.toLocaleString()} so'm</span>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}