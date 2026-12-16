export interface PiiMaskResult {
  maskedText: string;
  maskedCount: number;
}

const TURKISH_TC_LABELED =
  /(T\.?\s*C\.?\s*Kimlik\s*(?:No|Numarası)?\s*[:\-]?\s*)([1-9]\d{10})/gi;
const STANDALONE_TC = /\b[1-9]\d{10}\b/g;
const CONTROL_CODE_LABELED =
  /((?:Sonuç\s*Belgesi\s*)?(?:Kontrol|Doğrulama|Barkod)\s*(?:Kodu|No|Numarası)?\s*[:\-]?\s*)([A-Z0-9]{4,}(?:[-\s][A-Z0-9]{2,}){0,4})/gi;
const ADDRESS_LABELED =
  /((?:Açık\s*)?(?:Adres|İkamet(?:gah)?)\s*[:\-]\s*)([^\n\r]+)/gi;
const PHONE_NUMBER =
  /(?:\+?90|0)?\s*\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g;
const EMAIL_ADDRESS = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const CANDIDATE_NAME_LABELED =
  /((?:Adı\s*(?:ve\s*)?Soyadı|Adayın\s*Adı\s*Soyadı|Adı\s*Soyadı)\s*[:\-]?\s*)([^\n\r]{3,60})/gi;

/**
 * T.C. Kimlik Numarası, Kontrol/Barkod Kodu, Telefon, E-posta, Adres ve Aday Adı
 * gibi hassas kişisel verileri (PII) istemci RAM'inde otomatik maskeler.
 */
export function maskSensitiveText(input: string): PiiMaskResult {
  if (!input) {
    return { maskedText: '', maskedCount: 0 };
  }

  let maskedCount = 0;
  let text = input;

  text = text.replace(TURKISH_TC_LABELED, (_match, prefix: string) => {
    maskedCount += 1;
    return `${prefix}***********`;
  });

  text = text.replace(CONTROL_CODE_LABELED, (_match, prefix: string) => {
    maskedCount += 1;
    return `${prefix}***-****-****`;
  });

  text = text.replace(ADDRESS_LABELED, (_match, prefix: string) => {
    maskedCount += 1;
    return `${prefix}*** (Maskelendi)`;
  });

  text = text.replace(CANDIDATE_NAME_LABELED, (_match, prefix: string) => {
    maskedCount += 1;
    return `${prefix}*** ***`;
  });

  text = text.replace(PHONE_NUMBER, () => {
    maskedCount += 1;
    return '*** *** ** **';
  });

  text = text.replace(EMAIL_ADDRESS, () => {
    maskedCount += 1;
    return '***@***.***';
  });

  text = text.replace(STANDALONE_TC, () => {
    maskedCount += 1;
    return '***********';
  });

  return { maskedText: text, maskedCount };
}

/**
 * Tekil metin alanlarını (ör. okul/bina/program adı) beklenmedik PII sızıntısına karşı temizler.
 */
export function sanitizeField(value: string | undefined): {
  value: string | undefined;
  maskedCount: number;
} {
  if (!value) return { value: undefined, maskedCount: 0 };
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed) return { value: undefined, maskedCount: 0 };
  const { maskedText, maskedCount } = maskSensitiveText(trimmed);
  return { value: maskedText, maskedCount };
}

