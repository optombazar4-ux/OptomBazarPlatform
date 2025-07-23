import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";

export interface CartItem {
  productId: number;
  quantity: number;
  productName?: string;
  productImage?: string;
  priceDona?: string;
  priceKorobka?: string;
  quantityInKorobka?: number;
}

export interface CartCalculation {
  productId: number;
  quantity: number;
  finalPrice: number;
  savings: number;
  isWholesale: boolean;
  boxCount: number;
  remainingItems: number;
  unitPrice: number;
  message: string;
}

export interface CartTotal {
  subtotal: number;
  totalSavings: number;
  total: number;
  items: CartCalculation[];
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  isLoading: boolean;
  calculation: CartTotal | null;
  addToCart: (productId: number, quantity: number, productDetails?: Partial<CartItem>) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  calculateCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [calculation, setCalculation] = useState<CartTotal | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('optom-bazar-cart');
    if (savedCart) {
      try {
        const parsedCart = JSON.parse(savedCart);
        setItems(parsedCart);
      } catch (error) {
        console.error('Error loading cart from localStorage:', error);
      }
    }
  }, []);

  // Save cart to localStorage whenever items change
  useEffect(() => {
    localStorage.setItem('optom-bazar-cart', JSON.stringify(items));
    if (items.length > 0) {
      calculateCart();
    } else {
      setCalculation(null);
    }
  }, [items]);

  const calculateCart = async () => {
    if (items.length === 0) {
      setCalculation(null);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/calculate-cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
          }))
        ),
      });

      if (!response.ok) {
        throw new Error('Savat hisobini yangilashda xatolik');
      }

      const result = await response.json();
      setCalculation(result.data);
    } catch (error) {
      console.error('Error calculating cart:', error);
      toast({
        title: "Xatolik",
        description: "Savat hisobini yangilashda muammo yuz berdi",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addToCart = (productId: number, quantity: number, productDetails?: Partial<CartItem>) => {
    setItems(prevItems => {
      const existingItem = prevItems.find(item => item.productId === productId);
      
      if (existingItem) {
        return prevItems.map(item =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        return [...prevItems, { 
          productId, 
          quantity, 
          ...productDetails 
        }];
      }
    });

    toast({
      title: "Savatga qo'shildi!",
      description: `${quantity} dona mahsulot savatga qo'shildi`,
    });
  };

  const removeFromCart = (productId: number) => {
    setItems(prevItems => prevItems.filter(item => item.productId !== productId));
    
    toast({
      title: "Savatdan olib tashlandi",
      description: "Mahsulot savatdan olib tashlandi",
    });
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setItems(prevItems =>
      prevItems.map(item =>
        item.productId === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    setCalculation(null);
    
    toast({
      title: "Savat tozalandi",
      description: "Barcha mahsulotlar savatdan olib tashlandi",
    });
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const value: CartContextType = {
    items,
    totalItems,
    isLoading,
    calculation,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    calculateCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}