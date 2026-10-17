# Tinyholm devir notları (handoff)

Son güncelleme: 2026-10-17 · Sürüm: 0.6.1
Bu dosya, ilk bulut oturumunda (16–17 Ekim 2026) yapılan her şeyi, projenin bugünkü durumunu, açık kararları ve sonraki oturum için inceleme notlarını içerir. Kurallar için `CLAUDE.md`, sürüm geçmişi için `CHANGELOG.md`.

---

## 1. Vizyon (sahibinin istekleri)
- Bir X videosundaki izometrik, low-poly, şirin voxel ada dioramasının tarzında, **tarayıcıda oynanan** bir oyun.
- Google veya e-posta ile giriş; yalnızca takma adla misafir oyun (kaydedilmez, kayıt olunca hesaba aktarılabilir).
- Prosedürel üretilen dünyalar; kasaba ve şehirleri arkada çalışan kendi algoritmamız yerleştirir.
- Yalnızca sahibin görebildiği gizli bir geliştirici paneli.
- X'te her gün paylaşım, "build in public", otomatik iş akışları, 30 günlük yoğun sprint.
- Apple gibi sade bir arayüz dili, Nintendo (Zelda, Mario, Pokémon) kalitesinde efekt, hareket ve ses. Her dokunuşun bir sesi olmalı ve hepsi uyumlu olmalı.
- **Lego gibi bir oyuncak markası:** kalite, güven, sistem. Ama Lego'nun korunan görünümü veya adı olmadan.
- Minecraft tarzı kırma-yıkma istenmiyor. Onun yerine Sims gibi bir **çekmece (katalog)** var: duvar, zemin ve çatı gibi birbirine oturan parçalar (Fortnite tarzı), mobilya ve arazi araçları. "Bizim kübümüz, kişisel bir oyuncak."
- Arkadaş ekleme, ada ziyareti, partiler, partilerde mini oyunlar. Sonra MMO tarzı kasabalar, şehirler, zindanlar (yol haritası).
- Adil ve cömert bir ücretsiz sürüm, tek abonelik: **Tinyholm+**. Reklam arsası satışı yok.
- Platformlar: önce web ve PWA, sonra Steam (masaüstü mini mod), sonra iOS ve Android.
- Masaüstünde sağ altta YouTube gibi mini pencere (Document Picture-in-Picture): arkadaşlarla birlikte balığa çıkılabilir.
- Üstte ortada **gerçek** canlı oyuncu sayısı, ilk günden. Sahte bot yok.
- Balık tutma (farklı balıklar, oltalar, yöntemler, tekneler); Farmville, Sanalika ve Stardew Valley'den özellikler.
- Atölye: oyuncular kendi modlarını ve mini oyunlarını ekleyebilir.
- Karakter oluşturucu: kafa, gövde, bacak, ayak ve el boyutları kaydırma çubuklarıyla.
- Admin olarak oyunun içinde elle düzenleme yapabileceği bir "dev tools" penceresi.
- Bir tuşla tüm küpü uzaktan görme (deniz, kara, gökyüzü katmanları, kesikli sınır çizgisi, sakin müzik).
- Daha zengin ve yumuşak gece-gündüz renkleri, oyun içi saat.
- Ana menüden oynanabilen bulmacalar (Candy Crush, Block Blast, enclose.horse, Handshakes tarzı). Ada ve karakterin, her gün beslenip geliştirilen bir avatar gibi olması.

## 2. Yapılanlar (kronolojik)
1. **Prototip (v0.1.0):** Oynanabilir ada. Seed'li üretim (teraslar, şelaleli nehir, gölet, A* yollar, köy, kule), AO'lu chunk mesh, instanced objeler, yaylı izometrik kamera, x-ray silüet, konuşma balonlu köylüler, gece-gündüz, sentezlenmiş ses ve kalimba müziği, cam arayüz, dokunmatik joystick. Blok kazma ve koyma geçici; kaldırılacak.
2. **Mimari kararı ve araştırmalar (v0.2.0):** `docs/ARCHITECTURE.md` ve `docs/research/`. İçerik: altyapı, veri/kimlik/ödeme, güvenlik, gelir ve maliyet senaryoları, X pazarlaması.
3. **Klip fabrikası (v0.3.x):** `npm run clips` her çalışmada yeni adalardan 4 hazır X videosu (1080×1350) ve kanca cümleleri üretir. 9 saniyelik bir klip yaklaşık 78 saniyede render edilir.
4. **Ada boyutu karşılaştırması (v0.4.0):** `?size=` parametresi; 32, 48, 64, 96 ve 128 renderları `docs/design/` altında.
5. **İkinci araştırma turu (v0.5.0):** `docs/research/round-2/` altında 8 rapor. Referans adanın ölçümü.
6. **Fikir listesi (v0.5.1):** `docs/IDEAS.md`. REA aracı ve Block Blast videosu notları.
7. **Devir dosyaları (v0.6.0):** `CLAUDE.md`, bu dosya, `docs/MASTER_PROMPT.md`, `CHANGELOG.md` ve sürüm etiketleri.

Ayrıca:
- Repo `.claude/skills/` altında 30 incelenmiş skill içeriyor (UI, animasyon, Three.js, pazarlama, SEO, X). Kaynakları `SOURCES.md`'de.
- Bağımlılıklar tam sürüme sabitli, kurulum scriptleri kapalı.

## 3. Verilmiş kararlar
- **Teknoloji:** Vite + TypeScript + Three.js, oyun motoru yok. Kodla prosedürel üretim; elle düzenleme ileride bir Stüdyo paneli ve JSON kalıplarla yapılacak.
- **Backend (henüz kurulmadı):**
  - Cloudflare Workers ve Durable Objects (ada başına bir DO, uyuyan WebSocket, zamanlayıcı yok).
  - R2'de ada görüntüleri.
  - Supabase (Frankfurt) yalnızca kimlik ve ilişkisel veri için, yalnızca API Worker üzerinden erişilir.
  - Ödeme için Paddle (vergiyi onlar halleder).
  - Misafirler için imzalı token ve IndexedDB.
- **Gelir modeli:**
  - Free ve Tinyholm+. Öneri €3,99/ay veya €34,99/yıl; parti kapasitesi Free'de 8, Tinyholm+'ta 32, yük testinden sonra 64.
  - Fiyat ve kapasiteler sahip tarafından henüz onaylanmadı.
  - Reklam yok, rastgele ücretli eşya yok, oyun parası yok.
- **Güvenlik ve uyum:**
  - Hazır cümle sohbeti herkese açık; filtreli serbest metin yalnızca 13+ ve isteğe bağlı.
  - Şikayet ve engelleme her yerde.
  - Almanya kuralları: Impressum (§5 DDG), Kündigungsbutton (§312k BGB), DSA bildir-kaldır süreci.
  - Yaş önerisi: 13+ hesap, 16 yaş altına kısıtlı özellikler. Kesin karar avukatla verilecek.
- **X:** Otomatik paylaşım yok. Taslakları Claude hazırlar, paylaşımı sahip yapar.
- **Ada boyutu:** Başlangıç 32×32; oynayarak 48 ve 64'e genişler, Tinyholm+ ile 96. 128 önerilmiyor.

## 4. Açık kararlar (sahibin cevabı bekleniyor)
Ayrıntılar ve gerekçeler `docs/IDEAS.md` ve `docs/research/round-2/` altında.
1. **Dünya yapısı:** Ada → Koy (7 ada, ortada iskele) → %80 dolunca kenarda beliren Takımada (yaklaşık 112 ada) → tek Liman Kasabası (24 kişilik kanallar) → şehirler sonra. Harita, Wind Waker'daki deniz haritası gibi sisli bir ızgara; canlı veriler 30 saniyelik önbellekli küçük bir dosyadan gelir.
2. **Zaman:** Gerçek zamanlı büyüme, timestamp'lerden tembel hesaplanır (sunucu maliyeti neredeyse sıfır). Ekinler hiç kurumaz. Herkes için ortak, yaklaşık 50 dakikalık gün; renkler 8 anahtar an arasında yumuşak geçişle.
3. **İç mekân:** Oyuncak ev yakınlaştırması. Eve girince kamera 2–3 kat yaklaşır, çatı kalkar, ön duvarlar alçalır; mobilyalar çeyrek karelik ızgarada. Ayrı bir iç sahne yok.
4. **Balık ve tekne parası:** A (önerilen): işlevsel her şey oynayarak kazanılır; Tinyholm+ tüm kozmetik tekne ve olta görünümlerini verir. B: Tinyholm+ işlevsel tekneleri ve oltaları da açar.
5. **Ölçek testi:** Karakter ve objeler yaklaşık 1,5 kat büyük, daha az ve geniş teras, daha az ağaç (referansa yakın). Yan yana görüp seçilecek.
6. **Uzaklaşma tuşu:** Tab; telefonda sağ altta buton.
7. **İlk bulmaca:** (a) Tinyholm Blocks (önerilen; temizlenen satırlar adaya inşa malzemesi olur) veya (b) enclose.horse tarzı mantık bulmacası.
8. **Avatar besleme:** Finch tarzı, cezasız.

Bunlardan ayrı bekleyenler:
- Fiyat ve parti kapasitesi onayı.
- 13 yaş altı politikası.
- "Animal Party" ile hangi oyunun kastedildiği.
- En çok istenen 3 mini oyun.
- Hesapların açılması: Cloudflare, Supabase Frankfurt, alan adı, her yerde 2FA.
- Sabah özeti görevinin onayı.
- Ekonomi için yaratıcı oturum; sınırlı ticaret (Albion tarzı) daha sonra.

## 5. Araştırmalardan öne çıkanlar
- **Harita ve maliyet:** Büyük sabit bir dünya kurma; küçük odalar kullan, dünya kendiliğinden büyüsün.
  - Tahmini aylık maliyet (Supabase hariç): günde 1 bin oyuncuda yaklaşık $10–15, günde 10 bin oyuncuda yaklaşık $55–145.
  - Her adayı sürekli çalıştıran bir tasarım bunun 6–8 katına çıkar.
- **Ses:** Nintendo'nun seslerini ve melodilerini kullanamayız; yöntemlerini kullanabiliriz.
  - **Bilinen sorun:** Müzik C majör pentatonik, ama efektler (yerleştirme, arayüz, zıplama) ham frekanslarda çalıyor; yani müziğin tonunda değiller. Çözüm: hepsini aynı tonda çalan tek bir "şef" fonksiyonu, ses merdiveni, kendi kısa jingle'larımız.
  - Kaynaklar: Kenney (serbest kullanım), Sonniss GDC 2026, ChipTone, ZzFX.
- **Animasyon:** GSAP ücretsiz (tüm eklentiler dahil) ve ana motor olarak önerildi. Harita açılışı, dioramanın kendisinden süzülen tek bir kamera hareketi olmalı.
- **Balık:** Lansmanda yaklaşık 36–40 tür, 4 bölge, 3 kalite seviyesi, tek tuşlu gerilim oyunu. Başlangıçta sandal, sonra yelkenli. Efsanevi balıklar birlikte çekilir. Mini pencerede balık tutma herkese ücretsiz.
- **Atölye:** v1 yalnızca veri (kural bloklarıyla kurulan mini oyunlar), v2 görsel programlama, v3 ayrı alan adında QuickJS-WASM kum havuzu. DSA kapsamında mikro işletme muafiyeti var, ama bildir-kaldır ve kaldırma gerekçesi zorunlu.
- **Karakter oluşturucu:** Sınırlı aralıklar (kafa 0,85–1,30 vb.), sabit çarpışma kapsülü, göğüs ve kalça ayarı yok, adım uzunluğu bacak boyuna göre. Lansmandan önce ayrı bir "Make your Tinyholmer" sayfası açılabilir.
- **Araçlar:** Motor değişikliği yok. Tweakpane tabanlı admin Stüdyo paneli; kalıplar repoda JSON. Modeller için Blockbench ve MagicaVoxel.
- **Marka:**
  - Simge: üç bantlı (gökyüzü, kara, deniz) yuvarlak köşeli "Holm küpü".
  - Maskot: fasulye gövdeli adalı.
  - Ses logosu: "tok" sesi ve 3 yükselen nota.
  - Tescil: önce DPMA (€290, 3 sınıf), sonra EUIPO.
  - Pazarlamada "Lego" kelimesi asla kullanılmaz.
- **Referans ölçek:** Videodaki ada 14–16 kare genişliğinde ve orada karakter 1 kare boyunda. Bizde karakter karenin 0,62'si kadar.

## 6. Artifact'lar (claude.ai)
- 30 günlük sprint panosu (19 Ekim'de başlıyor, `days` veritabanıyla): https://claude.ai/artifact/9QW8b8dh9ywnVL7Hc1KsxZ
  - Dikkat: Panoda hâlâ kazmaya dayalı "Crumble Isle" mini oyunu ve blok koy/kır var. Kararlardan sonra güncellenmeli.
- Altyapı raporu: https://claude.ai/artifact/JT76n67F8j35TwiFDRaxAU
- İlk plan raporu: https://claude.ai/artifact/KLaaZ5ZwgFc3GVxuVXLM9j
- Oynanabilir prototip: https://claude.ai/artifact/FMdxxbufYoWvC4WqDkNpog
- Referans arşivi (Pinterest ve YouTube arama kelimeleri, klasör yapısı): https://claude.ai/artifact/B8CBccwn6keopuYuYyVxVd

## 7. Sonraki oturum için inceleme notları
Kodlamaya başlamadan önce sırayla:
1. `npm install && npm run typecheck && npm run build`. Tip hatası olmamalı. Paket boyutu gzip ile yaklaşık 170 KB civarındaydı.
2. `npm run dev` ile oyunu Mac'te aç ve gerçekten oyna:
   - **Sesler** bulutta hiç test edilemedi. Hoparlörle dinle, efektlerin müzikle uyumsuzluğunu doğrula.
   - Kameranın döndürme ve yakınlaştırma hissini dene.
   - Telefon görünümü ve dokunmatik kontrolleri dene.
   - Gece ve gündüz geçişini izle.
3. Kod incelemesi için öncelikler:
   - `src/audio/audio.ts`: efektlerin frekansları (place 520 Hz, ui 1200 Hz, jump 380 Hz) müzikle aynı tonda değil.
   - `src/world/generator.ts`: çok sayıda küçük basamak var, ada parça parça görünüyor; referansa göre ölçek testi yapılacak.
   - `src/main.ts`: büyük Game sınıfı. Capture API ve oyun döngüsü aynı yerde; kodlama başlarken modüllere ayrılmalı.
   - `src/game/player.ts` ve `raycast.ts`: blok kazma ve koyma geçici; yerini katalog ve arazi araçları alacak.
   - `src/render/sky.ts`: renk anahtar kareleri RGB'de karıştırılıyor; OKLab'a ve 8 ana ana geçilecek.
4. Eksikler:
   - Otomatik test yok. En azından generator determinizmi ve mesher için birim testleri eklenmeli.
   - CI yok. GitHub Actions ile her push'ta typecheck ve build çalışmalı.
   - Backend yok. Hesaplar açılınca Cloudflare deploy pipeline'ı kurulacak.
   - Hata ve harcama alarmları yok.
5. Mac'te klip fabrikası için ffmpeg gerekir (`brew install ffmpeg`) ve Playwright'ın kendi tarayıcısı (`npx playwright install chromium`). Bulutta sistem Chromium'u kullanılıyordu.
6. `clips/` ve `dist/` git'e girmez.
7. Yerel kopyada `.claude/skills/` hazır gelir. Ek bir skill kurmadan önce kaynağını incele.
8. **Sürüm etiketleri GitHub'da henüz yok.** Bulut oturumu git etiketlerini gönderemiyor (proxy 403). Mac'teki yerel oturumda ilk iş şunları çalıştır:
   ```bash
   for t in "v0.1.0 68fede4" "v0.1.1 bd5592b" "v0.2.0 4d5095d" "v0.3.0 db0f923" "v0.3.1 a62cc0f" "v0.4.0 e60158c" "v0.5.0 1fb0385" "v0.5.1 4a62961" "v0.6.0 3c04be5" "v0.6.1 $(git log -1 --format=%h --grep='(v0.6.1)')"; do
     set -- $t; git tag -a "$1" "$2" -m "Tinyholm $1 (see CHANGELOG.md)"; done
   git push origin --tags
   ```
   Sonraki sürümlerin etiketleri (0.6.1 ve sonrası) varsa CHANGELOG'daki tarihlere göre aynı şekilde eklenir.

## 8. Önerilen ilk çalışma bloğu (kararlardan sonra)
1. `docs/GAME_DESIGN.md`: kararları yaz. Sprint panosunu güncelle (Crumble Isle ve blok kazmayı çıkar).
2. Kod bloğu 1 (ultracode önerilir):
   - Ölçek A/B testi.
   - Ses şefi: tüm efektler müziğin tonunda.
   - Hareket kuralları dosyası (`motion.ts`).
   - Tab ile küp görünümü.
   - Saat ve yumuşak gece-gündüz.
3. Kod bloğu 2: çekmece (katalog) ve arazi araçları. Blok kazma ve koyma kaldırılır.
4. Kod bloğu 3: Tinyholm Blocks günlük bulmacası (açık kaynak, seed'li parça üreticisi).
5. Hesaplar açılınca: Cloudflare deploy, kimlik, misafir aktarımı, IslandDO.
