import React from 'react';
import { Lang } from '../lib/i18n';

interface GuideModalProps {
  lang: Lang;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ lang, onClose }) => {
  const isEn = lang === 'en';

  const handlePrintGuide = () => {
    document.body.classList.add('printing-guide');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('printing-guide');
    }, 300);
  };

  const tabRows = isEn
    ? [
        ['Simulator', 'Computes 1-min altitude/azimuth paths, polar sky view, and horizon-caused lost minutes for 25 bright stars.'],
        ['Horizon Profile', 'Lets you switch between preset angles, 8-direction linear profiles, and 72-point (5°) field profiles with light-source arcs.'],
        ['A–B–C & Light', 'Compares three candidate stations side by side, tracks the 3-night rotation plan, VIIRS context, and 5-reading SQM-L series.'],
        ['Validation', 'Records double-observer blind first-sighting logs and compares flat vs. local horizon median absolute prediction errors.'],
        ['Summary', 'Audits the 2 Jan 2027 reference calculations, 3-night loss chart, formulas, bilingual visitor card, and bibliography.'],
        ['App. 1 Form', 'Prepares the printable Appendix 1 field form and Appendix 2 summary; exports UTF-8 CSV and JSON backups.'],
      ]
    : [
        ['Simülatör', '25 parlak yıldız için 1 dakikalık yükseklik/azimut yörüngelerini, polar gök haritasını ve ufuk kaynaklı kayıp süreyi hesaplar.'],
        ['Ufuk Profili', 'Sabit senaryo, 8 yön doğrusal profil ve 72 nokta (5°) saha profilini yönetir; aydınlatma yönü yaylarını ekler.'],
        ['A–B–C & Işık', 'Üç aday gözlem noktasını yan yana karşılaştırır; 3 gece rotasyon planı, VIIRS bağlamı ve 5’li SQM-L serilerini izler.'],
        ['Doğrulama', 'Çift gözlemci kör ilk görülme kayıtlarını toplar ve düz ile yerel ufuk ortanca hata değerlerini karşılaştırır.'],
        ['Hesap Özeti', '2 Ocak 2027 denetimini, 3 gecelik kayıp grafiğini, formülleri, TR/EN ziyaretçi kartını ve kaynakçayı sunar.'],
        ['Ek 1 Formu', 'Yazdırılabilir Ek 1 saha gözlem formu ve Ek 2 özetini üretir; UTF-8 CSV ve JSON yedeği indirir.'],
      ];

  const glossary = isEn
    ? [
        ['Azimuth (0°–359°)', 'Horizontal compass bearing measured clockwise from true North (N=0°, E=90°, S=180°, W=270°).'],
        ['Altitude (°)', 'Angular height above the mathematical horizon (0° at horizon, 90° at zenith).'],
        ['Sun ≤ −18°', 'Astronomical darkness criterion; the Sun center sits at least 18° below the horizon.'],
        ['Moon ≤ −2° margin', 'Safety margin accounting for angular uncertainty in the simplified ecliptic lunar model.'],
        ['J2000', 'Standard astronomical epoch (1 Jan 2000, 12:00 TT) used for catalog star coordinates (d = JD − 2451545.0).'],
        ['Bortle Scale (1–9)', 'Qualitative sky-darkness class; smaller numbers indicate darker skies (settlement-scale estimate only).'],
        ['SQM-L (mag/arcsec²)', 'Zenith sky brightness meter reading; larger numbers represent darker skies.'],
        ['UNESCO Geopark ≠ Dark Sky Park', 'Geopark status does not certify Dark Sky Park status; 3 pilot nights are insufficient for certification.'],
      ]
    : [
        ['Azimut (0°–359°)', 'Gerçek kuzeyden saat yönünde ölçülen yatay açı (K=0°, D=90°, G=180°, B=270°).'],
        ['Yükseklik (°)', 'Matematiksel ufuktan yukarıya olan açısal yükseklik (ufukta 0°, başucunda 90°).'],
        ['Güneş ≤ −18°', 'Astronomik karanlık ölçütü; Güneş merkezi ufkun en az 18° altındadır.'],
        ['Ay ≤ −2° payı', 'Basitleştirilmiş ekliptik Ay hesabındaki açısal belirsizlik için uygulanan güvenlik sınırıdır.'],
        ['J2000', 'Yıldız kataloğu koordinatlarında kullanılan standart dönem (1 Oca 2000, 12:00 TT; d = JD − 2451545.0).'],
        ['Bortle Ölçeği (1–9)', 'Gökyüzü karanlık sınıfı; küçük sayı daha karanlık gökyüzünü gösterir (yalnızca yerleşim ölçeğinde tahmindir).'],
        ['SQM-L (mag/arcsec²)', 'Başucu gökyüzü parlaklık ölçümü; büyük sayı daha karanlık gökyüzünü ifade eder.'],
        ['UNESCO Jeopark ≠ Dark Sky Park', 'Jeopark unvanı Uluslararası Karanlık Gökyüzü Parkı belgesi değildir; 3 gecelik pilotla sertifika kararı verilmez.'],
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 overflow-y-auto p-4 guide-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="guide-modal-sheet w-full max-w-[820px] bg-[var(--panel-bg)] border border-[var(--border-strong)] rounded-[2px] my-6 text-[var(--text-primary)]">
        {/* Başlık */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
          <div>
            <div className="text-[10.5px] font-mono text-[var(--accent-astro)]">
              {isEn ? 'TÜBİTAK 2204-A · USER & FIELD PROTOCOL GUIDE' : 'TÜBİTAK 2204-A · KULLANIM VE SAHA PROTOKOLÜ KILAVUZU'}
            </div>
            <h2 id="guide-modal-title" className="text-[15px] font-semibold text-[var(--text-primary)]">
              {isEn ? 'Kula’s Volcanic Horizon — Guide' : 'Kula’nın Volkanik Ufku — Kılavuz'}
            </h2>
          </div>
          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrintGuide}
              className="px-2.5 py-1 text-[11px] font-medium border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)] text-[var(--text-primary)] hover:border-[var(--accent-astro)]"
            >
              {isEn ? 'Print' : 'Yazdır'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 text-[11px] font-medium border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)] text-[var(--text-primary)] hover:border-[var(--accent-loss)]"
            >
              {isEn ? 'Close' : 'Kapat'}
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4 text-xs leading-relaxed">
          {/* 1. Hızlı Başlangıç */}
          <section className="space-y-2">
            <h3 className="text-[12.5px] font-semibold text-[var(--accent-astro)] border-b border-[var(--border-hairline)] pb-1">
              {isEn ? '1. Quick Start (3 Steps)' : '1. Hızlı Başlangıç (3 Adım)'}
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-[var(--text-secondary)]">
              <li>
                {isEn
                  ? 'Select Site A and click the “2 Jan 2027” quick scenario button in the Simulator (Sirius, 21:00 TRT, 15° preset obstacle).'
                  : 'Simülatörde Nokta A seçiliyken “2 Oca 2027” hızlı senaryo düğmesine basın (Sirius, 21:00 TSİ, 15° sabit engel).'}
              </li>
              <li>
                {isEn
                  ? 'Switch between 0°, 5°, and 15° in the “Preset obstacle” selector and inspect Table 1: flat horizon yields 19:58–04:25 (507 min), while 15° yields 21:26–04:25 (419 min).'
                  : '“Sabit engel senaryosu”ndan sırasıyla 0°, 5° ve 15° seçerek Tablo 1’i inceleyin: düz ufukta 19:58–04:25 (507 dk), 15° engelde 21:26–04:25 (419 dk) elde edilir.'}
              </li>
              <li>
                {isEn
                  ? 'Verify the 88-minute observing-window loss in Figure 2 and Figure 3, then test 3 Jan 2027 (88 min eastern + 54 min western = 142 min total loss).'
                  : 'Şekil 2 ve Şekil 3’te 88 dakikalık kaybı gözlemleyin; ardından 3 Ocak 2027 örneğinde doğu (88 dk) ve batı (54 dk) olmak üzere toplam 142 dk kaybı doğrulayın.'}
              </li>
            </ol>
          </section>

          {/* 2. Sekme Rehberi */}
          <section className="space-y-2">
            <h3 className="text-[12.5px] font-semibold text-[var(--accent-astro)] border-b border-[var(--border-hairline)] pb-1">
              {isEn ? '2. Tab Guide' : '2. Sekme Rehberi'}
            </h3>
            <table className="w-full border-collapse border border-[var(--border-hairline)] text-[11.5px]">
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {tabRows.map(([title, desc]) => (
                  <tr key={title}>
                    <td className="py-1.5 px-2.5 font-semibold text-[var(--text-primary)] bg-[var(--bg-subtle)] whitespace-nowrap w-32">
                      {title}
                    </td>
                    <td className="py-1.5 px-2.5 text-[var(--text-secondary)]">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* 3. Saha Ölçüm Protokolü */}
          <section className="space-y-2">
            <h3 className="text-[12.5px] font-semibold text-[var(--accent-astro)] border-b border-[var(--border-hairline)] pb-1">
              {isEn ? '3. Field Measurement Protocol (Summary)' : '3. Saha Ölçüm Protokolü (Özet)'}
            </h3>
            <ul className="list-disc list-inside space-y-1.5 text-[var(--text-secondary)]">
              <li>
                <strong className="text-[var(--text-primary)]">
                  {isEn ? 'Daytime clinometer profile:' : 'Gündüz klinometre profili:'}
                </strong>{' '}
                {isEn
                  ? 'Measure horizon altitude every 5° (72 points, 0°–355°) with extra attention to the star rising sector; tag volcanic cone, tree, and building separately.'
                  : 'Her 5° yön aralığında (72 nokta, 0°–355°) ufuk yüksekliği ölçün; yıldızın doğduğu kesimi ayrıca kontrol edip volkan konisi, ağaç ve yapıyı ayrı işaretleyin.'}
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">
                  {isEn ? 'Moonless clear-sky SQM-L:' : 'Ay’sız açık gecede SQM-L:'}
                </strong>{' '}
                {isEn
                  ? 'Collect 5 valid zenith readings per site across at least 3 nights using A-B-C, B-C-A, and C-A-B rotation to reduce time-of-night bias.'
                  : 'Zaman kaynaklı yanlılığı azaltmak için en az 3 gecede A-B-C, B-C-A ve C-A-B sırasıyla her noktada başucuna doğru 5 geçerli okuma kaydedin.'}
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">
                  {isEn ? 'Double-observer blind timing:' : 'Çift gözlemci kör saat kaydı:'}
                </strong>{' '}
                {isEn
                  ? 'Two observers record the first sighting minute independently without seeing each other’s entries; if the star is not visible, never fabricate a time.'
                  : 'İki gözlemci birbirinin kaydını görmeden ilk görülme dakikasını yazar; yıldız görülemezse saat uydurulmaz.'}
              </li>
            </ul>
          </section>

          {/* 4. Sözlük */}
          <section className="space-y-2">
            <h3 className="text-[12.5px] font-semibold text-[var(--accent-astro)] border-b border-[var(--border-hairline)] pb-1">
              {isEn ? '4. Glossary & Model Limits' : '4. Terimler ve Model Sınırları Sözlüğü'}
            </h3>
            <table className="w-full border-collapse border border-[var(--border-hairline)] text-[11px]">
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {glossary.map(([term, def]) => (
                  <tr key={term}>
                    <td className="py-1 px-2.5 font-mono font-semibold text-[var(--text-primary)] bg-[var(--bg-subtle)] whitespace-nowrap w-48">
                      {term}
                    </td>
                    <td className="py-1 px-2.5 text-[var(--text-secondary)]">{def}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <p className="text-[10.5px] text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-2">
            {isEn
              ? 'All calculations run strictly in the browser; no API key, account, or database is used. Saved records stay in localStorage on this device.'
              : 'Tüm hesaplamalar tamamen tarayıcıda çalışır; API anahtarı, üyelik veya veritabanı kullanılmaz. Kayıtlar bu cihazdaki yerel depolamada (localStorage) saklanır.'}
          </p>
        </div>
      </div>
    </div>
  );
};
