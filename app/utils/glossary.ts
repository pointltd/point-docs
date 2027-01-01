// Short explanations shown when a reader hovers or taps a term (`:term[...]{id="..."}` in the content).
// Keep each text to one or two plain sentences. The full entry lives on the glossary page of each language,
// under the same `id` (`/<lang>/help/glossary#<id>`), so write both together.
export type GlossaryLang = 'en' | 'ru' | 'tg'

export const glossary: Record<string, Record<GlossaryLang, string>> = {
  point: {
    en: 'A point is one place where you work: a shop, a store, a warehouse or a cafe. Each point has its own stock, cash desk and sales.',
    ru: 'Точка — это одно место, где вы работаете: магазин, склад или кафе. У каждой точки свой склад, своя касса и свои продажи.',
    tg: 'Нуқта — як ҷоест, ки шумо дар он кор мекунед: мағоза, анбор ё қаҳвахона. Ҳар нуқта анбор, касса ва фурӯшҳои худро дорад.',
  },
  vat: {
    en: 'VAT (value added tax) is a tax that is part of the price of goods. If your business charges VAT, Partha shows it on receipts.',
    ru: 'НДС (налог на добавленную стоимость) — налог, который входит в цену товара. Если ваш бизнес платит НДС, Partha показывает его на чеках.',
    tg: 'ААИ (андоз аз арзиши иловашуда) — андозест, ки ба нархи мол дохил мешавад. Агар тиҷорати шумо ААИ мепардозад, Partha онро дар чекҳо нишон медиҳад.',
  },
  draft: {
    en: 'A draft is a document you have started but not finished. It changes nothing in your stock until you complete it.',
    ru: 'Черновик — это документ, который вы начали, но не закончили. Пока вы его не проведёте, остатки не меняются.',
    tg: 'Пешнавис ҳуҷҷатест, ки шумо оғоз кардаед, вале ба охир нарасондаед. То анҷом додани он бақияи мол тағйир намеёбад.',
  },
  stock: {
    en: 'Stock is the goods you have on hand, counted for each point.',
    ru: 'Остатки — это товар, который у вас есть в наличии, отдельно по каждой точке.',
    tg: 'Бақияи мол — молест, ки шумо дар даст доред, барои ҳар нуқта алоҳида ҳисоб карда мешавад.',
  },
  cost: {
    en: 'Cost is what a product cost you to get, for example the price you paid the supplier. Partha uses it to show your profit.',
    ru: 'Себестоимость — это сколько товар обошёлся вам, например цена, которую вы заплатили поставщику. По ней Partha показывает вашу прибыль.',
    tg: 'Таннарх — ин ҳамон аст, ки мол ба шумо чанд пул афтод, масалан нархе, ки ба таъминкунанда додаед. Partha аз рӯи он фоидаи шуморо нишон медиҳад.',
  },
  debt: {
    en: 'A debt is money you owe a supplier for goods you received. It goes down with each payment you record.',
    ru: 'Долг — это деньги, которые вы должны поставщику за полученный товар. Он уменьшается с каждой записанной оплатой.',
    tg: 'Қарз — пулест, ки барои моли гирифташуда ба таъминкунанда қарздоред. Он бо ҳар пардохти сабтшуда кам мешавад.',
  },
  reversal: {
    en: 'A reversal cancels something already recorded, such as a payment, with a new record. The first record stays in the history, marked as reversed.',
    ru: 'Отмена убирает уже записанное, например оплату, новой записью. Первая запись остаётся в истории с пометкой «отменена».',
    tg: 'Бекор кардан чизи аллакай сабтшударо, масалан пардохтро, бо сабти нав бекор мекунад. Сабти аввал дар таърих бо аломати «бекор шуд» мемонад.',
  },
  shift: {
    en: 'A shift is your working time at the till: you open it with the cash in the drawer and close it with the cash counted.',
    ru: 'Смена — это ваше рабочее время на кассе: вы открываете её с наличными в кассе и закрываете, пересчитав наличные.',
    tg: 'Навбати корӣ — вақти кори шумо дар касса: шумо онро бо пули дар қуттӣ буда мекушоед ва бо шумурдани пул мебандед.',
  },
  'cash-movement': {
    en: 'Cash in and out is cash that goes into the drawer or leaves it without a sale or a refund: a cash in, a pay out or a cash drop.',
    ru: 'Внесения и изъятия — это деньги, которые кладут в кассу или берут из неё не при продаже и не при возврате: внесение, выплата или изъятие.',
    tg: 'Ворид ва баровардани пул — пулест, ки на ҳангоми фурӯш ва на ҳангоми баргардонидан ба касса гузошта ё аз он гирифта мешавад: ворид кардани пул, пардохт аз касса ё баровардани пул.',
  },
  'over-short': {
    en: 'Over or short is the difference between the cash you count at the close and the cash that should be in the drawer: more is over, less is short.',
    ru: 'Излишек или недостача — разница между наличными, которые вы пересчитали при закрытии, и суммой, которая должна быть в кассе: больше — излишек, меньше — недостача.',
    tg: 'Зиёдатӣ ё камбуд — фарқи байни пули ҳангоми бастан шумурдашуда ва маблағест, ки бояд дар касса бошад: зиёд бошад — зиёдатӣ, кам бошад — камбуд.',
  },
  'business-day': {
    en: 'The business day of a sale is the day it counts on in your reports: the day it was sold, in the time zone of the point.',
    ru: 'Учётный день продажи — день, за который она учитывается в отчётах: день продажи по часовому поясу точки.',
    tg: 'Рӯзи ҳисобии фурӯш — рӯзест, ки он дар ҳисоботҳо ҳисоб мешавад: рӯзи фурӯш аз рӯи минтақаи вақти нуқта.',
  },
  'stock-count': {
    en: 'A stock count is when you count the goods that are really at a point and compare them with what Partha has.',
    ru: 'Инвентаризация — это когда вы пересчитываете товар, который на самом деле есть в точке, и сравниваете с тем, что записано в Partha.',
    tg: 'Баҳисобгирии мол ин аст, ки шумо моли воқеан дар нуқта бударо ҳисоб мекунед ва бо он чи дар Partha навишта шудааст, муқоиса мекунед.',
  },
  difference: {
    en: 'A difference is how much a count differs from Partha: fewer goods is a shortage, more goods is a surplus.',
    ru: 'Расхождение — это насколько подсчёт отличается от Partha: если товара меньше, это недостача, если больше — излишек.',
    tg: 'Фарқ ин аст, ки ҳисоб аз Partha чӣ қадар фарқ мекунад: моли камтар камбуд аст, моли бештар изофа.',
  },
  'blind-count': {
    en: 'In a blind count, the person who counts does not see how many goods Partha expects, so they write what they really see.',
    ru: 'При слепом подсчёте тот, кто считает, не видит, сколько товара ожидает Partha, и записывает то, что видит на самом деле.',
    tg: 'Дар ҳисоби нобино касе, ки ҳисоб мекунад, намебинад, ки Partha чӣ қадар интизор аст, ва он чиро менависад, ки воқеан мебинад.',
  },
  recount: {
    en: 'A recount is counting a product again, by another person, when the first number looks wrong.',
    ru: 'Пересчёт — это когда другой человек заново считает товар, потому что первое число вызывает сомнения.',
    tg: 'Ҳисоби такрорӣ ин аст, ки шахси дигар молро аз нав ҳисоб мекунад, вақте рақами аввал шубҳанок менамояд.',
  },
  'order-page': {
    en: 'The order page is the page of an online order that the customer opens from an email, a link or a QR code to see where the order stands.',
    ru: 'Страница заказа — страница онлайн-заказа, которую покупатель открывает из письма, по ссылке или QR-коду, чтобы увидеть, на каком этапе заказ.',
    tg: 'Саҳифаи фармоиш — саҳифаи фармоиши онлайн аст, ки харидор онро аз мактуб, бо истинод ё QR-код мекушояд, то бубинад, ки фармоиш дар кадом марҳила аст.',
  },
  'receipt-page': {
    en: 'The receipt page shows one receipt to the customer, with the fiscal number and a QR code once the receipt is registered.',
    ru: 'Страница чека показывает покупателю один чек, с фискальным номером и QR-кодом, когда чек зарегистрирован.',
    tg: 'Саҳифаи чек як чекро ба харидор нишон медиҳад, бо рақами фискалӣ ва QR-код, вақте чек ба қайд гирифта шудааст.',
  },
  debtor: {
    en: 'A debtor is a customer who bought on debt and owes your business money, or who has credit with you.',
    ru: 'Должник — покупатель, который купил в долг и должен вашему бизнесу деньги, или у которого есть переплата.',
    tg: 'Қарздор — харидорест, ки ба қарз харидааст ва ба тиҷорати шумо пул қарздор аст, ё пардохти зиёдатӣ дорад.',
  },
  credit: {
    en: 'Credit is money the business owes a customer, for example after they paid more than they owed. It pays their next debt sale by itself, or you pay it out.',
    ru: 'Переплата — деньги, которые бизнес должен покупателю, например когда он заплатил больше, чем был должен. Она сама гасит его следующую продажу в долг, или вы её выплачиваете.',
    tg: 'Пардохти зиёдатӣ — пулест, ки тиҷорат ба харидор қарздор аст, масалан вақте ки ӯ аз қарзаш зиёд пардохт кард. Он фурӯши навбатии қарзии ӯро худ пардохт мекунад, ё шумо онро бармегардонед.',
  },
  'pay-by-date': {
    en: 'The date to pay by is the last day the customer agreed to pay a debt sale. After it, the debt is past the date.',
    ru: 'Срок оплаты — последний день, до которого покупатель обещал оплатить продажу в долг. После него срок прошёл.',
    tg: 'Мӯҳлати пардохт — рӯзи охирест, ки харидор ваъда дод то он фурӯши қарзиро пардохт кунад. Баъд аз он мӯҳлат гузаштааст.',
  },
  'customer-account': {
    en: 'A customer account lets a person who buys from your online shop sign in with a code from an email, keep addresses and see their orders.',
    ru: 'Аккаунт покупателя позволяет человеку, который покупает в вашем интернет-магазине, входить по коду из письма, хранить адреса и видеть свои заказы.',
    tg: 'Аккаунти харидор ба шахсе, ки аз мағозаи онлайни шумо мехарад, имкон медиҳад бо рамзи мактуб ворид шавад, суроғаҳоро нигоҳ дорад ва фармоишҳои худро бубинад.',
  },
  webhook: {
    en: 'A webhook is a web address on your own server. Partha sends a message to it when something changes in your shop.',
    ru: 'Вебхук — это веб-адрес на вашем сервере. Partha отправляет туда сообщение, когда в магазине что-то меняется.',
    tg: 'Вебхук суроғаи веб дар сервери шумост. Вақте дар мағоза чизе тағйир меёбад, Partha ба он паём мефиристад.',
  },
  discount: {
    en: 'Money taken off the normal price.',
    ru: 'Сумма, на которую уменьшают обычную цену.',
    tg: 'Маблағе, ки аз нархи муқаррарӣ кам карда мешавад.',
  },
  promotion: {
    en: 'A discount the owner sets up once, with its own goods, points and dates. Then it works by itself.',
    ru: 'Скидка, которую владелец настраивает один раз: на какие товары, в каких точках и в какие даты. Дальше она работает сама.',
    tg: 'Тахфифе, ки соҳиб як бор танзим мекунад: барои кадом молҳо, дар кадом нуқтаҳо ва дар кадом санаҳо. Баъд он худаш кор мекунад.',
  },
  'promo-code': {
    en: 'A word or number a customer gives to get a promotion.',
    ru: 'Слово или число, которое покупатель называет, чтобы получить акцию.',
    tg: 'Калима ё рақаме, ки харидор барои гирифтани аксия мегӯяд.',
  },
  'manual-discount': {
    en: 'A discount the cashier types in for one sale.',
    ru: 'Скидка, которую кассир сам вводит для одной продажи.',
    tg: 'Тахфифе, ки кассир барои як фурӯш худаш ворид мекунад.',
  },
  'named-discount': {
    en: 'A discount the owner prepared, which the cashier picks by its name.',
    ru: 'Скидка, которую владелец подготовил заранее; кассир выбирает её по названию.',
    tg: 'Тахфифе, ки соҳиб пешакӣ тайёр кардааст; кассир онро аз рӯи номаш интихоб мекунад.',
  },
  'never-discounted': {
    en: 'A product marked this way, itself or through its category, never gets a discount of any kind.',
    ru: 'Товар с этой отметкой, своей или от категории, никогда не получает никакой скидки.',
    tg: 'Моле, ки ин қайдро дорад, аз худ ё аз тоифааш, ҳеҷ гоҳ ягон тахфиф намегирад.',
  },
}

export const glossaryLink: Record<GlossaryLang, string> = {
  en: 'More in the glossary',
  ru: 'Подробнее в глоссарии',
  tg: 'Бештар дар луғат',
}
