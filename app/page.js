'use client';
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://supabase.co';
const SUPABASE_KEY = 'sb_publishable_sZPsnKNTqA9vkQBKnK00ig_JVDVccWO';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const ADMIN_PASSWORD = 'admin123';

export default function ArabicStoreApp() {
  const [view, setView] = useState('store');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isAdminAuth, setIsAdminAuth] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [adminTab, setAdminTab] = useState('products');

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem('arabic_store_cart');
    if (savedCart) setCart(JSON.parse(savedCart));
    fetchProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem('arabic_store_cart', JSON.stringify(cart));
  }, [cart]);

  async function fetchProducts() {
    setLoading(true);
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (data) setProducts(data);
    setLoading(false);
  }

  async function fetchOrders() {
    const { data } = await supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false });
    if (data) setOrders(data);
  }

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > item.stock ? item : { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert([{ customer_name: customerName, phone, city, address, total_price: cartTotal }])
      .select()
      .single();

    if (!orderError && orderData) {
      const itemsToInsert = cart.map((item) => ({
        order_id: orderData.id,
        product_id: item.id,
        product_name: item.name,
        quantity: item.quantity,
        price_at_purchase: item.price,
      }));
      await supabase.from('order_items').insert(itemsToInsert);
      for (const item of cart) {
        await supabase.rpc('decrement_stock', { row_id: item.id, count: item.quantity });
      }
      setCart([]);
      setOrderSuccess(true);
      fetchProducts();
    } else {
      alert('حدث خطأ أثناء إرسال الطلب.');
    }
    setSubmittingOrder(false);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    let finalImageUrl = imageUrl;

    if (imageFile) {
      const fileName = `${Date.now()}-${imageFile.name.replace(/[^a-zA-Z0-9.]/g, '')}`;
      const { data: uploadData } = await supabase.storage.from('product-images').upload(fileName, imageFile);
      if (uploadData) {
        const { data: publicUrlData } = supabase.storage.from('product-images').getPublicUrl(fileName);
        finalImageUrl = publicUrlData.publicUrl;
      }
    }

    const productPayload = {
      name,
      description,
      price: Number(price),
      stock: Number(stock),
      category,
      image_url: finalImageUrl || 'https://placehold.co',
    };

    if (editingId) {
      await supabase.from('products').update(productPayload).eq('id', editingId);
    } else {
      await supabase.from('products').insert([productPayload]);
    }
    resetProductForm();
    fetchProducts();
    setSavingProduct(false);
  };

  const resetProductForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setCategory('');
    setImageFile(null);
    setImageUrl('');
  };

  const startEditProduct = (p) => {
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description || '');
    setPrice(String(p.price));
    setStock(String(p.stock));
    setCategory(p.category || '');
    setImageUrl(p.image_url || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async (id) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    await supabase.from('products').delete().eq('id', id);
    fetchProducts();
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    fetchOrders();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-10 border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <button onClick={() => { setView('store'); setOrderSuccess(false); }} className="text-2xl font-extrabold text-emerald-600">
            متجري الإلكتروني
          </button>
          <div className="flex gap-3 items-center">
            <button onClick={() => { setView('admin'); fetchOrders(); }} className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg font-medium">
              لوحة التحكم
            </button>
            <button onClick={() => setView('cart')} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2">
              <span>السلة</span>
              <span className="bg-white text-emerald-700 px-2 py-0.5 rounded-full text-xs">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-6">
        {view === 'store' && (
          <div>
            <h2 className="text-xl font-bold mb-6 text-gray-800">المنتجات المتوفرة</h2>
            {loading ? (
              <p className="text-center py-10 text-gray-500">جاري تحميل المنتجات...</p>
            ) : products.length === 0 ? (
              <div className="bg-white p-8 rounded-xl text-center shadow-sm">
                <p className="text-gray-600 mb-4">لا توجد منتجات مضافة حتى الآن.</p>
                <button onClick={() => setView('admin')} className="bg-emerald-600 text-white px-5 py-2 rounded-lg">
                  ادخل لوحة التحكم لإضافة أول منتج
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {products.map((product) => (
                  <div key={product.id} className="bg-white rounded-2xl shadow-sm border overflow-hidden flex flex-col justify-between">
                    <div>
                      <img src={product.image_url || 'https://placehold.co'} alt={product.name} className="w-full h-52 object-cover bg-gray-100" />
                      <div className="p-4">
                        {product.category && (
                          <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md font-medium">{product.category}</span>
                        )}
                        <h3 className="font-bold text-lg mt-2">{product.name}</h3>
                        <p className="text-gray-500 text-sm mt-1 line-clamp-2">{product.description}</p>
                      </div>
                    </div>
                    <div className="p-4 pt-0 flex justify-between items-center">
                      <div>
                        <span className="font-extrabold text-lg text-emerald-700">{product.price} ج.م</span>
                        <p className="text-xs text-gray-400">المتوفر: {product.stock}</p>
                      </div>
                      {product.stock > 0 ? (
                        <button onClick={() => addToCart(product)} className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-xl text-sm font-medium">
                          + أضف للسلة
                        </button>
                      ) : (
                        <span className="bg-red-50 text-red-600 px-3 py-1 rounded-lg text-xs font-bold">نفدت الكمية</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'cart' && (
          <div className="max-w-2xl mx-auto bg-white p-6 rounded-2xl shadow-sm border">
            <h2 className="text-xl font-bold mb-6">سلة المشتريات</h2>
            {cart.length === 0 ? (
<div className="text-center py-8">
