import type { L10n } from '@/shared/i18n';

/**
 * Үйлчилгээний нөхцөл ба нууцлалын бодлого. Тодорхой сайтын онцлогоос аль болох хамааралгүй, ерөнхий байдлаар бичсэн.
 * Өөрчлөх бол UPDATED огноог шинэчилнэ (бүртгүүлэх үед хэрэглэгч энэ хувилбарыг зөвшөөрнө).
 */
export type Doc = { title: L10n; sections: { title: L10n; body: L10n[] }[] };

const L = (mn: string, en: string): L10n => ({ mn, en });
export const UPDATED = '2026-11-13';

export const TERMS: Doc = {
  title: L('Үйлчилгээний нөхцөл', 'Terms of Service'),
  sections: [
    {
      title: L('Ерөнхий', 'General'),
      body: [
        L('Энэхүү нөхцөл нь вэбсайтыг (цаашид "сайт") ашиглах, бүртгүүлэх, захиалгын хүсэлт илгээхтэй холбоотой харилцааг зохицуулна. Сайтад бүртгүүлэх эсвэл ашиглах нь энэ нөхцөлийг зөвшөөрсөнд тооцогдоно.',
          'These terms govern the use of the website (the "site"), registration and the sending of order requests. By registering on or using the site you agree to these terms.'),
      ],
    },
    {
      title: L('Бүртгэл', 'Account'),
      body: [
        L('Бүртгүүлэхдээ үнэн зөв, өөрийн мэдээллийг оруулна. Нууц үгээ бусдад дамжуулахгүй байх, бүртгэлээрээ хийгдсэн үйлдлийг хариуцах үүрэгтэй.',
          'You must provide accurate information about yourself. You are responsible for keeping your password secret and for all activity under your account.'),
        L('И-мэйл хаягаа баталгаажуулсны дараа захиалга өгөх, үнэлгээ бичих боломжтой болно. Нөхцөл зөрчсөн бүртгэлийг түр хаах эсвэл устгах эрхтэй.',
          'Ordering and reviewing become available once your email address is verified. Accounts that breach these terms may be suspended or removed.'),
      ],
    },
    {
      title: L('Захиалга', 'Orders'),
      body: [
        L('Сайтаар илгээсэн захиалга нь хүсэлт бөгөөд төлбөр хийгдсэн эсвэл гэрээ байгуулагдсан гэсэн үг биш. Хүсэлтийг хүлээн авсны дараа тантай холбогдож үнэ, хугацаа, хүргэлт, төлбөрийн нөхцөлийг тохирно.',
          'An order sent through the site is a request; it is not a payment or a concluded contract. After receiving it we will contact you to agree on price, timing, delivery and payment.'),
        L('Барааны зураг, өнгө, хэмжээ бодит байдлаас дэлгэцийн тохиргоо болон үйлдвэрлэлийн онцлогоос шалтгаалан бага зэрэг ялгаатай байж болно. Үнэ, мэдээллийг урьдчилан мэдэгдэлгүйгээр шинэчилж болно.',
          'Images, colours and sizes may differ slightly from the actual item due to screen settings and production. Prices and information may be updated without notice.'),
      ],
    },
    {
      title: L('Үнэлгээ ба хэрэглэгчийн оруулсан контент', 'Reviews and user content'),
      body: [
        L('Үнэлгээ, сэтгэгдэл, зураг нь өөрийн бодит туршлага дээр үндэслэсэн, бусдын эрхийг зөрчөөгүй, хууль бус болон доромжилсон агуулгагүй байна. Ийм шаардлага хангаагүй контентыг мэдэгдэлгүйгээр устгаж болно.',
          'Reviews, comments and photos must reflect your genuine experience, must not infringe the rights of others and must not contain unlawful or offensive material. Content that does not meet this may be removed without notice.'),
        L('Контент оруулснаар түүнийг сайтад нийтэд харуулах эрхийг олгож байгаа бөгөөд хүссэн үедээ өөрөө устгах боломжтой.',
          'By posting content you allow it to be displayed publicly on the site; you can delete it yourself at any time.'),
      ],
    },
    {
      title: L('Хориглох үйлдэл', 'Prohibited use'),
      body: [
        L('Сайтын хэвийн ажиллагааг тасалдуулах, зөвшөөрөлгүй хандах, автоматаар их хэмжээний хүсэлт илгээх, бусдын нэрийг ашиглах, хуурамч захиалга өгөхийг хориглоно.',
          'You may not disrupt the site, attempt unauthorised access, send automated bulk requests, impersonate others or place false orders.'),
      ],
    },
    {
      title: L('Оюуны өмч', 'Intellectual property'),
      body: [
        L('Сайтын загвар, лого, зураг, текст нь эзэмшигчийн өмч бөгөөд зөвшөөрөлгүйгээр хуулбарлах, арилжааны зорилгоор ашиглахыг хориглоно.',
          'The site design, logo, images and text belong to their owner and may not be copied or used commercially without permission.'),
      ],
    },
    {
      title: L('Хариуцлагын хязгаар', 'Limitation of liability'),
      body: [
        L('Сайтыг "байгаа байдлаар нь" санал болгож байна. Хууль тогтоомжоор зөвшөөрөгдсөн хэмжээнд сайтын түр саатал, алдаа, гуравдагч этгээдийн үйлчилгээнээс үүдэх шууд бус хохирлыг хариуцахгүй.',
          'The site is provided "as is". To the extent permitted by law, we are not liable for indirect losses caused by interruptions, errors or third-party services.'),
      ],
    },
    {
      title: L('Өөрчлөлт ба холбогдох хууль', 'Changes and governing law'),
      body: [
        L('Нөхцөлийг шинэчилж болох бөгөөд шинэчилсэн огноог энэ хуудсанд заана. Өөрчлөлтийн дараа сайтыг үргэлжлүүлэн ашиглах нь шинэ нөхцөлийг зөвшөөрсөнд тооцогдоно. Энэхүү нөхцөлд Монгол Улсын хууль тогтоомж үйлчилнэ.',
          'These terms may be updated; the date of the latest version is shown on this page. Continuing to use the site after a change means you accept the new terms. These terms are governed by the laws of Mongolia.'),
      ],
    },
  ],
};

export const PRIVACY: Doc = {
  title: L('Нууцлалын бодлого', 'Privacy Policy'),
  sections: [
    {
      title: L('Цуглуулах мэдээлэл', 'What we collect'),
      body: [
        L('Бүртгэл: нэр, и-мэйл, утас, хаяг, нууц үг (зөвхөн нэвтэрч болохгүй хэлбэрээр шифрлэсэн). Үйл ажиллагаа: захиалгын хүсэлт, үнэлгээ, сэтгэгдэл, оруулсан зураг, санал хүсэлт.',
          'Account: name, email, phone, address and password (stored only in irreversible hashed form). Activity: order requests, reviews, comments, uploaded photos and feedback.'),
        L('Аюулгүй байдлын зорилгоор хүсэлтийн IP хаяг зэрэг техникийн мэдээллийг богино хугацаанд ашиглаж болно.',
          'Technical data such as the IP address of a request may be used briefly for security purposes.'),
      ],
    },
    {
      title: L('Ашиглах зорилго', 'How we use it'),
      body: [
        L('Бүртгэл үүсгэх, нэвтрүүлэх, и-мэйл баталгаажуулах, захиалгын хүсэлтийг хүлээн авч тантай холбогдох, сайтыг хамгаалах, хүсэлтийг тань шийдвэрлэх зорилгоор л ашиглана.',
          'Only to create and sign in to your account, verify your email, receive order requests and contact you about them, protect the site and respond to your requests.'),
        L('Үнэлгээ бичсэн үед таны нэр үнэлгээний хамт нийтэд харагдана. Бусад мэдээлэл нийтэд харагдахгүй.',
          'When you write a review, your name is shown publicly with it. No other information is made public.'),
      ],
    },
    {
      title: L('Хуваалцах', 'Sharing'),
      body: [
        L('Хувийн мэдээллийг худалдахгүй, зар сурталчилгааны зорилгоор дамжуулахгүй. Зөвхөн сайтыг ажиллуулахад шаардлагатай үйлчилгээ үзүүлэгчид (сервер, и-мэйл илгээх) болон хуулиар шаардсан тохиолдолд эрх бүхий байгууллагад өгнө.',
          'We do not sell personal data or share it for advertising. It is shared only with providers needed to run the site (hosting, email delivery) and with authorities where required by law.'),
      ],
    },
    {
      title: L('Хадгалах ба хамгаалах', 'Storage and protection'),
      body: [
        L('Мэдээллийг шифрлэгдсэн холболтоор дамжуулж, зөвхөн эрх бүхий хүн хандах боломжтой орчинд хадгална. Бүртгэл идэвхтэй байх хугацаанд эсвэл хуулиар заасан хугацаанд хадгалаад дараа нь устгана.',
          'Data is transmitted over encrypted connections and stored where only authorised people can access it. It is kept while your account is active or as long as the law requires, then deleted.'),
      ],
    },
    {
      title: L('Таны эрх', 'Your rights'),
      body: [
        L('Өөрийн мэдээллийг профайлаасаа харах, засах; бүртгэл болон мэдээллээ устгуулах, зөвшөөрлөө цуцлах хүсэлтийг сайтад заасан холбоо барих хаягаар илгээх эрхтэй.',
          'You can view and correct your information in your profile, and ask for your account and data to be deleted or your consent withdrawn using the contact details on the site.'),
      ],
    },
    {
      title: L('Хөтчийн хадгалалт', 'Browser storage'),
      body: [
        L('Нэвтрэлт, сагс, хэл болон өнгөний тохиргоог хөтчийн локал санд хадгална. Зар сурталчилгааны болон гуравдагч этгээдийн мөрдөх күүки ашиглахгүй.',
          'Sign-in, cart, language and theme settings are kept in your browser’s local storage. No advertising or third-party tracking cookies are used.'),
      ],
    },
    {
      title: L('Насанд хүрээгүй хүн', 'Minors'),
      body: [
        L('Насанд хүрээгүй хүн эцэг эх, асран хамгаалагчийн зөвшөөрөлтэйгээр бүртгүүлж, захиалга өгнө.',
          'Minors may register and place orders only with the consent of a parent or guardian.'),
      ],
    },
    {
      title: L('Өөрчлөлт', 'Changes'),
      body: [
        L('Бодлогыг шинэчилж болох бөгөөд шинэчилсэн огноог энэ хуудсанд заана. Хувийн мэдээллийн харилцааг Монгол Улсын Хувь хүний мэдээлэл хамгаалах тухай хууль болон холбогдох хууль тогтоомжийн дагуу зохицуулна.',
          'This policy may be updated; the date of the latest version is shown on this page. Personal data is handled in line with the Law of Mongolia on Personal Data Protection and related legislation.'),
      ],
    },
  ],
};
