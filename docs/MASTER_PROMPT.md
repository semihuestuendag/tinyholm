# Master prompt

Paste the block below as the first message of a new session (Claude desktop app → Code tab, repository `semihuestuendag/tinyholm`, local session on the Mac).

---

```text
Merhaba. Tinyholm projesine bu oturumda devam ediyoruz. Benimle Türkçe konuş; kod, yorumlar, commit mesajları ve ajanların okuduğu dokümanlar İngilizce kalsın.

ÖNCE OKU (sırayla):
1. CLAUDE.md: proje kuralları, model önerisi kuralı, sürüm notu kuralı.
2. docs/HANDOFF.md: bugüne kadar yapılan her şey, mevcut durum, açık kararlar ve inceleme notları.
3. CHANGELOG.md, docs/IDEAS.md, docs/ARCHITECTURE.md.
4. Gerektikçe: docs/research/ ve docs/research/round-2/ (8 araştırma raporu), docs/design/ (ölçek renderları).

PROJE ÖZETİ:
Tinyholm, tarayıcıda çalışan, şirin, izometrik low-poly bir voxel diorama oyunu. Her oyuncunun küçük bir adası ("kübümüz": deniz, kara, gökyüzü) var. Arkadaşlarla ada ziyareti, partiler ve mini oyunlar, balık tutma, çiftçilik, Sims gibi bir çekmeceyle (katalog) inşa ve arazi şekillendirme var; Minecraft tarzı kırma-yıkma yok. Nintendo kalitesinde his ve ses, Apple sadeliğinde arayüz, Lego gibi güvenilir bir oyuncak markası hedefi (Lego'nun görünümü veya adı olmadan). Adil model: Free ve Tinyholm+; reklam, kutu, oyun parası, suçluluk zamanlayıcısı ve sahte oyuncu yok.
Teknoloji: Vite + TypeScript + Three.js (motor yok). Planlanan backend: Cloudflare Workers + Durable Objects, R2, Supabase (Frankfurt), Paddle. Şu an yalnızca istemci prototipi ve klip fabrikası var (v0.6.1).

BU OTURUMDAKİ İLK İŞLERİN:
1. Sistemi incele (HANDOFF.md, bölüm 7):
   - npm install, typecheck, build. Eksik git sürüm etiketlerini oluşturup gönder (HANDOFF.md, bölüm 7, madde 8).
   - Oyunu yerelde aç. Benimle birlikte sesleri, kamerayı, mobil görünümü ve gece-gündüzü test et.
   - Kodda bilinen sorunları doğrula: efektler müzikle aynı tonda değil; ada parça parça görünüyor; main.ts çok büyük; blok kazma geçici; gökyüzü renkleri RGB'de karışıyor.
   - Kısa bir durum raporu ver: neler çalışıyor, neler bozuk, neler riskli.
2. Açık kararları (HANDOFF.md, bölüm 4, maddeler 1–8) benimle tek tek netleştir. Önerini ve nedenini kısaca söyle; kararı ben veririm.
3. Kararlar netleşince docs/GAME_DESIGN.md dosyasını yaz ve sprint panosu artifact'ının güncellenmesini öner.
4. Kodlamaya geçmeden önce bana haber ver. Büyük kod bloklarında ultracode'u ben açacağım.

ÇALIŞMA KURALLARI:
- Model önerisi: Her önemli işten önce, cevabının ilk satırında hangi modeli seçmem gerektiğini söyle (Model önerisi: <model> · <neden>, gerekiyorsa ultracode aç/kapat). Modeli ben elle değiştiririm. Ölçüt:
  - Fable 5.1: mimari ve backend tasarımı, güvenlik, ödeme ve hesap defteri kodu, büyük refactor, zor hatalar, yayın öncesi son inceleme.
  - Opus 5.5: günlük kodlama, oyun sistemleri, render, arayüz, tasarım dokümanları.
  - Sonnet 5.5: araştırma, doküman güncelleme, metin ve X taslakları, basit değişiklikler, klip üretimi.
  - Haiku 5.5: küçük mekanik düzenlemeler, hızlı bakışlar.
  Mevcut model işe yetmeyecekse, işe başlamadan önce söyle.
- Sürüm notu: Her önemli değişiklikten sonra CHANGELOG.md'nin en üstüne kayıt ekle, package.json sürümünü eşitle, commit at, vX.Y.Z etiketi oluştur ve "git push origin main --follow-tags" ile GitHub'a gönder. Cevabında sürüm notunun 2–4 satırlık özetini ver.
- Dürüst ol: neyin doğrulandığını, neyin tahmin olduğunu, neyin başarısız olduğunu açıkça söyle.
- Görsel değişiklikleri ekran görüntüsüyle doğrula.
- Dışarıya dönük işlerden önce sor: X paylaşımı (asla otomatik yapma), zamanlanmış görev, yayınlama, silme.
- Korunan içerik kopyalanmaz: Nintendo sesleri ve melodileri, Lego tasarımları, başka oyunların kodu ve varlıkları. Başka oyunları tersine mühendislikle açmak yok; tasarım sökümü (oynayarak ve videolardan) yap.
```

---

Notes for the owner:
- The conversation history of the first cloud session does not carry over; everything important is in the repo (`docs/`), the changelog and the artifacts listed in `docs/HANDOFF.md`.
- Model advice and release notes are also written into `CLAUDE.md`, so they apply even if the prompt is not pasted.
