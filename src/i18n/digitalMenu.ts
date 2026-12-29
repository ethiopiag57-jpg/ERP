/**
 * Digital Menu i18n & Translation Layer
 * Supports: English (en), Arabic (ar - RTL), Amharic (am), French (fr), Spanish (es), Portuguese (pt), Chinese (zh)
 * Combines instant offline UI + menu dictionary translations with a cached auto-translator for custom backend items.
 */

export type MenuLang = 'en' | 'ar' | 'am' | 'fr' | 'es' | 'pt' | 'zh';

export interface MenuLanguageMeta {
  code: MenuLang;
  short: string;
  scriptBadge: string;
  nativeName: string;
  englishName: string;
  flag: string;
  dir: 'ltr' | 'rtl';
}

export const MENU_LANGUAGES: MenuLanguageMeta[] = [
  { code: 'en', short: 'EN',   scriptBadge: 'En', nativeName: 'English',    englishName: 'English',    flag: '🇬🇧', dir: 'ltr' },
  { code: 'ar', short: 'AR',   scriptBadge: 'ع',  nativeName: 'العربية',     englishName: 'Arabic',     flag: '🇸🇦', dir: 'rtl' },
  { code: 'am', short: 'አማ',  scriptBadge: 'አ',  nativeName: 'አማርኛ',       englishName: 'Amharic',    flag: '🇪🇹', dir: 'ltr' },
  { code: 'fr', short: 'FR',   scriptBadge: 'Fr', nativeName: 'Français',   englishName: 'French',     flag: '🇫🇷', dir: 'ltr' },
  { code: 'es', short: 'ES',   scriptBadge: 'Es', nativeName: 'Español',    englishName: 'Spanish',    flag: '🇪🇸', dir: 'ltr' },
  { code: 'pt', short: 'PT',   scriptBadge: 'Pt', nativeName: 'Português',  englishName: 'Portuguese', flag: '🇵🇹', dir: 'ltr' },
  { code: 'zh', short: '中文', scriptBadge: '中', nativeName: '中文',        englishName: 'Chinese',    flag: '🇨🇳', dir: 'ltr' },
];

export const LANG_STORAGE_KEY = 'bloom_menu_lang';
export const AUTO_TX_PREF_KEY = 'bloom_menu_auto_tx';
const TX_CACHE_KEY = 'bloom_menu_tx_cache_v1';

const VALID_LANGS = new Set<MenuLang>(['en', 'ar', 'am', 'fr', 'es', 'pt', 'zh']);

export function normalizeLangCode(raw?: string | null): MenuLang | null {
  if (!raw) return null;
  const code = raw.trim().toLowerCase().split(/[-_]/)[0] as MenuLang;
  return VALID_LANGS.has(code) ? code : null;
}

export function detectInitialMenuLang(urlLang?: string | null): MenuLang {
  const fromQuery = normalizeLangCode(urlLang);
  if (fromQuery) return fromQuery;

  try {
    const saved = normalizeLangCode(localStorage.getItem(LANG_STORAGE_KEY));
    if (saved) return saved;
  } catch { /* ignore */ }

  if (typeof navigator !== 'undefined') {
    const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const cand of candidates) {
      const matched = normalizeLangCode(cand);
      if (matched) return matched;
    }
  }
  return 'en';
}

export function getLangMeta(lang: MenuLang): MenuLanguageMeta {
  return MENU_LANGUAGES.find(l => l.code === lang) ?? MENU_LANGUAGES[0];
}

// ─── Complete Digital Menu UI Strings ─────────────────────────────────────────
export interface MenuStrings {
  // Header & navigation
  digitalMenu: string;
  table: string;
  room: string;
  roomService: string;
  waiter: string;
  notified: string;
  callWaiter: string;
  waiterNotified: string;
  order: string;
  hotelInfo: string;
  language: string;
  selectLanguage: string;
  autoTranslateDishes: string;
  translatingMenu: string;

  // Search & status strip
  searchPlaceholder: string;
  open: string;
  kitchenName: string;
  offerSingular: string;
  offerPlural: string;
  off: string;
  bogo: string;

  // Filters & sort
  all: string;
  popular: string;
  veg: string;
  vegan: string;
  halal: string;
  gf: string;
  spicy: string;
  saved: string;
  allMenus: string;
  sort: string;
  priceAsc: string;
  priceDesc: string;

  // Badges
  soldOut: string;
  hot: string;
  extraHot: string;
  mild: string;
  medium: string;
  special: string;

  // Sections & empty states
  combosBundles: string;
  saveAmount: string;
  chefsSpecials: string;
  viewAll: string;
  fullMenu: string;
  filteredDishes: string;
  dishes: string;
  seeAll: string;
  moreInCategory: string;
  resultsFor: string;
  resultSingular: string;
  resultPlural: string;
  menuComingSoon: string;
  askStaffSpecials: string;
  noDishesMatch: string;
  loadingMenu: string;
  menuUnavailable: string;
  couldNotLoadMenu: string;
  tryAgain: string;

  // Item modal
  chooseSizePortion: string;
  required: string;
  optional: string;
  pickOne: string;
  upTo: string;
  freshlyPrepared: string;
  localIngredients: string;
  dietVegetarian: string;
  dietVegan: string;
  dietHalal: string;
  dietGlutenFree: string;
  dietDairyFree: string;
  dietNutFree: string;
  containsAllergens: string;
  specialInstructionsOpt: string;
  specialInstructionsPh: string;
  currentlyUnavailable: string;
  addToOrder: string;
  updateOrder: string;
  minShort: string;
  minFull: string;
  kcal: string;
  sizeLabel: string;
  favorite: string;
  chooseOptionsAdd: string;

  // Cart drawer
  yourOrder: string;
  itemSingular: string;
  itemPlural: string;
  deliveringToRoom: string;
  cartEmpty: string;
  specialRequestsPh: string;
  subtotal: string;
  tax15: string;
  total: string;
  addNameOrNote: string;
  yourNameOpt: string;
  allergiesOrRequestsPh: string;
  placingOrder: string;
  sendToRoom: string;
  placeOrder: string;
  failedPlaceOrder: string;
  viewOrder: string;

  // Order tracker
  orderCancelled: string;
  orderPlaced: string;
  orderNumber: string;
  orderProgress: string;
  statusReceived: string;
  statusPreparing: string;
  statusReady: string;
  statusServed: string;
  orderReadyMsg: string;
  updatingLive: string;
  receipt: string;
  orderMore: string;

  // Info panel
  welcomeRoom: string;
  hotelInformation: string;
  freeGuestWifi: string;
  network: string;
  password: string;
  copy: string;
  copied: string;
  directCallReception: string;
  inRoomPhoneInfo: string;
  callDirect: string;
  restaurantHoursTitle: string;
  breakfastLunchHours: string;
  dinnerHours: string;
  browseMenuOrder: string;
}

const EN: MenuStrings = {
  digitalMenu: 'Digital Menu',
  table: 'Table',
  room: 'Room',
  roomService: 'Room Service',
  waiter: 'Waiter',
  notified: 'Notified',
  callWaiter: 'Call Waiter',
  waiterNotified: 'Waiter notified!',
  order: 'Order',
  hotelInfo: 'Hotel Info',
  language: 'Language',
  selectLanguage: 'Select Language',
  autoTranslateDishes: 'Auto-translate dish names & descriptions',
  translatingMenu: 'Translating menu…',

  searchPlaceholder: 'Search dishes, ingredients…',
  open: 'Open',
  kitchenName: 'Bloom Addis Kitchen',
  offerSingular: 'Offer',
  offerPlural: 'Offers',
  off: 'OFF',
  bogo: 'Buy 1 Get 1',

  all: 'All',
  popular: 'Popular',
  veg: 'Veg',
  vegan: 'Vegan',
  halal: 'Halal',
  gf: 'GF',
  spicy: 'Spicy',
  saved: 'Saved',
  allMenus: 'All Menus',
  sort: 'Sort',
  priceAsc: 'Price ↑',
  priceDesc: 'Price ↓',

  soldOut: 'Sold Out',
  hot: 'Hot',
  extraHot: 'Extra Hot',
  mild: 'Mild',
  medium: 'Medium',
  special: 'Special',

  combosBundles: 'Combos & Bundles',
  saveAmount: 'Save',
  chefsSpecials: "Chef's Specials",
  viewAll: 'View all',
  fullMenu: 'Full Menu',
  filteredDishes: 'Filtered Dishes',
  dishes: 'dishes',
  seeAll: 'See all',
  moreInCategory: 'more in',
  resultsFor: 'for',
  resultSingular: 'result',
  resultPlural: 'results',
  menuComingSoon: 'Menu coming soon',
  askStaffSpecials: "Ask our staff for today's specials",
  noDishesMatch: 'No dishes match your filter.',
  loadingMenu: 'Loading menu…',
  menuUnavailable: 'Menu unavailable',
  couldNotLoadMenu: 'Could not load menu. Please ask a staff member for assistance.',
  tryAgain: 'Try Again',

  chooseSizePortion: 'Choose Size / Portion',
  required: 'Required',
  optional: 'Optional',
  pickOne: 'Pick 1',
  upTo: 'Up to',
  freshlyPrepared: 'Freshly prepared',
  localIngredients: 'Local ingredients',
  dietVegetarian: 'Vegetarian',
  dietVegan: 'Vegan',
  dietHalal: 'Halal',
  dietGlutenFree: 'Gluten-Free',
  dietDairyFree: 'Dairy-Free',
  dietNutFree: 'Nut-Free',
  containsAllergens: 'Contains Allergens',
  specialInstructionsOpt: 'Special Instructions (Optional)',
  specialInstructionsPh: 'e.g. Less spicy, no onions, sauce on the side…',
  currentlyUnavailable: 'Currently Unavailable',
  addToOrder: 'Add to Order',
  updateOrder: 'Update',
  minShort: 'm',
  minFull: 'min',
  kcal: 'kcal',
  sizeLabel: 'Size',
  favorite: 'Favorite',
  chooseOptionsAdd: 'Choose options & add',

  yourOrder: 'Your Order',
  itemSingular: 'item',
  itemPlural: 'items',
  deliveringToRoom: 'Delivering directly to Room',
  cartEmpty: 'Cart is empty',
  specialRequestsPh: 'Special requests…',
  subtotal: 'Subtotal',
  tax15: 'Tax (15%)',
  total: 'Total',
  addNameOrNote: '+ Add name or delivery note (optional)',
  yourNameOpt: 'Your name (optional)',
  allergiesOrRequestsPh: 'Allergies or special requests…',
  placingOrder: 'Placing Order…',
  sendToRoom: 'Send to Room',
  placeOrder: 'Place Order',
  failedPlaceOrder: 'Failed to place order. Please try again.',
  viewOrder: 'View Order',

  orderCancelled: 'Order Cancelled',
  orderPlaced: 'Order Placed!',
  orderNumber: 'Order',
  orderProgress: 'Order Progress',
  statusReceived: 'Received',
  statusPreparing: 'Preparing',
  statusReady: 'Ready',
  statusServed: 'Served',
  orderReadyMsg: '🎉 Your order is ready!',
  updatingLive: 'Updating live every 8 seconds…',
  receipt: 'Receipt',
  orderMore: 'Order More',

  welcomeRoom: 'Welcome · Room',
  hotelInformation: 'Hotel Information',
  freeGuestWifi: 'Free Guest WiFi',
  network: 'Network',
  password: 'Password',
  copy: 'Copy',
  copied: 'Copied!',
  directCallReception: 'Direct Call & Reception',
  inRoomPhoneInfo: 'In-Room Phone: Dial 0 (Front Desk) · Dial 9 (Room Service)',
  callDirect: 'Call Direct',
  restaurantHoursTitle: 'Restaurant & Room Service Hours',
  breakfastLunchHours: 'Breakfast: 6:30 – 10:30 AM · Lunch: 12:00 – 3:00 PM',
  dinnerHours: 'Dinner: 6:00 – 10:30 PM',
  browseMenuOrder: 'Browse Menu & Order',
};

const AR: MenuStrings = {
  digitalMenu: 'القائمة الرقمية',
  table: 'طاولة',
  room: 'غرفة',
  roomService: 'خدمة الغرف',
  waiter: 'النادل',
  notified: 'تم الإشعار',
  callWaiter: 'استدعاء النادل',
  waiterNotified: 'تم إشعار النادل!',
  order: 'الطلب',
  hotelInfo: 'معلومات الفندق',
  language: 'اللغة',
  selectLanguage: 'اختر اللغة',
  autoTranslateDishes: 'ترجمة أسماء وأوصاف الأطباق تلقائياً',
  translatingMenu: 'جاري ترجمة القائمة…',

  searchPlaceholder: 'ابحث عن الأطباق أو المكونات…',
  open: 'مفتوح',
  kitchenName: 'مطبخ بلوم أديس',
  offerSingular: 'عرض',
  offerPlural: 'عروض',
  off: 'خصم',
  bogo: 'اشترِ ١ واحصل على ١ مجاناً',

  all: 'الكل',
  popular: 'الأكثر طلباً',
  veg: 'نباتي',
  vegan: 'نباتي صرف',
  halal: 'حلال',
  gf: 'خالٍ من الغلوتين',
  spicy: 'حار',
  saved: 'المفضلة',
  allMenus: 'جميع القوائم',
  sort: 'ترتيب',
  priceAsc: 'السعر ↑',
  priceDesc: 'السعر ↓',

  soldOut: 'نفدت الكمية',
  hot: 'حار',
  extraHot: 'حار جداً',
  mild: 'خفيف',
  medium: 'متوسط',
  special: 'عرض خاص',

  combosBundles: 'الوجبات المجمعة',
  saveAmount: 'وفّر',
  chefsSpecials: 'اختيارات الشيف',
  viewAll: 'عرض الكل',
  fullMenu: 'القائمة الكاملة',
  filteredDishes: 'الأطباق المصفاة',
  dishes: 'أطباق',
  seeAll: 'عرض الكل',
  moreInCategory: 'المزيد في',
  resultsFor: 'لـ',
  resultSingular: 'نتيجة',
  resultPlural: 'نتائج',
  menuComingSoon: 'القائمة قريباً',
  askStaffSpecials: 'اسأل فريقنا عن أطباق اليوم الخاصة',
  noDishesMatch: 'لا توجد أطباق تطابق بحثك.',
  loadingMenu: 'جاري تحميل القائمة…',
  menuUnavailable: 'القائمة غير متوفرة',
  couldNotLoadMenu: 'تعذر تحميل القائمة. يرجى طلب المساعدة من الموظفين.',
  tryAgain: 'إعادة المحاولة',

  chooseSizePortion: 'اختر الحجم / الحصة',
  required: 'مطلوب',
  optional: 'اختياري',
  pickOne: 'اختر ١',
  upTo: 'حتى',
  freshlyPrepared: 'يُحضّر طازجاً',
  localIngredients: 'مكونات محلية',
  dietVegetarian: 'نباتي',
  dietVegan: 'نباتي صرف',
  dietHalal: 'حلال',
  dietGlutenFree: 'خالٍ من الغلوتين',
  dietDairyFree: 'خالٍ من الألبان',
  dietNutFree: 'خالٍ من المكسرات',
  containsAllergens: 'يحتوي على مسببات الحساسية',
  specialInstructionsOpt: 'تعليمات خاصة (اختياري)',
  specialInstructionsPh: 'مثال: حرارة أقل، بدون بصل، الصلصة جانباً…',
  currentlyUnavailable: 'غير متوفر حالياً',
  addToOrder: 'أضف إلى الطلب',
  updateOrder: 'تحديث',
  minShort: 'د',
  minFull: 'دقيقة',
  kcal: 'سعرة',
  sizeLabel: 'الحجم',
  favorite: 'المفضلة',
  chooseOptionsAdd: 'اختر الإضافات وأضف للطلب',

  yourOrder: 'طلبك',
  itemSingular: 'صنف',
  itemPlural: 'أصناف',
  deliveringToRoom: 'التوصيل مباشرة إلى الغرفة',
  cartEmpty: 'السلة فارغة',
  specialRequestsPh: 'طلبات خاصة…',
  subtotal: 'المجموع الفرعي',
  tax15: 'الضريبة (15%)',
  total: 'الإجمالي',
  addNameOrNote: '+ أضف اسمك أو ملاحظة التوصيل (اختياري)',
  yourNameOpt: 'اسمك (اختياري)',
  allergiesOrRequestsPh: 'الحساسية أو طلبات خاصة…',
  placingOrder: 'جاري إرسال الطلب…',
  sendToRoom: 'إرسال إلى الغرفة',
  placeOrder: 'تأكيد الطلب',
  failedPlaceOrder: 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.',
  viewOrder: 'عرض الطلب',

  orderCancelled: 'تم إلغاء الطلب',
  orderPlaced: 'تم استلام طلبك!',
  orderNumber: 'طلب رقم',
  orderProgress: 'حالة الطلب',
  statusReceived: 'تم الاستلام',
  statusPreparing: 'قيد التحضير',
  statusReady: 'جاهز',
  statusServed: 'تم التقديم',
  orderReadyMsg: '🎉 طلبك جاهز الآن!',
  updatingLive: 'يتحدث تلقائياً كل 8 ثوانٍ…',
  receipt: 'الفاتورة',
  orderMore: 'اطلب المزيد',

  welcomeRoom: 'أهلاً بك · غرفة',
  hotelInformation: 'معلومات الفندق',
  freeGuestWifi: 'واي فاي مجاني للنزلاء',
  network: 'الشبكة',
  password: 'كلمة المرور',
  copy: 'نسخ',
  copied: 'تم النسخ!',
  directCallReception: 'الاتصال المباشر والاستقبال',
  inRoomPhoneInfo: 'هاتف الغرفة: اطلب 0 (الاستقبال) · اطلب 9 (خدمة الغرف)',
  callDirect: 'اتصال مباشر',
  restaurantHoursTitle: 'ساعات المطعم وخدمة الغرف',
  breakfastLunchHours: 'الإفطار: 6:30 – 10:30 صباحاً · الغداء: 12:00 – 3:00 مساءً',
  dinnerHours: 'العشاء: 6:00 – 10:30 مساءً',
  browseMenuOrder: 'تصفح القائمة واطلب',
};

const AM: MenuStrings = {
  digitalMenu: 'ዲጂታል ሜኑ',
  table: 'ጠረጴዛ',
  room: 'ክፍል',
  roomService: 'የክፍል አገልግሎት',
  waiter: 'አስተናጋጅ',
  notified: 'ተነግሯል',
  callWaiter: 'አስተናጋጅ ጥራ',
  waiterNotified: 'አስተናጋጅ ተጠርቷል!',
  order: 'ትዕዛዝ',
  hotelInfo: 'የሆቴል መረጃ',
  language: 'ቋንቋ',
  selectLanguage: 'ቋንቋ ይምረጡ',
  autoTranslateDishes: 'የምግብ ስሞችንና መግለጫዎችን በራስ-ሰር ተርጉም',
  translatingMenu: 'ሜኑውን በመተርጎም ላይ…',

  searchPlaceholder: 'ምግቦችን፣ ግብዓቶችን ይፈልጉ…',
  open: 'ክፍት ነው',
  kitchenName: 'ብሉም አዲስ ወጥ ቤት',
  offerSingular: 'ቅናሽ',
  offerPlural: 'ቅናሾች',
  off: 'ቅናሽ',
  bogo: '1 ሲገዙ 1 በነፃ',

  all: 'ሁሉም',
  popular: 'ተወዳጅ',
  veg: 'የጾም/አትክልት',
  vegan: 'ሙሉ ቪጋን',
  halal: 'ሃላል',
  gf: 'ከግሉተን ነፃ',
  spicy: 'ቅመም ያለው',
  saved: 'የተወደዱ',
  allMenus: 'ሁሉም ሜኑዎች',
  sort: 'ደርድር',
  priceAsc: 'ዋጋ ↑',
  priceDesc: 'ዋጋ ↓',

  soldOut: 'አልቋል',
  hot: 'በጣም ቃሪያ',
  extraHot: 'እጅግ ቃሪያ',
  mild: 'ለስላሳ',
  medium: 'መካከለኛ',
  special: 'ልዩ',

  combosBundles: 'ጥምር ምግቦች',
  saveAmount: 'ይቆጥቡ',
  chefsSpecials: 'የሼፉ ልዩ ምርጫዎች',
  viewAll: 'ሁሉንም ይዩ',
  fullMenu: 'ሙሉ ሜኑ',
  filteredDishes: 'የተመረጡ ምግቦች',
  dishes: 'ምግቦች',
  seeAll: 'ሁሉንም ይዩ',
  moreInCategory: 'ተጨማሪ በ',
  resultsFor: 'ለ',
  resultSingular: 'ውጤት',
  resultPlural: 'ውጤቶች',
  menuComingSoon: 'ሜኑ በቅርቡ ይዘጋጃል',
  askStaffSpecials: 'የዛሬን ልዩ ምግቦች ሰራተኞቻችንን ይጠይቁ',
  noDishesMatch: 'ከምርጫዎ ጋር የሚስማማ ምግብ የለም።',
  loadingMenu: 'ሜኑ በመጫን ላይ…',
  menuUnavailable: 'ሜኑው አይገኝም',
  couldNotLoadMenu: 'ሜኑውን መጫን አልተቻለም። እባክዎ ሰራተኛ ይጠይቁ።',
  tryAgain: 'እንደገና ይሞክሩ',

  chooseSizePortion: 'መጠን ይምረጡ',
  required: 'ግዴታ',
  optional: 'አማራጭ',
  pickOne: '1 ይምረጡ',
  upTo: 'እስከ',
  freshlyPrepared: 'ትኩስ የተዘጋጀ',
  localIngredients: 'የአገር ውስጥ ግብዓቶች',
  dietVegetarian: 'ቬጀቴሪያን',
  dietVegan: 'ቪጋን',
  dietHalal: 'ሃላል',
  dietGlutenFree: 'ከግሉተን ነፃ',
  dietDairyFree: 'ከወተት ነፃ',
  dietNutFree: 'ከለውዝ ነፃ',
  containsAllergens: 'አለርጂ ሊያመጡ የሚችሉ ግብዓቶች',
  specialInstructionsOpt: 'ልዩ መመሪያ (አማራጭ)',
  specialInstructionsPh: 'ምሳሌ፡ ቃሪያ ይቀንስ፣ ሽንኩርት አይጨመር…',
  currentlyUnavailable: 'በአሁኑ ጊዜ አይገኝም',
  addToOrder: 'ወደ ትዕዛዝ ጨምር',
  updateOrder: 'አዘምን',
  minShort: 'ደ',
  minFull: 'ደቂቃ',
  kcal: 'ካሎሪ',
  sizeLabel: 'መጠን',
  favorite: 'ተወዳጅ',
  chooseOptionsAdd: 'አማራጮችን ይምረጡና ይጨምሩ',

  yourOrder: 'ትዕዛዝዎ',
  itemSingular: 'ዓይነት',
  itemPlural: 'ዓይነቶች',
  deliveringToRoom: 'በቀጥታ ወደ ክፍል ይደርሳል',
  cartEmpty: 'ቅርጫቱ ባዶ ነው',
  specialRequestsPh: 'ልዩ ጥያቄዎች…',
  subtotal: 'ንዑስ ድምር',
  tax15: 'ታክስ (15%)',
  total: 'ጠቅላላ ድምር',
  addNameOrNote: '+ ስም ወይም የማድረሻ ማስታወሻ ይጨምሩ (አማራጭ)',
  yourNameOpt: 'ስምዎ (አማራጭ)',
  allergiesOrRequestsPh: 'አለርጂ ወይም ልዩ ትዕዛዝ…',
  placingOrder: 'ትዕዛዝ በመላክ ላይ…',
  sendToRoom: 'ወደ ክፍል ላክ',
  placeOrder: 'ትዕዛዝ አስገባ',
  failedPlaceOrder: 'ትዕዛዙን መላክ አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
  viewOrder: 'ትዕዛዝ ይዩ',

  orderCancelled: 'ትዕዛዝ ተሰርዟል',
  orderPlaced: 'ትዕዛዝዎ ደርሷል!',
  orderNumber: 'ትዕዛዝ',
  orderProgress: 'የትዕዛዝ ሂደት',
  statusReceived: 'ተቀብሏል',
  statusPreparing: 'በመዘጋጀት ላይ',
  statusReady: 'ዝግጁ ነው',
  statusServed: 'ቀርቧል',
  orderReadyMsg: '🎉 ትዕዛዝዎ ዝግጁ ነው!',
  updatingLive: 'በየ 8 ሰከንዱ በቀጥታ ይታደሳል…',
  receipt: 'ደረሰኝ',
  orderMore: 'ተጨማሪ ይዘዙ',

  welcomeRoom: 'እንኳን ደህና መጡ · ክፍል',
  hotelInformation: 'የሆቴል መረጃ',
  freeGuestWifi: 'ነፃ የእንግዳ ዋይፋይ',
  network: 'ኔትወርክ',
  password: 'የይለፍ ቃል',
  copy: 'ቅዳ',
  copied: 'ተቀድቷል!',
  directCallReception: 'ቀጥታ ጥሪ እና ሪሴፕሽን',
  inRoomPhoneInfo: 'የክፍል ስልክ፡ 0 (ሪሴፕሽን) · 9 (የክፍል አገልግሎት) ይደውሉ',
  callDirect: 'በቀጥታ ይደውሉ',
  restaurantHoursTitle: 'የሬስቶራንት እና የክፍል አገልግሎት ሰዓታት',
  breakfastLunchHours: 'ቁርስ፡ 6:30 – 10:30 ጠዋት · ምሳ፡ 12:00 – 3:00 ከሰዓት',
  dinnerHours: 'እራት፡ 6:00 – 10:30 ማታ',
  browseMenuOrder: 'ሜኑውን ይመልከቱና ይዘዙ',
};

const FR: MenuStrings = {
  digitalMenu: 'Menu Numérique',
  table: 'Table',
  room: 'Chambre',
  roomService: 'Service en chambre',
  waiter: 'Serveur',
  notified: 'Notifié',
  callWaiter: 'Appeler un serveur',
  waiterNotified: 'Serveur prévenu !',
  order: 'Commande',
  hotelInfo: "Infos de l'hôtel",
  language: 'Langue',
  selectLanguage: 'Choisir la langue',
  autoTranslateDishes: 'Traduire automatiquement les plats et descriptions',
  translatingMenu: 'Traduction du menu…',

  searchPlaceholder: 'Rechercher un plat, un ingrédient…',
  open: 'Ouvert',
  kitchenName: 'Cuisine Bloom Addis',
  offerSingular: 'Offre',
  offerPlural: 'Offres',
  off: 'DE RÉDUCTION',
  bogo: '1 acheté = 1 offert',

  all: 'Tout',
  popular: 'Populaire',
  veg: 'Végé',
  vegan: 'Végan',
  halal: 'Halal',
  gf: 'Sans gluten',
  spicy: 'Épicé',
  saved: 'Favoris',
  allMenus: 'Tous les menus',
  sort: 'Trier',
  priceAsc: 'Prix ↑',
  priceDesc: 'Prix ↓',

  soldOut: 'Épuisé',
  hot: 'Pimenté',
  extraHot: 'Très fort',
  mild: 'Doux',
  medium: 'Moyen',
  special: 'Spécial',

  combosBundles: 'Menus & Formules',
  saveAmount: 'Économisez',
  chefsSpecials: 'Spécialités du Chef',
  viewAll: 'Tout voir',
  fullMenu: 'Menu Complet',
  filteredDishes: 'Plats filtrés',
  dishes: 'plats',
  seeAll: 'Voir tout',
  moreInCategory: 'de plus dans',
  resultsFor: 'pour',
  resultSingular: 'résultat',
  resultPlural: 'résultats',
  menuComingSoon: 'Menu bientôt disponible',
  askStaffSpecials: 'Demandez à notre équipe les plats du jour',
  noDishesMatch: 'Aucun plat ne correspond à votre filtre.',
  loadingMenu: 'Chargement du menu…',
  menuUnavailable: 'Menu indisponible',
  couldNotLoadMenu: "Impossible de charger le menu. Veuillez demander de l'aide au personnel.",
  tryAgain: 'Réessayer',

  chooseSizePortion: 'Choisir la taille / portion',
  required: 'Obligatoire',
  optional: 'Optionnel',
  pickOne: 'Choisir 1',
  upTo: "Jusqu'à",
  freshlyPrepared: 'Préparé frais',
  localIngredients: 'Ingrédients locaux',
  dietVegetarian: 'Végétarien',
  dietVegan: 'Végan',
  dietHalal: 'Halal',
  dietGlutenFree: 'Sans gluten',
  dietDairyFree: 'Sans lactose',
  dietNutFree: 'Sans noix',
  containsAllergens: 'Contient des allergènes',
  specialInstructionsOpt: 'Instructions spéciales (Optionnel)',
  specialInstructionsPh: 'ex. Moins épicé, sans oignons, sauce à part…',
  currentlyUnavailable: 'Actuellement indisponible',
  addToOrder: 'Ajouter à la commande',
  updateOrder: 'Mettre à jour',
  minShort: 'm',
  minFull: 'min',
  kcal: 'kcal',
  sizeLabel: 'Taille',
  favorite: 'Favori',
  chooseOptionsAdd: 'Choisir les options et ajouter',

  yourOrder: 'Votre Commande',
  itemSingular: 'article',
  itemPlural: 'articles',
  deliveringToRoom: 'Livraison directe en Chambre',
  cartEmpty: 'Le panier est vide',
  specialRequestsPh: 'Demandes spéciales…',
  subtotal: 'Sous-total',
  tax15: 'TVA (15%)',
  total: 'Total',
  addNameOrNote: '+ Ajouter un nom ou une note (optionnel)',
  yourNameOpt: 'Votre nom (optionnel)',
  allergiesOrRequestsPh: 'Allergies ou demandes spéciales…',
  placingOrder: 'Envoi de la commande…',
  sendToRoom: 'Envoyer en Chambre',
  placeOrder: 'Commander',
  failedPlaceOrder: "Échec de l'envoi. Veuillez réessayer.",
  viewOrder: 'Voir la commande',

  orderCancelled: 'Commande annulée',
  orderPlaced: 'Commande confirmée !',
  orderNumber: 'Commande',
  orderProgress: 'Suivi de commande',
  statusReceived: 'Reçue',
  statusPreparing: 'En préparation',
  statusReady: 'Prête',
  statusServed: 'Servie',
  orderReadyMsg: '🎉 Votre commande est prête !',
  updatingLive: 'Mise à jour en direct toutes les 8 secondes…',
  receipt: 'Reçu',
  orderMore: 'Commander plus',

  welcomeRoom: 'Bienvenue · Chambre',
  hotelInformation: "Informations de l'hôtel",
  freeGuestWifi: 'WiFi gratuit',
  network: 'Réseau',
  password: 'Mot de passe',
  copy: 'Copier',
  copied: 'Copié !',
  directCallReception: 'Appel direct & Réception',
  inRoomPhoneInfo: 'Téléphone chambre : Composez 0 (Réception) · Composez 9 (Room Service)',
  callDirect: 'Appeler directement',
  restaurantHoursTitle: 'Horaires du restaurant et room service',
  breakfastLunchHours: 'Petit-déjeuner : 6h30 – 10h30 · Déjeuner : 12h00 – 15h00',
  dinnerHours: 'Dîner : 18h00 – 22h30',
  browseMenuOrder: 'Parcourir le menu et commander',
};

const ES: MenuStrings = {
  digitalMenu: 'Menú Digital',
  table: 'Mesa',
  room: 'Habitación',
  roomService: 'Servicio a la habitación',
  waiter: 'Mesero',
  notified: 'Notificado',
  callWaiter: 'Llamar al mesero',
  waiterNotified: '¡Mesero notificado!',
  order: 'Pedido',
  hotelInfo: 'Info del hotel',
  language: 'Idioma',
  selectLanguage: 'Seleccionar idioma',
  autoTranslateDishes: 'Traducir automáticamente platos y descripciones',
  translatingMenu: 'Traduciendo menú…',

  searchPlaceholder: 'Buscar platos, ingredientes…',
  open: 'Abierto',
  kitchenName: 'Cocina Bloom Addis',
  offerSingular: 'Oferta',
  offerPlural: 'Ofertas',
  off: 'DE DESCUENTO',
  bogo: '2×1',

  all: 'Todo',
  popular: 'Popular',
  veg: 'Veg',
  vegan: 'Vegano',
  halal: 'Halal',
  gf: 'Sin gluten',
  spicy: 'Picante',
  saved: 'Favoritos',
  allMenus: 'Todos los menús',
  sort: 'Ordenar',
  priceAsc: 'Precio ↑',
  priceDesc: 'Precio ↓',

  soldOut: 'Agotado',
  hot: 'Picante',
  extraHot: 'Muy picante',
  mild: 'Suave',
  medium: 'Medio',
  special: 'Especial',

  combosBundles: 'Combos y Paquetes',
  saveAmount: 'Ahorra',
  chefsSpecials: 'Especiales del Chef',
  viewAll: 'Ver todo',
  fullMenu: 'Menú Completo',
  filteredDishes: 'Platos filtrados',
  dishes: 'platos',
  seeAll: 'Ver todo',
  moreInCategory: 'más en',
  resultsFor: 'para',
  resultSingular: 'resultado',
  resultPlural: 'resultados',
  menuComingSoon: 'Menú próximamente',
  askStaffSpecials: 'Pregunta a nuestro personal por los especiales del día',
  noDishesMatch: 'Ningún plato coincide con tu filtro.',
  loadingMenu: 'Cargando menú…',
  menuUnavailable: 'Menú no disponible',
  couldNotLoadMenu: 'No se pudo cargar el menú. Solicita asistencia al personal.',
  tryAgain: 'Intentar de nuevo',

  chooseSizePortion: 'Elegir tamaño / porción',
  required: 'Obligatorio',
  optional: 'Opcional',
  pickOne: 'Elige 1',
  upTo: 'Hasta',
  freshlyPrepared: 'Recién preparado',
  localIngredients: 'Ingredientes locales',
  dietVegetarian: 'Vegetariano',
  dietVegan: 'Vegano',
  dietHalal: 'Halal',
  dietGlutenFree: 'Sin gluten',
  dietDairyFree: 'Sin lácteos',
  dietNutFree: 'Sin frutos secos',
  containsAllergens: 'Contiene alérgenos',
  specialInstructionsOpt: 'Instrucciones especiales (Opcional)',
  specialInstructionsPh: 'ej. Menos picante, sin cebolla, salsa aparte…',
  currentlyUnavailable: 'No disponible actualmente',
  addToOrder: 'Añadir al pedido',
  updateOrder: 'Actualizar',
  minShort: 'm',
  minFull: 'min',
  kcal: 'kcal',
  sizeLabel: 'Tamaño',
  favorite: 'Favorito',
  chooseOptionsAdd: 'Elegir opciones y añadir',

  yourOrder: 'Tu Pedido',
  itemSingular: 'artículo',
  itemPlural: 'artículos',
  deliveringToRoom: 'Entrega directa en Habitación',
  cartEmpty: 'El carrito está vacío',
  specialRequestsPh: 'Peticiones especiales…',
  subtotal: 'Subtotal',
  tax15: 'Impuesto (15%)',
  total: 'Total',
  addNameOrNote: '+ Añadir nombre o nota de entrega (opcional)',
  yourNameOpt: 'Tu nombre (opcional)',
  allergiesOrRequestsPh: 'Alergias o peticiones especiales…',
  placingOrder: 'Enviando pedido…',
  sendToRoom: 'Enviar a Habitación',
  placeOrder: 'Realizar Pedido',
  failedPlaceOrder: 'No se pudo enviar el pedido. Inténtalo de nuevo.',
  viewOrder: 'Ver Pedido',

  orderCancelled: 'Pedido Cancelado',
  orderPlaced: '¡Pedido Realizado!',
  orderNumber: 'Pedido',
  orderProgress: 'Progreso del Pedido',
  statusReceived: 'Recibido',
  statusPreparing: 'Preparando',
  statusReady: 'Listo',
  statusServed: 'Servido',
  orderReadyMsg: '🎉 ¡Tu pedido está listo!',
  updatingLive: 'Actualizando en vivo cada 8 segundos…',
  receipt: 'Recibo',
  orderMore: 'Pedir Más',

  welcomeRoom: 'Bienvenido · Habitación',
  hotelInformation: 'Información del Hotel',
  freeGuestWifi: 'WiFi gratuito para huéspedes',
  network: 'Red',
  password: 'Contraseña',
  copy: 'Copiar',
  copied: '¡Copiado!',
  directCallReception: 'Llamada directa y Recepción',
  inRoomPhoneInfo: 'Teléfono de habitación: Marca 0 (Recepción) · Marca 9 (Servicio a la habitación)',
  callDirect: 'Llamar directo',
  restaurantHoursTitle: 'Horario del restaurante y room service',
  breakfastLunchHours: 'Desayuno: 6:30 – 10:30 AM · Almuerzo: 12:00 – 3:00 PM',
  dinnerHours: 'Cena: 6:00 – 10:30 PM',
  browseMenuOrder: 'Ver Menú y Pedir',
};

const PT: MenuStrings = {
  digitalMenu: 'Menu Digital',
  table: 'Mesa',
  room: 'Quarto',
  roomService: 'Serviço de Quarto',
  waiter: 'Garçom',
  notified: 'Notificado',
  callWaiter: 'Chamar Garçom',
  waiterNotified: 'Garçom notificado!',
  order: 'Pedido',
  hotelInfo: 'Info do Hotel',
  language: 'Idioma',
  selectLanguage: 'Selecionar idioma',
  autoTranslateDishes: 'Traduzir pratos e descrições automaticamente',
  translatingMenu: 'Traduzindo cardápio…',

  searchPlaceholder: 'Buscar pratos, ingredientes…',
  open: 'Aberto',
  kitchenName: 'Cozinha Bloom Addis',
  offerSingular: 'Oferta',
  offerPlural: 'Ofertas',
  off: 'DE DESCONTO',
  bogo: 'Leve 2, Pague 1',

  all: 'Tudo',
  popular: 'Popular',
  veg: 'Veg',
  vegan: 'Vegano',
  halal: 'Halal',
  gf: 'Sem glúten',
  spicy: 'Picante',
  saved: 'Favoritos',
  allMenus: 'Todos os menus',
  sort: 'Ordenar',
  priceAsc: 'Preço ↑',
  priceDesc: 'Preço ↓',

  soldOut: 'Esgotado',
  hot: 'Picante',
  extraHot: 'Muito picante',
  mild: 'Suave',
  medium: 'Médio',
  special: 'Especial',

  combosBundles: 'Combos e Pacotes',
  saveAmount: 'Economize',
  chefsSpecials: 'Especiais do Chef',
  viewAll: 'Ver tudo',
  fullMenu: 'Menu Completo',
  filteredDishes: 'Pratos filtrados',
  dishes: 'pratos',
  seeAll: 'Ver tudo',
  moreInCategory: 'mais em',
  resultsFor: 'para',
  resultSingular: 'resultado',
  resultPlural: 'resultados',
  menuComingSoon: 'Menu em breve',
  askStaffSpecials: 'Pergunte à nossa equipe sobre os especiais do dia',
  noDishesMatch: 'Nenhum prato corresponde ao seu filtro.',
  loadingMenu: 'Carregando menu…',
  menuUnavailable: 'Menu indisponível',
  couldNotLoadMenu: 'Não foi possível carregar o menu. Peça ajuda a um funcionário.',
  tryAgain: 'Tentar novamente',

  chooseSizePortion: 'Escolher tamanho / porção',
  required: 'Obrigatório',
  optional: 'Opcional',
  pickOne: 'Escolha 1',
  upTo: 'Até',
  freshlyPrepared: 'Preparado na hora',
  localIngredients: 'Ingredientes locais',
  dietVegetarian: 'Vegetariano',
  dietVegan: 'Vegano',
  dietHalal: 'Halal',
  dietGlutenFree: 'Sem glúten',
  dietDairyFree: 'Sem lactose',
  dietNutFree: 'Sem nozes',
  containsAllergens: 'Contém alérgenos',
  specialInstructionsOpt: 'Instruções especiais (Opcional)',
  specialInstructionsPh: 'ex. Menos picante, sem cebola, molho à parte…',
  currentlyUnavailable: 'Indisponível no momento',
  addToOrder: 'Adicionar ao pedido',
  updateOrder: 'Atualizar',
  minShort: 'm',
  minFull: 'min',
  kcal: 'kcal',
  sizeLabel: 'Tamanho',
  favorite: 'Favorito',
  chooseOptionsAdd: 'Escolher opções e adicionar',

  yourOrder: 'Seu Pedido',
  itemSingular: 'item',
  itemPlural: 'itens',
  deliveringToRoom: 'Entrega direta no Quarto',
  cartEmpty: 'O carrinho está vazio',
  specialRequestsPh: 'Pedidos especiais…',
  subtotal: 'Subtotal',
  tax15: 'Imposto (15%)',
  total: 'Total',
  addNameOrNote: '+ Adicionar nome ou nota de entrega (opcional)',
  yourNameOpt: 'Seu nome (opcional)',
  allergiesOrRequestsPh: 'Alergias ou pedidos especiais…',
  placingOrder: 'Enviando pedido…',
  sendToRoom: 'Enviar para o Quarto',
  placeOrder: 'Fazer Pedido',
  failedPlaceOrder: 'Falha ao enviar o pedido. Tente novamente.',
  viewOrder: 'Ver Pedido',

  orderCancelled: 'Pedido Cancelado',
  orderPlaced: 'Pedido Realizado!',
  orderNumber: 'Pedido',
  orderProgress: 'Andamento do Pedido',
  statusReceived: 'Recebido',
  statusPreparing: 'Preparando',
  statusReady: 'Pronto',
  statusServed: 'Servido',
  orderReadyMsg: '🎉 Seu pedido está pronto!',
  updatingLive: 'Atualizando ao vivo a cada 8 segundos…',
  receipt: 'Recibo',
  orderMore: 'Pedir Mais',

  welcomeRoom: 'Bem-vindo · Quarto',
  hotelInformation: 'Informações do Hotel',
  freeGuestWifi: 'WiFi gratuito para hóspedes',
  network: 'Rede',
  password: 'Senha',
  copy: 'Copiar',
  copied: 'Copiado!',
  directCallReception: 'Chamada direta e Recepção',
  inRoomPhoneInfo: 'Telefone do quarto: Disque 0 (Recepção) · Disque 9 (Serviço de Quarto)',
  callDirect: 'Ligar direto',
  restaurantHoursTitle: 'Horário do restaurante e serviço de quarto',
  breakfastLunchHours: 'Café da manhã: 6:30 – 10:30 · Almoço: 12:00 – 15:00',
  dinnerHours: 'Jantar: 18:00 – 22:30',
  browseMenuOrder: 'Explorar Menu e Pedir',
};

const ZH: MenuStrings = {
  digitalMenu: '电子菜单',
  table: '桌号',
  room: '房间',
  roomService: '客房送餐',
  waiter: '呼叫服务员',
  notified: '已通知',
  callWaiter: '呼叫服务员',
  waiterNotified: '已通知服务员！',
  order: '订单',
  hotelInfo: '酒店信息',
  language: '语言',
  selectLanguage: '选择语言',
  autoTranslateDishes: '自动翻译菜品名称与描述',
  translatingMenu: '正在翻译菜单…',

  searchPlaceholder: '搜索菜品、食材…',
  open: '营业中',
  kitchenName: 'Bloom Addis 厨房',
  offerSingular: '优惠',
  offerPlural: '项优惠',
  off: '优惠',
  bogo: '买一送一',

  all: '全部',
  popular: '热门',
  veg: '素食',
  vegan: '纯素',
  halal: '清真',
  gf: '无麸质',
  spicy: '辣味',
  saved: '收藏',
  allMenus: '全部菜单',
  sort: '排序',
  priceAsc: '价格 ↑',
  priceDesc: '价格 ↓',

  soldOut: '已售罄',
  hot: '辣',
  extraHot: '特辣',
  mild: '微辣',
  medium: '中辣',
  special: '特惠',

  combosBundles: '套餐组合',
  saveAmount: '立省',
  chefsSpecials: '主厨推荐',
  viewAll: '查看全部',
  fullMenu: '完整菜单',
  filteredDishes: '筛选菜品',
  dishes: '道菜',
  seeAll: '查看全部',
  moreInCategory: '更多在',
  resultsFor: '匹配',
  resultSingular: '条结果',
  resultPlural: '条结果',
  menuComingSoon: '菜单即将推出',
  askStaffSpecials: '请向工作人员咨询今日特色菜',
  noDishesMatch: '没有符合筛选条件的菜品。',
  loadingMenu: '正在加载菜单…',
  menuUnavailable: '菜单暂不可用',
  couldNotLoadMenu: '无法加载菜单，请联系工作人员协助。',
  tryAgain: '重试',

  chooseSizePortion: '选择份量 / 规格',
  required: '必选',
  optional: '可选',
  pickOne: '选 1 项',
  upTo: '最多选',
  freshlyPrepared: '新鲜现做',
  localIngredients: '本地食材',
  dietVegetarian: '素食',
  dietVegan: '纯素',
  dietHalal: '清真',
  dietGlutenFree: '无麸质',
  dietDairyFree: '无乳制品',
  dietNutFree: '无坚果',
  containsAllergens: '含有过敏原',
  specialInstructionsOpt: '特殊要求（可选）',
  specialInstructionsPh: '例如：少辣、不放洋葱、酱汁另放…',
  currentlyUnavailable: '暂不可点',
  addToOrder: '加入订单',
  updateOrder: '更新',
  minShort: '分',
  minFull: '分钟',
  kcal: '千卡',
  sizeLabel: '规格',
  favorite: '收藏',
  chooseOptionsAdd: '选择规格并加入',

  yourOrder: '您的订单',
  itemSingular: '项',
  itemPlural: '项',
  deliveringToRoom: '直接送达房间',
  cartEmpty: '购物车为空',
  specialRequestsPh: '特殊要求…',
  subtotal: '小计',
  tax15: '税费 (15%)',
  total: '总计',
  addNameOrNote: '+ 添加姓名或送餐备注（可选）',
  yourNameOpt: '您的姓名（可选）',
  allergiesOrRequestsPh: '过敏信息或特殊要求…',
  placingOrder: '正在提交订单…',
  sendToRoom: '送至房间',
  placeOrder: '提交订单',
  failedPlaceOrder: '下单失败，请重试。',
  viewOrder: '查看订单',

  orderCancelled: '订单已取消',
  orderPlaced: '下单成功！',
  orderNumber: '订单号',
  orderProgress: '订单进度',
  statusReceived: '已接单',
  statusPreparing: '制作中',
  statusReady: '已备好',
  statusServed: '已送达',
  orderReadyMsg: '🎉 您的餐点已准备好！',
  updatingLive: '每 8 秒实时更新…',
  receipt: '小票明细',
  orderMore: '继续点餐',

  welcomeRoom: '欢迎 · 房间',
  hotelInformation: '酒店信息',
  freeGuestWifi: '免费宾客 WiFi',
  network: '网络名称',
  password: '密码',
  copy: '复制',
  copied: '已复制！',
  directCallReception: '直拨电话与前台',
  inRoomPhoneInfo: '房间内线电话：拨 0（前台）· 拨 9（客房送餐）',
  callDirect: '直接拨打',
  restaurantHoursTitle: '餐厅及客房送餐营业时间',
  breakfastLunchHours: '早餐：6:30 – 10:30 · 午餐：12:00 – 15:00',
  dinnerHours: '晚餐：18:00 – 22:30',
  browseMenuOrder: '浏览菜单并点餐',
};

export const MENU_UI_STRINGS: Record<MenuLang, MenuStrings> = {
  en: EN,
  ar: AR,
  am: AM,
  fr: FR,
  es: ES,
  pt: PT,
  zh: ZH,
};

// ─── Offline Dictionary for Categories, Allergens & Popular Menu Items ────────
// Normalized lowercase key -> localized map
type PartialTranslations = Partial<Record<Exclude<MenuLang, 'en'>, string>>;

const BUILTIN_TERM_DICT: Record<string, PartialTranslations> = {
  // Categories
  'breakfast': {
    ar: 'الإفطار', am: 'ቁርስ', fr: 'Petit-déjeuner', es: 'Desayuno', pt: 'Café da Manhã', zh: '早餐',
  },
  'starters': {
    ar: 'المقبلات', am: 'መክሰስ', fr: 'Entrées', es: 'Entrantes', pt: 'Entradas', zh: '开胃菜',
  },
  'appetizers': {
    ar: 'المقبلات', am: 'መክሰስ', fr: 'Entrées', es: 'Aperitivos', pt: 'Aperitivos', zh: '前菜',
  },
  'main course': {
    ar: 'الأطباق الرئيسية', am: 'ዋና ምግብ', fr: 'Plats Principaux', es: 'Platos Principales', pt: 'Pratos Principais', zh: '主菜',
  },
  'mains': {
    ar: 'الأطباق الرئيسية', am: 'ዋና ምግብ', fr: 'Plats', es: 'Principales', pt: 'Principais', zh: '主菜',
  },
  'grills': {
    ar: 'المشويات', am: 'ጥብስ', fr: 'Grillades', es: 'Parrillas', pt: 'Grelhados', zh: '烧烤',
  },
  'grill': {
    ar: 'المشويات', am: 'ጥብስ', fr: 'Grillades', es: 'Parrilla', pt: 'Grelhados', zh: '烧烤',
  },
  'vegan': {
    ar: 'نباتي صرف', am: 'የጾም (ቪጋን)', fr: 'Végan', es: 'Vegano', pt: 'Vegano', zh: '纯素',
  },
  'vegetarian': {
    ar: 'نباتي', am: 'ቬጀቴሪያን', fr: 'Végétarien', es: 'Vegetariano', pt: 'Vegetariano', zh: '素食',
  },
  'desserts': {
    ar: 'الحلويات', am: 'ጣፋጭ ምግቦች', fr: 'Desserts', es: 'Postres', pt: 'Sobremesas', zh: '甜点',
  },
  'beverages': {
    ar: 'المشروبات', am: 'መጠጦች', fr: 'Boissons', es: 'Bebidas', pt: 'Bebidas', zh: '饮品',
  },
  'drinks': {
    ar: 'المشروبات', am: 'መጠጦች', fr: 'Boissons', es: 'Bebidas', pt: 'Bebidas', zh: '饮料',
  },
  'salads': {
    ar: 'السلطات', am: 'ሰላጣዎች', fr: 'Salades', es: 'Ensaladas', pt: 'Saladas', zh: '沙拉',
  },
  'soups': {
    ar: 'الشوربات', am: 'ሾርባዎች', fr: 'Soupes', es: 'Sopas', pt: 'Sopas', zh: '汤类',
  },
  'sides': {
    ar: 'الأطباق الجانبية', am: 'ተጨማሪ ምግቦች', fr: 'Accompagnements', es: 'Guarniciones', pt: 'Acompanhamentos', zh: '配菜',
  },
  'coffee & tea': {
    ar: 'القهوة والشاي', am: 'ቡና እና ሻይ', fr: 'Café & Thé', es: 'Café y Té', pt: 'Café e Chá', zh: '咖啡与茶',
  },
  'ethiopian': {
    ar: 'الأطباق الإثيوبية', am: 'የኢትዮጵያ ምግብ', fr: 'Cuisine Éthiopienne', es: 'Comida Etíope', pt: 'Culinária Etíope', zh: '埃塞俄比亚菜',
  },
  'specials': {
    ar: 'أطباق خاصة', am: 'ልዩ ምግቦች', fr: 'Spécialités', es: 'Especiales', pt: 'Especiais', zh: '特色推荐',
  },
  'kids menu': {
    ar: 'قائمة الأطفال', am: 'የልጆች ሜኑ', fr: 'Menu Enfant', es: 'Menú Infantil', pt: 'Menu Infantil', zh: '儿童菜单',
  },
  'bakery': {
    ar: 'المخبوزات', am: 'ዳቦ እና ኬክ', fr: 'Boulangerie', es: 'Panadería', pt: 'Padaria', zh: '烘焙面包',
  },
  'seafood': {
    ar: 'المأكولات البحرية', am: 'የባህር ምግቦች', fr: 'Fruits de mer', es: 'Mariscos', pt: 'Frutos do mar', zh: '海鲜',
  },
  'pasta': {
    ar: 'الباستا', am: 'ፓስታ', fr: 'Pâtes', es: 'Pasta', pt: 'Massas', zh: '意面',
  },
  'pizza': {
    ar: 'البيتزا', am: 'ፒዛ', fr: 'Pizza', es: 'Pizza', pt: 'Pizza', zh: '披萨',
  },
  'sandwiches & burgers': {
    ar: 'السندويشات والبرجر', am: 'ሳንድዊች እና በርገር', fr: 'Sandwichs & Burgers', es: 'Sándwiches y Hamburguesas', pt: 'Sanduíches e Hambúrgueres', zh: '三明治与汉堡',
  },

  // Common category descriptions
  'morning selections': {
    ar: 'مختارات الصباح', am: 'የጠዋት ምርጫዎች', fr: 'Sélections du matin', es: 'Selecciones de la mañana', pt: 'Seleções da manhã', zh: '晨间精选',
  },
  'morning favourites served 6:30 – 11:00 am': {
    ar: 'مختارات الصباح تُقدّم من 6:30 حتى 11:00 صباحاً',
    am: 'የጠዋት ተወዳጅ ምግቦች ከ6:30 – 11:00 ጠዋት ይቀርባሉ',
    fr: 'Classiques du matin servis de 6h30 à 11h00',
    es: 'Favoritos de la mañana servidos de 6:30 a 11:00 AM',
    pt: 'Favoritos da manhã servidos das 6h30 às 11h00',
    zh: '晨间人气早餐 · 供应时间 6:30 – 11:00',
  },

  // Named menus / schedules
  'all-day dining menu': {
    ar: 'قائمة الطعام طوال اليوم', am: 'የሙሉ ቀን የምግብ ሜኑ', fr: 'Menu toute la journée', es: 'Menú todo el día', pt: 'Menu o dia todo', zh: '全日制菜单',
  },
  'breakfast menu': {
    ar: 'قائمة الإفطار', am: 'የቁርስ ሜኑ', fr: 'Menu Petit-déjeuner', es: 'Menú de Desayuno', pt: 'Menu de Café da Manhã', zh: '早餐菜单',
  },
  'lunch menu': {
    ar: 'قائمة الغداء', am: 'የምሳ ሜኑ', fr: 'Menu Déjeuner', es: 'Menú de Almuerzo', pt: 'Menu de Almoço', zh: '午餐菜单',
  },
  'dinner menu': {
    ar: 'قائمة العشاء', am: 'የእራት ሜኑ', fr: 'Menu Dîner', es: 'Menú de Cena', pt: 'Menu de Jantar', zh: '晚餐菜单',
  },
  'room service menu': {
    ar: 'قائمة خدمة الغرف', am: 'የክፍል አገልግሎት ሜኑ', fr: 'Menu Service en Chambre', es: 'Menú Servicio a la Habitación', pt: 'Menu Serviço de Quarto', zh: '客房送餐菜单',
  },

  // Common Ethiopian & hotel breakfast / signature dishes
  'ful medames': {
    ar: 'فول مدمس', am: 'ፉል መዳመስ', fr: 'Foul Modammas', es: 'Ful Medames', pt: 'Ful Medames', zh: '埃及炖蚕豆 (Ful Medames)',
  },
  'firfir': {
    ar: 'فرفر إثيوبي', am: 'ፍርፍር', fr: 'Firfir', es: 'Firfir', pt: 'Firfir', zh: '埃塞俄比亚炒英吉拉 (Firfir)',
  },
  'chechebsa': {
    ar: 'تشتشبسا', am: 'ጨጨብሳ', fr: 'Chechebsa', es: 'Chechebsa', pt: 'Chechebsa', zh: '香料蜂蜜千层饼 (Chechebsa)',
  },
  'eggs benedict': {
    ar: 'بيض بينديكت', am: 'ኤግስ ቤኔዲክት', fr: 'Œufs Bénédicte', es: 'Huevos Benedict', pt: 'Ovos Benedict', zh: '班尼迪克蛋',
  },
  'addis fruit platter': {
    ar: 'طبق فواكه أديس', am: 'የአዲስ የፍራፍሬ ሳህን', fr: 'Assiette de Fruits d’Addis', es: 'Plato de Frutas de Addis', pt: 'Prato de Frutas de Addis', zh: '亚的斯时令水果拼盘',
  },
  'genfo porridge': {
    ar: 'عصيدة غينفو', am: 'ገንፎ', fr: 'Porridge Genfo', es: 'Gachas Genfo', pt: 'Mingau Genfo', zh: '传统大麦糊 (Genfo)',
  },
  'kategna crispy injera': {
    ar: 'كاتيجنا إنجيرا مقرمشة', am: 'ቃጠኛ ክሪስፒ እንጀራ', fr: 'Kategna Injera Croustillant', es: 'Injera Crujiente Kategna', pt: 'Injera Crocante Kategna', zh: '香脆烤英吉拉 (Kategna)',
  },
  'ethiopian breakfast': {
    ar: 'إفطار إثيوبي', am: 'የኢትዮጵያ ቁርስ', fr: 'Petit-déjeuner Éthiopien', es: 'Desayuno Etíope', pt: 'Café da Manhã Etíope', zh: '埃塞俄比亚传统早餐',
  },
  'continental breakfast': {
    ar: 'إفطار كونتيننتال', am: 'ኮንቲኔንታል ቁርስ', fr: 'Petit-déjeuner Continental', es: 'Desayuno Continental', pt: 'Café da Manhã Continental', zh: '欧陆式早餐',
  },
  'doro wat': {
    ar: 'دورو وات (دجاج إثيوبي)', am: 'ዶሮ ወጥ', fr: 'Doro Wat (Poulet épicé)', es: 'Doro Wat', pt: 'Doro Wat', zh: '埃塞辣炖鸡 (Doro Wat)',
  },
  'shiro': {
    ar: 'شيرو إثيوبي', am: 'ሽሮ', fr: 'Shiro', es: 'Shiro', pt: 'Shiro', zh: '埃塞鹰嘴豆泥炖菜 (Shiro)',
  },
  'beyaynetu': {
    ar: 'بيايينيتو (تشكيلة نباتية)', am: 'በያይነቱ', fr: 'Beyaynetu', es: 'Beyaynetu', pt: 'Beyaynetu', zh: '埃塞素食拼盘 (Beyaynetu)',
  },
  'slow-cooked fava beans with spiced butter, a boiled egg, and warm injera': {
    ar: 'فول مطهو ببطء مع الزبدة المتبلة وبيضة مسلوقة وإنجيرا دافئة',
    am: 'በዝግታ የበሰለ ፉል ከቅመም ቅቤ፣ የተቀቀለ እንቁላልና ሞቅ ያለ እንጀራ ጋር',
    fr: 'Fèves mijotées au beurre épicé, œuf dur et injera chaud',
    es: 'Habas cocidas a fuego lento con mantequilla especiada, huevo cocido e injera tibia',
    pt: 'Favas cozidas lentamente com manteiga temperada, ovo cozido e injera quente',
    zh: '慢炖蚕豆配香料黄油、水煮蛋和温热英吉拉饼',
  },
  'shredded injera sautéed in rich berbere sauce with clarified butter': {
    ar: 'إنجيرا مقطعة ومقلية بصلصة البيربيري الغنية مع الزبدة المصفاة',
    am: 'በበርበሬ ስጎና በነጠረ ቅቤ የተሰራ ጣፋጭ ፍርፍር',
    fr: 'Injera émincé sauté dans une riche sauce berbéré au beurre clarifié',
    es: 'Injera desmenuzada salteada en rica salsa berbere con mantequilla clarificada',
    pt: 'Injera desfiada salteada em rico molho berbere com manteiga clarificada',
    zh: '撕碎英吉拉配浓郁柏柏尔辣酱与澄清黄油翻炒',
  },
  'layered flatbread with mitmita spice and honey butter — a harar classic': {
    ar: 'خبز مسطح متعدد الطبقات مع بهارات الميتميتا وزبدة العسل — طبق هرر الكلاسيكي',
    am: 'በሚጥሚጣ እና በማር ቅቤ የተሰራ ባለብዙ ንብርብር ጨጨብሳ — የሐረር ልዩ ምግብ',
    fr: 'Pain plat feuilleté aux épices mitmita et beurre au miel — un classique de Harar',
    es: 'Pan plano en capas con especia mitmita y mantequilla de miel — un clásico de Harar',
    pt: 'Pão achatado em camadas com tempero mitmita e manteiga de mel — clássico de Harar',
    zh: '多层烤饼配米特米塔香料与蜂蜜黄油——哈勒尔经典美食',
  },
  'toasted crispy injera brushed with spiced nitir kibbe and mitmita': {
    ar: 'إنجيرا مقرمشة محمصة مدهونة بـ نيتير كيبي المتبل والميتميتا',
    am: 'በንጥር ቅቤ እና በሚጥሚጣ የተቀባ ጥብስ ክሪስፒ እንጀራ (ቃጠኛ)',
    fr: 'Injera croustillant grillé badigeonné de beurre épicé nitir kibbe et mitmita',
    es: 'Injera crujiente tostada pincelada con nitir kibbe especiado y mitmita',
    pt: 'Injera crocante torrada pincelada com nitir kibbe temperado e mitmita',
    zh: '烤酥脆英吉拉刷上香料澄清黄油与米特米塔辣粉',
  },

  // Allergens
  'gluten': { ar: 'الغلوتين', am: 'ግሉተን', fr: 'Gluten', es: 'Gluten', pt: 'Glúten', zh: '麸质' },
  'dairy': { ar: 'الألبان', am: 'የወተት ተዋጽኦ', fr: 'Produits laitiers', es: 'Lácteos', pt: 'Laticínios', zh: '乳制品' },
  'eggs': { ar: 'البيض', am: 'እንቁላል', fr: 'Œufs', es: 'Huevos', pt: 'Ovos', zh: '蛋类' },
  'nuts': { ar: 'المكسرات', am: 'ለውዝ', fr: 'Fruits à coque', es: 'Frutos secos', pt: 'Nozes', zh: '坚果' },
  'shellfish': { ar: 'المحار والقشريات', am: 'ሼልፊሽ', fr: 'Crustacés', es: 'Mariscos', pt: 'Frutos do mar', zh: '甲壳类海鲜' },
  'soy': { ar: 'الصويا', am: 'አኩሪ አተር', fr: 'Soja', es: 'Soja', pt: 'Soja', zh: '大豆' },
  'sesame': { ar: 'السمسم', am: 'ሰሊጥ', fr: 'Sésame', es: 'Sésamo', pt: 'Gergelim', zh: '芝麻' },
  'mustard': { ar: 'الخردل', am: 'ሰናፍጭ', fr: 'Moutarde', es: 'Mostaza', pt: 'Mostarda', zh: '芥末' },

  // Common sizes / portions
  'small': { ar: 'صغير', am: 'ትንሽ', fr: 'Petit', es: 'Pequeño', pt: 'Pequeno', zh: '小份' },
  'regular': { ar: 'عادي', am: 'መደበኛ', fr: 'Standard', es: 'Regular', pt: 'Normal', zh: '标准份' },
  'large': { ar: 'كبير', am: 'ትልቅ', fr: 'Grand', es: 'Grande', pt: 'Grande', zh: '大份' },
  'half': { ar: 'نصف', am: 'ግማሽ', fr: 'Demi', es: 'Media', pt: 'Meia', zh: '半份' },
  'full': { ar: 'كامل', am: 'ሙሉ', fr: 'Entier', es: 'Completa', pt: 'Inteira', zh: '整份' },
  'single': { ar: 'فردي', am: 'ነጠላ', fr: 'Simple', es: 'Individual', pt: 'Individual', zh: '单份' },
  'double': { ar: 'مزدوج', am: 'ድርብ', fr: 'Double', es: 'Doble', pt: 'Duplo', zh: '双份' },
};

// ─── Persistent Translation Cache ─────────────────────────────────────────────
type TxCache = Partial<Record<MenuLang, Record<string, string>>>;

export function loadTxCache(): TxCache {
  try {
    const raw = localStorage.getItem(TX_CACHE_KEY);
    return raw ? (JSON.parse(raw) as TxCache) : {};
  } catch {
    return {};
  }
}

export function saveTxCache(cache: TxCache) {
  try {
    // Keep cache compact so localStorage stays healthy
    localStorage.setItem(TX_CACHE_KEY, JSON.stringify(cache));
  } catch { /* ignore quota errors */ }
}

/**
 * Resolve a dynamic string synchronously using:
 * 1) Built-in offline dictionary (categories, allergens, popular dishes)
 * 2) Cached auto-translation (if autoTranslate is enabled)
 * 3) Original text fallback
 */
export function resolveDynamicText(
  text: string | null | undefined,
  lang: MenuLang,
  cache: TxCache,
  autoTranslate: boolean,
): string {
  if (!text) return '';
  if (lang === 'en') return text;
  const trimmed = text.trim();
  if (!trimmed) return text;

  const dictHit = BUILTIN_TERM_DICT[trimmed.toLowerCase()]?.[lang];
  if (dictHit) return dictHit;

  if (autoTranslate) {
    const cached = cache[lang]?.[trimmed];
    if (cached) return cached;
  }

  return text;
}

function shouldSkipAutoTx(text: string): boolean {
  const t = text.trim();
  if (!t || t.length < 2) return true;
  if (/^[\d\s.,:$€£%+/\-–—]+$/.test(t)) return true; // numbers / prices / punctuation only
  return false;
}

function toApiLangCode(lang: MenuLang): string {
  return lang === 'zh' ? 'zh-CN' : lang;
}

async function fetchGoogleTx(text: string, targetLang: MenuLang, signal?: AbortSignal): Promise<string | null> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const tl = toApiLangCode(targetLang);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    // Response shape: [[[translatedChunk, origChunk, ...], ...], ...]
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const joined = data[0]
        .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('')
        .trim();
      return joined || null;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function fetchMyMemoryTx(text: string, targetLang: MenuLang, signal?: AbortSignal): Promise<string | null> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const tl = toApiLangCode(targetLang);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(tl)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const tx = data?.responseData?.translatedText;
    return typeof tx === 'string' && tx.trim() && data?.responseStatus === 200 ? tx.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function fetchSingleTranslation(text: string, targetLang: MenuLang, signal?: AbortSignal): Promise<string | null> {
  const primary = await fetchGoogleTx(text, targetLang, signal);
  if (primary) return primary;
  if (signal?.aborted) return null;
  return fetchMyMemoryTx(text, targetLang, signal);
}

/**
 * Translate a list of dynamic menu texts into `targetLang` using cached auto-translation.
 * Runs chunks concurrently and streams each completed batch immediately via `onBatch`
 * so visible menu items update in ~300ms instead of waiting for the entire catalog.
 */
export async function translateMissingTexts(
  texts: string[],
  targetLang: MenuLang,
  existingCache: TxCache,
  options?: {
    signal?: AbortSignal;
    onBatch?: (entries: Record<string, string>) => void;
  },
): Promise<Record<string, string>> {
  if (targetLang === 'en') return {};

  const signal = options?.signal;
  const onBatch = options?.onBatch;
  const langCache = existingCache[targetLang] ?? {};

  // Preserve input order so prioritized (visible) items translate first
  const seen = new Set<string>();
  const uniqueMissing: string[] = [];
  for (const raw of texts) {
    const t = raw?.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    if (shouldSkipAutoTx(t)) continue;
    if (BUILTIN_TERM_DICT[t.toLowerCase()]?.[targetLang]) continue;
    if (langCache[t]) continue;
    uniqueMissing.push(t);
  }

  if (uniqueMissing.length === 0) return {};

  const results: Record<string, string> = {};
  const SEP = '\n[[#]]\n';
  const CHUNK_SIZE = 16;
  const CONCURRENCY = 4;

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueMissing.length; i += CHUNK_SIZE) {
    chunks.push(uniqueMissing.slice(i, i + CHUNK_SIZE));
  }

  let cursor = 0;
  const processChunk = async (chunk: string[]) => {
    if (signal?.aborted) return;
    const batchResults: Record<string, string> = {};

    if (chunk.length === 1) {
      const tx = await fetchSingleTranslation(chunk[0], targetLang, signal);
      if (tx) batchResults[chunk[0]] = tx;
    } else {
      const sanitized = chunk.map(s => s.replace(/\s+/g, ' ').trim());
      const joined = sanitized.join(SEP);
      const batchTx = await fetchGoogleTx(joined, targetLang, signal);

      let aligned = false;
      if (batchTx) {
        const parts = batchTx.split(/\n?\s*\[\[\s*#\s*\]\]\s*\n?/);
        if (parts.length === chunk.length) {
          aligned = true;
          chunk.forEach((orig, idx) => {
            const val = parts[idx]?.trim();
            if (val) batchResults[orig] = val;
          });
        }
      }

      if (!aligned && !signal?.aborted) {
        const settled = await Promise.all(
          chunk.map(async orig => [orig, await fetchSingleTranslation(orig, targetLang, signal)] as const)
        );
        for (const [orig, val] of settled) {
          if (val) batchResults[orig] = val;
        }
      }
    }

    if (!signal?.aborted && Object.keys(batchResults).length > 0) {
      Object.assign(results, batchResults);
      onBatch?.(batchResults);
    }
  };

  const workers = Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, async () => {
    while (!signal?.aborted) {
      const idx = cursor++;
      if (idx >= chunks.length) break;
      await processChunk(chunks[idx]);
    }
  });

  await Promise.all(workers);
  return results;
}
