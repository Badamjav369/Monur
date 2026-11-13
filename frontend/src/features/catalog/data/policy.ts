import type { L10n } from '@/shared/i18n';

const L = (mn: string, en: string): L10n => ({ mn, en });

export type Info = { title: L10n; text: L10n };

/** TODO(content): бүх бүтээгдэхүүнд нийтлэг нөхцөл. Бодит нөхцөлөөр солино. */
export const DELIVERY: Info[] = [
  { title: L('Хүргэлт', 'Delivery'), text: L('Улаанбаатар хот дотор үнэгүй. Орон нутаг руу тээврийн компаниар хүргэнэ, төлбөрийг хүлээн авагч төлнө.', 'Free within Ulaanbaatar. Sent to other regions by freight, paid by the recipient.') },
  { title: L('Угсралт', 'Assembly'), text: L('Манай баг гэрт нь угсарч, савлагааг аваад явна. Нэмэлт төлбөргүй.', 'Our team assembles it at your home and takes the packaging away at no extra cost.') },
  { title: L('Хүлээн авах', 'Receiving'), text: L('Хүргэхээс өмнө залгаж, танд тохирох цагийг товлоно.', 'We call ahead and schedule a time that suits you.') },
];

export const WARRANTY: Info[] = [
  { title: L('Баталгаа', 'Warranty'), text: L('Хүрээ, механизмд 2 жилийн баталгаа.', '2-year warranty on the frame and mechanisms.') },
  { title: L('Солилт', 'Replacement'), text: L('Хүлээн авснаас хойш 7 хоногийн дотор согог илэрвэл үнэгүй солино.', 'Defects found within 7 days of receiving are replaced free of charge.') },
  { title: L('Захиалгат бараа', 'Made-to-order'), text: L('Сонгосон өнгө, хэмжээгээр хийсэн бараа сонголтоос шалтгаалан буцаагдахгүй.', 'Items made in your chosen colour or size cannot be returned for change of mind.') },
];
