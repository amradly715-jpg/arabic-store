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
         مؤسسة الصحابة للتجارة والتوزيع 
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
                <p className="text-gray-500 mb-4">سلة مشترياتك فارغة حالياً</p>
                <button onClick={() => setView('store')} className="bg-emerald-600 text-white px-5 py-2 rounded-lg">تصفح المنتجات</button>
              </div>
            ) : (
              <div>
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between items-center border-b pb-4">
                      <div>
                        <h4 className="font-bold">{item.name}</h4>
                        <p className="text-sm text-emerald-700 font-semibold">{item.price} ج.م</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => updateCartQty(item.id, -1)} className="w-8 h-8 bg-gray-100 rounded-lg font-bold">-</button>
                        <span className="font-bold">{item.quantity}</span>
                        <button onClick={() => updateCartQty(item.id, 1)} className="w-8 h-8 bg-gray-100 rounded-lg font-bold">+</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex justify-between items-center text-lg font-extrabold">
                  <span>الإجمالي الكلي:</span>
                  <span className="text-emerald-700">{cartTotal} ج.م</span>
                </div>
                <button onClick={() => setView('checkout')} className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold text-lg">
                  متابعة لإتمام الطلب
                </button>
              </div>
            )}
          </div>
        )}

        {view === 'checkout' && (
          <div className="max-w-lg mx-auto bg-white p-6 rounded-2xl shadow-sm border">
            {orderSuccess ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-4">✅</div>
                <h2 className="text-2xl font-bold text-emerald-700 mb-2">تم استلام طلبك بنجاح!</h2>
                <p className="text-gray-600 mb-6">سنتواصل معك هاتفياً لتأكيد الطلب. الدفع نقداً عند الاستلام.</p>
                <button onClick={() => { setView('store'); setOrderSuccess(false); }} className="bg-gray-900 text-white px-6 py-2.5 rounded-xl">
                  العودة للمتجر
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-4">
                <h2 className="text-xl font-bold mb-2">بيانات التوصيل (الدفع عند الاستلام)</h2>
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-sm text-amber-800 font-medium">
                  💵 طريقة الدفع: الدفع نقداً عند استلام الطلب ({cartTotal} ج.م)
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">الاسم بالكامل *</label>
                  <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full border rounded-xl p-2.5" placeholder="مثال: أحمد محمد" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">رقم الهاتف (يفضل واتساب) *</label>
                  <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border rounded-xl p-2.5" placeholder="010xxxxxxxx" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">المحافظة / المدينة *</label>
                  <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full border rounded-xl p-2.5" placeholder="مثال: القاهرة" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">العنوان بالتفصيل *</label>
                  <textarea required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border rounded-xl p-2.5" rows={3} placeholder="اسم الشارع، رقم العمارة، علامة مميزة" />
                </div>
                <button disabled={submittingOrder} type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold text-lg">
                  {submittingOrder ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب الآن'}
                </button>
              </form>
            )}
          </div>
        )}

        {view === 'admin' && (
          <div>
            {!isAdminAuth ? (
              <div className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow-sm border mt-10">
                <h2 className="text-xl font-bold mb-4">دخول لوحة التحكم</h2>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="أدخل كلمة المرور (الافتراضية: admin123)"
                  className="w-full border rounded-xl p-3 mb-4"
                />
                <button
                  onClick={() => {
                    if (passwordInput === ADMIN_PASSWORD) {
                      setIsAdminAuth(true);
                      fetchOrders();
                    } else {
                      alert('كلمة المرور غير صحيحة!');
                    }
                  }}
                  className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-bold"
                >
                  دخول
                </button>
              </div>
            ) : (
              <div>
                <div className="flex gap-3 mb-6">
                  <button onClick={() => setAdminTab('products')} className={`px-5 py-2.5 rounded-xl font-bold ${adminTab === 'products' ? 'bg-emerald-600 text-white' : 'bg-white border'}`}>
                    إدارة المنتجات والمخزون ({products.length})
                  </button>
                  <button onClick={() => { setAdminTab('orders'); fetchOrders(); }} className={`px-5 py-2.5 rounded-xl font-bold ${adminTab === 'orders' ? 'bg-emerald-600 text-white' : 'bg-white border'}`}>
                    طلبات العملاء ({orders.length})
                  </button>
                </div>

                {adminTab === 'products' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={handleSaveProduct} className="bg-white p-5 rounded-2xl shadow-sm border space-y-3 h-fit">
                      <h3 className="font-bold text-lg">{editingId ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                      <input required placeholder="اسم المنتج *" value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-xl p-2.5 text-sm" />
                      <textarea placeholder="وصف المنتج" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border rounded-xl p-2.5 text-sm" rows={2} />
                      <div className="grid grid-cols-2 gap-2">
                        <input required type="number" placeholder="السعر (ج.م) *" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full border rounded-xl p-2.5 text-sm" />
                        <input required type="number" placeholder="الكمية بالمخزون *" value={stock} onChange={(e) => setStock(e.target.value)} className="w-full border rounded-xl p-2.5 text-sm" />
                      </div>
                      <input placeholder="التصنيف (اختياري)" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full border rounded-xl p-2.5 text-sm" />
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">صورة المنتج (من هاتفك):</label>
                        <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="w-full text-sm" />
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button disabled={savingProduct} type="submit" className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl font-bold text-sm">
                          {savingProduct ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة المنتج'}
                        </button>
                        {editingId && (
                          <button type="button" onClick={resetProductForm} className="bg-gray-200 px-4 rounded-xl text-sm">إلغاء</button>
                        )}
                      </div>
                    </form>

                    <div className="lg:col-span-2 space-y-3">
                      {products.map((p) => (
                        <div key={p.id} className="bg-white p-4 rounded-2xl shadow-sm border flex justify-between items-center gap-4">
                          <div className="flex items-center gap-3">
                            <img src={p.image_url || 'https://placehold.co'} alt={p.name} className="w-16 h-16 rounded-xl object-cover bg-gray-100" />
                            <div>
                              <h4 className="font-bold">{p.name}</h4>
                              <p className="text-sm text-emerald-700 font-bold">{p.price} ج.م • <span className="text-gray-600">المخزون: {p.stock}</span></p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => startEditProduct(p)} className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold">تعديل</button>
                            <button onClick={() => deleteProduct(p.id)} className="bg-red-50 text-red-700 px-3 py-1.5 rounded-lg text-xs font-bold">حذف</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {adminTab === 'orders' && (
                  <div className="space-y-4">
                    {orders.length === 0 ? (
                      <p className="bg-white p-6 rounded-2xl text-center text-gray-500">لا توجد طلبات واردة حتى الآن.</p>
                    ) : (
                      orders.map((order) => (
                        <div key={order.id} className="bg-white p-5 rounded-2xl shadow-sm border">
                          <div className="flex flex-wrap justify-between items-start gap-4 border-b pb-3 mb-3">
                            <div>
                              <h4 className="font-bold text-lg">{order.customer_name} — <span className="text-emerald-700">{order.total_price} ج.م</span></h4>
                              <p className="text-sm text-gray-600">📍 {order.city} - {order.address}</p>
                              <div className="flex gap-3 mt-2">
                                <a href={`tel:${order.phone}`} className="text-xs bg-gray-100 px-3 py-1 rounded-lg font-bold">📞 اتصال: {order.phone}</a>
                                <a
                                  href={`https://wa.me{order.phone.replace(/^0/, '')}?text=${encodeURIComponent(`مرحباً ${order.customer_name}، نؤكد معك طلبك من متجرنا بقيمة ${order.total_price} ج.م`)}`}
                                  target="_blank"
                                  className="text-xs bg-green-100 text-green-800 px-3 py-1 rounded-lg font-bold"
                                >
                                  💬 تأكيد واتساب
                                </a>
                              </div>
                            </div>
                            <select value={order.status} onChange={(e) => updateOrderStatus(order.id, e.target.value)} className="border rounded-xl p-2 text-sm font-bold bg-gray-50">
                              <option value="قيد المراجعة">🟡 قيد المراجعة</option>
                              <option value="تم التأكيد وجاري الشحن">🔵 جاري الشحن</option>
                              <option value="تم التسليم">🟢 تم التسليم</option>
                              <option value="ملغي">🔴 ملغي</option>
                            </select>
                          </div>
                          <div className="text-sm space-y-1">
                            <p className="font-semibold text-gray-700">المنتجات المطلوبة:</p>
                            {order.order_items?.map((item) => (
                              <div key={item.id} className="flex justify-between text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg">
                                <span>{item.product_name} (×{item.quantity})</span>
                                <span>{item.price_at_purchase * item.quantity} ج.م</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
