/** Хэрэглэгчийн засварлах боломжтой мэдээлэл (backend/src/types.ts-ийн Profile-тэй ижил) */
export type ProfileInput = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

/** customer — үйлчлүүлэгч, admin — захиалга хүлээн авагч */
export type Role = 'customer' | 'admin';

/** verified — и-мэйл баталгаажсан (захиалга, үнэлгээнд шаардлагатай) */
export type User = ProfileInput & { id: string; role: Role; verified: boolean };

/** Талбар бүрийн алдаа: 'required' | 'too_long' | 'invalid' | 'taken' */
export type FieldErrors = Partial<Record<keyof ProfileInput, string>>;

/** `errors` хоосон бол талбарын алдаа биш (сүлжээ/сервер) */
export type SaveResult = { ok: true } | { ok: false; errors: FieldErrors };

/** Нэвтрэх/бүртгүүлэх формын талбарын алдаа: 'required' | 'too_long' | 'too_short' | 'invalid' | 'taken' */
export type AuthErrors = Partial<Record<'name' | 'email' | 'password' | 'phone' | 'address' | 'accept', string>>;

/** Бүртгүүлэхэд заавал авах мэдээлэл (backend parseRegister-тэй ижил) */
export type Registration = { name: string; email: string; password: string; phone: string; address: string; /** Үйлчилгээний нөхцөл, нууцлалын бодлогыг зөвшөөрсөн */ accept: boolean };

/**
 * invalid: и-мэйл эсвэл нууц үг буруу (401).
 * reason: cancelled — хэрэглэгч Google цонхыг хаасан; unavailable — Google нэвтрэлт тохируулаагүй;
 *   terms — Google-ээр шинээр бүртгүүлэхэд нөхцөлийг зөвшөөрөөгүй; tooMany — хэт олон оролдлого.
 * Бүгд хоосон бол сүлжээ/серверийн алдаа.
 */
export type AuthResult = { ok: true; user: User } | { ok: false; errors: AuthErrors; invalid?: boolean; reason?: 'cancelled' | 'unavailable' | 'terms' | 'tooMany' };
