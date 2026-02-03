// Checkout Page JavaScript with Google Sheets Integration

class CheckoutManager {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('restaurantCart')) || [];
        this.deliveryFee = 2; // رسوم التوصيل بالدينار الأردني

        // ⚠️ استبدل هذا الرابط برابط Google Apps Script الخاص بك
        this.scriptUrl = 'https://script.google.com/macros/s/AKfycbw5YXrnU6cB25WL8WY9VnWumMAitezA5jE7TlNHXrZ5ubnH87II7ttvnFNJcFPHRcRBkg/exec';

        this.init();
    }

    init() {
        this.displayOrderSummary();
        this.setupFormHandler();
    }

    displayOrderSummary() {
        const orderItems = document.getElementById('orderItems');
        const subtotalEl = document.getElementById('subtotal');
        const deliveryFeeEl = document.getElementById('deliveryFee');
        const totalEl = document.getElementById('total');

        if (!orderItems) return;

        // عرض المنتجات
        if (this.cart.length === 0) {
            orderItems.innerHTML = `
                <div class="text-center py-8">
                    <p class="text-xl text-gray-600 dark:text-gray-300 mb-4">🛒 السلة فارغة</p>
                    <a href="index.html" class="text-amber-600 hover:text-amber-700 font-bold">
                        العودة للقائمة
                    </a>
                </div>
            `;
            return;
        }

        orderItems.innerHTML = this.cart.map(item => `
            <div class="flex items-center gap-4 border-b pb-4">
                <img src="${item.image}" alt="${item.name}" 
                     class="w-20 h-20 object-cover rounded-lg"
                     onerror="this.src='https://via.placeholder.com/80'">
                <div class="flex-1">
                    <h3 class="font-bold text-gray-800 dark:text-white">${item.name}</h3>
                    <p class="text-sm text-gray-600 dark:text-gray-400">الكمية: ${item.quantity}</p>
                    <p class="text-amber-600 font-bold">${item.price} د.أ × ${item.quantity}</p>
                </div>
                <div class="text-left">
                    <p class="font-bold text-lg text-gray-800 dark:text-white">
                        ${(item.price * item.quantity).toFixed(2)} د.أ
                    </p>
                    <button onclick="checkoutManager.removeItem('${item.id}')" 
                            class="text-red-500 text-sm hover:text-red-700 mt-1">
                        🗑️ حذف
                    </button>
                </div>
            </div>
        `).join('');

        // حساب المجاميع
        const subtotal = this.calculateSubtotal();
        const total = subtotal + this.deliveryFee;

        if (subtotalEl) subtotalEl.textContent = `${subtotal.toFixed(2)} د.أ`;
        if (deliveryFeeEl) deliveryFeeEl.textContent = `${this.deliveryFee.toFixed(2)} د.أ`;
        if (totalEl) totalEl.textContent = `${total.toFixed(2)} د.أ`;
    }

    calculateSubtotal() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    removeItem(id) {
        this.cart = this.cart.filter(item => item.id != id);
        localStorage.setItem('restaurantCart', JSON.stringify(this.cart));
        this.displayOrderSummary();

        // تحديث شارة السلة في الصفحة الرئيسية
        const badge = document.getElementById('cartBadge');
        if (badge) {
            const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
            if (totalItems > 0) {
                badge.textContent = totalItems;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }
    }

    setupFormHandler() {
        const form = document.getElementById('orderForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (this.cart.length === 0) {
                alert('⚠️ السلة فارغة! يرجى إضافة منتجات أولاً.');
                return;
            }

            // التحقق من رقم الهاتف
            const phone = document.getElementById('customerPhone').value;
            const phoneRegex = /^07[789]\d{7}$/;
            if (!phoneRegex.test(phone)) {
                alert('❌ رقم الهاتف غير صحيح. يجب أن يبدأ بـ 077، 078، أو 079');
                return;
            }

            await this.submitOrder();
        });
    }

    async submitOrder() {
        // إظهار شاشة التحميل
        const loadingModal = document.getElementById('loadingModal');
        if (loadingModal) loadingModal.classList.remove('hidden');

        // جمع بيانات النموذج
        const customerName = document.getElementById('customerName').value;
        const customerPhone = document.getElementById('customerPhone').value;
        const customerAddress = document.getElementById('customerAddress').value;
        const orderNotes = document.getElementById('orderNotes').value;
        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

        // تنسيق تفاصيل الطلب
        const orderDetails = this.cart.map(item => 
            `${item.name} × ${item.quantity} = ${(item.price * item.quantity).toFixed(2)} د.أ`
        ).join('\n');

        const subtotal = this.calculateSubtotal();
        const total = subtotal + this.deliveryFee;

        // البيانات المرسلة
        const orderData = {
            customerName,
            customerPhone,
            customerAddress,
            orderDetails,
            subtotal: subtotal.toFixed(2),
            deliveryFee: this.deliveryFee.toFixed(2),
            total: total.toFixed(2),
            paymentMethod: paymentMethod === 'cash' ? 'دفع عند الاستلام' : 'بطاقة ائتمانية',
            orderNotes: orderNotes || 'لا توجد ملاحظات'
        };

        try {
            const response = await fetch(this.scriptUrl, {
                method: 'POST',
                mode: 'no-cors', // مهم لـ Google Apps Script
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            // إخفاء شاشة التحميل
            if (loadingModal) loadingModal.classList.add('hidden');

            // إظهار رسالة النجاح
            const successModal = document.getElementById('successModal');
            if (successModal) successModal.classList.remove('hidden');

            // تفريغ السلة
            localStorage.removeItem('restaurantCart');
            this.cart = [];

            // إرسال إشعار واتساب (اختياري)
            // this.sendWhatsAppNotification(orderData);

        } catch (error) {
            console.error('Error submitting order:', error);

            // إخفاء شاشة التحميل
            if (loadingModal) loadingModal.classList.add('hidden');

            alert('❌ حدث خطأ في إرسال الطلب. يرجى المحاولة مرة أخرى أو الاتصال بنا مباشرة.');
        }
    }

    // دالة اختيارية لإرسال إشعار واتساب
    sendWhatsAppNotification(orderData) {
        const message = `
🍖 *طلب جديد - المشاوي المميزة*

👤 *العميل:* ${orderData.customerName}
📱 *الهاتف:* ${orderData.customerPhone}
📍 *العنوان:* ${orderData.customerAddress}

📋 *تفاصيل الطلب:*
${orderData.orderDetails}

💰 *المجموع الفرعي:* ${orderData.subtotal} د.أ
🚚 *رسوم التوصيل:* ${orderData.deliveryFee} د.أ
✅ *المجموع النهائي:* ${orderData.total} د.أ

💳 *طريقة الدفع:* ${orderData.paymentMethod}
📝 *ملاحظات:* ${orderData.orderNotes}
        `.trim();

        // استبدل الرقم برقمك
        const phoneNumber = '962700000000'; // رقم الواتساب بدون +
        const encodedMessage = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

        // فتح واتساب (اختياري)
        // window.open(whatsappUrl, '_blank');
    }
}

// تهيئة صفحة الدفع
const checkoutManager = new CheckoutManager();