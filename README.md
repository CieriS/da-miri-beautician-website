# Da Miri — Sito vetrina di Miriana Rossetti

Sito one-page per **Da Miri**, lo studio privato di **massaggi e cerette** di **Miriana Rossetti**.
Mobile first, prezzi sempre visibili, **nessuna posizione pubblicata** (l'indirizzo arriva su
WhatsApp alla conferma). Ogni sezione porta alla **prenotazione su WhatsApp** con un messaggio
già compilato per il trattamento scelto.

Sezioni, nell'ordine: Hero → Studio (`#studio`) → Massaggi (`#massaggi`) → Cerette (`#cerette`) →
Come funziona + FAQ (`#come-funziona`) → Recensioni (`#recensioni`) → Contatti (`#contatti`),
più la barra "Prenota su WhatsApp" fissa su mobile. Nel listino delle cerette si toccano le parti
che servono: totale e messaggio WhatsApp si compilano da soli.

Lo stile è sofisticato e minimale, con animazioni calme: sottolineature morbide a onda,
riflessi leggeri sulle foto e illustrazioni a linea sottile (foglia, goccia d'olio, pietre).

| | |
|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack) · React 19 |
| **Linguaggio** | TypeScript in modalità `strict` |
| **Styling** | Tailwind CSS v4 (configurazione CSS-first in `app/globals.css`) |
| **Tema** | `next-themes`: chiaro, scuro o di sistema |
| **Animazioni** | CSS + IntersectionObserver (rivelazioni, sottolineature, tracciati, riflessi) · scroll-driven animations CSS (passi fissati, parallasse, sfumature) · Framer Motion (micro-interazioni, CTA magnetica) |
| **Target** | Mobile-first: barra di prenotazione fissa, fisarmonica servizi, caroselli con snap |
| **Icone** | `lucide-react` |
| **Font** | Playfair Display (titoli) + Geist (testo), ospitati in locale da `next/font` |
| **Contenuti** | File JSON in `/data`, separati dalla logica |

---

## Indice

1. [Installazione e avvio locale](#1-installazione-e-avvio-locale)
2. [Struttura del progetto](#2-struttura-del-progetto)
3. [Architettura: dati, logica, presentazione](#3-architettura-dati-logica-presentazione)
4. [Animazioni](#4-animazioni)
5. [Modificare il tema (colori, font, effetti)](#5-modificare-il-tema-colori-font-effetti)
6. [Sostituire le immagini mockup](#6-sostituire-le-immagini-mockup)
7. [Collegare il WhatsApp reale](#7-collegare-il-whatsapp-reale)
8. [Modificare testi, prezzi e informazioni](#8-modificare-testi-prezzi-e-informazioni)
9. [Deploy](#9-deploy)
10. [Checklist prima del lancio](#10-checklist-prima-del-lancio)
11. [Risoluzione problemi](#11-risoluzione-problemi)

---

## 1. Installazione e avvio locale

### Requisiti

- **Node.js ≥ 20.9** (richiesto da Next.js 16) **oppure** **Bun ≥ 1.2**
- Un package manager a scelta: `npm`, `pnpm`, `yarn` o `bun`

### Installazione

```bash
# con Bun (usa il lockfile incluso)
bun install

# oppure con npm
npm install
```

### Variabili d'ambiente

```bash
cp .env.example .env.local
```

| Variabile | Descrizione |
|---|---|
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Numero WhatsApp internazionale, **solo cifre** (es. `393471234567`). Ha la precedenza su `data/site.json`. |
| `NEXT_PUBLIC_SITE_URL` | URL pubblico per canonical, sitemap, robots, Open Graph e dati strutturati (oggi `https://damiri.vercel.app`). Ha la precedenza su `data/site.json`. |

Senza `.env.local` vengono usati i valori di `data/site.json`.

### Avvio in sviluppo

```bash
npm run dev
```

Con Bun, anche senza Node installato:

```bash
bun --bun run dev
```

Apri l'indirizzo mostrato nel terminale (di solito [http://localhost:3000](http://localhost:3000)).

**Provarlo dallo smartphone** (consigliato: è il target principale): collega il telefono alla
stessa rete Wi-Fi del computer e apri l'indirizzo **Network** stampato dal terminale
(es. `http://192.168.1.69:3000`). Le reti locali `192.168.*.*`, `10.*.*.*` e `*.local` sono già
autorizzate in `next.config.ts` → `allowedDevOrigins`; per altri indirizzi aggiungili lì
(vedi §11).

### Script

| Script | Cosa fa |
|---|---|
| `dev` | Server di sviluppo con Turbopack |
| `build` | Build di produzione: type-check, **validazione dei JSON** e generazione statica |
| `start` | Serve la build di produzione |
| `lint` | ESLint (`core-web-vitals` + TypeScript) |
| `test` | Test unitari (`bun test`, cartella `tests/`): contenuti, prezzi, link WhatsApp, JSON-LD, SEO |
| `e2e` | Test Playwright su telefono a 375px, Chromium e (per gesti, animazioni e listino cerette) WebKit, il motore di Safari; accessibilità con axe anche a 1280px: `bunx playwright install chromium webkit` la prima volta (cartella `e2e/`, file `*.e2e.ts`): avvia da solo build e server sulla porta 3107, più un `next dev` sulla 3117 (`EXPIRED_PORT`) con `DISPONIBILITA_OGGI=2099-01-01` per provare la riga di disponibilità scaduta. Spegni prima `bun run dev` nella stessa cartella: Next ammette un solo `next dev` per progetto |

Per verificare tutto prima di un deploy:

```bash
bun run lint && bun run build && bun test && bun run e2e
```

I test unitari controllano anche i casi limite dei dati (prezzo doppio o mancante, massaggio senza
durate, id duplicati, `{area}` reintrodotto…) e che nei testi non ricompaiano zona, città, via o mappa.

---

## 2. Struttura del progetto

```
.
├── data/                        # ◆ DATI DA ESPORRE: solo JSON, nessuna logica
│   ├── site.json                #   Brand, SEO, WhatsApp e messaggi, orari, P.IVA (nessuna posizione)
│   ├── navigation.json          #   Voci di menu, etichette dell'header e accessibilità
│   ├── hero.json                #   Titolo, sottotitolo, CTA, etichette dei prezzi, dati rapidi
│   ├── disponibilita.json       #   Riga "posti liberi questa settimana" (attiva, scadenza)
│   ├── scelta.json              #   "Scegli in 3 tocchi": domande, scelte, rimandi al listino
│   ├── benefits.json            #   "Perché uno studio privato?" e vantaggi
│   ├── listino.json             #   ◆ LISTINO: massaggi (durate, prezzi) e cerette donna/uomo/pacchetti
│   ├── services.json            #   Testi ed etichette delle sezioni Massaggi e Cerette
│   ├── steps.json               #   "Come funziona" (3 passi) e domande frequenti
│   ├── testimonials.json        #   Recensioni
│   ├── contact.json             #   CTA finale, orari, card "Dove", footer
│   └── images.json              #   Registro di tutte le immagini (src, alt, ritaglio)
├── lib/                         # ◆ LOGICA
│   ├── types.ts                 #   Schema dei JSON (input) e dei contenuti risolti (output)
│   ├── content.ts               #   Loader: valida i JSON, risolve riferimenti, genera link e prezzi
│   ├── format.ts                #   formatPrice(), resolvePrice(), priceText(), interpolate()
│   ├── cerette.ts               #   Voci di ceretta scelte: pacchetti, risparmio, totale, messaggio (puro)
│   ├── scroll.ts                #   scrollToReveal(): quanto scorrere per portare in vista un blocco
│   ├── scelta.ts                #   "Scegli in 3 tocchi": rimandi al listino e percorso (reducer puro)
│   ├── disponibilita.ts         #   Riga di disponibilità: visibile o no alla data del build
│   ├── icons.ts                 #   Registro delle icone utilizzabili dai JSON
│   ├── whatsapp.ts              #   createWhatsAppLink()
│   ├── schema.ts                #   JSON-LD schema.org/BeautySalon (solo il paese, niente indirizzo)
│   ├── motion.ts                #   Spring, curve e varianti di Framer Motion
│   └── utils.ts                 #   cn()
├── components/                  # ◆ PRESENTAZIONE: ricevono contenuti già pronti come props
│   ├── illustrations/
│   │   └── line-art.tsx         #   Foglia, goccia d'olio, pietre impilate (SVG tracciati, aria-hidden)
│   ├── providers/
│   │   └── providers.tsx        #   ThemeProvider + MotionConfig
│   ├── sections/
│   │   ├── header.tsx           #   Navigazione, tema, CTA, menu mobile
│   │   ├── hero.tsx
│   │   ├── choose-treatment.tsx #   Sotto la hero: "Scegli in 3 tocchi"
│   │   ├── chooser.tsx          #   Percorso a pulsanti (aria-pressed, risultato aria-live)
│   │   ├── availability-note.tsx #  Riga della disponibilità (nulla se spenta o scaduta)
│   │   ├── benefits.tsx
│   │   ├── services.tsx         #   Massaggi: fisarmonica su mobile, card da tablet
│   │   ├── service-card.tsx     #   Card massaggio con durate e prezzi, riflesso leggero
│   │   ├── waxing.tsx           #   Cerette: listino + un'unica CTA con il totale
│   │   ├── price-list.tsx       #   PriceList: una <table> per gruppo, righe selezionabili
│   │   ├── wax-selection.tsx    #   Voci scelte (Context), riepilogo e CTA sotto il listino
│   │   ├── how-it-works.tsx     #   "Come funziona": Steps + Faq
│   │   ├── steps.tsx            #   Passi in <ol>
│   │   ├── faq.tsx              #   Domande frequenti con <details> nativi
│   │   ├── booking-button.tsx   #   CTA WhatsApp con attributo data-service (analytics)
│   │   ├── testimonials.tsx
│   │   ├── contact.tsx          #   Footer: CTA, orari, card "Dove" (niente indirizzo né mappa)
│   │   └── mobile-booking-bar.tsx # Barra fissa su mobile: "Prenota su WhatsApp" o totale delle cerette
│   └── ui/
│       ├── accent.tsx           #   Parola in evidenza con sottolineatura morbida
│       ├── animated-details.tsx #   <details> che si apre e chiude in altezza (massaggi, FAQ)
│       ├── button.tsx           #   Bottone-link con spring; `sm` alto 44px (area di tocco)
│       ├── carousel-track.tsx   #   Carosello con snap su mobile, griglia da tablet
│       ├── container.tsx
│       ├── graded-image.tsx     #   next/image + color grading + riflesso leggero
│       ├── hover-card.tsx
│       ├── logo.tsx             #   Logo con tratto disegnato
│       ├── reveal.tsx           #   Rivelazione allo scroll resiliente (Stagger, FadeUp, Reveal)
│       ├── rich-title.tsx       #   Rende i titoli { text, accent }
│       ├── section-heading.tsx  #   Eyebrow, titolo, descrizione, illustrazione
│       └── theme-toggle.tsx
├── app/
│   ├── globals.css              #   Design tokens, tipografia, effetti
│   ├── layout.tsx               #   Font, metadata SEO da data/site.json, Analytics
│   ├── opengraph-image.tsx      #   Immagine social generata
│   ├── robots.ts · sitemap.ts   #   robots.txt e sitemap.xml (logica in seo.ts)
│   └── page.tsx                 #   Composizione: collega contenuti e sezioni
├── next.config.ts               #   Domini autorizzati per le immagini remote
└── .env.example
```

---

## 3. Architettura: dati, logica, presentazione

Il progetto è diviso in tre livelli con responsabilità nette:

```
 data/*.json            lib/content.ts                 app/page.tsx          components/
┌──────────────┐    ┌──────────────────────────┐    ┌───────────────┐    ┌──────────────────┐
│ testi        │    │ 1. valida la forma (tipi)│    │ importa i     │    │ rendono solo     │
│ prezzi       │───►│ 2. risolve immagini/icone│───►│ contenuti e   │───►│ markup e         │
│ immagini     │    │ 3. applica variabili env │    │ li passa come │    │ animazioni       │
│ messaggi     │    │ 4. link WhatsApp, prezzi │    │ props         │    │ (nessuna logica  │
│ etichette    │    │ 5. sostituisce {segnap.} │    │               │    │  di business)    │
└──────────────┘    └──────────────────────────┘    └───────────────┘    └──────────────────┘
```

### 3.1 `data/`: cosa si mostra

Solo JSON, modificabili senza toccare il codice. **Ogni testo visibile** sta qui, comprese
le etichette per l'accessibilità (es. "Apri menu") e i messaggi WhatsApp precompilati.

I JSON non contengono logica, ma possono usare:

- **riferimenti**: `"image": "hero"` punta a una chiave di `data/images.json`; `"icon": "gem"` punta a un'icona registrata in `lib/icons.ts`;
- **segnaposto**: `"Fondatrice di {brand}"`, sostituiti dal loader (elenco completo al §8.3);
- **titoli con enfasi**: `{ "text": "Non un salone.", "accent": "Il tuo momento." }`. La parte `accent` è in corsivo, con la sottolineatura morbida.

### 3.2 `lib/`: come si elaborano

`lib/content.ts` è l'**unico punto** che legge i JSON. Si occupa di:

1. **Validazione a build time.** Ogni JSON è assegnato al proprio tipo (`const heroData: HeroData = heroJson`). Un campo mancante o del tipo sbagliato fa fallire `tsc` e `next build` con l'indicazione del file.
2. **Validazione a runtime** (sempre durante la build statica). Immagini inesistenti, icone non registrate, segnaposto sconosciuti e valutazioni fuori scala (1–5) generano errori espliciti con prefisso `[data]`.
3. **Risoluzione** delle chiavi immagine e dei nomi icona.
4. **Variabili d'ambiente**, che sovrascrivono numero WhatsApp e URL.
5. **Dati derivati**: link WhatsApp per ogni trattamento (con il `data-service` per l'analytics), prezzi validati e formattati (`30 €`, `da 30 €`), elenco delle offerte per il JSON-LD, testi con segnaposto sostituiti.

L'output sono oggetti tipizzati (`HeroContent`, `MassagesContent`, `WaxingContent`…) definiti in `lib/types.ts`.
Tutto passa da `buildContent(dati, ambiente)`, una funzione pura: i test la chiamano con dati modificati.

> **Passare a un CMS** (Sanity, Contentful, Strapi…) significa riscrivere solo
> `lib/content.ts` mantenendo gli stessi tipi di output: i componenti restano invariati.

### 3.3 `components/`: come si mostrano

I componenti ricevono i contenuti **già pronti** via props (`<Services content={services} />`)
e non importano mai i JSON. `app/page.tsx` fa da collegamento.

### 3.4 Server e Client Components

La pagina è **statica** (`○ /` in `next build`). Solo le parti interattive sono Client Components:

| Componente | Tipo | Perché |
|---|---|---|
| `sections/*` (tranne header e card), `ui/container`, `ui/section-heading`, `ui/rich-title`, `ui/graded-image` | Server | Markup statico |
| `providers/providers.tsx` | **Client** | Context di tema e motion |
| `sections/header.tsx` | **Client** | Scroll, menu mobile, tasto Esc |
| `sections/service-card.tsx`, `ui/button.tsx`, `ui/hover-card.tsx` | **Client** | Spring in hover e tap |
| `ui/reveal.tsx`, `ui/carousel-track.tsx` | **Client** | IntersectionObserver e indicatori del carosello |
| `sections/mobile-booking-bar.tsx` | **Client** | Mostra o nasconde la barra in base allo scroll, porta il totale delle cerette |
| `sections/wax-selection.tsx`, `sections/price-list.tsx` | **Client** | Voci di ceretta scelte, condivise fra listino e barra (`WaxSelectionProvider` in `app/page.tsx`) |
| `sections/chooser.tsx` | **Client** | Stato del percorso "Scegli in 3 tocchi" |
| `ui/accent.tsx`, `ui/logo.tsx`, `illustrations/line-art.tsx` | Server | Animazioni in puro CSS |
| `ui/theme-toggle.tsx` | **Client** | `useTheme()` |
| `ui/animated-details.tsx` | **Client** | misura e anima l'altezza |

Ai Client Components arrivano solo dati serializzabili (stringhe, numeri, elementi JSX). Le
icone dei vantaggi, che sono componenti, vengono usate soltanto da Server Components.

---

## 4. Animazioni

| Animazione | Dove | Tecnica | File |
|---|---|---|---|
| **Ingresso della hero** | Titolo, testo, CTA e dati rapidi | CSS `@keyframes rise` in sequenza: parte al primo paint, senza JavaScript | `.hero-rise` |
| **Titolo parola per parola** | Titolo della hero | Ogni parola è un `inline-block` con `rise` sfalsato (max 12 passi); gli spazi restano testo | `components/ui/word-rise.tsx`, `.word-rise` |
| **Foto che respira** | Immagine grande della hero | `transform: scale(1 → 1.03)`, ciclo di 6 s avanti e indietro | `.hero-breathe` |
| **Rivelazione a maschera** | Foto della sezione studio | `clip-path: inset(… round 1.5rem)` che si apre dal basso, bordo che si dissolve | `MaskReveal` in `reveal.tsx`, `[data-reveal-mask]` |
| **Listino a cascata** | Righe delle tabelle cerette | `data-reveal-item` per riga, indice per gruppo (max 8); prezzi con cifre tabellari, nessun contatore | `sections/price-list.tsx` |
| **CTA magnetica** | Bottoni WhatsApp, solo desktop con puntatore preciso | Segue il puntatore di max 8px (spring Framer Motion) | `components/ui/button.tsx` (`magnetic`), `magnetOffset` in `lib/motion.ts` |
| **Promemoria della barra** | Barra di prenotazione mobile | Una sola pulsazione dopo 20 s senza interazioni, mai ripetuta | `sections/mobile-booking-bar.tsx`, `scheduleIdleOnce`, `.booking-nudge` |
| **Onda disegnata allo scroll** | Parole in evidenza dei titoli di sezione | `animation-timeline: view()`: la sottolineatura segue l'ingresso del titolo. Un antenato con `overflow: hidden` la ferma (diventa lui il contenitore di scroll): usare `flow-root overflow-clip`, come nei contatti | `.stroke-accent` |
| **Passi fissati** | "Come funziona" | Lista `sticky` in un contenitore di 150svh (mobile) / 200svh (desktop); fondo del passo attivo e illustrazione (foglia → goccia → pietre) guidati da una `view-timeline` | `sections/steps.tsx`, `.steps-*` |
| **Parallasse a strati** | Sezione studio, da 768px | Foto ±16px, foglia ±28px in senso opposto, `view()` | `.parallax-image`, `.parallax-leaf` |
| **Sfondo che sfuma** | Ingresso e uscita di "Come funziona" | `opacity` del fondo `surface` legata allo scroll, bordi a maschera sfumata | `.section-tint` |
| **Fade-up con stagger** | Tutti i blocchi, allo scroll | IntersectionObserver + transizioni CSS | `components/ui/reveal.tsx`, `[data-reveal]` |
| **Sottolineatura morbida** | Sotto le parole in evidenza dei titoli | `background-size` di un'onda SVG; `box-decoration-break: clone` la ripete su ogni riga | `components/ui/accent.tsx`, `.stroke-accent` |
| **Tratto del logo** | Sotto "Miri", ridisegnato in hover | `stroke-dashoffset` con `pathLength="1"` | `components/ui/logo.tsx`, `.logo-swash` |
| **Illustrazioni line-art** | Foglia, goccia d'olio, pietre (intestazioni di sezione) | `stroke-dashoffset`, tracciati in sequenza | `components/illustrations/line-art.tsx`, `.draw-path` |
| **Riflesso leggero** | Foto e card servizi | Desktop: in hover. Touch: passa da solo quando la foto compare | `.sheen-sweep` in `globals.css` |
| **Micro-interazioni** | Bottoni, card, switch del tema, menu | Framer Motion `whileHover` / `whileTap` / `AnimatePresence` | `lib/motion.ts` → `hoverSpring` |

### Feedback al tocco

- **Pressione** (`.press` in `app/globals.css`): ogni `<button>`/`<summary>` nativo scala a 0.95 mentre è premuto (righe larghe con `.press-soft`: 0.97). Si preme in 0.05 s e torna in 0.45 s, così si vede anche un tocco brevissimo. `Button` (0.95) e il tema (0.9) usano `whileTap` di Framer Motion con gli stessi tempi di pressione (`tapPress` in `lib/motion.ts`). Quasi tutti i bottoni e le righe cambiano anche leggermente colore (non le scelte di "Scegli", i prezzi della hero né gli indicatori delle recensioni). La regola è fuori dai layer per prevalere su `transition-colors`.
- **Link** (issue #21): i prezzi della hero usano `.press`; le voci del menu `whileTap` a 0.97, perché lì Chromium perde `:active` appena parte la scala CSS e un tocco breve non si vedeva. I link di solo testo (logo, footer, menu da tablet) usano `.press-text`: cambiano colore senza muoversi, con `.press-underline` anche una sottolineatura (footer). Un test tocca ogni link, bottone e riga di header, menu, contenuto, barra di prenotazione e contatti (di "Scegli" solo il primo passo) e fallisce se uno non reagisce.
- **Apertura** (`.expand-body`): il contenuto di un massaggio o di una FAQ aperta sale di 8px e compare in 0.45 s. Si anima anche l'altezza, in apertura e in chiusura (0.55 s), con `components/ui/animated-details.tsx`: la misura in JavaScript perché Safari non supporta `interpolate-size`. Senza JavaScript l'apertura è quella nativa, immediata.
- **Più massaggi aperti insieme** (decisione del 2026-12-20): i `<details>` non hanno `name`. Con uno solo aperto alla volta, la chiusura di quello sopra faceva salire la pagina di circa 435px e la riga toccata usciva dallo schermo. Da rivedere solo se si sa tenere ferma la riga anche in Safari.
- Con "Riduci movimento" nulla si muove (resta il cambio di colore, dove c'è); test in `e2e/button-motion.e2e.ts`.

### Contenuti sempre visibili (anche senza JavaScript)

Le animazioni **non nascondono mai il contenuto nell'HTML del server**:

- la hero entra con animazioni CSS che partono subito, senza attendere JavaScript;
- `reveal.tsx` nasconde un blocco **solo dopo l'idratazione** e **solo se è fuori schermo**, per poi rivelarlo allo scroll. Se il JavaScript è lento, bloccato o in errore, la pagina resta completamente leggibile.

### Scelte di prestazioni e accessibilità

- Riflesso, sottolineature e tracciati sono **solo CSS** e animano proprietà leggere (`translate`, `scale`, `opacity`, `stroke-dashoffset`).
- L'immagine della hero (LCP) non ha animazione d'ingresso.
- Con **"Riduci movimento"** attivo la pagina è **statica e completa**: nessuna animazione (nemmeno dissolvenze), sottolineature, tracciati e maschere già completi, "Come funziona" non fissato. Lo verifica `e2e/motion.e2e.ts`.
- **Scroll-driven animations** solo dentro `@supports (animation-timeline: view())`: dove mancano (es. Firefox senza flag) resta la versione statica. Niente scroll hijacking, WebGL o cursori personalizzati.
- Solo `transform`, `opacity` e `clip-path`, con un'eccezione voluta: l'onda `.stroke-accent` anima `background-size` (deve ripetersi su ogni riga del titolo, cosa che `clip-path` non permette); è piccola e non sposta il layout.
- La rivelazione a maschera usa `clip-path` con angoli arrotondati e una breve dissolvenza, non un bordo sfumato vero: servirebbe `mask-image` animata, che ridisegna l'immagine a ogni frame (decisione del 2026-12-19; da rivedere solo se il browser rendesse composita l'animazione di `mask-image`).
- Misure (Chromium headless, build di produzione, scroll dell'intera pagina): **CLS 0** a 375px e 1440px, chiaro e scuro; frame mediano e p95 a 16,7 ms, nessun frame oltre 33 ms. Lo spostamento del layout è anche un test e2e (CLS < 0,02).
- Su **touch screen** i contenuti rivelati in hover su desktop sono sempre visibili (variante `can-hover:`).

### Esperienza mobile (target principale)

| Elemento | Comportamento su smartphone | File |
|---|---|---|
| **Barra di prenotazione** | Fissa in basso nella zona del pollice. Compare dopo le CTA della hero e si ritira sui contatti. Rispetta l'area sicura dell'iPhone. Con delle voci di ceretta scelte mostra "Prenota 3 parti · 40 €" al posto della CTA generica | `sections/mobile-booking-bar.tsx` |
| **Listino cerette** | Ogni riga si sceglie con un tocco in qualunque punto. Il bottone della sezione si nasconde finché il totale è nella barra (un solo bottone); da tablet in su, senza barra, il totale è nel bottone della sezione. "Azzera la scelta" riporta tutto com'era. Senza JavaScript resta un listino da leggere | `sections/price-list.tsx`, `sections/wax-selection.tsx`, `e2e/cerette.e2e.ts`, `e2e/cerette-webkit.e2e.ts` |
| **Header e menu** | Solo logo, tema e menu (target da 44px). Il menu è a tutto schermo, con voci grandi e CTA WhatsApp in fondo | `sections/header.tsx` |
| **Hero** | Prima schermata (375×812) senza scorrere: foto a tutta larghezza sotto l'header (sfumatura in alto per leggere logo e menu), titolo, prezzi di partenza "Massaggi da… / Cerette da…" che portano al listino, bottone "Prenota su WhatsApp", riga di disponibilità. Ritratto, "Come funziona" e dati rapidi solo da 640px in su. Il testo non sta mai sopra la foto | `sections/hero.tsx`, `e2e/hero.e2e.ts` |
| **Scegli in 3 tocchi** | Subito dopo la hero: pulsanti grandi in griglia 2×2, risultato con prezzo e WhatsApp; "Ricomincia". Per la ceretta "Per lei / Per lui" porta al listino giusto, senza proporre un pacchetto. Seconda domanda e risultato si portano in vista solo se sono fuori dallo schermo (senza animazione con "Riduci movimento"). Bordo dei riquadri almeno 3:1. Funziona da tastiera, non blocca mai lo scroll | `sections/choose-treatment.tsx` |
| **Servizi** | Fisarmonica con prezzi visibili da chiusa; il primo trattamento è aperto, gli altri si aprono senza chiudere i precedenti; ognuno con bottone "Prenota {trattamento}". È `<details>` nativo: funziona anche senza JavaScript | `sections/services.tsx` |
| **Galleria e recensioni** | Caroselli con snap, anteprima dell'elemento successivo e indicatori toccabili (pallino da 6px, area di tocco 44×44px); da tablet in su diventano griglie | `ui/carousel-track.tsx` |
| **Tocchi** | Ogni bottone, riga della fisarmonica, opzione di "Scegli", prezzo della hero, voce del menu e indicatore si "preme" (scala lieve); logo e link del footer cambiano colore; il servizio aperto fa entrare il contenuto dal basso. Niente con "Riduci movimento" | `app/globals.css` (`.press`, `.expand-body`), `e2e/button-motion.e2e.ts` |
| **Contatti** | CTA a tutta larghezza, orari e indirizzo prima della mappa decorativa | `sections/contact.tsx` |

**Mai scroll orizzontale**, anche con il testo ingrandito dal telefono (125% e 150%) e da 320px
in su: i bottoni vanno a capo (`ui/button.tsx`), le colonne con testo usano `minmax(0,1fr)`,
le parole troppo lunghe si spezzano (`overflow-wrap` sul `body`), l'header cresce in altezza
invece di sporgere e le sue icone restano a 44px. Nessun `overflow-x: hidden`/`clip` sulla
pagina: nasconderebbe il contenuto invece di adattarlo. Lo verifica `e2e/overflow.e2e.ts`
(320–1280px, chiaro e scuro, con e senza "Riduci movimento", scroll fino in fondo).

**Indicatori delle recensioni** (issue #19): con 6 recensioni i pallini occupano 264px, dentro i 280px
utili a 320px. Con una settima, o con il testo al 150% a 320px, le aree si stringono in larghezza (mai in
altezza) invece di sovrapporsi o uscire dallo schermo.
Decisione del 2026-12-22: i pallini distano 44px (prima 18px) per toccarli bene anche in larghezza. Scartate le
aree alte 44px ma strette, con i pallini più vicini; da rivedere se le recensioni diventano più di 6.

La barra di prenotazione si aggancia agli attributi `data-booking-bar="after"` (CTA della hero) e
`data-booking-bar="hide"` (sezione contatti): spostandoli si cambia il punto in cui compare o sparisce.

### Controllo automatico di accessibilità

`e2e/accessibility.e2e.ts` passa la pagina con axe (`@axe-core/playwright`), regole WCAG 2.1 A e AA, in
chiaro e in scuro, a 375px e 1280px: pagina appena aperta, un massaggio e una domanda aperti, menu aperto,
e il contrasto dei colori **mentre si preme**.

- Un contrasto che axe non sa determinare conta come errore. Dove il fondo è uno pseudo-elemento o
  un'immagine, il test lo sostituisce con un colore piatto equivalente (`FLAT_BACKGROUNDS`).
- I difetti accettati stanno in `KNOWN_VIOLATIONS`, elemento per elemento, con origine e data; il test fallisce
  anche quando un'eccezione non serve più. Oggi ce n'è una: il nome gigante in fondo, pura decorazione.
- axe trova solo una parte dei problemi: VoiceOver, tastiera e zoom si provano a mano (issue #4).

### Personalizzare

- **Aggiungere un'illustrazione a una sezione**: `ornament={<LineArt name="leaf" className="w-16" />}` su `<SectionHeading>`. I nomi disponibili sono `leaf`, `oil` e `stones`. Le illustrazioni sono sempre decorative (`aria-hidden`).
- **Creare una nuova illustrazione**: aggiungi una voce in `illustrations` dentro `line-art.tsx`, con `viewBox`, `strokeWidth` e l'elenco dei `paths` (disegnati nell'ordine dell'array).
- **Riflesso su una nuova card**: la card deve avere la classe `group` e `position: relative`; aggiungi `<span aria-hidden className="sheen-sweep" />` come primo figlio.
- **Velocità**: durate e curve sono in `lib/motion.ts` (`hoverSpring`, `EASE_SOFT`; logica pura testata in `tests/motion.test.ts`) e nei blocchi `.sheen-sweep`, `.stroke-accent` e `.draw-path` di `globals.css` (curve `--ease-soft`, `--ease-stroke`).

---

## 5. Modificare il tema (colori, font, effetti)

Tutto è centralizzato in **`app/globals.css`**: `:root` per il tema chiaro, `.dark` per quello scuro.

### 5.1 Colori

```css
:root {
  --background: #fafafa;   /* Sfondo */
  --foreground: #171717;   /* Testo principale */
  --accent: #d4a373;       /* Nude / Blush */
  --surface: #ffffff;      /* Superfici elevate */
  --accent-ink: #8c5e34;   /* Accento per TESTI piccoli (contrasto AA) */
  --accent-foreground: #171717;
}
.dark {
  --background: #0a0a0a;
  --foreground: #ededed;
  --accent: #e6ccb2;       /* Soft Rose Gold */
  --surface: #1a1a1a;
  --accent-ink: #e6ccb2;
  --accent-foreground: #0a0a0a;
}
```

Il blocco `@theme inline` genera le utility Tailwind corrispondenti (`bg-accent`,
`text-accent-ink`, `bg-surface`, `text-muted`, `border-border`…). **Basta cambiare
l'esadecimale**: tutte le sezioni si aggiornano.

> `--accent-ink` esiste perché il nude `#D4A373` su `#FAFAFA` ha un contrasto di circa 2,2:1,
> troppo basso per i testi piccoli e per il contorno del focus (che infatti usa `--accent-ink`). Se cambi `--accent`, scegli un `--accent-ink` con
> contrasto ≥ 4,5:1 sullo sfondo ([WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)).

### 5.2 Colori degli effetti

| Token | Effetto |
|---|---|
| `--accent-stroke` | SVG dell'onda sotto le parole in evidenza (data URI). Cambia `stroke` (`%23` + esadecimale) e `stroke-opacity` per colore e intensità. |
| `--sheen-strong`, `--sheen-soft` | Luminosità del riflesso leggero sulle foto |

> Nel data URI il `#` va scritto `%23`: per esempio `stroke='%23d4a373'`.

### 5.3 Color grading delle immagini

```css
--image-filter:       saturate(0.82) sepia(0.08) contrast(1.02) brightness(1);
--image-filter-hover: saturate(1)    sepia(0)    contrast(1)    brightness(1);
--image-overlay:      linear-gradient(…);
```

- **Più editoriale**: aumenta `sepia` o riduci `saturate`.
- **Nessun filtro**: `--image-filter: none; --image-filter-hover: none;`.
- Mantieni **le stesse funzioni nello stesso ordine** nei due filtri, altrimenti la transizione salta.

### 5.4 Font e tema predefinito

- **Font**: in `app/layout.tsx` (`next/font/google`), esposti come `--font-playfair` e `--font-geist-sans` e usati con `font-serif` e `font-sans`.
- **Tema iniziale**: in `components/providers/providers.tsx`, `defaultTheme="system" | "light" | "dark"`.

---

## 6. Sostituire le immagini mockup

Tutte le immagini sono in **`data/images.json`**. Gli altri JSON le richiamano per chiave.

```json
{
  "hero": {
    "src": "/images/hero.jpg",
    "alt": "Mani che versano olio da massaggio sulla schiena di una persona sdraiata sul lettino",
    "position": "50% 35%"
  }
}
```

| Campo | Descrizione |
|---|---|
| `src` | Percorso locale (in `public/`) oppure URL remoto autorizzato |
| `alt` | Descrizione accessibile in italiano di ciò che si vede davvero (persone, gesto, luce) |
| `position` | *Opzionale.* `object-position` per spostare il ritaglio |

### 6.1 Formati consigliati

| Chiave | Dove | Formato a schermo | Sorgente consigliata |
|---|---|---|---|
| `hero` | Hero: banda a tutta larghezza su mobile (40% dello schermo), arco verticale da tablet | soggetto al centro, va bene un ritaglio orizzontale | ≥ 1600 × 2200 px |
| `portrait` | Miniatura accanto al nome | 1:1 | **Ritratto di Miriana**, ≥ 400 px |
| `studio` | Sezione vantaggi | 4:3 su mobile, 1:1 su desktop | ≥ 1400 × 1400 px |

### 6.2 Passare a immagini locali

1. Copia le foto in `public/images/` (JPG o WebP, idealmente < 500 KB).
2. In `data/images.json` imposta `"src": "/images/nome-file.jpg"` e aggiorna `alt`.
3. Quando nessuna immagine è più remota, rimuovi `remotePatterns` da `next.config.ts`.

`next/image` genera da solo le versioni responsive (WebP/AVIF).

### 6.3 Immagini da un altro dominio

```ts
// next.config.ts
images: {
  remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/damiri/**" }],
},
```

---

## 7. Collegare il WhatsApp reale

### 7.1 Numero

**Consigliato**, con variabile d'ambiente (in locale e sull'hosting):

```bash
NEXT_PUBLIC_WHATSAPP_NUMBER=393471234567
```

**Oppure** in `data/site.json`:

```json
"whatsapp": { "number": "393471234567", … }
```

| Scritto così | Va inserito così |
|---|---|
| `+39 347 123 4567` | `393471234567` |
| `347 1234567` | `393471234567` (aggiungi `39`) |
| `0039 347 1234567` | `393471234567` (togli `00`) |

> Le variabili `NEXT_PUBLIC_*` vengono lette a build time: dopo averle cambiate serve un nuovo deploy.

### 7.2 Messaggi precompilati

Sono in `data/site.json` → `whatsapp.messages`:

| Chiave | Usato da | Segnaposto |
|---|---|---|
| `default` | "Prenota" (header), barra mobile, "Prenota su WhatsApp" e "Scrivi su WhatsApp" (footer) | — |
| `service` | Ogni massaggio e la CTA delle cerette: senza selezione `waxing.bookingService` ("una ceretta"), con una selezione l'elenco delle parti e il totale (`waxing.selection.message` in `data/services.json`) | `{service}` |
| `advice` | "Chiedi un consiglio" (massaggi) | — |

I link vengono generati in `lib/content.ts` tramite `createWhatsAppLink()` (`lib/whatsapp.ts`); quello
delle parti scelte nel browser, da `lib/cerette.ts`. Esempio: *"Vorrei prenotare: ceretta donna (ascelle,
inguine) + uomo (schiena), totale 42 €"*.

### 7.3 Verifica

Clicca "Prenota" da smartphone: deve aprirsi la chat col numero corretto e il messaggio già scritto.

### 7.4 Quale trattamento viene richiesto (analytics)

Ogni CTA WhatsApp sta dentro un elemento con `data-service` (senza, il clic è registrato come `generale`): l'`id` del massaggio
(es. `massaggio-rilassante`), `ceretta`, `consiglio` o `generale`. È il punto unico da cui
l'evento analytics legge il trattamento: chi aggiunge un bottone WhatsApp usa
`components/sections/booking-button.tsx`, e un test e2e verifica che nessun link ne resti fuori.
Le cerette valgono sempre `ceretta`, anche dalla barra con il totale: le parti scelte non vanno nell'analytics.

### 7.5 Per Miriana: l'indirizzo in automatico con WhatsApp Business

Il sito non mostra l'indirizzo: il messaggio della cliente arriva già scritto, e l'indirizzo lo
mandi tu quando confermi. Per non riscriverlo ogni volta, sul telefono con **WhatsApp Business**:

1. **Impostazioni → Strumenti per l'attività → Risposte rapide → Aggiungi** (icona `+`).
2. Messaggio, per esempio: *"Perfetto, ti aspetto! Lo studio è in [via e numero], citofono [nome]. Arriva 5 minuti prima 😊"*.
3. Scorciatoia: `/indirizzo`.
4. Quando confermi un appuntamento, scrivi `/` nella chat e scegli la risposta.

Facoltativo: **Strumenti per l'attività → Messaggio di benvenuto** per rispondere subito a chi scrive
la prima volta (es. *"Ciao! Ti rispondo appena finisco con la persona in studio"*). Non metterci
l'indirizzo: arriverebbe a chiunque scriva, anche senza appuntamento.

---

## 8. Modificare testi, prezzi e informazioni

### 8.1 Cosa voglio cambiare → quale file

Tutto ciò che si può cambiare sta in `data/*.json`, mai nel codice: un test (`tests/no-hardcoded-content.test.ts`)
fallisce se un prezzo, una durata o un contatto compare scritto in `components/` o `app/`.

| Cosa voglio cambiare | File |
|---|---|
| Nome, SEO, orari, P.IVA, Instagram, fascia di prezzo | `data/site.json` |
| Menu, "Prenota", etichette accessibili | `data/navigation.json` |
| Titolo, sottotitolo, CTA, etichette dei prezzi di partenza e dati rapidi della hero (il prezzo "da…" si calcola da solo dal listino) | `data/hero.json` |
| **Disponibilità della settimana** (riga sotto le CTA della hero) | **`data/disponibilita.json`** (§8.7) |
| "Scegli in 3 tocchi": domande, scelte, trattamento proposto o listino di arrivo | `data/scelta.json` (§8.8) |
| Vantaggi (titoli, testi, icone) | `data/benefits.json` |
| **Listino**: voci, durate e prezzi di massaggi e cerette (donna, uomo, pacchetti) | **`data/listino.json`** |
| Numero WhatsApp e messaggi precompilati, URL del sito, link Instagram | `data/site.json` (o le variabili d'ambiente §1) |
| Titoli e testi delle sezioni Massaggi e Cerette, testo del bottone cerette, testi della selezione (`waxing.selection`) | `data/services.json` |
| Come funziona e domande frequenti | `data/steps.json` |
| Recensioni | `data/testimonials.json` |
| CTA finale, orari, card "Dove", footer | `data/contact.json` |

### 8.2 Cambiare il listino

Il listino è tutto in **`data/listino.json`**: `massaggi` (card) e `cerette` (gruppi di tabelle).
I prezzi attuali sono **segnaposto**: vanno sostituiti con quelli veri di Miriana.

- **Prezzi fissi per scelta**: ogni voce ha `"price": 25` (numero, non `"25 €"`). Usa `"priceFrom": 30`
  solo se il prezzo varia davvero: il sito mostra "da 30 €". Mai entrambi, mai nessuno: la build si ferma.
- **Massaggi** (`massaggi`): `variants` è l'elenco delle durate, almeno una:
  ```json
  "variants": [{ "duration": "50 minuti", "price": 45 }, { "duration": "80 minuti", "price": 65 }]
  ```
  La prima durata è quella mostrata nel riepilogo su mobile. `details`: massimo 3 voci brevi.
- **Cerette** (`cerette`): un gruppo per tabella (`donna`, `uomo`, `pacchetti`); `"highlight": true`
  lo mette in evidenza. Ogni voce: `{ "id": "gamba-intera", "name": "Gamba intera", "price": 25 }`,
  `note` facoltativa (es. "secondo la densità del pelo"). Gli `id` devono essere unici; un gruppo vuoto
  non viene mostrato.
- **Pacchetti**: `includes` elenca gli `id` delle voci contenute (almeno due, non altri pacchetti):
  ```json
  { "id": "pacchetto-estate", "name": "Mezza gamba + ascelle", "price": 22, "includes": ["mezza-gamba", "ascelle"] }
  ```
  "Risparmi 3 €" si calcola da lì, mai a mano, e compare solo se è positivo e il prezzo del pacchetto è fisso.
  Un `id` che non esiste ferma la build. Cambiando un `id` va aggiornato anche in `includes`.
- **Voce più grande che ne comprende una più piccola**: `"replaces": ["mezza-gamba"]` su "Gamba intera" (e
  `"replaces": ["inguine"]` su "Inguine totale"). Le due voci non si scelgono insieme e non si sommano. Se Miriana
  dice che si pagano entrambe, basta togliere il campo. **Da confermare con lei prima del rilascio** (issue #2).
  Un `id` che non esiste, o un pacchetto che contiene entrambe le voci, ferma la build.
- **Durata delle cerette** (facoltativa): `"duration": "…"` su una voce o su un gruppo intero. Oggi è vuota:
  va compilata solo con i tempi indicati da Miriana.
- Per aggiungere un massaggio basta una voce in `massaggi`: card, link WhatsApp precompilato,
  `data-service` e dati strutturati si generano da soli.

**Come si calcola il totale delle parti scelte** (`lib/cerette.ts`, test in `tests/cerette.test.ts`):

| Caso | Regola |
|---|---|
| Parti che formano un pacchetto, toccate una per una o dalla riga del pacchetto | Prezzo del pacchetto, con il risparmio |
| Una voce con `priceFrom` | Il totale diventa "da X €" |
| Voce già dentro un pacchetto scelto | Toccarla la toglie: le altre tornano al prezzo singolo |
| Due pacchetti con una voce in comune | La voce si paga una volta sola; si applica la combinazione che costa meno |
| Togliere un pacchetto | Toglie le sue voci, tranne quelle di un altro pacchetto ancora completo |
| Pacchetto più caro delle sue voci | Si applica la somma delle voci, che costa meno |
| Stesso nome per donna e uomo ("Ascelle") | Due voci distinte; il messaggio le elenca sotto "donna" e "uomo" |
| Voci alternative (`replaces`): "Gamba intera" dopo "Mezza gamba", o il contrario | Vale l'ultimo tocco: l'altra si deseleziona e una nota lo dice ("Gamba intera al posto di Mezza gamba"), nella barra e agli screen reader |
| Voce alternativa a una di un pacchetto scelto | Il pacchetto si scioglie: le altre sue voci restano, a prezzo singolo |
| Pacchetto con una voce alternativa a una già scelta | La voce già scelta lascia il posto a quella del pacchetto |
| Nessuna voce scelta | Bottone, barra e messaggio di sempre |

Se si applica un pacchetto, il messaggio WhatsApp ne dice il nome (`messageWithPack`): *"ceretta uomo (spalle, schiena),
pacchetto "Uomo: schiena + spalle", totale 28 €"*. Nomina solo i pacchetti davvero applicati al totale.

### 8.3 Altre regole per i campi

- **Titoli**: `{ "text": "…", "accent": "…" }`. `accent` è opzionale e riceve corsivo e sottolineatura morbida.
- **Icone dei vantaggi**: `"icon"` accetta `droplets`, `gem`, `hand`, `heart`, `leaf`, `shield-check`, `sparkles`, `star`. Per aggiungerne altre, registrale in `lib/icons.ts` (catalogo su [lucide.dev/icons](https://lucide.dev/icons)).
- **FAQ**: in `steps.json` → `faq.items`, `{ "id", "question", "answer" }`; lista vuota = FAQ nascoste.
- **Instagram**: in `site.json` `"instagramUrl": "https://instagram.com/…"` mostra il link nel footer; `null` lo nasconde.
- **Link di navigazione**: `href` deve corrispondere all'`id` di una sezione (`#studio`, `#massaggi`, `#cerette`, `#come-funziona`, `#recensioni`, `#contatti`).
- **Posizione**: non esiste nessun campo per zona, città o indirizzo, di proposito. Non aggiungerli ai testi.
  Il JSON-LD pubblica solo il paese (`countryCode`).

### 8.4 Segnaposto disponibili

| Segnaposto | Valore | Utilizzabile in |
|---|---|---|
| `{brand}` | `site.brand` | `navigation.labels.home`, `hero.portrait.caption`, `benefits.imageCaption.label`, `contact.footer.copyright` |
| `{owner}` | `site.owner` | come sopra |
| `{vatNumber}` | `site.vatNumber` | come sopra |
| `{year}` | anno corrente (alla build) | come sopra |
| `{service}` | nome del trattamento | `site.whatsapp.messages.service`, `services.labels.bookService` |
| `{count}`, `{total}` | parti scelte ("3 parti") e totale ("40 €", "da 70 €") | `services.waxing.selection.summary`, `.button` |
| `{items}`, `{total}` | elenco delle parti scelte e totale | `services.waxing.selection.message`, `.messageWithPack` |
| `{packs}` | nomi dei pacchetti applicati | `services.waxing.selection.messageWithPack` |
| `{added}`, `{removed}` | voce scelta e voce sostituita | `services.waxing.selection.swap` |
| `{saving}` | risparmio del pacchetto | `services.waxing.selection.saving` |
| `{rating}` | valutazione | `testimonials.ratingLabel` |

Un segnaposto scritto male (es. `{brnad}`) o rimosso (`{area}`, `{city}`) blocca la build con l'elenco di quelli validi.

### 8.5 Recensioni

Decisione del 2026-12-19: le recensioni sono **tenute** ma sono **inventate** (6, miste donne/uomini,
legate ai trattamenti attuali). Vanno sostituite con recensioni **reali**, con il consenso delle
persone, appena arrivano. Rischio noto: in UE pubblicare recensioni false come vere è una pratica
commerciale scorretta (direttiva Omnibus, Codice del Consumo). Svuotando `items` la sezione sparisce.

### 8.6 Da confermare con Miriana

Listino e prezzi, orari, P.IVA, voci che ne comprendono altre (`replaces`, §8.2). Tutti in `data/`. Disdetta: "avvisami almeno 24 ore prima" (deciso).
Pagamenti: per scelta **nessuna informazione** sul sito (ci si organizza su WhatsApp); un test lo verifica.

---

### 8.7 Disponibilità della settimana

Una riga onesta vicino alle prime CTA, in **`data/disponibilita.json`**:

```json
{ "testo": "Questa settimana: posti liberi giovedì e sabato", "attiva": true, "scadenza": "2026-12-27" }
```

- `attiva: false` la spegne; `scadenza` (AAAA-MM-GG, giorno incluso, fuso di Roma) la fa sparire dal giorno dopo.
  Senza `scadenza` resta finché è attiva. Una data scritta male ferma la build.
- **Si valuta al momento del build**: il sito è statico. Dopo la scadenza la riga sparisce solo con un
  **nuovo deploy** (su Vercel: *Redeploy*, o un commit qualsiasi). Cambiare il testo richiede comunque un deploy.
- Niente conti alla rovescia o "ultimi posti" inventati: scrivi solo ciò che è vero.

### 8.8 Scegli in 3 tocchi

Il percorso "Cosa ti serve?" sotto la hero sta in **`data/scelta.json`**. Ogni scelta in `options` ha
`result` (l'`id` di un massaggio o di una ceretta di `data/listino.json`) **oppure** `followUp`, un secondo
livello con almeno due `choices` (es. "Per lei" / "Per lui"). Ogni risposta di secondo livello ha il suo
`result`, oppure `listino`: l'`id` di un gruppo di cerette (`donna`, `uomo`) a cui portare per scegliere le parti.
Nome, prezzo e durata arrivano dal listino: si aggiornano da soli. Un `id` che non esiste ferma la build.
`labels.book` è il testo del bottone WhatsApp e supporta `{service}`. Il `data-service` del bottone è l'id del
massaggio oppure `ceretta`, come nelle sezioni del listino.

## 9. Deploy

### Vercel (consigliato)

1. Carica il progetto su GitHub, GitLab o Bitbucket e importalo su [vercel.com/new](https://vercel.com/new).
2. In **Settings → Environment Variables** aggiungi `NEXT_PUBLIC_WHATSAPP_NUMBER` e `NEXT_PUBLIC_SITE_URL`.
3. Deploy, poi collega il dominio da **Settings → Domains**.
4. Attiva **Analytics → Web Analytics** nel progetto (il componente `<Analytics />` è già nel layout; senza attivazione i dati non arrivano).

### Branch, versioni e ambienti

| Branch | Ruolo | Su Vercel |
|---|---|---|
| `develop` | Linea di sviluppo: ogni lavoro arriva qui con una PR | Deploy di anteprima (URL `…-git-develop-…vercel.app`) per provare prima del rilascio |
| `main` | Produzione: riceve solo i rilasci | Deploy di produzione su `https://damiri.vercel.app` |

- Ogni issue e PR ha una **milestone** (= prossima versione) e un'etichetta `semver:major|minor|patch`.
- **Rilascio**: PR `develop → main` che alza `version` in `package.json` (es. `1.0.0`); dopo il merge,
  tag `vX.Y.Z` e release in bozza con note generate dai titoli delle PR (raggruppate da `.github/release.yml`).
- Il numero di versione cambia solo nella PR di rilascio, mai nelle PR di lavoro.

### SEO tecnica e analytics

| File | Cosa genera |
|---|---|
| `app/robots.ts` | `/robots.txt`: tutto indicizzabile, con link alla sitemap |
| `app/sitemap.ts` | `/sitemap.xml`: la sola home (sito one-page), data dell'ultimo deploy |
| `app/opengraph-image.tsx` | Immagine social 1200 × 630 "Da Miri — Massaggi e cerette" (`og:image` e `twitter:image`) |
| `components/analytics/whatsapp-tracking.tsx` | Evento Vercel Analytics `whatsapp_click` con proprietà `service` |

Tutti gli URL assoluti partono da `site.url` (`NEXT_PUBLIC_SITE_URL` o `data/site.json`).

**Decisione (2026-12-19): l'URL pubblico sta in due posti.** `data/site.json` → `url` vale
`https://damiri.vercel.app`, così ogni build (anche `npm run build && npm run start` in locale) produce
canonical, sitemap e `og:image` corretti; su Vercel `NEXT_PUBLIC_SITE_URL` vale lo stesso indirizzo
e prevale sul JSON, così si cambia dominio senza toccare il codice. Scartato: solo variabile d'ambiente
(le build locali puntavano a `localhost`) e solo JSON (cambiare dominio richiederebbe un commit).
Quando si collega un dominio proprio, aggiornare **entrambi** con lo stesso valore.

**Evento WhatsApp**: un solo listener delegato intercetta i clic sui link `wa.me` / `api.whatsapp.com`
e invia `service` = attributo `data-service` del link, oppure `generale` se manca. Per tracciare un
nuovo bottone basta aggiungere `data-service="Nome servizio"` al link. Gli eventi personalizzati
potrebbero non essere inclusi in ogni piano Vercel: controlla in **Analytics → Events** dopo il primo clic.

**Cookie**: Vercel Web Analytics non usa cookie di terze parti e identifica i visitatori con un hash
della richiesta scartato dopo 24 ore (fonte: [Privacy and Compliance](https://vercel.com/docs/analytics/privacy-policy),
letta il 2026-12-19). Per questo non è stato aggiunto un banner cookie; basta citarlo nella privacy policy.

Ogni modifica ai JSON pubblicata sul repository genera un nuovo deploy.

### Altri hosting Node.js

```bash
npm run build
npm run start
```

---

## 10. Checklist prima del lancio

- [ ] `NEXT_PUBLIC_WHATSAPP_NUMBER` impostato e link testato da smartphone
- [ ] `NEXT_PUBLIC_SITE_URL` su Vercel e `url` in `data/site.json` con lo stesso dominio definitivo
- [ ] Orari e **P.IVA** reali in `data/site.json`
- [ ] Risposta rapida con l'indirizzo configurata su WhatsApp Business (§7.5)
- [ ] Foto reali in `data/images.json`, con il **ritratto di Miriana** in `portrait`
- [ ] Recensioni **reali** in `data/testimonials.json`
- [ ] Prezzi e durate verificati in `data/listino.json`, FAQ in `data/steps.json`
- [ ] Testi dei vantaggi conformi alle procedure effettive (cera monouso, bassa temperatura…)
- [ ] Privacy policy con link nel footer (citare Vercel Web Analytics, senza cookie)
- [ ] Web Analytics attivato nel progetto Vercel
- [ ] Favicon (`app/icon.png`); l'immagine social è generata da `app/opengraph-image.tsx`
- [ ] `bun run lint && bun run build && bun test && bun run e2e` senza errori

---

## 11. Risoluzione problemi

**La build fallisce con un errore `[data] …`**
Il messaggio indica file e campo: immagine inesistente, icona non registrata, segnaposto non valido o valutazione fuori scala. Correggi il JSON e rilancia.

**La build fallisce con un errore TypeScript su `lib/content.ts`**
Un JSON non rispetta lo schema: manca un campo obbligatorio o ha il tipo sbagliato (per esempio `"priceFrom": "30"` invece di `30`). L'errore nomina il campo. Gli schemi sono in `lib/types.ts`.

**JSON non valido** (virgola finale, virgolette non chiuse)
Controlla il file con l'editor oppure con `node -e "require('./data/services.json')"`.

**Da smartphone (o dall'indirizzo di rete) la pagina non reagisce: tema e menu non funzionano**
In sviluppo Next.js blocca le proprie risorse per le origini diverse da `localhost`, quindi la pagina non si idrata. Nel terminale compare `Blocked cross-origin request to Next.js dev resource … from "<indirizzo>"`. Aggiungi quell'indirizzo a `allowedDevOrigins` in `next.config.ts` (es. `"192.168.*.*"`) e riavvia `npm run dev`. In produzione questo limite non esiste.

**`Another next dev server is already running`**
Next.js 16 permette un solo server di sviluppo per cartella. Usa quello già attivo (l'indirizzo è nel messaggio) oppure chiudilo prima di avviarne un altro.

**`command not found: node`**
Installa Node.js 20.9+ oppure usa Bun: `bun install` e `bun --bun run dev`.

**`hostname "…" is not configured under images`**
Autorizza il dominio in `next.config.ts` (§6.4) e riavvia il server.

**Il numero WhatsApp non si aggiorna in produzione**
Le variabili `NEXT_PUBLIC_*` si leggono a build time: rifai il deploy.

**I riflessi non si vedono**
Sono effetti di hover: non compaiono su touch screen né con "Riduci movimento" attivo, per scelta.

## Git hooks

`.githooks/pre-push` runs before every push: a secret scan of the outgoing commits (gitleaks, or its Docker image when the binary is missing) and then the fast checks (`bun run lint`). It is enabled on install by the `prepare` script. Skip it once with `git push --no-verify`. On CI, `.github/workflows/secret-scan.yml` scans the whole history of every branch and tag.
