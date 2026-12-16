// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { extractOsymPageInTab } from '../domExtractor';

function createDoc(html: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(html, 'text/html');
}

describe('extractOsymPageInTab', () => {
  it('detects non-OSYM pages', () => {
    const doc = createDoc('<html><title>Örnek Site</title><body>Merhaba</body></html>');
    const result = extractOsymPageInTab(doc, 'https://example.com/');
    expect(result.authStatus).toBe('not-osym');
    expect(result.listedExams).toHaveLength(0);
  });

  it('detects unauthenticated OSYM AİS login pages', () => {
    const doc = createDoc(`
      <html>
        <title>ÖSYM Aday İşlemleri Sistemi - Giriş</title>
        <body>
          <form>
            <label>T.C. Kimlik Numarası</label>
            <input type="text" />
            <input type="password" />
            <button>e-Devlet ile Giriş</button>
          </form>
        </body>
      </html>
    `);
    const result = extractOsymPageInTab(doc, 'https://ais.osym.gov.tr/Yetki/Giris');
    expect(result.authStatus).toBe('unauthenticated');
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('extracts listed exams from ais.osym.gov.tr/Sonuc/Listele', () => {
    const doc = createDoc(`
      <html>
        <title>Sonuçlarım - ÖSYM AİS</title>
        <body>
          <h1>Sonuçlarım</h1>
          <table>
            <thead>
              <tr>
                <th>Sınav Adı</th>
                <th>Açıklanma Tarihi</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>2024 KPSS Lisans (GY-GK)</td>
                <td>23.08.2024</td>
                <td><a href="/Sonuc/Detay/2024KPSS">Sonuç Açıklama</a></td>
              </tr>
              <tr>
                <td>2023 YKS (TYT - AYT)</td>
                <td>20.07.2023</td>
                <td><a href="/Sonuc/Detay/2023YKS">Sonuç Açıklama</a></td>
              </tr>
            </tbody>
          </table>
        </body>
      </html>
    `);

    const result = extractOsymPageInTab(doc, 'https://ais.osym.gov.tr/Sonuc/Listele');
    expect(result.authStatus).toBe('authenticated');
    expect(result.isSonucListelePage).toBe(true);
    expect(result.listedExams).toHaveLength(2);
    expect(result.listedExams[0].category).toBe('KPSS');
    expect(result.listedExams[0].year).toBe(2024);
    expect(result.listedExams[0].detailUrl).toBe(
      'https://ais.osym.gov.tr/Sonuc/Detay/2024KPSS',
    );
    expect(result.listedExams[1].category).toBe('YKS');
  });

  it('extracts subject nets, scores, and location while masking PII on result detail pages', () => {
    const doc = createDoc(`
      <html>
        <title>2024 YKS Sonuç Belgesi</title>
        <body>
          <h2>2024 Yükseköğretim Kurumları Sınavı (YKS)</h2>
          <table>
            <tr><td>T.C. Kimlik Numarası</td><td>12345678901</td></tr>
            <tr><td>Adı Soyadı</td><td>Ayşe Demir</td></tr>
            <tr><td>Sınav Merkezi</td><td>Ankara / Çankaya</td></tr>
            <tr><td>Bina Adı</td><td>Gazi Anadolu Lisesi</td></tr>
          </table>
          <table>
            <thead>
              <tr><th>Test Adı</th><th>Doğru</th><th>Yanlış</th><th>Net</th></tr>
            </thead>
            <tbody>
              <tr><td>TYT Türkçe</td><td>36</td><td>4</td><td>35,00</td></tr>
              <tr><td>TYT Temel Matematik</td><td>32</td><td>4</td><td>31,00</td></tr>
            </tbody>
          </table>
          <table>
            <thead>
              <tr><th>Puan Türü</th><th>Puanı</th><th>Başarı Sırası</th></tr>
            </thead>
            <tbody>
              <tr><td>TYT</td><td>432,510</td><td>18.420</td></tr>
              <tr><td>SAY</td><td>465,120</td><td>11.250</td></tr>
            </tbody>
          </table>
        </body>
      </html>
    `);

    const result = extractOsymPageInTab(doc, 'https://ais.osym.gov.tr/Sonuc/Detay/2024YKS');
    expect(result.authStatus).toBe('authenticated');
    expect(result.results).toHaveLength(1);
    expect(result.results[0].subjects).toHaveLength(2);
    expect(result.results[0].subjects[0].net).toBe(35);
    expect(result.results[0].scores[1].rank).toBe(11250);
    expect(result.results[0].city).toBe('Ankara');
    expect(result.results[0].building).toBe('Gazi Anadolu Lisesi');
    expect(result.maskedPiiCount).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(result)).not.toContain('12345678901');
    expect(JSON.stringify(result)).not.toContain('Ayşe Demir');
  });
});
