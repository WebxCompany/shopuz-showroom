/* Общие данные для RU и UZ. Цена в сумах, без пробелов.
   Укажите имя получателя в Telegram без @. Пустая строка включает режим просмотра. */
const SHOP = {
  brand: "ShopUz",
  telegram: "",
  // В подборке используются ID товаров в порядке показа.
  look: [1, 2, 3],
  categories: {
    wear:   ["Одежда", "Kiyim"],
    beauty: ["Косметика", "Kosmetika"],
    flower: ["Цветы", "Gullar"]
  },
  items: [
    {id: 1, category: "wear", price: 189000, image: "1.webp", sizes: ["XS","S","M","L","XL"],
      title: ["Летнее платье", "Yozgi ko‘ylak"],
      text: ["Белое летнее платье свободного кроя с глубоким V-образным вырезом и завязками на плечах.", "Erkin bichimli oq yozgi ko‘ylak. Yoqasi V shaklida, yelkalarida bog‘ichlari bor."]},
    {id: 2, category: "beauty", price: 79000, image: "2.webp",
      title: ["Помада", "Lab bo‘yog‘i"],
      text: ["Тёплый коралловый оттенок с лёгким блеском. В чёрном футляре с золотистой отделкой.", "Yengil jilvali, iliq marjon rang. Qora g‘ilofi oltinrang bezakli."]},
    {id: 3, category: "flower", price: 349000, image: "3.webp",
      title: ["Букет из 11 роз", "11 ta atirgul"],
      text: ["Розы двух оттенков, от нежно-розового до кораллового. Стебли перевязаны лентой цвета слоновой кости.", "Och pushti va marjon rangli atirgullar. Poyalari qaymoqrang tasma bilan bog‘langan."]},
    {id: 4, category: "wear", price: 249000, image: "4.webp",
      title: ["Кожаная сумка", "Charm sumka"],
      text: ["Сумка шоколадного цвета с короткой ручкой. На клапане золотистая застёжка.", "Kalta tutqichli shokolad rang sumka. Qopqog‘ida oltinrang taqilma bor."]},
    {id: 5, category: "beauty", price: 299000, image: "5.webp",
      title: ["Духи, 50 мл", "Atir, 50 ml"],
      text: ["Прозрачный стеклянный флакон с распылителем и круглой чёрной крышкой. Объём 50 мл.", "Dumaloq qora qopqoqli shaffof shisha idish. Purkagichli, hajmi 50 ml."]},
    {id: 6, category: "wear", price: 279000, image: "6.webp", sizes: ["36","37","38","39","40"],
      title: ["Кроссовки", "Krossovka"],
      text: ["Низкие кроссовки молочного цвета с бежевыми вставками. Плоские шнурки в тон верху.", "Bej rangli detallari bor sutrang past krossovka. Yassi bog‘ichlari ustki qismi bilan bir xil rangda."]},
    {id: 7, category: "flower", price: 229000, image: "7.webp",
      title: ["Букет тюльпанов", "Lola guldastasi"],
      text: ["Розовые тюльпаны с длинными стеблями и закрытыми бутонами. Лента в тон лепесткам.", "Uzun poyali pushti lolalar, g‘unchalari hali ochilmagan. Tasma gulbarglar rangida."]},
    {id: 8, category: "beauty", price: 129000, image: "8.webp",
      title: ["Крем для лица", "Yuz kremi"],
      text: ["Крем с густой текстурой в матовой баночке с широким горлышком и золотистой крышкой.", "Quyuq krem. Keng og‘izli xira shisha idishda, qopqog‘i oltinrang."]},
    {id: 9, category: "wear", price: 359000, image: "9.webp", sizes: ["XS","S","M","L","XL"],
      title: ["Женская куртка", "Ayollar kurtkasi"],
      text: ["Укороченная бежевая куртка с отложным воротником. Два накладных кармана и контрастные пуговицы.", "Qaytarma yoqali kalta bej kurtka. Ikkita qoplama cho‘ntagi va to‘q rangli tugmalari bor."]},
    {id: 10, category: "flower", price: 279000, image: "10.webp",
      title: ["Сборный букет", "Aralash guldasta"],
      text: ["Белые пионы, персиковые ранункулюсы и веточки душистого горошка в светлой бумаге.", "Oq sallagullar, shaftoli rangli ranunkulyuslar va xushbo‘y no‘xat gullari och rangli qog‘ozga o‘ralgan."]},
    {id: 11, category: "beauty", price: 69000, image: "11.webp",
      title: ["Гель для умывания", "Yuz yuvish geli"],
      text: ["Прозрачный гель для умывания во флаконе с помпой.", "Pompa dozatorli idishdagi shaffof yuz yuvish geli."]},
    {id: 12, category: "flower", price: 119000, image: "12.webp",
      title: ["Монстера", "Monstera"],
      text: ["Комнатное растение с крупными резными листьями в терракотовом горшке.", "Terrakota tuvakdagi yirik, o‘yma bargli xona o‘simligi."]}
  ]
};
