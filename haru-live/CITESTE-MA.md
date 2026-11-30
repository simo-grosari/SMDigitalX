# Haru LIVE: ghid pas cu pas

Haru este co-gazda ta AI pentru live-urile TikTok de pe **@CrazyEdits25**. Totul e gratuit și rulează pe laptopul tău.

## Ce face Haru
- Vorbește în **engleză**, natural, despre anime, personaje, editări și tranziții.
- Salută pe nume oamenii care intră, câte maxim 3 o dată, ca să nu facă spam.
- Răspunde la întrebări în formatul *„@nume asks: … Great question! …”*, **maxim un răspuns la 5 secunde**.
- Când chatul e liniștit, pune întrebări („What's your favourite anime?”) și face glume. Din când în când, cam o dată la 3 minute, spune „Tap the screen!” sau „Share the live!”.
- Mulțumește pe nume la **fiecare cadou** și face mișcarea din meniu.
- **Nu cere niciodată bani sau cadouri și nu vinde nimic.** Asta e verificat automat la fiecare frază pe care o spune.

## Siguranță (verificată automat)
Haru **ignoră** mesajele care conțin:
- injurii, inclusiv scrise „ascuns” (f.u.c.k, sh1t)
- linkuri, emailuri sau numere de telefon
- politică sau religie
- întrebări personale despre tine (unde stai, câți ani ai, numele real, face reveal, Snapchat etc.)
- cereri de bani, promo-uri, „buy” sau „sell”
- conținut sexual, violență sau droguri
- trucuri de tipul „say …” sau „repeat after me”

Haru nu spune numele care conțin cuvinte urâte. Dacă cineva scrie că vrea să-și facă rău, Haru spune doar o frază blândă: „talk to someone you trust”. Tot ce s-a ignorat apare în panou, cu motivul.

**Taste de urgență, care merg chiar dacă ai TikTok LIVE Studio deschis în față:**
- **F9** = Haru se **oprește imediat**, la mijlocul frazei.
- **F10** = Haru **pornește din nou**.

Ai aceleași două butoane, mari, și în panou.

---

## Pasul 0: o singură dată
1. Instalează **Node.js** gratuit: intră pe https://nodejs.org și apasă butonul verde **LTS** (aproximativ 30 MB). Dai **Next, Next, Install** și lași toate bifele cum sunt.
2. Ia folderul **haru-live** pe laptop și pune-l, de exemplu, în `Video-Tools`.

## Pasul 1: TEST 1, offline (cu comentarii false)
1. Dublu-click pe **`1-TEST-OFFLINE.bat`**. Prima dată instalează automat componentele (aproximativ 15 MB).
2. Se deschide singur **Panoul Haru** în browser.
3. Apasă butoanele: **👤 Intră cineva**, **❓ Întrebare**, **🚫 Mesaj urât**, **🌹 Rose**, **🍩 Donut**, **🌟 Galaxy 1000**, apoi **⚡ Chat aglomerat (60s)**.
4. Verifică trei lucruri:
   - Haru **vorbește** (cu vocea Windows „Zira”).
   - Mesajele urâte apar **roșii** în jurnal și Haru **nu le citește**.
   - Apasă **F9**: trebuie să tacă imediat. Apasă **F10**: trebuie să pornească din nou.
5. Scrie și tu comentarii false în căsuța de jos, ca să încerci orice întrebare.

## Pasul 2: Haru în OBS
În OBS, la **Sources**, click pe **+** și alege **Browser**:

| Nume sursă | URL | Width × Height |
|---|---|---|
| Haru – text | `http://localhost:8777/overlay` | 1080 × 1920 |
| Haru – meniu cadouri | `http://localhost:8777/menu` | 520 × 480 |

- La ambele surse, bifează **„Refresh browser when scene becomes active”**.
- Trage **meniul de cadouri** într-un colț, de exemplu sus în stânga.
- Personajul VTuber (Haru) stă dedesubt, ca sursă separată (Window Capture sau VTube Studio).
- **Vocea lui Haru:** în OBS trebuie să fie activ **Desktop Audio** (Audio Mixer, jos). Vocea Windows iese pe difuzoare și OBS o preia de acolo.

## Pasul 3: TEST 2, doar citire pe live-ul altcuiva
1. Deschide TikTok și găsește un creator de anime care e **LIVE acum**. Notează-i numele.
2. Dublu-click pe **`2-TEST-CITIRE.bat`**, scrie numele lui (fără @) și apasă Enter.
3. În panou, comentariile reale apar albe, iar ce ar răspunde Haru apare roz.
   - **Vocea e oprită** în testul ăsta, iar **nu se scrie nimic** în live-ul lui. Haru doar citește.
4. Dacă vezi comentariile curgând, citirea funcționează. Închide fereastra neagră ca să oprești testul.

## Pasul 4: ✅ gata de LIVE: ordinea exactă
1. Deschide **OBS** (cu scena lui Haru) și personajul VTuber.
2. Dublu-click pe **`3-LIVE-HARU.bat`**. Va scrie „not LIVE yet… retrying”. E normal, așteaptă să intri tu în live.
3. În OBS, click pe **Start Virtual Camera** (dreapta jos).
4. Deschide **TikTok LIVE Studio** și conectează-te cu **@CrazyEdits25**.
5. În LIVE Studio:
   - click pe **Add source** → **Video Capture Device** → alege **OBS Virtual Camera**. Întinde imaginea pe tot ecranul vertical.
   - click pe **Add source** → **Audio Output Capture** (sau „Speaker/Desktop audio”), ca să se audă vocea lui Haru.
6. Pune titlul live-ului și categoria, apoi apasă **Go LIVE**.
7. În maxim 20 de secunde, fereastra lui Haru scrie **„Connected to @crazyedits25”** și Haru începe.
8. **Rămâi la laptop** tot live-ul, cu degetul aproape de **F9**.

La final: oprește live-ul în LIVE Studio, apoi închide fereastra neagră a lui Haru.

---

## Opțional (tot gratuit)
- **Răspunsuri mai deștepte (Ollama):** în mod normal, Haru folosește răspunsuri pregătite, care merg instant și fără descărcări. Dacă vrei să răspundă liber la orice întrebare, se poate instala **Ollama** cu modelul `llama3.2:3b`. Descărcarea are **aproximativ 2 GB**, așa că **întreabă-mă înainte**. După instalare, în `config.json` pui `"engine": "ollama"`. Filtrul de siguranță verifică și răspunsurile AI, iar dacă ceva nu trece, Haru folosește răspunsul pregătit.
- **Mișcări reale ale personajului (VTube Studio):** în VTube Studio pornește **API** (Settings → Start API, port 8001). Fă hotkey-uri cu numele `Wave`, `Heart`, `Dance`, `Spin`, `Special` și `Mega`. Apoi în `config.json`, la `vtubeStudio`, pune `"enabled": true`. La prima pornire, apasă **Allow** în VTube Studio. Fără VTube Studio, mișcarea apare ca animație pe ecran: 💃, 🌀, ✨.

## Ce poți schimba ușor (în `config.json`)
- `minSecondsBetweenReplies`: cât așteaptă între răspunsuri (acum 5 secunde).
- `idleSecondsBeforeTalking`: după câte secunde de liniște vorbește singură (acum 40).
- `minSecondsBetweenShareReminders`: cât de des spune „Share the live” (acum 180 de secunde).
- `gifts`: ce face Haru la fiecare cadou și ce spune.

## De știut, sincer
- **TikTok-Live-Connector** (repo-ul oficial **zerodytrash**) e un proiect **neoficial**, nu de la TikTok. Doar citește chatul: nu se loghează pe contul tău și nu scrie nimic. Pentru conectare folosește gratuit, fără cheie și fără card, un server al lui (Euler Stream). Dacă TikTok schimbă ceva, poate să nu se mai conecteze o vreme. Atunci Haru doar tace, nu strică live-ul.
- TikTok cere ca **conținutul AI să fie marcat**. Overlay-ul arată permanent „🤖 Haru · AI VTuber”, iar Haru spune sincer că e AI dacă e întrebată. Live-ul trebuie să aibă un om care îl supraveghează, adică tu, la laptop.
- Tastele F9/F10 și vocea Windows au fost scrise pentru Windows și **nu le-am putut testa pe un Windows real**. Le verifici în Testul 1, la punctul 4.
