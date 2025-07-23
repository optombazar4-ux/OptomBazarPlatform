import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Phone, 
  MessageSquare, 
  Shield, 
  Loader2,
  ArrowLeft,
  CheckCircle
} from "lucide-react";

interface RequestCodeResponse {
  success: boolean;
  message: string;
}

interface VerifyCodeResponse {
  success: boolean;
  message: string;
  user?: {
    id: number;
    phoneNumber: string;
    fullName: string | null;
  };
}

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');

  const requestCodeMutation = useMutation({
    mutationFn: async (phoneNumber: string) => {
      const response = await fetch('/api/auth/request-code', {
        method: 'POST',
        body: JSON.stringify({ phoneNumber }),
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json() as RequestCodeResponse;
    },
    onSuccess: (data) => {
      if (data.success) {
        setStep('code');
        toast({
          title: "Kod yuborildi",
          description: "Telefon raqamingizga tasdiqlash kodi yuborildi.",
        });
      } else {
        toast({
          title: "Xatolik",
          description: data.message,
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Xatolik",
        description: "Kod yuborishda xatolik yuz berdi.",
        variant: "destructive",
      });
    }
  });

  const verifyCodeMutation = useMutation({
    mutationFn: async (data: { phoneNumber: string; code: string }) => {
      const response = await fetch('/api/auth/verify-code', {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json() as VerifyCodeResponse;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "Muvaffaqiyat",
          description: "Tizimga muvaffaqiyatli kirdingiz!",
        });
        setLocation('/');
      } else {
        toast({
          title: "Xatolik",
          description: data.message,
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Xatolik",
        description: "Kod tasdiqlashda xatolik yuz berdi.",
        variant: "destructive",
      });
    }
  });

  const handleRequestCode = () => {
    if (!phoneNumber.trim()) {
      toast({
        title: "Xatolik",
        description: "Telefon raqamini kiriting.",
        variant: "destructive",
      });
      return;
    }

    // Add +998 prefix if not present
    let formattedPhone = phoneNumber.trim();
    if (!formattedPhone.startsWith('+998')) {
      if (formattedPhone.startsWith('998')) {
        formattedPhone = '+' + formattedPhone;
      } else if (formattedPhone.startsWith('9')) {
        formattedPhone = '+998' + formattedPhone;
      } else {
        formattedPhone = '+998' + formattedPhone;
      }
    }

    setPhoneNumber(formattedPhone);
    requestCodeMutation.mutate(formattedPhone);
  };

  const handleVerifyCode = () => {
    if (!code.trim() || code.length !== 6) {
      toast({
        title: "Xatolik",
        description: "6 raqamli kodni kiriting.",
        variant: "destructive",
      });
      return;
    }

    verifyCodeMutation.mutate({ phoneNumber, code: code.trim() });
  };

  const handleBack = () => {
    setStep('phone');
    setCode('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Optom Bazar</h1>
          <p className="text-gray-600">Tizimga kirish uchun telefon raqamingizni tasdiqlang</p>
        </div>

        {/* Main Card */}
        <Card className="shadow-lg border-0">
          <CardHeader className="space-y-1">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">
                {step === 'phone' ? 'Telefon raqami' : 'Tasdiqlash kodi'}
              </CardTitle>
              {step === 'code' && (
                <Button variant="ghost" size="sm" onClick={handleBack}>
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Orqaga
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {step === 'phone' ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefon raqami</Label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+998 90 123 45 67"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="pl-10"
                      disabled={requestCodeMutation.isPending}
                    />
                  </div>
                  <p className="text-sm text-gray-500">
                    O'zbekiston telefon raqamini kiriting
                  </p>
                </div>

                <Button 
                  onClick={handleRequestCode}
                  disabled={requestCodeMutation.isPending}
                  className="w-full"
                  size="lg"
                >
                  {requestCodeMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Kod yuborilmoqda...
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Kod olish
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                  <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="text-sm text-green-800">
                    <strong>{phoneNumber}</strong> raqamiga tasdiqlash kodi yuborildi
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="code">Tasdiqlash kodi</Label>
                  <Input
                    id="code"
                    type="text"
                    placeholder="123456"
                    value={code}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setCode(value);
                    }}
                    className="text-center text-lg tracking-widest font-mono"
                    disabled={verifyCodeMutation.isPending}
                    maxLength={6}
                  />
                  <p className="text-sm text-gray-500">
                    SMS orqali kelgan 6 raqamli kodni kiriting
                  </p>
                </div>

                <Button 
                  onClick={handleVerifyCode}
                  disabled={verifyCodeMutation.isPending || code.length !== 6}
                  className="w-full"
                  size="lg"
                >
                  {verifyCodeMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Tekshirilmoqda...
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 mr-2" />
                      Tizimga kirish
                    </>
                  )}
                </Button>

                <div className="text-center">
                  <Button 
                    variant="link" 
                    onClick={() => requestCodeMutation.mutate(phoneNumber)}
                    disabled={requestCodeMutation.isPending}
                    className="text-sm"
                  >
                    Kodni qayta yuborish
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>Tizimga kirishda muammo bo'lsa, qo'llab-quvvatlash xizmatiga murojaat qiling</p>
        </div>
      </div>
    </div>
  );
}