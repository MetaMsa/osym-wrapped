import { describe, expect, it } from 'vitest';
import { maskSensitiveText } from '../piiMasker';

describe('piiMasker', () => {
  it('masks Turkish ID numbers, control codes, phones, emails, names, and addresses', () => {
    const sample = [
      'T.C. Kimlik Numarası: 12345678901',
      'Adı Soyadı: Ahmet Yılmaz',
      'Sonuç Belgesi Kontrol Kodu: AB12-CD34-EF56',
      'Telefon: +90 532 123 45 67',
      'E-posta: aday@example.com',
      'Açık Adres: Atatürk Mah. 123. Sok. No:4 Ankara',
    ].join('\n');

    const { maskedText, maskedCount } = maskSensitiveText(sample);

    expect(maskedText).not.toContain('12345678901');
    expect(maskedText).not.toContain('Ahmet Yılmaz');
    expect(maskedText).not.toContain('AB12-CD34-EF56');
    expect(maskedText).not.toContain('532 123 45 67');
    expect(maskedText).not.toContain('aday@example.com');
    expect(maskedText).not.toContain('Atatürk Mah.');
    expect(maskedCount).toBeGreaterThanOrEqual(6);
  });
});
