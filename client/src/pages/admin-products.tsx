import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, RefreshCw, Upload, X } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { useAdmin } from "@/hooks/useAdmin";
import { queryClient } from "@/lib/queryClient";

interface ProductFormData {
  nameUz: string;
  nameRu: string;
  descriptionUz: string;
  descriptionRu: string;
  price: string;
  wholesalePrice: string;
  categoryId: string;
  brandId: string;
}

interface ProductImage {
  id: number;
  productId: number;
  imageUrl: string;
  altText: string;
}

export default function AdminProducts() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, getAuthHeaders } = useAdmin();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [formData, setFormData] = useState<ProductFormData>({
    nameUz: '',
    nameRu: '',
    descriptionUz: '',
    descriptionRu: '',
    price: '',
    wholesalePrice: '',
    categoryId: 'none',
    brandId: 'none'
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation('/admin');
    }
  }, [authLoading, isAuthenticated, setLocation]);

  const { data: productsData, isLoading: productsLoading, refetch } = useQuery({
    queryKey: ['/api/admin/products'],
    queryFn: async () => {
      const response = await fetch('/api/admin/products', {
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error('Mahsulotlarni olishda xatolik');
      }
      
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const response = await fetch('/api/categories');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const { data: brandsData } = useQuery({
    queryKey: ['/api/brands'],
    queryFn: async () => {
      const response = await fetch('/api/brands');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  const createProductMutation = useMutation({
    mutationFn: async (productData: ProductFormData) => {
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...productData,
          price: parseFloat(productData.price),
          wholesalePrice: parseFloat(productData.wholesalePrice),
          categoryId: productData.categoryId && productData.categoryId !== 'none' ? parseInt(productData.categoryId) : null,
          brandId: productData.brandId && productData.brandId !== 'none' ? parseInt(productData.brandId) : null,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Mahsulot yaratishda xatolik');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Muvaffaqiyat",
        description: "Mahsulot muvaffaqiyatli qo'shildi",
      });
      setIsDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      
      // Upload images if any
      if (selectedImages.length > 0 && data?.data?.id) {
        uploadImages(data.data.id);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Xatolik",
        description: error.message || "Mahsulot qo'shishda xatolik yuz berdi",
        variant: "destructive",
      });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, productData }: { id: number; productData: ProductFormData }) => {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...productData,
          price: parseFloat(productData.price),
          wholesalePrice: parseFloat(productData.wholesalePrice),
          categoryId: productData.categoryId && productData.categoryId !== 'none' ? parseInt(productData.categoryId) : null,
          brandId: productData.brandId && productData.brandId !== 'none' ? parseInt(productData.brandId) : null,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Mahsulot yangilashda xatolik');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Muvaffaqiyat",
        description: "Mahsulot muvaffaqiyatli yangilandi",
      });
      setIsDialogOpen(false);
      setEditingProduct(null);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      
      // Upload new images if any
      if (selectedImages.length > 0) {
        uploadImages(editingProduct.id);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Xatolik",
        description: error.message || "Mahsulot yangilashda xatolik yuz berdi",
        variant: "destructive",
      });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error('Mahsulot o\'chirishda xatolik');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Muvaffaqiyat",
        description: "Mahsulot muvaffaqiyatli o'chirildi",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
    },
    onError: (error: any) => {
      toast({
        title: "Xatolik",
        description: error.message || "Mahsulot o'chirishda xatolik yuz berdi",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      nameUz: '',
      nameRu: '',
      descriptionUz: '',
      descriptionRu: '',
      price: '',
      wholesalePrice: '',
      categoryId: 'none',
      brandId: 'none'
    });
    setSelectedImages([]);
  };

  const uploadImages = async (productId: number) => {
    for (const image of selectedImages) {
      const formData = new FormData();
      formData.append('image', image);
      formData.append('altText', `${image.name} rasmi`);

      try {
        await fetch(`/api/admin/products/${productId}/images`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: formData,
        });
      } catch (error) {
        console.error('Error uploading image:', error);
      }
    }
    setSelectedImages([]);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setSelectedImages(prev => [...prev, ...files]);
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setFormData({
      nameUz: product.nameUz || '',
      nameRu: product.nameRu || '',
      descriptionUz: product.descriptionUz || '',
      descriptionRu: product.descriptionRu || '',
      price: product.price || '',
      wholesalePrice: product.wholesalePrice || '',
      categoryId: product.categoryId ? product.categoryId.toString() : 'none',
      brandId: product.brandId ? product.brandId.toString() : 'none'
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, productData: formData });
    } else {
      createProductMutation.mutate(formData);
    }
  };

  const formatPrice = (price: string | number) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('uz-UZ').format(numPrice) + ' so\'m';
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
            <h1 className="text-3xl font-bold tracking-tight">Mahsulotlar</h1>
            <p className="text-gray-600">Mahsulotlarni boshqaring va yangilarini qo'shing</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => refetch()} variant="outline" className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Yangilash
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { resetForm(); setEditingProduct(null); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Mahsulot Qo'shish
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingProduct ? 'Mahsulotni Tahrirlash' : 'Yangi Mahsulot Qo\'shish'}
                  </DialogTitle>
                  <DialogDescription>
                    {editingProduct ? 'Mahsulot ma\'lumotlarini o\'zgartiring' : 'Yangi mahsulot qo\'shish uchun barcha maydonlarni to\'ldiring'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="nameUz">Nomi (O'zbekcha)</Label>
                      <Input
                        id="nameUz"
                        value={formData.nameUz}
                        onChange={(e) => setFormData({ ...formData, nameUz: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="nameRu">Nomi (Ruscha)</Label>
                      <Input
                        id="nameRu"
                        value={formData.nameRu}
                        onChange={(e) => setFormData({ ...formData, nameRu: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="descriptionUz">Tavsif (O'zbekcha)</Label>
                      <Textarea
                        id="descriptionUz"
                        value={formData.descriptionUz}
                        onChange={(e) => setFormData({ ...formData, descriptionUz: e.target.value })}
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="descriptionRu">Tavsif (Ruscha)</Label>
                      <Textarea
                        id="descriptionRu"
                        value={formData.descriptionRu}
                        onChange={(e) => setFormData({ ...formData, descriptionRu: e.target.value })}
                        rows={3}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price">Chegirma Narxi (so'm)</Label>
                      <Input
                        id="price"
                        type="number"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="wholesalePrice">Optom Narxi (so'm)</Label>
                      <Input
                        id="wholesalePrice"
                        type="number"
                        value={formData.wholesalePrice}
                        onChange={(e) => setFormData({ ...formData, wholesalePrice: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="categoryId">Kategoriya</Label>
                      <Select value={formData.categoryId} onValueChange={(value) => setFormData({ ...formData, categoryId: value === 'none' ? '' : value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Kategoriyani tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Kategoriya yo'q</SelectItem>
                          {categoriesData?.data?.map((category: any) => (
                            <SelectItem key={category.id} value={category.id.toString()}>
                              {category.nameUz}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="brandId">Brend</Label>
                      <Select value={formData.brandId} onValueChange={(value) => setFormData({ ...formData, brandId: value === 'none' ? '' : value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Brendni tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Brend yo'q</SelectItem>
                          {brandsData?.data?.map((brand: any) => (
                            <SelectItem key={brand.id} value={brand.id.toString()}>
                              {brand.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Image Upload Section */}
                  <div>
                    <Label>Mahsulot rasmlari</Label>
                    <div className="mt-2">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageSelect}
                        className="hidden"
                        id="image-upload"
                      />
                      <label
                        htmlFor="image-upload"
                        className="flex items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                      >
                        <div className="text-center">
                          <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                          <p className="text-sm text-gray-500">
                            Rasm yuklash uchun bosing yoki suring
                          </p>
                        </div>
                      </label>
                    </div>
                    
                    {/* Selected Images Preview */}
                    {selectedImages.length > 0 && (
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        {selectedImages.map((image, index) => (
                          <div key={index} className="relative">
                            <img
                              src={URL.createObjectURL(image)}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-20 object-cover rounded"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Bekor qilish
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createProductMutation.isPending || updateProductMutation.isPending}
                    >
                      {createProductMutation.isPending || updateProductMutation.isPending
                        ? 'Saqlanmoqda...'
                        : editingProduct ? 'Yangilash' : 'Qo\'shish'
                      }
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Mahsulotlar ro'yxati</CardTitle>
          </CardHeader>
          <CardContent>
            {productsLoading ? (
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
            ) : productsData?.data?.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500">Hozircha mahsulotlar yo'q</p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mahsulot nomi</TableHead>
                      <TableHead>Kategoriya</TableHead>
                      <TableHead>Brend</TableHead>
                      <TableHead>Chegirma narxi</TableHead>
                      <TableHead>Optom narxi</TableHead>
                      <TableHead className="text-right">Amallar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productsData?.data?.map((product: any) => (
                      <TableRow key={product.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{product.nameUz}</p>
                            {product.nameRu && (
                              <p className="text-sm text-gray-500">{product.nameRu}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {product.category?.nameUz || '-'}
                        </TableCell>
                        <TableCell>
                          {product.brand?.name || '-'}
                        </TableCell>
                        <TableCell>{formatPrice(product.price)}</TableCell>
                        <TableCell>{formatPrice(product.wholesalePrice)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(product)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteProductMutation.mutate(product.id)}
                              disabled={deleteProductMutation.isPending}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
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