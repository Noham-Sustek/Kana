# Kana — hiragana & katakana

Application pour apprendre à lire et écrire les **hiragana** et **katakana**.
Pensée pour le téléphone (Android, Samsung Galaxy S24), elle existe en application Android (APK) et en
application web à installer (PWA). Elle fonctionne **100 % hors ligne**, **sans compte, sans pub,
sans tracking** : tout reste sur l'appareil.

**En ligne :** https://noham-sustek.github.io/Kana/ · **APK Android :** [release « android »](https://github.com/Noham-Sustek/Kana/releases/tag/android)

> **Branche `ui-reload`** : la même application que `main`, avec en plus le style **Reload**, choisi par défaut. Le
> site en ligne vient de `main`. L'APK de cette branche est dans la release
> [« android-ui-reload »](https://github.com/Noham-Sustek/Kana/releases/tag/android-ui-reload) ; depuis
> l'application, choisir `ui-reload` dans **Réglages → Application → Branche des mises à jour**.

## Fonctionnalités

- **Session du jour** : un parcours guidé en **hiragana**, en **katakana** ou **mixte** (chaque ligne dans les
  deux écritures). Répétition espacée par kana et par exercice, nouvelles lignes débloquées au fil de la maîtrise.
- **Test de niveau** : ouvre d'un coup les lignes que vous connaissez déjà.
- **S'entraîner** :
  - **Session libre** : l'exercice, les lignes de kana ou vos propres listes, avec chrono et réessai en option ;
  - **Révision ciblée** : seulement les kana à revoir ;
  - **Duels** : les faux jumeaux que vous confondez vraiment (シ / ツ, ソ / ン…) ;
  - **Lecture chronométrée** : un roman (銀河鉄道の夜) mot par mot, contre la montre, avec records ;
  - **Écriture enchaînée** : une ligne à tracer, kana après kana.
- **9 exercices**, en trois familles :
  - *Reconnaître* : Quel son ?, Quel kana ?, Faux jumeaux (8 lectures proches), De mémoire (au clavier) ;
  - *Écrire* : Tracer un kana, Tracer un mot ;
  - *Lire* : Lire un mot, Lire une phrase, Composer une phrase.
- **6 500 mots** (5 000 en hiragana, 1 500 en katakana) et trois sources de phrases, à mélanger ou à prendre seules :
  le quotidien, le roman et des répliques de Dragon Ball. La traduction s'affiche une fois la réponse donnée.
- **Mots par thème** : gare, restaurant, konbini, hôtel, rue, santé, et les monstres de Monster Hunter.
- **Police variée** en option : les kana comme sur les enseignes, les menus et les écrans.
- **Voix japonaise** : la réponse est lue à voix haute, avec la voix installée sur l'appareil, sans connexion.
- **Voir les erreurs** : après une saisie fausse, les kana mal lus sont marqués, et eux seuls comptent faux.
- **Écriture guidée** au doigt : ordre des traits animé, calque, puis de mémoire, きゃ et ティ compris. Le tracé est vérifié à la fin du
  kana ou à chaque trait, au choix.
- **Kana** : la grille des 104 hiragana, 104 katakana et 24 katakana étendus, colorée selon la réussite ou
  l'écriture, et une fiche par kana (tracé, résultats, kana proches, mots). Un **dictionnaire** de tous les mots de
  l'application, à chercher en français, romaji, kana ou kanji, ou à parcourir par thème.
- **Progrès** : série de jours, réussite, temps moyen, activité sur 14 jours, kana acquis et les plus ratés.
- **Clavier romaji intégré** (AZERTY, QWERTY, QWERTZ), avec des zones de toucher qui s'adaptent à la saisie.
- **Profils** locaux multiples, **sauvegarde** en JSON (export / import).
- **Trois styles**, « Reload », « Papier et encre » et « Wii », en clair, sombre ou selon le système (avec sons
  en Reload et en Wii).

### Style Reload

Une interface de jeu de rôle : mer bleue, éclats blancs, titres en italique très gras.

- Le menu de l'Accueil remplace la barre d'onglets : toucher un mot le choisit, le toucher à nouveau l'ouvre.
- Accueil, S'entraîner, Kana, fiche, Réglages, ligne débloquée et résultats ont leur propre mise en page.
- Sur ordinateur, le menu se parcourt aussi au clavier (flèches, puis Entrée).
- Pour en changer : **Réglages → Apparence → Style**.

## Installer sur Android

### Application (APK)

1. Sur le téléphone, télécharger `kana.apk` depuis la
   [release « android »](https://github.com/Noham-Sustek/Kana/releases/tag/android).
2. Ouvrir le fichier et autoriser l'installation depuis cette source si Android le demande.

Ensuite, les mises à jour se font dans l'application : **Réglages → Application → Chercher une mise à jour**. Android
demande de confirmer (et, la première fois, d'autoriser Kana à installer des applications) ; la progression est
conservée. C'est le seul moment où l'application va sur le réseau.

**Branche des mises à jour**, juste en dessous, sert à essayer une version en développement, ou à revenir à `main`.

### Depuis Chrome (PWA)

1. Ouvrir **Chrome** et aller sur https://noham-sustek.github.io/Kana/
2. Attendre que la page soit chargée (le temps que tout soit mis en cache pour le hors ligne).
3. Menu **⋮** (en haut à droite) → **Ajouter à l'écran d'accueil** → **Installer**.
   Chrome peut aussi proposer directement une bannière « Installer l'application ».
4. L'icône **あ** apparaît sur l'écran d'accueil / dans le tiroir d'applications. Kana s'ouvre en plein
   écran, sans barre d'adresse, et fonctionne en mode avion.

> Avec **Samsung Internet** : menu **≡** → **Ajouter la page à** → **Écran d'accueil**.

La version web se met à jour toute seule : à la prochaine ouverture avec du réseau, la nouvelle
version est téléchargée et appliquée.

### Changer de téléphone, ou passer de la version web à l'APK

Les deux versions ne partagent pas leurs données : il faut passer par une sauvegarde.

**Réglages → Sauvegarde → Exporter** (ou **Partager…** vers Drive, mail, Quick Share) produit un fichier
`kana-sauvegarde-AAAA-MM-JJ.json`. Sur l'autre appareil ou l'autre version : **Réglages → Sauvegarde → Importer**
(remplace toutes les données présentes).

## Développement

Prérequis : Node.js 22 (ou ≥ 20.19).

```bash
npm install
npm run dev        # serveur de dev (ajouter -- --host pour tester depuis le téléphone)
npm test           # tests unitaires (Vitest)
npm run build      # vérification TypeScript + build de production dans dist/
npm run preview    # sert dist/ (service worker actif sur localhost)
```

Scripts de génération (résultats commités, à relancer seulement si besoin) :

```bash
npm run strokes    # régénère src/data/strokes.json depuis KanjiVG
npm run icons      # régénère les icônes (web et Android) à partir du tracé de あ
npm run words      # régénère src/data/dictWords.json depuis le dictionnaire Jiyomi
npm run book       # régénère src/data/book.json depuis Aozora Bunko
```

Application Android (JDK 21 et SDK Android requis) :

```bash
npm run build:android    # build web, puis copie dans le projet android/
scripts/build-apk.sh     # APK signé si KANA_KEYSTORE et KANA_KEYSTORE_PASSWORD sont définis, sinon debug
```

Stack : React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, Dexie (IndexedDB), React Router
(HashRouter), vite-plugin-pwa (Workbox), Capacitor 8 (Android).
Architecture et conventions : [CLAUDE.md](CLAUDE.md). Design system : [docs/design](docs/design/README.md).

## Déploiement

Chaque push sur `main` lance deux workflows :

- [`deploy.yml`](.github/workflows/deploy.yml) : tests, build, puis publication sur GitHub Pages ;
- [`android.yml`](.github/workflows/android.yml) : construction de l'APK, publié dans la release « android » s'il est
  signé (secrets `KANA_KEYSTORE_BASE64` et `KANA_KEYSTORE_PASSWORD`), sinon APK de debug en artefact.

`android.yml` tourne aussi sur les autres branches : chacune a sa release, `android-<branche>`, d'où l'application
peut se mettre à jour.

Pour Pages, à faire une seule fois sur GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions**
(le dépôt doit être public, ou sur un plan qui autorise Pages en privé). Le site est ensuite servi sur
`https://<utilisateur>.github.io/Kana/`. Les chemins sont relatifs et le routage passe par le hash
(`#/learn`…) : aucune configuration serveur n'est nécessaire, n'importe quel hébergeur statique convient.

## Crédits

- **Tracés et ordre des traits** : [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel et contributeurs,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Les tracés dérivés (`src/data/strokes.json`) sont
  distribués sous la même licence.
- **Mots** : en partie du dictionnaire [Jiyomi](https://jiyomi.app), construit sur
  [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) © EDRDG, sens français © Jiyomi,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). La liste dérivée (`src/data/dictWords.json`) est
  distribuée sous la même licence.
- **Roman** : 銀河鉄道の夜 de Kenji Miyazawa (domaine public), texte
  d'[Aozora Bunko](https://www.aozora.gr.jp/cards/000081/card456.html). Traduction française faite pour l'application.
- **Polices** : Klee One, Newsreader, Figtree, M PLUS Rounded 1c, Montserrat, Barlow, Zen Kaku Gothic New, Noto Sans JP,
  Shippori Mincho, Yusei Magic, Dela Gothic One et DotGothic16, sous licence SIL OFL 1.1 (textes dans
  [`public/licenses`](public/licenses)).
- **Sons du style Reload** : sons d'interface du Steam Deck (Valve), convertis en MP3.
