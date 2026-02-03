class CartManager {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('restaurantCart')) || [];
        this.menuData = [];

        // رابط API للمشاوي
        this.apiUrl = 'https://free-food-menus-api-two.vercel.app/bbqs';

        this.init();
    }

    async init() {
        await this.fetchMenu();
        this.updateBadge();
        this.setupListeners();
    }

    async fetchMenuFromFreeFood() {
        try {
            // جلب عدة قوائم في نفس الوقت
            const endpoints = ['bbqs', 'burgers', 'steaks'];
            const promises = endpoints.map(endpoint => 
                fetch(`https://free-food-menus-api-two.vercel.app/${endpoint}`)
                    .then(res => res.json())
            );

            const results = await Promise.all(promises);
            const allItems = results.flat();

            // أخذ أول 12 منتج
            this.menuData = allItems.slice(0, 12).map((item, index) => ({
                id: item.id || `item-${index}`,
                name: item.name,
                price: item.price || this.generateRandomPrice(),
                category: this.detectCategory(item.name),
                image: item.img || item.image,
                description: item.dsc || item.description || 'وجبة لذيذة من مطعمنا',
                rate: item.rate || 5,
                country: item.country || 'الأردن'
            }));

            return true;
        } catch (error) {
            console.error('Error fetching from Free Food API:', error);
            return false;
        }
    }

    async fetchMenuFromMealDB() {
        try {
            const categories = ['Beef', 'Chicken', 'Lamb'];
            const promises = categories.map(category => 
                fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${category}`)
                    .then(res => res.json())
                    .then(data => data.meals || [])
            );

            const results = await Promise.all(promises);
            const allMeals = results.flat();

            this.menuData = allMeals.slice(0, 12).map((item, index) => ({
                id: item.idMeal || `meal-${index}`,
                name: item.strMeal,
                price: this.generateRandomPrice(),
                category: 'main',
                image: item.strMealThumb,
                description: `${item.strMeal} - وجبة شهية من المطبخ العالمي`,
                rate: 5
            }));

            return true;
        } catch (error) {
            console.error('Error fetching from MealDB:', error);
            return false;
        }
    }

    async fetchMenu() {
        const grid = document.getElementById('menuGrid');
        if (!grid) return;

        // إظهار رسالة تحميل
        grid.innerHTML = `
            <div class="col-span-full flex justify-center items-center py-20">
                <div class="text-center">
                    <div class="animate-spin rounded-full h-16 w-16 border-t-4 border-amber-500 mx-auto mb-4"></div>
                    <p class="text-xl text-gray-600 dark:text-gray-300 font-bold">جاري تحميل القائمة...</p>
                </div>
            </div>
        `;

        try {
            let success = false;

            // محاولة جلب البيانات من API الأول
            success = await this.fetchMenuFromFreeFood();

            // إذا فشل، جرب API الثاني
            if (!success) {
                success = await this.fetchMenuFromMealDB();
            }

            if (success && this.menuData.length > 0) {
                this.renderMenu();
            } else {
                throw new Error('No data available');
            }

        } catch (error) {
            console.error('Error loading menu:', error);
            grid.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <div class="bg-red-100 dark:bg-red-900 rounded-lg p-8 max-w-md mx-auto">
                        <p class="text-4xl mb-4">❌</p>
                        <p class="text-xl text-red-600 dark:text-red-300 font-bold mb-2">حدث خطأ في تحميل القائمة</p>
                        <p class="text-gray-600 dark:text-gray-300 mb-4">يرجى المحاولة لاحقاً</p>
                        <button onclick="location.reload()" 
                                class="bg-amber-500 text-white px-6 py-3 rounded-lg hover:bg-amber-600 transition font-bold">
                            🔄 إعادة المحاولة
                        </button>
                    </div>
                </div>
            `;
        }
    }

    renderMenu() {
        const grid = document.getElementById('menuGrid');
        if (!grid) return;

        grid.innerHTML = this.menuData.map(item => `
            <div class="group bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden transform hover:scale-105 hover:shadow-2xl transition-all duration-300">
                <div class="relative h-56 overflow-hidden">
                    <img src="${item.image}" 
                         alt="${item.name}" 
                         class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                         onerror="this.src='hero.png'">

                    <!-- السعر -->
                    <div class="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-2 rounded-full text-lg font-bold shadow-lg">
                        ${item.price} د.أ
                    </div>

                    <!-- التقييم -->
                    ${item.rate ? `
                        <div class="absolute top-3 left-3 bg-white/90 dark:bg-gray-800/90 text-amber-500 px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1">
                            ⭐ ${item.rate}
                        </div>
                    ` : ''}

                    <!-- طبقة التأثير عند hover -->
                    <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <div class="p-5">
                    <h3 class="text-xl font-bold text-gray-800 dark:text-white mb-2 line-clamp-1">
                        ${item.name}
                    </h3>
                    <p class="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2 min-h-[40px]">
                        ${item.description}
                    </p>

                    <div class="flex items-center justify-between">
                        <button 
                            onclick="cart.addItem('${item.id}')" 
                            class="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white py-3 px-4 rounded-lg font-bold hover:from-amber-600 hover:to-orange-600 transition-all duration-300 shadow-md hover:shadow-xl transform hover:-translate-y-1 flex items-center justify-center gap-2">
                            <span>🛒</span>
                            <span>إضافة للسلة</span>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    generateRandomPrice() {
        const prices = [8, 10, 12, 15, 18, 20, 22, 25];
        return prices[Math.floor(Math.random() * prices.length)];
    }

    detectCategory(name) {
        const nameLower = name.toLowerCase();
        if (nameLower.includes('burger')) return 'برجر';
        if (nameLower.includes('pizza')) return 'بيتزا';
        if (nameLower.includes('bbq') || nameLower.includes('grill')) return 'مشاوي';
        if (nameLower.includes('chicken')) return 'دجاج';
        return 'وجبات رئيسية';
    }

    addItem(id) {
        const product = this.menuData.find(p => p.id == id);
        if (!product) {
            console.error('Product not found:', id);
            return;
        }

        const existingItem = this.cart.find(item => item.id == id);
        if (existingItem) {
            existingItem.quantity += 1;
            this.showNotification(`✅ تم زيادة الكمية: ${product.name} (${existingItem.quantity})`);
        } else {
            this.cart.push({ ...product, quantity: 1 });
            this.showNotification(`✅ تم إضافة ${product.name} للسلة`);
        }

        this.saveCart();
        this.updateBadge();
    }

    saveCart() {
        localStorage.setItem('restaurantCart', JSON.stringify(this.cart));
    }

    updateBadge() {
        const badge = document.getElementById('cartBadge');
        if (!badge) return;

        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        if (totalItems > 0) {
            badge.textContent = totalItems;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';

        notification.className = `fixed top-20 right-4 ${bgColor} text-white px-6 py-4 rounded-lg shadow-2xl z-50 transform transition-all duration-300`;
        notification.innerHTML = `
            <div class="flex items-center gap-3">
                <span class="text-2xl">${type === 'success' ? '✅' : '❌'}</span>
                <span class="font-semibold">${message}</span>
            </div>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    setupListeners() {
        // مستمعين إضافيين
    }

    getTotal() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    removeItem(id) {
        const item = this.cart.find(i => i.id == id);
        this.cart = this.cart.filter(item => item.id != id);
        this.saveCart();
        this.updateBadge();
        if (item) {
            this.showNotification(`🗑️ تم حذف ${item.name} من السلة`);
        }
    }

    updateQuantity(id, quantity) {
        const item = this.cart.find(item => item.id == id);
        if (item) {
            item.quantity = Math.max(1, quantity);
            this.saveCart();
            this.updateBadge();
        }
    }

    clearCart() {
        this.cart = [];
        this.saveCart();
        this.updateBadge();
        this.showNotification('🗑️ تم تفريغ السلة بنجاح');
    }
}

// تهيئة مدير السلة
const cart = new CartManager();