# CAO Studio

Application web de conception paramétrique de meubles : Django
(comptes, projets, versions, catalogue de l'atelier) + éditeur 3D TypeScript (Three.js) + noyau B-rep exact
OpenCascade (WASM, via replicad) exécuté dans un Web Worker.

**État : phase 5 (opérations solides).** Noyau B-rep, historique paramétrique,
enregistrement, éditeur 3D, esquisses 2D contraintes (solveur planegcs), extrusion, révolution,
congés, chanfreins, combinaison de corps et perçages sur face fonctionnent.

## Installation (macOS)

Prérequis : Python 3.12 ou plus récent (Django 6.1), Node.js 20 ou plus récent (testé avec 24).

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm install
.venv/bin/python manage.py migrate
npm run build                 # typecheck + Tailwind (static/css) + Vite (static/js)
.venv/bin/python manage.py compte <nom>      # crée un compte (l'inscription libre est fermée)
.venv/bin/python manage.py runserver 127.0.0.1:8765
```

Ouvrir http://127.0.0.1:8765/ → la **page d'accueil** (`/projects/`, lien « Accueil » de l'en-tête) a deux
parties : un **bandeau d'accueil** (la photo de la cuisine, `static/img/accueil/cuisine-dressing.jpg`, sous un titre et
un bonjour au nom du compte), puis deux cartes égales, chacune avec son icône dessinée, alignées ligne à ligne :
**Conception 3D** (nommer le projet, « Créer et ouvrir », ou « Ouvrir le projet exemple ») et **Conception Cuisine & Dressing** (nommer une
cuisine ou un dressing, puis « Créer une cuisine » ou « Créer un dressing » : le projet s'ouvre dans l'éditeur sur
l'onglet Cuisine ou Dressing, son plan à droite, `?onglet=kitchen`). Dessous, « Mes projets » : les dossiers, la
recherche, et **chaque projet en carte** — l'image de son modèle (prise par l'éditeur après un enregistrement,
`app/project-preview.ts`), ou le dessin de son espace tant qu'il n'en a pas, son statut, son client, son dossier, sa dernière version,
son devis ; un clic sur la carte l'ouvre, « Fiche » et la corbeille sont dessus (`templates/projects/_project_card.html`). Chaque
nouveau projet contient la plaque de référence ; « Ouvrir le projet exemple » crée un caisson de cuisine (mélaminé
chêne, fond HDF, côtés percés en système 32 pour les taquets) pour découvrir la liste de débit, le calepinage, la
mise en plan, l'export DXF, les gabarits de perçage et le devis. Dans
l'éditeur, le bouton **Aide** à côté d'Enregistrer (ou touche **?**) ouvre la prise en main, tous les raccourcis
clavier et une fiche par outil, avec une recherche : à quoi il sert, comment s'en servir, où le trouver.

**Un projet par espace.** Chaque projet est un **projet 3D**, une **cuisine** ou un **dressing** (un placard compris) :
il s'ouvre sur son onglet (Conception 3D, Cuisine, Dressing), et une cuisine ou un dressing neuf démarre vide, son
plan à droite. L'onglet d'un autre espace n'affiche pas le projet ouvert : depuis un placard, « Cuisine » propose
d'**ouvrir une cuisine** existante ou d'en **créer une nouvelle**, dans un autre onglet de projet ; le placard reste
dans son projet (`app/space-switch.ts`). Ses outils peuvent tout de même servir dans ce projet-ci, sur demande
(« Utiliser les outils Cuisine dans ce projet-ci »). L'espace se voit dans la liste « Mes projets » et se change sur la
fiche du projet ; les projets d'avant les espaces ont été classés d'après leur contenu et leur nom (un plan de cuisine,
de l'électroménager ou « cuisine » : une cuisine ; un plan de dressing, des Répartitions, « dressing » ou « placard » :
un dressing ; sinon un projet 3D).

**Dossiers de projets** : sur « Mes projets », « + Nouveau dossier » en crée un (200 au plus par compte) ; on coche des
projets, on choisit le dossier dans « Ranger dans… » puis « Ranger » (ou « Sans dossier » pour les en sortir). Un clic
sur un dossier ne montre que ses projets, avec leur nombre ; « Sans dossier » ceux qui n'en ont pas. Le dossier montré
se renomme ou se supprime : ses projets restent, sans dossier. Chaque compte n'a que les siens (`apps/projects/folders.py`).

**Le suivi des affaires.** Chaque projet a sa **fiche** (bouton « Fiche » de la liste, ou « Fiche du projet » du menu
du nom dans l'éditeur, `/projects/<id>/fiche/`) : le **client** (nom, téléphone, e-mail, adresse du chantier), le
**statut** — Esquisse, Devis envoyé, Accepté, En fabrication, Posé, Sans suite —, la **date de pose prévue**, des
**notes**, le **montant du devis** et les liens envoyés au client (avec son accord). Le montant est celui que l'éditeur
calcule aux tarifs de l'atelier : il l'envoie au serveur quand il change (`POST /api/projects/<id>/price/`, sans
changer la date de modification). Le statut avance aussi tout seul : un **lien client** créé fait passer une esquisse
à « Devis envoyé », l'**accord du client** sur son lien la fait passer à « Accepté ». Sur l'accueil, la liste « Mes
projets » est un **tableau de bord** : une case par statut avec son nombre (et la somme des devis envoyés, acceptés et
en fabrication) ; un clic n'y montre que ces projets ; une recherche sur le nom du projet ou du client ; chaque ligne
montre son statut, son client, sa date de pose et son montant (`apps/projects/views.py`,
`templates/projects/project_sheet.html`).

Le **guide illustré** (http://127.0.0.1:8765/guide/, lien « Guide » de l'en-tête, ou « Guide illustré » du menu
« ⋯ » de l'éditeur) suit une cuisine et un dressing de l'accueil au devis, avec des captures des vrais écrans :
l'accueil et ses affaires, le plan de cuisine, la cuisine proposée, un linéaire, l'électroménager, la liste de débit,
le devis, la fiche du projet, un dressing rempli et les paramètres de l'atelier (`templates/guide.html`,
`static/guide/`). Les captures se refont d'une commande après un changement de l'interface :
`GUIDE=1 npx playwright test tests/e2e/guide.spec.ts`.

Chaque projet a un bouton **Supprimer** ; on peut aussi en cocher plusieurs (ou « Tout sélectionner ») et les
supprimer ensemble avec **« Supprimer la sélection »**. La page demande confirmation : un projet part avec ses
versions et ses liens partagés (seul son propriétaire peut le supprimer ; `static/home/home-delete.js`).

Les **paramètres de l'atelier** se gèrent dans l'application, http://127.0.0.1:8765/catalogue/ (lien « Paramètres »
de l'en-tête, ou « Paramètres de l'atelier » du menu du nom du projet dans l'éditeur ; connexion requise) : un onglet
par partie — **matériaux** (liste, ajout, modification, suppression ; un seul par défaut), **quincaillerie** (articles
et quantité automatique), **tarifs du devis** (chutes, chant collé, découpe et perçage par pièce, montage par pièce,
taux horaire, trou percé, marge, TVA : gardés par le serveur, les **mêmes sur tous les ordinateurs** ; les changer dans
le devis de l'éditeur les change ici aussi, `POST /api/catalog/rates/` ; des tarifs réglés dans un navigateur avant
sont repris tant que le serveur a ceux d'origine) et **profil de l'atelier** (coordonnées et logo des documents
imprimés). Les prix des matières et de la quincaillerie changés dans le devis restent ceux du navigateur ; les
standards de construction se règlent dans l'éditeur. Ces paramètres sont communs à tous les comptes : **seul le
personnel de l'atelier** les modifie (pages, `POST /api/catalog/rates/` : 403 sinon) ; les autres comptes les lisent,
sans boutons pour les changer, et dans le devis de l'éditeur les tarifs de l'atelier sont grisés (`GET /api/catalog/`
dit `canEdit`). Un compte entre dans le personnel par `python manage.py personnel <nom>` (`personnel` seul : la
liste ; `--retirer` : l'en sort).

**Sauvegarde de la base.** Tout est dans la base — projets, versions, images et modèles 3D, comptes, catalogue — et le
serveur en fait **une copie par jour**, en arrière-plan, à la première visite après 24 heures
(`apps/projects/backup.py`) : `backups/auto/cao-AAAA-MM-JJ-HHMMSS.sqlite3`, faite par l'API de sauvegarde de SQLite
(cohérente même pendant un enregistrement ; `pg_dump` sous PostgreSQL), les **14 dernières** gardées.
`python manage.py sauvegarde` en fait une tout de suite, `--liste` montre celles qui sont gardées. Pour qu'elles
soient **hors de cet ordinateur**, mettez `DJANGO_BACKUP_DIR` sur un dossier synchronisé (iCloud Drive, par exemple) ;
`DJANGO_BACKUP_KEEP` change le nombre gardé, `DJANGO_BACKUP_AUTO=0` arrête la copie du jour. Pour revenir à une
copie : serveur arrêté, remplacez `db.sqlite3` par elle. Les suppressions
demandent confirmation dans la page (`static/home/confirm.js`). Il est garni au premier `migrate` ; l'administration
Django reste disponible pour un superutilisateur. Ce que l'éditeur en fait :

- **Catalogue de l'atelier** (`apps/catalog`, pages `/catalogue/`, `GET /api/catalog/`) : les **matières** (nom,
  épaisseur, famille — mélaminé, bois, verre, marbre, pierre, métal, stratifié, uni —, format de plaque, prix au m²),
  23 au départ (aggloméré, MDF laqué, chênes, noyer, hêtre, marbres, quartz, granit, inox, aluminium, verres, béton
  ciré, terrazzo, laqués) ; les **règles de quincaillerie** à quantité automatique (par caisson, par porte, charnières
  selon la hauteur des portes, par étagère, par niche, par côté ou cloison), 9 au départ ; le **profil de l'atelier**
  (nom, slogan, adresse, téléphone, e-mail, site, logo). L'éditeur les charge à l'ouverture : les matières du
  catalogue s'ajoutent aux matières intégrées partout où on en choisit une (Matière et chants, Remplacer partout,
  Implantation…) avec leur prix dans les tarifs du devis ; les règles ajoutent au devis les articles comptés d'après
  le meuble ; le profil fait l'**en-tête** de tous les documents imprimés (liste de débit, calepinage, devis, fiches,
  notice, étiquettes ; pas la mise en plan ni le dossier client, qui ont leur mise en page). Sans serveur à jour, les
  matières intégrées seules (`document/catalog.ts`, `persistence/catalog.ts`).
- **Axes** (colonne Vue, sous « Grille ») : montre ou cache les trois axes de la vue par l'origine — rouge X, vert Y,
  bleu Z, en tirets du côté négatif —, comme la case « Afficher les axes » de Magie extrusion ; retenu
  (`app/grid-toggle.ts`, `viewport/world-axes.ts`).
- **Rayons X** (colonne Vue, sous « Axes ») : les corps translucides pour voir l'intérieur d'un meuble sans rien
  cacher (`app/display-toggles.ts`).
- **Affichage par famille** (colonne Vue, à côté) : une case par famille de corps — façades, carcasse, fonds,
  étagères, plinthes et socles, pièce (murs), électroménager, autres —, **Vue de travail** (façades, murs et
  électroménager cachés d'un clic) et **Tout afficher**. La vue seulement : le document, le débit et le devis ne
  changent pas ; retenu par le navigateur (`document/display-families.ts`).
- **Tout sélectionner** (bouton de la colonne Vue, ou **Ctrl / ⌘ + A** hors d'une esquisse) : tous les corps et
  toutes les esquisses montrés dans la vue d'un coup, comme une fenêtre qui couvrirait tout le modèle ; ce qui est
  caché (calques, coupe, isolement) n'est pas pris. Un message dit combien ; Échap vide la sélection
  (`app/select-all.ts`).
- **Sélectionner les esquisses** (bouton de la colonne Vue, à côté) : de même, mais les esquisses seules — toutes
  celles montrées dans la vue, aucun corps —, comme le filtre « Corps » prend les corps ; une esquisse cachée n'est pas
  prise (le message dit combien le sont, et que l'œil du titre « Esquisses » les montre).
- **Listes des outils** : une liste ouverte dans le panneau d'un outil (Façades, Caisson…) ne se referme plus quand
  l'aperçu se termine : le panneau attend qu'on la quitte pour se redessiner ; un choix fait dedans le met à jour tout
  de suite (`PanelTool.listOpen`).
- **Champs de nombre** : un clic (ou Tab) dans un champ de nombre en sélectionne tout le contenu, pour taper la nouvelle
  valeur directement ; un deuxième clic place le curseur pour corriger un chiffre (`ui/select-on-focus.ts`).
- **Supprimer la sélection** (bouton de la colonne Vue, à côté ; la touche Suppr en bouton) : tout ce qui est
  sélectionné part d'un coup, avec la même question que Suppr quand la suppression emporte beaucoup ; rien de choisi,
  il le dit (`Editor.deleteSelection`, `app/select-all.ts`).
- **Tout sélectionner, dans l'esquisse** (barre de l'esquisse, à côté de « Sélectionner les semblables » ; aussi
  Ctrl / ⌘ + A) : tout le dessin de l'esquisse ouverte d'un coup — traits, cercles, arcs, construction comprise.
- **Cacher la sélection** (bouton de la colonne Vue, sous « Isoler la sélection ») : les pièces choisies seules — un
  tiroir (sa façade cliquée cache aussi son caisson : côtés, arrière, fond, poignée), une étagère, un côté d'un
  caisson, pas le caisson entier ; tout le meuble quand il est choisi entier — sont
  cachées d'un coup, dans le projet (une seule annulation) ; le nombre d'éléments cachés s'affiche sur le bouton. Sans sélection, le bouton ouvre la liste des
  éléments cachés, **rangés par meuble** (un caisson avec ses façades, une Répartition avec ses panneaux, sinon le
  corps), chacun **en détail** : sous un meuble dont plusieurs pièces sont cachées, chacune par son nom (côté, étagère,
  façade, traverse…) ; un clic sur le meuble le rend en entier, un clic sur une pièce la rend seule, « Tout montrer »
  les rend tous (`app/hide-selection.ts`).
- **Modifier la sélection** (en tête de chaque menu du clic droit dans la vue : meuble, corps, niche, porte, tiroirs) :
  ouvre l'outil de l'élément cliqué — sinon du premier choisi : **Façades** pour une porte ou une façade de tiroir,
  **Caisson** pour une étagère, un côté, un dessus de caisson (ses étagères s'y règlent), son outil pour une niche de
  Répartition, le **Plan de dressing** pour des portes coulissantes, **Façades** en modification sur la porte d'angle,
  depuis sa porte ou son panneau (jamais une porte de plus) ; pour ce que le Plan de cuisine a fait (fileur, plan de travail, plinthe), le plan sur son linéaire,
  la carte « Fileurs » ouverte et amenée dans la vue pour un fileur ; sinon l'outil qui l'a fait, comme un double-clic dans l'arbre (`app/isolate-selection.ts` `modifyMenuItem`).
- **Isoler la sélection** (bouton de la colonne Vue, touche **I**, ou clic droit → « Isoler la sélection ») : les
  éléments choisis — un clic, puis Ctrl ou Maj + clic pour en ajouter, une fenêtre de sélection ou le navigateur —
  restent seuls dans la vue pour y travailler, les autres cachés, comme « Isoler » de Fusion. Un élément est le meuble
  entier dont on a choisi une pièce, une face ou une arête : un caisson avec ses façades, une Répartition avec ses
  panneaux et ses niches, sinon le corps lui-même (`elementOf`) — les corps tirés d'une esquisse simple (un canapé
  dessiné d'une seule esquisse) sont chacun le leur, seule une esquisse de meuble (Répartition, plan, niches) les tient
  ensemble (`app/move-whole.ts` `wholeOwner`). La vue garde son sens et se cadre sur eux ; tous les
  outils marchent, ceux de niche dans chacune des Répartitions isolées, et ce qu'on crée pendant ce temps se voit
  aussi. Quand quelque chose est déjà isolé (un mur vu seul, un meuble), « Isoler » (I, clic droit « Isoler la pièce
  seule ») descend d'un cran : les pièces choisies seules — le cadre d'une façade de tiroir, une étagère. Une barre en
  bas dit ce qui est isolé (« 3 éléments isolés ») ; « Tout montrer », ou I sans sélection, rend
  le reste. Tant que des éléments sont isolés, les murs ne sont plus masqués d'eux-mêmes. La vue seulement
  (`app/isolate-selection.ts`, `app/zone-view.ts`). **« PDF »**, sur la même barre, enregistre la vue cadrée telle
  qu'elle est — un mur isolé de face avec ses cotes — sur une page A4 paysage, fond blanc, sans la grille, sous un
  cartouche (le projet, ce qui est montré, la date, l'unité des cotes) ; l'image y est gardée en JPEG
  (`app/view-pdf.ts`, images de `drawing/pdf-writer.ts`).
- **Murs qui cachent la vue masqués** (case du menu Affichage, cochée d'office, ou bouton « Cacher les murs qui gênent
  la vue » de la colonne à droite de la vue : relâché, murs et caissons restent tous affichés) : la vue tournée, le mur qui se
  trouve entre l'œil et la pièce n'est plus dessiné, et un clic le traverse ; il revient dès qu'on repasse devant
  lui. Un mur est reconnu à sa forme (une dalle verticale, mince et haute) parmi les corps de la pièce : ceux d'un
  plan de cuisine ou de dressing, ou d'une pièce relevée. Le sol reste.
  - **avec leurs meubles** (seconde case, cochée d'office) : les meubles du mur masqué, dont on ne verrait que le dos,
    s'effacent avec lui, **entiers et eux seuls**. Un meuble est celui du mur auquel il tourne le dos
    (`document/furniture-facing.ts`) : un caisson de cuisine et ses façades, un appareil, un caisson de dressing, et
    tout ce qu'un linéaire a fait avec ses caissons (plan de travail, crédence, plinthe, fileurs), ses finitions. Les
    meubles des autres murs restent entiers, même dans l'angle ; l'îlot aussi.
  - **Dans un dressing** de même : la zone du mur masqué (sa Répartition, ses étagères, cloisons, penderies, tiroirs,
    portes et fond) s'efface avec lui, le tracé de son esquisse aussi ; les zones des autres murs restent entières. Ce
    qui ferme une zone autour de sa Répartition (le côté d'un angle, sa porte et ses charnières, un fileur) est de
    cette zone : le côté de l'angle gauche reste avec l'angle quand la zone du mur B s'efface, comme celui de droite. Ce
    qui équipe une zone sans avoir de sens à soi — charnières, portes coulissantes, accessoires, lumières — va avec le
    meuble sur lequel il se trouve (`pieceOf` : à moins de 15 cm de sa boîte). **Sans pièce** (aucun mur dessiné),
    chaque Répartition du dressing fait office de mur : la vue tournée de façon à voir son dos (l'œil passé derrière
    sa face arrière, vu de dessus), elle s'efface entière, avec tout ce qu'elle porte, celle qu'on voit le plus de dos
    d'abord, jamais tout le dressing (`piecesInTheWay`, `piecesOut`) ; elle revient dès qu'on repasse devant.
  - Les meubles d'un mur masqué s'effacent toujours avec lui, même s'il ne reste plus rien d'autre à regarder : un
    dressing ou une cuisine sur un seul mur, vu de derrière ce mur, s'efface avec lui ; derrière l'angle d'une cuisine
    en L, les rangées des deux murs masqués s'effacent.
  - Les cadres du contrôle en direct des pièces masquées s'effacent aussi. La vue seulement ; retenu par le navigateur
    (`viewport/wall-cutaway.ts`, `app/wall-cutaway.ts`).
  - **Chaque mur porte son nom** dans la 3D (« Mur A », « Mur B »…, comme le Plan de cuisine), au-dessus de son
    milieu, dans la pastille des cotes ; un clic sur le nom sélectionne le mur ; un mur masqué ou caché cache le sien
    (`app/wall-labels.ts`).
- **Un fond contre un mur ne le traverse plus par plaques** : un panneau de fond, un caisson ou un meuble posé contre
  un mur de la pièce est dans son plan même, et la carte graphique, ne sachant lequel dessiner devant, les mêlait par
  taches (le blanc du mur dans le beige du fond). Les murs de la pièce sont dessinés un rien en retrait (`setBehind`,
  `viewport/body-layer.ts`) : ce qui est contre eux se voit entier. La vue seulement ; le document n'en change pas.
- **Contrôle d'implantation** (dans le Contrôle avant fabrication, et dans le panneau Implantation de cuisine avant
  l'OK) : meuble ou appareil qui sort de la pièce relevée, plaque sans plan de travail, hotte au-dessus d'aucune
  plaque, trop basse (moins de 60 cm) ou trop haute (plus de 80 cm ; 65 à 75 conseillés), plaque à moins de 60 cm de
  l'évier, moins de 80 cm devant un four, un réfrigérateur, un lave-vaisselle ou un lave-linge, meuble haut à moins de
  45 cm au-dessus de la plaque, tringle de penderie hors de 170 à 190 cm (`document/layout-check.ts`,
  `app/workshop/layout-check.ts`).

Développement (recompilation continue, dans deux terminaux) :

```bash
npm run watch:css
npm run watch:js
```

## Tests

Deux niveaux, à lancer d'un mot :

```bash
npm run test:rapide       # build, Vitest, backend, et les 9 parcours marqués @rapide (environ 2 minutes)
npm run test:tout         # build, Vitest, backend, et tous les parcours du navigateur (environ 12 minutes)
```

La série rapide pour chaque changement ; la suite complète avant chaque commit. Le détail :

```bash
.venv/bin/pytest          # backend Django : modèles, validation, API, CSRF, pages
npm test                  # Vitest : noyau OpenCascade et solveur planegcs réels, esquisses, historique
npm run typecheck         # TypeScript strict
npm run test:e2e          # Playwright : parcours dans un vrai navigateur (après npm run build)
npm run test:e2e:rapide   # les parcours essentiels seulement ({ tag: "@rapide" })
GUIDE=1 npx playwright test tests/e2e/guide.spec.ts   # refait les captures du guide (static/guide/)
BENCH_OUT=bench.json npx playwright test tests/e2e/bench-scenarios.spec.ts   # scénarios chronométrés (gestes, secondes)
.venv/bin/python manage.py check --deploy   # avec DJANGO_DEBUG=false et DJANGO_SECRET_KEY
```

Les **scénarios chronométrés** (`tests/e2e/bench-scenarios.spec.ts`) refont deux projets types — une cuisine en L du
relevé collé au dossier PDF du client, un dressing en U du plan au prix — en comptant les gestes de l'utilisateur et le
temps de chaque étape ; refaits dans un autre logiciel par quelqu'un qui le maîtrise, ils donnent le point de
comparaison. `BENCH_OUT` garde les mesures en JSON.

Les tests de bout en bout (`tests/e2e/`) lancent leur propre serveur Django sur le port 8799 avec une base à part
(`.e2e/db.sqlite3`, recréée à chaque fois) : ouvrir un projet, tracer une ligne dans une esquisse et la retrouver
après rechargement, ouvrir le projet exemple (six panneaux, devis, aide), la liste de débit. En local ils utilisent
Google Chrome ; la CI installe Chromium.

**Intégration continue** (`.github/workflows/ci.yml`, à chaque push) : types, styles et build, tests Vitest, tests
Playwright, migrations à jour, `check --deploy` et tests backend sur PostgreSQL.

## Mise en production

- **Sécurité par défaut** : sans `DJANGO_DEBUG`, le serveur (`wsgi.py`, `asgi.py`) tourne en production — la clé
  secrète est alors exigée. Seul `manage.py` (les commandes du développement, dont `runserver`, et les tests par
  `config/settings_test.py`) se met en mode debug s'il n'est pas réglé. Une **Content-Security-Policy** est envoyée
  sur chaque page (`CONTENT_SECURITY_POLICY` dans `config/settings.py`) : seuls les scripts du site, et ceux de
  `base.html` par leur nonce, s'exécutent ; le WebAssembly du noyau est permis. `DJANGO_CSP_REPORT_ONLY=true` la fait
  seulement signaler par les navigateurs, sans l'appliquer, pour l'essayer d'abord sur un déploiement. Les événements
  de sécurité (refus CSRF, hôte refusé, connexion refusée) sont écrits dans le journal (`django.security`,
  `apps.security`). Les **tentatives de connexion** sont limitées (`apps/accounts/throttle.py`) : après 5
  échecs sur un même nom, ou 30 depuis une même adresse, en 15 minutes, la connexion attend la fin de ces 15 minutes,
  sur la page de connexion comme dans l'administration ; une connexion réussie remet le compte de son nom à zéro.
  **Plafonds par compte** (`apps/projects/quotas.py`) : 500 projets, 2 Go en tout (versions, modèles des liens clients,
  bibliothèque), 50 liens clients actifs de 40 Mo au plus (modèle et variantes), 5 000 pièces suivies par projet ;
  rien n'est effacé pour faire de la place, ce qui dépasse est refusé avec ce qu'il faut faire. Les modèles 3D publics
  d'un lien se téléchargent 120 fois au plus en 10 minutes depuis une même adresse. **L'inscription libre est
  fermée** (`SIGNUP_OPEN`) : `/accounts/signup/` dit de demander un compte à l'atelier, et les pages n'y mènent plus ;
  le personnel crée les comptes (`manage.py compte <nom>`, le mot de passe est demandé deux fois ; `--mot-de-passe`
  le change). `DJANGO_SIGNUP_OPEN=1` la rouvre (le serveur des tests e2e s'en sert). **Mon compte** (`/accounts/`,
  le nom du compte dans l'en-tête) : changer son mot de passe (l'ancien, puis le nouveau deux fois), télécharger le
  ZIP de toutes ses données (la dernière version de chaque projet en `.cao.json` à réimporter, fiches, clients,
  historiques, commentaires, liens clients sans leurs jetons, modules, chutes, fabrication groupée ; 5 exports en
  10 minutes au plus), supprimer son compte avec son mot de passe et une case à cocher (tout ce qu'il possède part
  avec lui ; un compte du personnel ne se supprime pas là). Les mauvais mots de passe de ces deux formulaires
  comptent comme des connexions refusées. Sur la page d'un lien client, les réponses de l'atelier sont signées du
  **nom de l'atelier** (son profil, `/catalogue/`), jamais du nom de connexion, même les réponses écrites avant. Le
  serveur vérifie aussi les **variantes** d'un projet enregistré (`apps/projects/validation.py`) comme l'éditeur :
  6 au plus, une image en data URL seulement (jamais une adresse ailleurs), un document valide sans autres variantes.
  Le **noyau 3D a un délai** (`frontend/src/geometry/client.ts`, `TIME_LIMITS`) : un recalcul de plus de 90 s, un
  export de plus de 180 s, une autre demande de plus de 30 s (comptés une fois le noyau chargé) arrêtent le worker,
  qui redémarre ; un message propose d'annuler la dernière modification.
  Tests : `tests/e2e/csp.spec.ts` (aucune violation sur les parcours principaux), et la garde du
  skill `.claude/skills/secure-application-guardian`.
- Variables : `DJANGO_DEBUG=false`, `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS`,
  `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_HOST` (avec `psycopg[binary]`) ;
  `DJANGO_TRUST_X_FORWARDED_PROTO=true` derrière un proxy HTTPS ; `DJANGO_ADMINS` (adresses) pour recevoir les erreurs
  serveur par courriel ; `ANTHROPIC_API_KEY` (clé de l'API Claude) pour l'assistant de modélisation — sans elle,
  l'assistant répond « non configuré » et le reste fonctionne.
- `python manage.py migrate` à chaque mise à jour (la migration `0002_sharing` ajoute liens client et commentaires).
- `npm run build` puis `python manage.py collectstatic` : WhiteNoise sert les fichiers statiques compressés (gzip et
  brotli : le noyau de 23 Mo descend à 5 Mo) ; les fichiers nommés d'après leur contenu (`js/chunks/`, `js/assets/`)
  sont mis en cache un an, `editor.js` porte un numéro de version. Three.js et les bibliothèques sont dans des fichiers
  à part, gardés en cache d'une version de l'application à l'autre.
- `GET /healthz` répond `{"status": "ok"}` (503 si la base ne répond pas) pour la surveillance de l'hébergeur.
- Les erreurs de l'éditeur dans le navigateur des utilisateurs sont envoyées au journal du serveur
  (`POST /api/client-errors/`, journal `apps.client`), chaque erreur une seule fois et dix au plus par page.
- Ses **blocages** aussi : quand la page cesse de répondre plus d'une seconde alors qu'elle est affichée, le journal
  reçoit « Blocage de l'éditeur après : <le dernier geste> » et la durée (le bouton cliqué, un clic dans la vue 3D,
  une touche ; cinq au plus par page, `persistence/freeze-report.ts`). Un test garde la vue rapide sur un gros
  dressing : 2 000 corps, leurs noms, portes, tiroirs et accessoires examinés en moins d'une demi-seconde
  (`tests/frontend/freeze-report.test.ts`) ; les pièces et la géométrie d'une niche sont gardées tant que le document
  ne change pas (`nichePartsIn`, `nicheGeometry`).
- Le **calcul du modèle** évite le travail répété : une poignée n'est fusionnée qu'une fois par longueur puis copiée à
  sa place (`features/niche.ts`), les trous d'une façade (poignée, boîtiers de charnière) sont découpés d'un seul coup
  (`niche.ts`, `fronts.ts` ; pas l'ouverture du verre et sa rainure, qui se chevauchent), les boucles d'une esquisse
  sont trouvées une fois pour toutes les planches qui en sortent, et la région entière d'une esquisse n'est faite que
  si on la demande (`sketcher/profiles.ts`, `features/builders.ts`). Sur un dressing de 120 corps, le calcul passe de
  1,25 s à 0,85 s.
- Au chargement, un écran suit le téléchargement du noyau 3D (barre de progression), puis le calcul du projet.
- **Ouverture rapide** (`app/quick-open.ts`, `persistence/model-cache.ts`) : le navigateur garde (IndexedDB) les
  maillages et états du dernier calcul de chaque projet (les 12 derniers), nommés par une clé du modèle — ses
  opérations telles que le noyau les reçoit (quincaillerie et gorges incorporées) et ses pièces supprimées, plus la
  version de l'éditeur ; un devis, une vue ou un nom changé ne la change pas. À l'ouverture, si la clé est la même,
  ces corps s'affichent aussitôt, le noyau démarrant en arrière-plan, et le vrai calcul les remplace (« Dernier calcul
  affiché — calcul exact en cours… » dans la barre d'état). Le calcul exact ne change pas : les questions sur les
  corps (mesures, contours, perçages) nomment le premier recalcul et le worker, qui répond dans l'ordre, y répond
  une fois ses corps calculés ; les exports passent eux aussi après lui. Chaque modèle calculé est gardé un instant
  après (aussitôt pour celui de l'ouverture, et quand on quitte la page). Mesuré sur un projet de test de 60 caissons
  (540 corps, `tests/e2e/open-fast.spec.ts`) : première image à 1,1–1,2 s avant, 0,26–0,31 s à la deuxième ouverture,
  modèle exact toujours vers 1,1 s. Repères `cao:first-image`, `cao:kernel-ready`, `cao:model-ready` et
  `cao:model-kept` dans le panneau Performance du navigateur.

Le test de référence (`tests/frontend/reference-plate.test.ts`) construit une plaque de
80 × 50 × 10 mm avec un perçage Ø10 et vérifie :

- le volume exact (40 000 − 250π mm³), l'aire, l'encombrement et la validité BRepCheck ;
- le recalcul quand la largeur passe à 60 mm, ainsi que le recalcul incrémental (seules les
  opérations en aval sont reconstruites) ;
- les erreurs explicites : diamètre nul, perçage hors du corps, plaque coupée en deux ;
- l'export STEP réimporté au même volume, et l'export STL binaire.

## Architecture

| Dossier | Rôle |
|---|---|
| `config/` | Réglages Django (variables d'environnement, SQLite par défaut, PostgreSQL via `POSTGRES_*`) |
| `apps/accounts/` | Connexion, déconnexion, inscription (fermée par défaut), « Mon compte » (mot de passe, export, suppression), commandes `compte` et `personnel` |
| `apps/projects/` | Projets, versions immuables avec checksum, API JSON, validation des documents, sauvegarde de la base (commande `sauvegarde`) |
| `templates/` | Pages Django + Tailwind ; `editor/editor.html` charge l'éditeur |
| `frontend/src/document/` | Format natif `cao-studio` v1, validation, éditions pures (annulables) |
| `frontend/src/geometry/` | Adaptateur du noyau, worker, protocole worker ↔ interface |
| `frontend/src/features/` | Constructeurs d'opérations : esquisse, extrusion, perçage |
| `frontend/src/constraints/` | Solveur planegcs (DDL, redondances, conflits), catalogue des contraintes |
| `frontend/src/sketcher/` | Repères de plan, outils de dessin, accrochage, profils fermés, rendu et mode esquisse |
| `frontend/src/history/` | Recalcul incrémental (cache par clé de dépendances), annuler/rétablir |
| `frontend/src/viewport/` | Scène Three.js en Z vers le haut, grille adaptative, gizmo, vues, sélection de faces |
| `frontend/src/ui/`, `app/` | Navigateur, ligne de temps, propriétés, session (enregistrement automatique, récupération) |
| `frontend/src/io/` | Export STEP/STL, import/export du format natif `.cao.json` |
| `frontend/src/persistence/` | API Django (CSRF, conflits de version), copie locale de secours, modèles gardés pour l'ouverture rapide |

Principes :

- Le document stocke l'historique paramétrique, jamais de maillage. Toutes les longueurs sont
  stockées en mm ; `units` ne sert qu'à l'affichage (cm par défaut pour un nouveau projet, ou mm, m,
  pouce).
- La géométrie est calculée dans le navigateur. Django ne reçoit que des documents complets :
  enregistrement automatique 4 s après une modification, manuel avec ⌘S, et envoi
  `keepalive` à la fermeture de la page.
- Chaque enregistrement crée une version, sauf si le document est identique au dernier (rien ne change : pas de
  copie de plus). La réponse ne renvoie que la version et l'empreinte. Un `base_version` périmé renvoie 409 : la
  copie locale est conservée et l'éditeur demande quoi faire — **garder sa version** (enregistrée par-dessus celle
  du serveur, qui reste dans l'historique) ou recharger celle du serveur (la sienne est encore proposée à
  l'ouverture). Après un échec réseau, l'enregistrement **réessaie seul** (5 s, 10 s… jusqu'à une minute) et dès
  le retour du réseau ; une page revenue du cache du navigateur se recharge (`app/session.ts`).
- **Plusieurs étapes supprimées d'un coup** dans l'Historique : Ctrl (⌘) + clic choisit une étape (encadrée de
  rouge), Maj + clic toutes celles entre deux ; « Supprimer » (ou Suppr) les efface ensemble, en une seule
  annulation, en prévenant si d'autres en dépendent ; ✕ ou Échap les dé-choisit (`ui/timeline.ts`).
- Une opération en échec est signalée dans le navigateur et la ligne de temps, ses dépendantes sont marquées
  « bloquées », et le dernier corps valide reste affiché.
- **Un projet s'ouvre toujours** (`document/validate.ts`, `openDocument`) : une opération que l'éditeur ne sait pas
  utiliser est désactivée et dite à l'ouverture, au lieu de refuser tout le projet ; seule une faute du document
  lui-même (format, version, ses listes) l'empêche d'ouvrir. À l'inverse, une modification qui rendrait le projet
  impossible à rouvrir est refusée avec son message, avant d'être enregistrée.
- **Un seul contrat de document** : ce que chaque contrainte d'esquisse désigne (un point, une ligne, un cercle…)
  est écrit une fois, dans `frontend/src/document/sketch-constraints.json`, lu par l'éditeur et par le serveur ;
  les documents de `tests/fixtures/documents/` sont vérifiés des deux côtés (vitest et pytest). Une esquisse a au
  plus 600 contraintes, sous le plafond où le solveur manque de mémoire.
- **Léger sur iPad et portable** : la vue dessine à chaque image pendant un geste (souris, doigt, clavier) et
  2 secondes après, puis 4 images par seconde au repos, au lieu de 60 (`viewport/redraw.ts`). Les ombres ne sont
  recalculées que quand les corps changent (soleil fixe), sur une carte de 2048 (1024 au doigt) ; un écran tactile
  dessine à une netteté de 1,5 au plus. Les objets que le noyau crée pour lire une forme (arêtes, faces, points,
  sections) sont libérés aussitôt lus. À chaque recalcul, seuls les corps qui ont changé sont remaillés et envoyés
  à la vue ; les autres gardent leur maillage et leur géométrie (`geometry/worker.ts` `meshesOf`, `BodyLayer.replace`).
  Au doigt, un geste annulé par la tablette rend la caméra (elle ne reste plus figée), un deuxième doigt posé pendant
  qu'on tire une poignée ne la déplace pas, et la flèche et le manipulateur sont plus grands
  (`viewport/pointer-input.ts`).
  En vue en coupe, ce que la coupe cache ne se choisit plus à travers elle.

## Esquisses (phase 4)

Le format natif v2 décrit une esquisse par des points, des courbes (ligne, cercle, arc, éventuellement
en construction) et des contraintes. Les documents v1 sont migrés automatiquement au chargement, et le
serveur accepte les deux versions.

- **Création** : « Esquisse » puis le plan XY, XZ ou YZ (avec décalage le long de la normale). « Modifier
  l'esquisse » rouvre une esquisse existante.
- **Plan de construction** (« Esquisse › Plan de construction… », comme les plans de Fusion) : un plan principal
  **décalé et incliné** d'un angle autour de son axe x ou y, ou le plan passant par **trois coins** de corps
  cliqués. Le plan est montré dans la vue (carré orange, axe x en rouge) pendant le réglage, puis « Esquisser sur ce
  plan ». Le plan est enregistré avec l'esquisse (`frame` : origine, axe x, normale) ; le noyau extrude, tourne et
  balaie exactement ce qui est dessiné. Le « décalage du plan » du panneau déplace le plan le long de sa normale.
- **Esquisse sur une face** :
  - avec une face plane sélectionnée, « Esquisse » (ou « Esquisse sur la face » dans le panneau
    Sélection) démarre directement sur cette face, sans choix de plan ;
  - le contour de la face et ses trous sont projetés en violet comme géométrie de référence fixe, sur
    laquelle on s'accroche : tracer sur les coins projetés reproduit exactement les mesures du corps ;
  - l'extrusion d'une telle esquisse propose par défaut une union avec le corps de la face.
  - une face **inclinée** reçoit un plan de construction, son axe x le long de sa plus grande arête ;
  - Limites : faces planes seulement (pas de face courbe), et la projection n'est pas associative (si le corps
    change, l'esquisse ne suit pas).
- **Outils** : sélection (S), ligne et polyligne (L), rectangle (R), cercle (C), arc par centre (A),
  décalage (O), construction (X). Ligne : le clic d'arrivée pose le trait, le suivant repart d'un premier point ;
  Maj + clic (ou Maj + Entrée) le fait partir de là — une polyligne, fermée par Maj + clic sur son premier point
  (`DrawingTool.click`, `chain`).
- **Formes de menuiserie** (cachées par défaut) : une fenêtre choisit la forme et ses cotes, puis chaque clic la pose,
  contrainte et cotée comme un bloc réglable — découpe d'évier (angles arrondis), découpe de plaque de cuisson,
  encoche au bord, queue d'aronde (base, longueur, pente 1:n), rangée de trous système 32 (trous égaux et alignés,
  entraxe en chaîne), poignée cuvette (oblong), et des **profils de moulure** — quart-de-rond, congé, demi-rond,
  chanfrein, doucine (deux quarts de cercle tangents) — contours fermés à balayer avec « Suivre-moi »
  (`sketcher/moulding-profiles.ts`). Seule sa place reste libre, à coter depuis un bord ; une cote que
  l'esquisse refuserait n'est pas posée (`sketcher/joinery-shapes.ts`).
- **Sélections intelligentes** : Ctrl ou ⌘ + A choisit tout le dessin ; « Sélectionner les semblables » (caché par
  défaut) tous les éléments de même sorte et de même taille que ceux choisis (tous les trous de Ø 5) ; « Sélectionner
  la chaîne » le contour entier des traits choisis (`sketcher/smart-select.ts`).
- **Copies au déplacement** : dans le panneau « Déplacer » de l'esquisse, « Copies » prend « x5 » (ou 5) — cinq copies
  à la suite, chacune d'un déplacement plus loin — ou « /5 » — cinq copies réparties jusqu'au point visé ; la
  sélection reste en place (`sketcher/move.ts`, `parseCopies`).
- **Étirer** (caché par défaut) : on glisse un cadre sur un vide autour d'une partie du dessin (le côté d'un caisson et
  les étagères qui y aboutissent), puis on la tire ou on saisit le déplacement ; les points pris bougent, les autres
  restent, les traits entre eux s'allongent et les cotes qui traversent le cadre prennent la nouvelle mesure. Les
  autres contraintes sont gardées ; un étirement qui les contredirait est refusé (`sketcher/move.ts`,
  `stretchGeometry`). Si la politique de sécurité de la page empêche le solveur de nommer des contraintes redondantes
  ou en conflit, l'état est gardé et elles sont dites « non identifiées » au lieu de faire échouer l'opération.
- **Coordonnées au clavier** (comme en DAO) : un outil de dessin ouvert, « @ » ouvre une saisie relative (depuis le
  dernier point posé, l'origine pour le premier), « # » une saisie absolue ; on tape « x;y » ou « distance<angle »
  (degrés depuis l'horizontale), dans l'unité du projet, et Entrée pose le point. Le point visé se voit pendant la
  frappe, la barre d'état rappelle la saisie (`sketcher/coord-entry.ts`).
- **Variantes de tracé** (cachées par défaut, à ajouter au ruban) : *rectangle par le centre* (centre puis un coin,
  symétrique autour du centre ; largeur et hauteur au clavier), *rectangle par trois points* (un côté puis la
  largeur, à n'importe quel angle : côtés perpendiculaires et parallèles), *cercle par deux points* (les bouts d'un
  diamètre ; diamètre au clavier), *cercle par trois points*, *arc par trois points* (début, fin, un point de
  l'arc), *arc tangent* (depuis le bout d'un trait ou d'un arc, il en garde la tangente).
- **Polygone et oblong** (comme Fusion) : *polygone régulier* (centre puis un sommet ; chiffres 3 à 9 pour le
  nombre de côtés), côtés égaux et sommets sur un cercle de construction, libre en centre, taille et orientation ;
  *oblong* de centre à centre (deux centres puis la largeur), deux demi-cercles de même rayon.
- **Ovale et courbe lissée** : l'*ovale à quatre centres* du tracé de menuiserie (centre puis un coin du rectangle
  qui l'entoure) et la *courbe lissée* passant par des points cliqués (recliquer le dernier point pour finir, le
  premier pour fermer). Les deux sont faits d'arcs tangents (« biarcs ») : ajuster, décaler, extruder et l'export DXF
  en arcs fonctionnent comme pour le reste ; à chaque raccord, les deux centres et le point restent alignés.
- **Texte** : cliquez où commence la ligne de base, tapez le texte, sa hauteur et son angle (Roboto, licence OFL) ;
  recliquez un texte pour le modifier ou le supprimer. Les lettres sont extrudées avec le profil de l'esquisse : pour
  **graver**, écrivez le texte dans une esquisse sur la face et extrudez-la en « Couper ». Un texte de plusieurs
  lettres ne peut pas faire seul un « Nouveau corps » (chaque lettre serait un solide à part).
- **Importer un plan DXF** (menu « Créer ▾ » de l'esquisse) : le plan d'un architecte, d'un client ou d'un autre
  logiciel entre dans l'esquisse ouverte. Sont lus : lignes, cercles, arcs, polylignes avec leurs arrondis, ellipses
  et splines (approchées par des segments), dans l'unité du fichier ramenée en mm. Textes, cotes, blocs et hachures
  sont comptés et laissés de côté, comme les traits aux valeurs illisibles. Un fichier de plus de 20 Mo est refusé ;
  une ellipse ne fait jamais plus d'un tour, et un plan s'arrête à 200 000 traits. Deux façons de le poser :
  - **comme référence** : des traits de construction fixes, pour s'y accrocher et dessiner le meuble par-dessus ;
  - **comme dessin** : des traits ordinaires, à extruder.
  On le garde à ses coordonnées ou on pose son coin bas-gauche sur l'origine. Les bouts de traits qui se touchent
  deviennent un seul point, pour que les contours se ferment ; une seule annulation (`io/dxf-import.ts`,
  `sketcher/import-shapes.ts`).
- **Image de référence** (menu « Créer ▾ » de l'esquisse) : une photo ou un croquis posé sous l'esquisse, pour
  décalquer un meuble à refaire ou un mur photographié.
  - On l'importe depuis son ordinateur ; elle est réduite à 1600 px et gardée avec le projet.
  - On règle sa largeur (la hauteur suit), son coin et son opacité.
  - **« Caler avec deux points »** : on clique deux points de l'image dont on connaît la distance (deux angles d'un
    meuble, une cote du croquis), on donne cette distance, et l'image se met à l'échelle autour du premier point.
  Elle est dessinée sous les traits, n'est jamais construite, et « Ajuster la vue » la prend en compte. Chaque réglage
  est une annulation (`app/sketch-underlay.ts`).
- **Projeter** (comme Projeter / Inclure de Fusion) : cliquez une arête, une **face** (tout son contour) ou, **Maj +
  clic**, un **corps entier** (toutes ses arêtes, en une annulation). Elles s'ajoutent en violet comme repères fixes
  (exactes quand elles sont parallèles au plan de l'esquisse, sinon en points reliés).
- **Intersection** (comme Fusion, à côté de Projeter) : cliquez un corps ; là où le plan de l'esquisse le coupe
  s'ajoute en violet, repère fixe (la coupe est calculée par le noyau : la part du plan dans le corps).
- **Congé et chanfrein de coin** : cliquez un coin où deux lignes se rejoignent, tapez le rayon (arc tangent aux
  deux lignes) ou la distance (ligne de coupe). Le coin d'origine reste comme *coin virtuel* sur les deux lignes
  prolongées : les cotes qui le visaient continuent de valoir et l'esquisse garde la même liberté.
  Une fois une forme terminée (rectangle, cercle, arc, polyligne refermée), on revient à l'outil Sélection ;
  Échap termine une polyligne ouverte et revient aussi à la Sélection. Les autres outils (cotes,
  contraintes, Décalage, Déplacer) ne changent pas.
- **Décaler l'arête** (bouton à côté de « Décalage », comme Shapr3D) : **sans fenêtre**. Dans l'esquisse, un clic sur
  un trait, une **arête d'un corps** ou une **face** (toutes ses arêtes) en fait aussitôt la copie parallèle, à la
  **dernière distance utilisée** (gardée d'une fois sur l'autre), vers l'intérieur de la forme ou de la face. Une flèche
  sur la copie se **tire** pour régler la distance (au-delà du trait : l'autre côté), ou bien on **tape** la valeur : un
  chiffre (aussi la rangée du haut d'un clavier AZERTY sans Maj) l'ouvre à sa place, Entrée l'applique, « - » passe
  de l'autre côté ; le champ **calcule** (« 250-180 », « (250-180)/2+5 », « 1 m - 20 cm ») ; un **clic sur l'étiquette**
  ouvre la **calculatrice** (touches, parenthèses, mm / cm / m) avec la distance dedans, pour calculer une mesure. Chaque réglage est une étape d'annulation. Un autre clic fait une autre copie
  (aussi de la copie qu'on vient de faire) ; l'outil reste actif jusqu'à **Échap**, et les copies restent. Les arêtes
  des corps sont projetées en repères violets (sans doubler celles déjà dans l'esquisse) ; les copies sont de vrais
  traits, listées dans l'historique (« Arête décalée n »). **Règle de l'outil** : un trait décalé ne dépasse pas les
  traits déjà dessinés qu'il croise — depuis son milieu, il s'arrête au premier de chaque côté (le côté d'un rectangle
  décalé s'arrête au trait tiré en travers, au lieu de courir jusqu'au bord) ; les traits de construction et ceux
  qu'on décale ne l'arrêtent pas (`trimToExisting`). Le calcul est dans `sketcher/edge-offset-tool.ts` et
  `sketcher/offset-edge.ts`.
- **Décalage** (touche O, bouton « Décalage ») : copie parallèle de lignes, segments, arcs, cercles,
  polylignes et contours fermés, calculée par OpenCascade (`BRepOffsetAPI_MakeOffset`) :
  - cliquez les éléments (un clic prend toute la chaîne connectée, ou un seul élément si « Sélection en
    chaîne » est décochée), ou sélectionnez-les avant d'ouvrir l'outil ;
  - une flèche apparaît sur la forme sélectionnée : tirez-la pour régler la distance et le côté (vers
    l'extérieur ou l'intérieur d'un contour fermé), cliquez sa valeur pour la saisir à la calculatrice ;
    le champ « Distance » du panneau fait la même chose, et « Inverser » change le côté ;
  - « Direction » : un côté, ou deux côtés (une copie de chaque côté, à la même distance) ;
  - pour un contour fermé, positif = extérieur ; pour une chaîne ouverte, positif = à gauche du sens de
    tracé ;
  - coins arrondis (arc autour du coin) ou vifs (prolongés jusqu'à leur intersection) ;
  - l'aperçu est le résultat réel du noyau, recalculé à chaque changement ; OK (Entrée) ajoute les
    courbes à l'esquisse en une seule étape d'annulation, Échap annule ; l'original est conservé ;
  - une distance qui fait disparaître la forme, ou une auto-intersection que le noyau ne sait pas
    couper, donne un message d'erreur au lieu d'une géométrie fausse ;
  - appliqué aux arêtes projetées d'une face, il donne un profil réel (retrait de poche, rebord) ;
  - le décalage n'est pas associatif : si l'original change ensuite, la copie ne suit pas.
- **Lire et choisir les traits** (mode esquisse) : les traits sont dessinés **épais** (2,2 px, 3,2 px quand ils sont
  survolés ou choisis) pour être faciles à viser. Le trait sous le pointeur — celui qu'un clic choisirait — passe en
  **jaune** ; les traits et points **choisis** sont en **vert** (#63DF0F, comme les arêtes choisies et l'esquisse sélectionnée dans la vue 3D) ; les **zones fermées** sont teintées en bleu
  (#2078CF), plus fort sous le pointeur quand aucun trait n'est visé. Un clic **à l'intérieur d'une forme** choisit ses
  côtés (la plus petite zone sous le pointeur, même un rectangle dans un autre) ; un second clic les relâche. Quand deux
  traits sont superposés (un côté commun), **recliquer au même endroit** passe au trait suivant.
- **Couper** (bouton « Couper », groupe Modifier), comme le « Couper » (Break) de Fusion : coupe une ligne, un arc ou
  un cercle **en morceaux** là où d'autres courbes le croisent, **sans rien supprimer**. En survolant la courbe, des
  **croix rouges** montrent où elle sera coupée (les deux croisements autour du pointeur, ou un seul vers le bout) et le
  morceau sous le pointeur s'affiche ; un clic coupe. Une ligne ou un arc donne jusqu'à trois morceaux, un cercle deux
  arcs. Les morceaux partagent leurs bouts, tenus sur la courbe qui croise ; une ligne horizontale ou verticale le reste
  morceau par morceau ; les cotes et égalités de la courbe entière sont retirées. Une courbe que rien ne croise ne se
  coupe pas.
- **Supprimer un morceau** (comme Shapr3D) : avec l'outil Sélection, cliquez une ligne là où d'autres la croisent — le
  morceau compris entre les deux croisements autour du clic s'affiche en pointillés — puis **Suppr** : seul ce morceau
  part (le bout d'un montant qui dépasse dans une traverse…), le reste de la ligne reste. Une ligne que rien ne croise,
  ou choisie par fenêtre ou en cliquant dans une forme, part entière comme avant (`sketcher/segment-delete.ts`).
- **Ajuster** (bouton « Ajuster », groupe Modifier), le « Ajuster » (Trim) de Fusion : en survolant une ligne, un arc
  ou un cercle, la partie **entre les deux croisements** autour du pointeur s'affiche ; un clic la supprime. Sans croisement d'un côté, la
  partie va jusqu'au bout de la courbe (elle est raccourcie) ; sans aucun croisement, la courbe entière disparaît. Une ligne
  coupée au milieu devient deux lignes, un arc deux arcs, un cercle coupé entre deux croisements l'arc qui reste. Les
  nouvelles extrémités sont sur les croisements (un point existant y est réutilisé, sinon un point « sur courbe » les y
  maintient) ; les cotes de la courbe coupée sont retirées (leur valeur n'est plus la sienne). Les courbes de construction
  et projetées ne se coupent pas ; les courbes qui se croisent sont celles de l'esquisse (construction exclue).
- **Prolonger** (bouton « Prolonger », groupe Modifier), comme dans Fusion : en survolant une ligne ou un
  arc, le prolongement de l'extrémité la plus proche du curseur jusqu'à la première courbe rencontrée
  (ligne, cercle, arc, géométrie de construction ou projetée) s'affiche en pointillés ; un clic le fait.
  L'extrémité est alors liée à cette courbe (contrainte « point sur courbe ») ; l'outil reste actif,
  Échap revient à la Sélection. Une extrémité reliée à une autre courbe (un coin) se prolonge aussi :
  elle se détache et l'autre courbe garde le coin. Une extrémité fixe (projetée) ou qui ne rencontre rien
  n'est pas prolongée (un message l'explique). Une ligne garde sa direction, un arc son cercle. Prolongée à nouveau, une
  extrémité traverse la courbe qu'elle avait atteinte jusqu'à la suivante : la courbe traversée reste en place, entière.
- **Symétrie, Rotation, Échelle** (menu « Modifier ▾ » de l'esquisse), sur les traits sélectionnés. Une petite
  fenêtre demande les réglages ; chaque geste est une seule annulation.
  - **Symétrie** : une copie en miroir, autour de la dernière ligne sélectionnée ou de l'axe X ou Y. La copie reste
    liée à l'original par des contraintes de symétrie (et un rayon égal pour ses cercles et ses arcs), comme dans
    Fusion : elle suit quand on change l'original, sans contrainte redondante. Une forme posée sur l'axe garde ses
    points de l'axe en commun avec sa copie, et son côté sur l'axe n'est pas doublé. Décoché « Garder l'original »,
    le miroir se fait sur place.
  - **Rotation** : d'un angle (sens direct), autour du milieu de la sélection, de l'origine ou du point sélectionné.
  - **Échelle** : d'un facteur, autour des mêmes centres ; les rayons et les cotes de longueur suivent.
  Rotation et échelle se font sur place ou en copie. Les contraintes entre traits transformés suivent quand elles
  ont encore un sens : horizontale et verticale sont gardées, échangées à un quart de tour, retirées à un autre
  angle. Un arc retourné par une symétrie échange ses bouts. Un repère fixe (projeté, importé) ne se transforme
  qu'en copie (`sketcher/transform-selection.ts`).
- **Réseau circulaire** (menu « Modifier ▾ » de l'esquisse) : les traits sélectionnés répétés autour d'un centre
  (l'origine, le milieu de la sélection ou un point), pour des trous en couronne, une rosace ou les pieds d'une
  table ronde. On donne le nombre d'éléments en tout, original compris, et l'angle total : sur un tour complet,
  les copies sont réparties régulièrement ; sur un angle plus petit, de l'original à la dernière. Les copies
  gardent les contraintes qui lient leurs traits entre eux ; une seule annulation.
- **Déplacer** (touche M, bouton « Déplacer ») : déplace des points, segments, cercles, arcs, un
  rectangle ou un contour entier, ou plusieurs éléments à la fois.
  - On clique les éléments (« Étendre aux contours » ajoute tout le contour d'une courbe choisie), puis on
    les **tire à la souris** (le départ et l'arrivée s'accrochent aux points et à la grille) ou on
    **saisit le déplacement** : relatif (ΔX, ΔY), distance et angle, ou position absolue du point de base
    (le point sélectionné, sinon le centre de la sélection).
  - L'**aperçu** en pointillés est le résultat résolu avec les contraintes ; rien n'est enregistré avant
    OK, qui compte pour une seule étape d'annulation.
  - Ce n'est pas un décalage visuel : les points déplacés sont imposés à leur nouvelle place et le solveur
    recalcule l'esquisse. Les points liés par une contrainte (coïncidence, perpendiculaire, cote) suivent
    comme le solveur le décide ; un déplacement qui contredit les contraintes (un point fixé, une cote
    vers l'origine) est refusé avec les contraintes nommées. L'origine et les points fixes projetés d'un
    corps ne se déplacent pas ; un cercle se déplace par son centre, son rayon est conservé.
- **Accrochage** : un clic sur un point existant le réutilise comme sommet partagé ; un clic sur une
  courbe ajoute une contrainte « point sur courbe » ; un segment presque horizontal ou vertical reçoit la
  contrainte correspondante.
- **Grille** : le dessin s'accroche aux lignes de la grille affichée (touche G ou bouton « Grille » pour
  l'activer ou la couper, choix mémorisé) ; le pas suit le zoom (1, 10, 100 mm…) et les lignes passent
  par l'origine de l'esquisse. Un point ou une courbe existants gardent la priorité sur la grille.
  Le déplacement d'un point à la souris s'accroche aussi.
- **Accrochage à la géométrie** et **accrochage intelligent** (deux boutons à côté de « Grille », comme les
  « Toggle Geometry Snapping » et « Toggle Smart Snapping » de Vectric Aspire ; actifs au départ, choix mémorisés) :
  - à la géométrie : le pointeur se colle aux points et aux traits de l'esquisse ; coupé, il reste libre (ou sur la
    grille) même tout près d'eux ;
  - intelligent : le pointeur prend le même X ou le même Y qu'un point de l'esquisse, que le milieu d'une ligne ou
    que le point qu'on vient de cliquer (une ligne part droite à l'horizontale ou à la verticale). Des **guides en
    tirets** roses vont de ce point au pointeur, et la croix devient un carré rose. Aligné sur les deux à la fois, il
    tombe au croisement.
  - L'ordre est le suivant : un point, puis un trait, puis un alignement, puis la grille.
  Le calcul est dans `sketcher/smart-snap.ts`.
- **Les mêmes accrochages pour les corps en 3D** : deux boutons dans le groupe Modifier, après Déplacer et
  Coïncidence. Ce sont les mêmes choix que dans l'esquisse : couper l'un coupe l'autre.
  - À la géométrie : Déplacer (pivot et cible), Coïncidence et Mesurer se collent aux coins, aux milieux de faces, aux
    arêtes et aux points d'esquisse. Coupé, le point pris est celui de la face sous le pointeur, où qu'il soit.
  - Intelligent, un point : un point d'une face qui tombe en ligne avec un coin d'un corps (même X, Y ou Z, sur les
    axes de la face) ou avec le point déjà cliqué se prend aussi, montré par un guide rose en tirets.
  - Intelligent, un glissé : un corps tiré par une flèche ou une tuile de Déplacer (repère global) s'arrête quand une
    de ses faces, ou son milieu, arrive au niveau d'une face ou du milieu d'un autre corps. On le pose face contre
    face, au ras ou centré, sans taper de cote. Un guide rose montre le plan où ils se rejoignent.
  Le calcul est dans `features/smart-align.ts`, le branchement dans `app/body-snap.ts`.
- **Curseur de dessin** (comme Fusion) : avec la ligne, le rectangle, le cercle ou l'arc, le curseur est une **croix** ;
  dès que le pointeur s'accroche — à un point de la grille ou à un point existant (carré orange), à une courbe (losange
  vert) — la croix devient ce **carré** posé exactement sur le point d'accrochage, avec quatre petits bras.
- **Contraintes** : coïncidence, horizontale, verticale, parallèle, perpendiculaire, tangence, égalité,
  symétrie (par rapport à un point ou une ligne), concentricité, fixation, point sur courbe, milieu.
  Toutes sont toujours disponibles, comme dans Fusion : avec la bonne sélection, la contrainte
  s'applique aussitôt ; sinon elle attend les clics (« Horizontale : cliquez une ligne » dans la barre d'état,
  seuls les éléments qui conviennent se laissent choisir), s'applique dès que tout est choisi, puis attend
  les suivants ; Échap arrête et revient à la Sélection.
- **Coïncidence** (⦿) : deux points exactement au même endroit, par le solveur (planegcs), pas par un
  simple rapprochement visuel. Elle s'applique à deux points quelconques : extrémités de lignes et
  d'arcs, centres de cercles et d'arcs, points de construction, origine.
  - Distincte de « Point sur courbe » (⊸) : celle-ci laisse le point glisser le long de la courbe
    (1 degré de liberté en moins), la coïncidence retire les deux coordonnées.
  - Son symbole ⦿ est toujours affiché au point ; cliquez-le pour sélectionner la contrainte, Suppr
    la supprime sans toucher aux géométries (ou la croix de la liste « Contraintes » du panneau).
  - Les points fixes ne bougent pas : l'autre vient à eux. Deux points fixes éloignés, ou une cote
    incompatible, sont refusés avec les contraintes en conflit nommées ; une coïncidence déjà
    impliquée par les autres est acceptée et signalée comme redondante.
  - Refusées d'emblée : deux points d'une même courbe (elle serait écrasée), une paire déjà liée.
  - La relation tient après déplacement, changement de cote, enregistrement et rechargement,
    annulation et rétablissement.
  - **Entre corps** : tant qu'une esquisse est ouverte, les sommets de tous les corps affichés sont
    projetés sur son plan en points violets fixes. On s'y accroche en traçant, ou on les sélectionne
    avec un point de l'esquisse pour appliquer « Coïncidence » (ou une cote). Seuls les points utilisés
    sont enregistrés avec l'esquisse ; comme pour la projection d'une face, ils ne suivent pas le corps
    s'il change ensuite. Un sommet est projeté orthogonalement : un coin à une autre hauteur que le
    plan tombe à la verticale du plan.
- **Cotes** (D) : longueur, distance, distances horizontale et verticale signées, distance point-ligne,
  angle, rayon et diamètre. Une cote est créée avec la valeur mesurée, puis se modifie dans le panneau ou
  en cliquant son étiquette. « Cote horizontale » et « Cote verticale » se posent sur deux points ou sur
  une ligne (entre ses deux bouts) ; la valeur proposée est toujours positive.
- **Résolution** : toute modification est résolue avant d'être enregistrée. Une modification qui rend
  l'esquisse impossible (contraintes en conflit) est refusée avec la liste des contraintes en cause. Les
  redondances sont signalées. L'état affiché est « Entièrement contrainte », « n à fixer » (cotes ou contraintes manquantes) ou « Redondante ».
- **Glisser** un point déplace la géométrie en respectant les contraintes ; le geste entier compte comme
  une seule étape d'annulation.
- **Profils** : les boucles fermées non construction suivent la règle pair-impair (une boucle intérieure
  fait un trou). Un profil ouvert ou ramifié est signalé avec la position du sommet fautif.
- **Cotes à l'écran**, style mise en plan :
  - le texte n'a pas de cadre et suit la ligne de cote : vert pour une cote pilotante, gris entre
    parenthèses pour une simple mesure ;
  - les cotes posées restent toujours affichées ; un clic sur la valeur ouvre la calculatrice, un
    glisser déplace la cote (sa position est enregistrée) ;
  - pendant le tracé, les dimensions de la forme s'affichent en direct.
- **Cote de rayon, de diamètre, d'angle et chaîne de cotes** (menu « Cotes ▾ », cachées par défaut) : un cercle ou
  un arc coté au choix par son rayon ou son diamètre ; l'angle entre deux lignes (l'axe X pour l'horizontale) ; la
  **chaîne de cotes** d'un clic sur un côté — tous les points posés dessus (ses bouts, les étagères qui y
  aboutissent) cotés d'un bout à l'autre — ou sur trois éléments choisis ou plus (points, bouts de traits, centres de
  cercles) le long de l'axe où ils s'étalent. Ces cotes figent le dessin ; celle qu'un total déjà coté impose est
  posée en cote de référence (`sketcher/chain-dims.ts`).
- **État des contraintes** : les traits que les cotes et contraintes figent entièrement sont dessinés en blanc, ceux
  qui peuvent encore bouger en bleu (un essai du solveur par point, jusqu'à 150 points ;
  `constraints/constraint-state.ts`) ; le compteur « … à fixer » dit combien il en manque. **Contraindre tout**
  (menu « Cotes ▾ », caché par défaut) pose les cotes qui manquent, à leur mesure actuelle, sans bouger le dessin :
  longueurs, diamètres et rayons, puis angles des traits penchés, puis place des points depuis l'origine.
- **Centrer** (menu « Contraintes ▾ » de l'esquisse, `data-sketch-command="centerin"`) : deux dessins choisis (un trait
  de chacun suffit, ou Ctrl + A ; ou « Centrer » d'abord, puis un clic dans chacun, comme les autres contraintes ;
  Maj + clic dans un dessin l'ajoute à ceux déjà choisis) — un rectangle dans un rectangle, un cercle dans un carré, un polygone — et le plus
  petit va au milieu du plus grand, et y reste : un point de construction au milieu de la diagonale du grand (son
  centre pour un cercle), le petit tenu symétrique autour (sa diagonale, son centre). Le petit est posé au milieu
  avant les contraintes, le grand ne bouge pas ; il change ensuite de taille ou bouge, le petit suit son milieu
  (`sketcher/center-in.ts`).
- **Cotation automatique** (menu « Cotes ▾ » de l'esquisse) : d'un coup, les cotes des traits sélectionnés, sinon de
  tout le dessin hors construction :
  - les cotes de chaîne, d'un niveau de points au suivant, en X sous le dessin et en Y à sa gauche ;
  - les cotes hors tout, au-delà des chaînes ;
  - les diamètres des cercles et les rayons des arcs.
  Ce sont des **cotes de référence** (entre parenthèses) : mesurées, jamais imposées, elles suivent le dessin sans le
  figer ni le contredire. Relancée, elle remplace celles qu'elle avait posées ; au-delà de 40 niveaux sur un axe,
  seule la cote hors tout est posée (`sketcher/auto-dimensions.ts`).
- **Outil « Cote »** (touche D) : cliquez une ligne, un cercle, ou deux éléments (deux lignes, deux
  points, point et ligne, deux cercles). Leur mesure apparaît (distance, distance entre lignes
  parallèles, angle, entraxe) ; un clic dessus la transforme en cote. Hors de cet outil, cliquer une
  ligne la sélectionne seulement.
- **Cote suivante** (comme Fusion) : dans le pavé de saisie d'une cote de longueur, le bouton « Cote suivante → »,
  Tab ou les flèches ↑ ↓ valident la valeur et ouvrent aussitôt la cote du côté suivant du contour (la largeur
  d'un rectangle, puis sa hauteur). Si ce côté, ou son côté opposé, a déjà une cote, c'est elle qui est
  modifiée ; sinon une cote de longueur est proposée avec la longueur actuelle.
- **Symboles de contraintes** (H, V, ∥…) : masqués par défaut, affichés avec le bouton
  « Contraintes ». Une contrainte en conflit reste toujours visible en rouge.
- Les profils fermés sont légèrement teintés et la grille s'affiche sur le plan de l'esquisse.
- **Extrusion**, comme dans Fusion 360 :
  - **une face par plan** : un côté du profil tracé en plusieurs traits à la suite (un point resté dessus, là où un
    autre trait l'a coupé) ne donne qu'une face au corps, sans ligne au travers — les faces d'un même plan sont
    réunies après l'extrusion (`features/builders.ts` `merged`, seulement quand il y en a) ;
  - le bouton (ou la touche E) surligne les profils fermés ; quand l'esquisse a **plusieurs zones**, aucune n'est
    choisie d'avance (comme Shapr3D) : cliquez celle à extruder, la flèche vient dessus, puis d'autres pour les
    ajouter. Une esquisse d'une seule zone, ou une extrusion qu'on modifie, garde ses zones ;
  - **plusieurs solides séparés** : des profils écartés extrudés ensemble (les quatre pieds d'une table), un îlot dans
    un trou, ou une coupe qui traverse tout un panneau donnent **un corps par solide** (« Extrusion 1 — pièce 1 », « — pièce 2 »…,
    numérotés de gauche à droite), au lieu d'une erreur. Même chose pour la révolution, le lissage et le balayage ;
  - **départ** : « Plan du profil », ou « Décalé » comme dans Fusion — l'extrusion commence à une distance du plan de
    l'esquisse, le long de sa normale (négative : de l'autre côté), puis s'étend de sa distance ; l'aperçu et la flèche
    partent du plan décalé. Le décalage est enregistré avec l'extrusion (`startOffset`, en mm) et peut être lié à un
    paramètre ;
  - **viser facilement un arrêt** : ce qu'un clic prendrait s'allume avant de cliquer — un anneau orange sur un coin,
    une ligne orange sur une arête, la teinte de survol sur une face — et le curseur devient une croix. Un coin se prend
    jusqu'à une quinzaine de pixels, une arête jusqu'à une dizaine, **même par-dessus une zone de l'esquisse** ; seul un
    coin ou une arête au niveau du profil lui-même laisse le clic choisir la zone. Même chose pour l'extrusion de faces ;
  - **prendre une mesure sur le modèle** : pendant qu'on règle la distance, cliquez un **point** (coin), une **arête** ou
    une **face** d'un corps (le même, ou un autre) : un coin ou une face donne son **niveau** — l'extrusion s'arrête
    exactement là, au-dessus ou en dessous du profil — et une arête donne son niveau ou sa **longueur** (choix « Arête »
    du panneau). Le coin est cherché à quelques pixels, puis l'arête, puis la face ; un clic sur une zone du profil
    choisit toujours la zone. Même chose pour l'*Extrusion de faces* ;
  - les zones sont calculées en découpant les courbes là où elles se croisent ou se touchent
    (croisements, jonctions en T, arêtes partagées) : deux rectangles côte à côte ou qui se
    chevauchent, une ligne qui traverse une forme, un cercle qui en coupe une autre donnent chacun
    leurs zones, comme dans Fusion 360 ; une courbe qui ne ferme rien (un segment qui dépasse, une
    chaîne ouverte) est ignorée et ne bloque plus les zones fermées ; sans aucune zone fermée,
    l'esquisse est signalée « ouverte » avec l'endroit ;
  - chaque zone fermée de l'esquisse est un profil à part : pour deux rectangles imbriqués, le cadre
    entre les deux et le milieu se choisissent séparément (un îlot dans un trou aussi) ; par défaut
    les zones pleines sont extrudées, le premier clic en choisit une seule, les suivants en ajoutent
    ou en retirent ; si des esquisses se superposent dans le même plan, l'esquisse choisie passe
    d'abord, puis la plus petite zone ;
  - les zones choisies sont mémorisées par un point intérieur ; si l'esquisse change au point
    qu'une zone n'existe plus, l'extrusion le dit au lieu de produire une forme fausse ;
  - on clique un profil, puis on tire la flèche le long de la normale, ou on clique la valeur à son
    extrémité pour la saisir ;
  - l'aperçu est translucide ;
  - le panneau compact, à droite de la vue, règle l'opération (nouveau corps, union, soustraction) et
    le corps cible ;
  - Entrée valide, Échap annule ;
  - « Modifier avec la flèche » rouvre une extrusion existante.
  - pour une coupe, la cible « Tous les corps qu'elle touche » coupe chaque corps que la forme traverse — une rainure
    tracée à travers plusieurs panneaux les rainure tous : le panneau dit combien et lesquels, et « OK » garde une
    extrusion qui coupe par corps (une étape chacune dans l'historique, en une annulation). Un corps simplement posé
    contre la forme n'est pas compté ; les corps cachés non plus (`app/extrude-touched.ts`). Pour une extrusion qu'on
    modifie, sa cible (le corps qu'elle a consommé) reste dans la liste et choisie ; sans cible, la liste dit
    « — choisir — » plutôt que de montrer le premier choix comme pris.

## Opérations solides (phase 5)

Tous les outils s'ouvrent dans un panneau compact à droite de la vue. Ils affichent un aperçu
calculé par le vrai noyau (seule la nouvelle opération est recalculée). OK ou Entrée valide,
Annuler ou Échap abandonne. « Modifier dans la vue », dans les propriétés, rouvre l'outil d'une
opération existante.

- **Révolution** : un profil fermé, un axe (axe X ou Y de l'esquisse, ou une ligne de l'esquisse,
  de préférence en construction), un angle de 0 à 360°, puis l'opération.
- **Congé et chanfrein** : cliquez les arêtes, cliquez à nouveau pour en retirer une. Le rayon ou
  la distance se règle au clavier ou à la calculatrice.
  - **Rayon variable** (case du Congé) : un rayon de début et un rayon de fin. Le rayon passe de l'un à l'autre le
    long de chaque arête ; « Inverser début et fin » échange les deux.
  - **Deux distances** (case du Chanfrein) : la première se prend sur la plus grande des deux faces de chaque arête
    (la face d'une planche), la seconde sur l'autre (son chant). « Inverser les faces » échange les deux côtés.
  Ces réglages se gardent dans l'opération et se rouvrent avec elle (`features/solids.ts`,
  test `tests/frontend/edge-variants.test.ts`).
- **Combiner** : union, soustraction ou intersection d'un corps cible avec un ou plusieurs corps
  outils. Les corps outils peuvent être conservés. Les corps se **cliquent dans la vue** : « Cible » enfoncé, le
  corps cliqué devient la cible, puis « Corps outils » s'enfonce et chaque corps cliqué s'ajoute aux outils (un autre
  clic, ou ✕, l'en retire) ; le résultat montré par l'aperçu tient lieu de la cible. Le panneau ne liste que les
  outils choisis ; « Choisir dans la liste » déplie tous les corps, à cocher. Sans sélection d'avance, rien n'est
  choisi d'office (`app/combine-pick.ts`). Des corps **réunis en un seul** (Union, à la création) font un corps
  qui garde l'aspect et la matière du **corps cible** (`withTargetLook`) ; sa couleur se change ensuite dans
  Apparence.
  - **Comme le Combiner de Fusion 360** : deux champs de sélection, « Corps cible » et « Corps outils » (« 2
    sélectionnés »), celui qui prend le prochain clic cerné de bleu, ✕ pour le vider ; l'opération en trois boutons
    (∪ Joindre, − Couper, ∩ Intersection) et **⊖ Sans le commun** — la partie que les corps ont en commun ôtée de chacun,
    tous gardés : la cible moins les outils, chaque outil moins la cible, un corps coupé en deux donnant ses morceaux
    (`buildExclude` de `features/solids.ts`) — et **⊣ Limiter** : le corps cible s'arrête aux corps outils, ce qui
    dépasse ôté (son plus grand morceau gardé), les outils restant entiers — une étagère arrêtée au côté qu'elle
    traverse (`buildLimit`) ; la cible marquée en orange, les corps outils en bleu, en rouge pour
    Couper. **Rien n'est gardé avant OK** (ou Entrée) ; **Terminer** (Échap, la croix) laisse le modèle tel qu'il était
    (`storesLive` de `app/panel-tool.ts`). OK attend tant que le noyau refuse la combinaison.
- **Une calculatrice à chaque champ d'un nombre** (`ui/field-keypads.ts`) : tout champ numérique de l'éditeur qui
  n'avait pas la sienne — réglages de « Modules à glisser » et de l'outil Module, Répartition, Étagères, Niche, Réseau,
  panneaux de la cuisine… — reçoit un bouton « ⌨ » à sa droite : la calculatrice (`ui/calculator.ts`) s'ouvre sur sa
  valeur, un calcul ou des unités (« 60 cm − 2*18 mm »), et ✓ écrit le résultat dans le champ comme s'il était tapé
  (évènements `input` et `change`). Celle d'un champ de panneau s'ouvre **sous le champ, sur le panneau** (au-dessus
  s'il n'y a pas la place), jamais sur la vue 3D qu'elle règle. Une longueur (son nom dit son unité : « Hauteur (cm) ») se calcule en unités, un
  nombre sans unité tel quel (`plain`). Les champs qui avaient déjà leur « ⌨ » (outils à panneau) n'en ont pas un
  second ; un champ tapé sur place (`data-no-keypad`) non plus. **Dans l'esquisse**, un clic sur une case de cote
  d'une forme en train d'être tracée (largeur, hauteur, longueur, angle, diamètre) ouvre la calculatrice : ✓ garde la
  valeur, comme Tab. Les icônes des outils de dessin disent aussi leur nom au survol.
- **Ce qu'on garde pour tous ses projets suit le compte** : « Mes caissons », « Mes modules », « Mes découpes »,
  « Mes murs », les styles de dressing, les fournisseurs des bons de commande, les tarifs du devis, les standards de
  l'atelier, l'étiquette, les réglages G-code et DXF, les étiquettes de pièces, les matières du rendu et la
  **disposition de l'interface** (les sept colonnes d'outils, leurs noms et celles repliées, la colonne Sélection et vue,
  les outils du ruban et leur ordre, les raccourcis, le ruban et les étapes montrés) sont gardés
  par le serveur (`/api/kept/`, `apps/projects/kept.py`, modèle `KeptData`), plus seulement par le navigateur : ils
  reviennent sur un autre ordinateur ou après avoir vidé le navigateur. À l'ouverture de l'éditeur, la copie du
  serveur remplace celle du navigateur ; ce qu'il n'avait pas encore lui est envoyé ; chaque changement lui est
  envoyé un instant après, un à la fois (`persistence/kept-data.ts`). Changé juste avant de recharger, pas encore
  envoyé (`cao.kept-pending`), c'est la copie du navigateur qui l'emporte et part au serveur. Le même compte retrouve
  ainsi son interface dans un autre navigateur ou à une autre adresse du serveur (lancé depuis PyCharm, par
  exemple). Hors ligne, tout reste dans le navigateur.
- **Les messages de l'éditeur** (« Version 4 enregistrée », « Niche équipée », une modification refusée…)
  s'affichent **en bas à droite, en petit** (11 px), le plus récent en bas, au-dessus de la barre d'état — jamais
  par-dessus la vue, où ils cachaient ce qu'on voulait cliquer ; les clics passent à travers eux (un bouton OK ou
  Terminer dessous reste cliquable) (`data-ref="toasts"` de
  `templates/editor/editor.html`, `toast` de `ui/dom.ts`).
- **Survolée, une icône d'outil dit son nom seulement** (« Congé », « Vider un corps »), dans une **pastille au style
  des cotes des pièces** (contour et texte orange #f8500a sur blanc, `.cad-icon-tip`), sous l'icône — au-dessus près
  du bas de la fenêtre. `ui/icon-titles.ts` ôte le `title` de chaque bouton-icône (une image, pas de texte) : son nom
  devient `data-tip` (et son `aria-label` s'il n'en avait pas), son explication `data-hint`, que « Outils » (Ctrl + K)
  cherche encore ; ce qui s'ajoute ensuite (colonnes d'outils, barres) est traité de même. Les boutons à texte gardent
  la bulle du navigateur.
- **« Terminer » et « OK » en bas de chaque outil** (`panelFooter` de `ui/panel-close.ts`) : **OK** (ou Entrée) garde
  l'opération — grisé tant que le réglage n'est pas complet ou que le noyau le refuse — **et l'outil reste ouvert pour
  la suivante** : le même outil, à neuf, chaque opération son étape d'historique (`finish` et `again` de
  `app/panel-tool.ts`, `again` du contexte dans `app/tool-launcher.ts`). Ce que l'outil remis à neuf propose aussitôt
  (le caisson suivant, à côté du dernier) n'est qu'une proposition : rien n'est enregistré tant qu'on n'a rien réglé
  ni cliqué (`rest`, `touched`), ou redit OK. Un outil ouvert sur une sélection (Extrusion de faces, Tirer une face,
  Déplacer ce trait) revient sans elle : un clic dans la vue prend la face ou le trait suivant. **Seul « Terminer »**
  (la croix ✕, Échap) ferme l'outil, en gardant ce qui est fait (un outil qui attend OK, comme Combiner, ne garde alors rien de plus). Exception :
  Étagères, Cloisons et les équipements de niche (portes, tiroirs, penderie, accessoires) — leur bouton « Terminer » fait
  d'abord ce qui est choisi et pas encore fait (l'aperçu montré), puis ferme ; Échap ferme sans rien faire
  (`sketcher/shelves-tool.ts`, `app/dressing/niche-tool.ts`). Une opération reprise depuis
  l'Historique garde son outil ouvert après OK, Étagères, Cloisons et équipements de niche compris (l'outil reste
  sur elle pour la régler encore). Combiner et Prolonger élément ont « OK » et « Terminer » (au lieu
  d'« Annuler ») et restent ouverts de même ; la Répartition, le Module, la hauteur de Niche et le Réseau d'esquisse
  ont les deux boutons (OK enregistre tout de suite, l'outil reste), comme l'**Extrusion** (après OK, elle attend un
  nouveau profil ; une extrusion reprise reste ouverte sur elle) et le **Déplacer / Étirer d'esquisse** (la sélection
  reste prête pour un autre déplacement) ; Copier une niche, Façades du dressing et
  l'Électroménager, où chaque clic est gardé aussitôt, n'ont que « Terminer ».
- **Ce qu'un outil a choisi reste marqué** tant qu'il est ouvert : Combiner (la cible en orange, les corps outils en
  bleu), Coller par face, Prolonger élément, Assemblage, Aligner face sur face (la face qui bouge ou se prolonge en
  orange, la face d'arrivée en bleu), Scinder (les corps à couper en orange, la face de coupe en bleu), Coïncidence (le
  corps qui bouge). Le survol reste vert. Chaque marque garde la forme qu'avait la face au clic : l'aperçu ne l'efface
  pas ; elle s'en va quand l'outil se ferme (`viewport/chosen-marks.ts`).
- **Perçage** : cliquez une face plane ; le trou est percé perpendiculairement à la face, traversant
  ou à une profondeur donnée.
- **Intersection** : disponible aussi pour l'extrusion et la révolution.
- **Déplacer** (bouton « Déplacer », ou dans le panneau Sélection) : ce qui est déplacé dépend de la
  sélection. Pour un corps, l'option **« Copier »** (comme Curic Gizmo) garde l'original et pose 1 à 10 copies, la k-ième
  décalée k fois du déplacement (une opération « Copie n » de type réseau). Un **meuble déplacé en entier** (un caisson, une Répartition) — une
  flèche ou une tuile tirée, le meuble qui suit la souris, un point cliqué, une distance tapée — s'accroche aux murs et aux autres meubles et **n'entre jamais dedans** : amené dans un mur ou un
  voisin, il est posé à côté, au ras (`features/box-clear.ts`, comme la poignée « ✥ »), et il **ne traverse pas un mur**
  de la Pièce : un mur d'équerre compte avec tout ce qui est derrière lui (`document/cabinet-clear.ts`, `roomKeepOuts`),
  et ce qui est dans la pièce y reste, **murs hors d'équerre compris** — son plancher vu de dessus le garde, au ras du
  mur de biais (`keepInRoom`) ; la boîte d'un mur de biais, bien plus grande que lui, n'arrête plus rien. Une **pièce
  seule** (un corps qui n'est pas un meuble entier) s'arrête aussi contre les murs, mais peut entrer dans un autre corps
  (pour le couper, l'ajuster). Une distance tapée qui ferait entrer dans un mur s'arrête au ras, et le dit. Amené sur une face (pas sur un point accroché), il
  **garde sa hauteur** : il glisse au sol au lieu de monter sur le mur visé. L'accrochage intelligent éteint le laisse
  libre.
  - un **corps** (filtre « Corps », navigateur, ou un sommet ou une arête de ce corps) : nouvelle opération
    « Déplacement » dans l'historique, où le noyau translate le **solide réel** (volume, boîte englobante,
    exports et opérations suivantes le voient à sa nouvelle place ; rien n'est seulement décalé à
    l'écran) ;
  - une **esquisse** sélectionnée dans le navigateur ou dans la vue : elle se déplace d'un bloc, comme dans
    Fusion, avec le même principe de pivot et cible (le pivot est un point de l'esquisse : tous ses points
    sont affichés ; la cible est un point ou une face d'un corps, ou un point d'une autre esquisse). Le long
    de sa normale, le décalage de son plan change ; dans son plan, c'est son origine qui se déplace
    (« shift » de l'esquisse) : la géométrie et les contraintes ne changent pas, même si elles la lient à
    l'origine. Les corps extrudés de cette esquisse suivent ;
  - une **face** : « Face seule (pousser/tirer) » passe à l'extrusion de faces, qui déplace la face
    en modifiant le corps ; « Le corps entier » déplace le corps — ou le **meuble dont il est une pièce** : un
    caisson par son origine, ses façades suivant ; une Répartition par son esquisse, ses panneaux, portes et niches
    suivant, en une seule annulation (`app/move-whole.ts`) — et la normale de la face sert de repère local. Le corps
    entier commence comme un nouveau déplacement, en « Pivot et cible » : on clique le point du meuble où poser les
    flèches (un coin, le milieu d'une face — pour une Répartition, un coin d'un de ses panneaux ou un point de son
    esquisse), puis le point où l'amener ; ses flèches ne restent plus au milieu du caisson ;
  - un **composant** : le document n'a pas d'assemblage, un composant est un corps.
  - Le **manipulateur** est petit (environ 50 px, de taille constante à l'écran), dessiné comme le repère d'axes
    du coin de la vue :
    - une **flèche fine** par axe, à la couleur de l'axe (X rouge, Y vert, Z bleu), avec une pointe en cône,
      déplace le long de l'axe ;
    - une **petite tuile** translucide de la même couleur déplace dans un plan (XY, XZ ou YZ) ;
    - le **point central** blanc, avec son anneau, déplace librement dans le plan de l'écran ;
    - trois **flèches courbes** colorées font tourner autour de X, Y ou Z.
    La poignée survolée s'éclaircit et grossit. Une flèche courbe ouvre l'outil **Tourner** sur
    le même corps (ou la même esquisse), autour de cet axe, et le geste continue : l'angle suit le curseur par pas
    de 5° (Maj : angle libre) avec l'aperçu en direct, et se règle aussi dans le panneau ; le pivot est le centre
    de la sélection ou un coin cliqué. Les flèches courbes tournent autour des axes globaux : elles sont masquées
    dans un repère local. Le même manipulateur, avec les seules flèches du plan et le point, sert à déplacer une
    esquisse. On peut aussi saisir le déplacement relatif (Δ), la distance sur un axe, ou la position absolue du
    centre.
  - **Pivot et cible** (mode par défaut, comme le déplacement de Fusion) : en survolant un élément, ses coins (ceux
    d'un panneau mince en entier, pas seulement ceux de la face visée) et le **milieu** de la face peuvent être pris.
    Seul le point sous le curseur apparaît, en **petit point rond orange (#f8500a)**, et le manipulateur suit ce
    point ; le pivot choisi est un petit point rose, la cible un petit point vert. Un clic y place le **pivot** (les
    flèches). Ensuite :
    - un clic sur un coin ou le milieu d'une face d'**un autre corps** amène le pivot sur ce point ;
    - un clic à l'intérieur d'une **face plane** d'un autre corps amène le corps sur le plan de cette face
      (déplacement le long de sa normale seulement) ;
    - ou bien on tire les flèches depuis le pivot, ou on saisit ΔX, ΔY, ΔZ.
    Les **points d'esquisse** (extrémités, centres, milieux des lignes) des esquisses visibles servent
    aussi de cible quand on s'en approche.
  - **Direction gardée** (Déplacer et Coïncidence) : **Ctrl** garde le déplacement **horizontal** (la hauteur ne
    change pas : une étagère reste au même niveau), **⌘** (Commande, sur Mac) le garde **vertical** (seulement
    monter ou descendre). Appuyée seule puis relâchée, la touche allume ou éteint cette direction (une nouvelle
    pression la rend libre) ; maintenue pendant le clic de la cible, elle vaut pour lui. Elle vaut aussi pour la
    tuile et le point central du manipulateur, pas pour les flèches (qui ont déjà leur axe). Le panneau la montre et
    la règle aussi : « Direction : Libre, Horizontale (Ctrl), Verticale (⌘) ».
    Rose = pivot, vert = cible ; « Changer le pivot » et « Changer la cible » recommencent un choix. Un
    pivot pris sur un autre corps fait de ce corps celui à déplacer. Raccourci : avec le filtre
    « Points », cliquez un sommet du corps puis un sommet d'un autre corps, puis « Déplacer ».
  - **Type de déplacement** (boutons, comme Fusion 360) : « Point à point », « Translation » (ΔX, ΔY, ΔZ), « Par
    face » (Coller par face prend la main : une face de l'élément, puis la face d'un autre où le poser), « Sur un
    axe », « Position » (absolue, du centre). **Pivot** : boutons « Centre », « Bas », « Coin » (« Définir le pivot »
    de Fusion, le pivot de 3ds Max) en plus du point cliqué (`app/move-panel.ts`).
  - **À la façon de SketchUp** : le pivot pris, ce qu'on déplace **suit la souris** — jusqu'au point accroché (coin,
    milieu, point d'esquisse), sinon jusqu'au point de la face visée, sinon sur le sol passant par le pivot (dans le
    plan de l'écran quand on regarde de face) — et un clic le pose ; la cible est cherchée à travers ce qui bouge
    (`app/move-follow.ts`). Au clavier, sans cliquer dans un champ (`app/move-keys.ts`) : une **distance** puis
    Entrée (le long de la direction montrée, ou de l'axe bloqué), un **vecteur** « 10;20;0 », **« x5 »** (ou « *5 »,
    « 5x ») cinq copies au même pas, **« /5 »** cinq copies réparties jusqu'au point visé ; les **flèches bloquent
    un axe** — → X, ← Y, ↑ Z, ↓ (ou la même flèche) le libère — avec sa ligne dessinée ; **Alt** (⌥) allume ou
    éteint la copie. La case du panneau montre ce qui est tapé, sinon la longueur du déplacement, l'axe bloqué et
    les copies.
  - **À la façon de 3ds Max** : **Maj + glisser** une flèche ou une tuile du manipulateur fait une copie (l'original
    reste). Les copies se font sur un corps ; un meuble entier ou une esquisse le dit.
  - **Repère** : global, ou local (axes de la face plane choisie, ou de l'esquisse). Le déplacement est
    toujours enregistré dans le repère global.
  - L'aperçu est calculé par le noyau dans le navigateur (aucune requête au serveur pendant le geste) ;
    OK reste désactivé tant qu'il échoue. Un déplacement se modifie, se supprime (les perçages, extrusions et
    déplacements qui le suivaient restent sur le corps d'origine), s'annule et se rétablit comme les autres
    opérations.
- **Coïncidence** (bouton du groupe **Modifier**, à côté de « Déplacer ») : colle une esquisse ou un corps par un
  de ses points, en trois clics. On clique d'abord **ce qu'il faut déplacer** : un corps (une de ses faces, il
  s'éclaire au survol) ou une esquisse ; ce qui était sélectionné en ouvrant l'outil compte comme ce premier clic.
  On clique ensuite **un de ses points** : seuls les coins de la pièce choisie (ou les points de l'esquisse) se
  prennent, si bien qu'un coin partagé avec une pièce voisine (l'étagère contre son côté) reste à la pièce choisie.
  « Choisir un autre point de la pièce » garde la pièce, « Recommencer » repart du premier clic. On clique enfin où le coller : un point d'un autre corps ou
  d'une autre esquisse, ou un **trait** (une arête de corps, une ligne d'esquisse). Sur un trait, le point vient
  **au plus près**, ou **à l'endroit cliqué** (au choix dans le panneau). On peut aussi cliquer une **face plane**
  d'un autre corps, éclairée au survol quand aucun point ni trait n'est sous le pointeur. Au plus près, ce qu'on
  déplace vient droit dans le plan de la face (le chemin le plus court, perpendiculaire à elle) : un panneau se pose
  contre un autre ou au ras de lui. À l'endroit cliqué, le point vient exactement où l'on a cliqué la face. Seul le point sous le curseur
  apparaît, en petit point orange (#f8500a), comme dans Déplacer. Le point de départ est marqué d'un petit point rose, l'arrivée d'un
  point vert, et le résultat se voit avant OK. Un corps est déplacé par une opération « Coïncidence » (un
  déplacement), une esquisse avec son plan et tout ce qui en est extrudé. Pour un corps, **« Copier »** fonctionne
  comme dans Déplacer : de 1 à 10 copies, l'original reste en place. La première copie vient sur le point visé, la
  suivante deux fois plus loin, et ainsi de suite. Une opération « Copie » les fait. **« Ajuster à la niche »** :
  un corps calé entre deux voisins (une étagère entre ses côtés, à 2 mm près) se recale entre ceux de l'endroit où il
  arrive, avec les mêmes jeux : élargi dans une niche plus large, raccourci dans une plus étroite. Le panneau montre la
  longueur avant → après ; « Non » garde ses mesures. Des opérations « Ajustement » (étirements, et pour une copie un
  petit déplacement) le font. **Direction gardée**, comme dans Déplacer : **Ctrl** horizontale (la pièce reste au
  même niveau), **⌘** verticale ; le point d'arrivée s'affiche alors à la hauteur du point de départ (ou à sa
  verticale) avec un guide rose vers le point visé. Une seule annulation
  (`app/coincide-tool.ts`, `features/coincide.ts`, `app/axis-lock.ts`).
- **Prolonger élément** (bouton du groupe **Modifier**, après « Coller par face ») : **Direction** (une pièce seule) :
  perpendiculaire à sa face, **selon X, Y ou Z**, **droit vers la face d'arrivée** (une étagère en biais prolongée à
  l'horizontale), **comme une autre face** (cliquée : perpendiculairement à elle, dans l'alignement d'une étagère
  voisine) ou **parallèle à une face** (cliquée : dans son plan, le sens de la face prolongée ramené sur elle — la
  pièce glisse le long ; une face parallèle à celle à prolonger est refusée), son bout prenant toujours la pente de la face d'arrivée (`direction` de l'opération,
  `document/extend-reach.ts` `wayOf`, `features/face-until.ts`). **Couvrir la face d'arrivée** (une pièce seule, décochée
  d'office) : la pièce s'élargit jusqu'aux bords de la face d'arrivée au lieu de garder son contour — un dessus
  descendu jusqu'à une étagère plus large va jusqu'au côté en biais du cadre (`cover` de l'opération : l'enveloppe des
  coins des deux faces, `geometry/hull.ts`). **plusieurs éléments** — Maj +
  clic sur la face d'un autre élément l'ajoute (trois caissons à monter jusqu'au plafond) — vont tous jusqu'à la même
  face d'arrivée, ou de la même mesure, chacun prolongé à son tour, OK les gardant en une seule annulation (Maj + clic
  sur un élément choisi le retire). On sélectionne (ou on clique,
  l'outil ouvert) la face d'un caisson, d'une pièce d'une Répartition ou de toute autre pièce, du côté à prolonger,
  puis la face
  d'un autre élément : il s'allonge jusqu'à son plan, ou se raccourcit (`document/extend-element.ts`,
  `app/extend-tool.ts`). Un caisson change de largeur, de profondeur ou de hauteur avec ses façades — son origine recule
  quand c'est son côté gauche, son devant ou son dessous qui avance ; une Répartition **entière** de longueur, de hauteur
  ou de **profondeur** — toutes ses étapes (cloisons, étagères, une moins profonde gardant son écart) et ses
  équipements suivent ; par son fond, son côté gauche ou son dessous, son esquisse est décalée d'autant
  (`withPartitionDepth`, `document/niche-size.ts`). Un meuble du Plan de cuisine (un haut d'angle prolongé jusqu'au
  voisin) fait suivre le plan.
  - **Par la mesure** : la face à prolonger cliquée, au lieu d'une face d'arrivée on tape **« De »** — de combien la
    face avance (négatif : elle recule) — ou la **« Cote finale »** de l'élément dans le sens de la face (mesurée sur
    ses corps : aujourd'hui, et ce qu'on veut). Le résultat s'affiche, OK le garde (`extendBy`,
    `document/extend-reach.ts`). La face avant ou le fond d'une Répartition la prolonge entière, par défaut.
  - **Toute autre pièce** — une plinthe, un fileur, un plan de travail, une crédence, une planche — se prolonge de
    même : sa face cliquée est tirée jusqu'au plan de l'autre (ou rentrée), par une opération « Prolongement » sur le
    corps, comme « Tirer une face », qui se retouche ou se supprime dans l'historique. Exemple : le bout d'une plinthe
    de cuisine, puis le bout de la plinthe d'en face, pour fermer le vide sous un four. Sur une pièce du Plan de
    cuisine, l'opération est gardée quand la cuisine est refaite.
  - **Une étagère ou une cloison seule** : la face d'une pièce à l'intérieur d'un caisson ou d'une Répartition (le bout,
    le dessus ou le dessous d'une étagère, d'une cloison) prolonge cette pièce seule par défaut, comme toute autre pièce
    (une opération « Prolongement » sur son corps), jusqu'à la face d'un autre élément ou d'une autre pièce du même
    meuble ; une face sur le dehors du meuble (un côté, le dessus, une façade) le prolonge entier. « Prolonger » change
    ce choix (`onEnvelope` de `document/extend-reach.ts`).
  - **Face d'arrivée inclinée** (un mur en biais, un rampant) : un caisson ou une Répartition s'allonge jusqu'à la
    toucher de son premier coin ; une autre pièce va jusqu'à son plan et son bout en prend la pente
    (`document/extend-reach.ts`, `features/face-until.ts`).
  - **Aperçu, OK** : le résultat se voit avant d'être gardé ; OK (ou Entrée) le garde en une annulation, Annuler (ou
    Échap) ne change rien.
  - **Suivre l'autre élément** (coché par défaut) : quand l'élément d'arrivée change ensuite (élargi, déplacé, une
    cote), l'élément prolongé le suit. Une pièce reçoit une opération qui va jusqu'à la face à chaque recalcul ; un
    caisson ou une Répartition garde une liaison (`extendLinks` du document), refaite après chaque modification dans la
    même annulation (`app/extend-follow.ts`). Une face ne suit qu'une seule autre : liée de nouveau, sa liaison
    d'avant est remplacée (les plus anciennes, gardées par un projet d'avant, s'en vont à la liaison refaite :
    `replacedLinks`). Le panneau liste les éléments qui en suivent un autre ; ✕ retire une liaison.
- **Pousser** (bouton du groupe **Modifier**, après « Prolonger élément ») : les éléments sélectionnés — un caisson avec
  ses façades, une Répartition avec ses pièces, sinon le corps seul ; un clic dans la vue en choisit un, Maj + clic en
  ajoute — avancent d'un **pas** à chaque flèche du clavier. Le pas se tape au clavier, l'outil ouvert (les chiffres vont
  dans le champ « Pas »), et la flèche suivante pousse de ce pas. Les flèches suivent la vue : ← et → le long de l'axe du
  sol le plus proche de la droite de l'écran, ↑ et ↓ vers le fond ou vers soi ; **Page↑ / Page↓** (ou Maj + ↑ / ↓)
  montent et descendent. Six boutons font de même, le total poussé s'affiche, « Remettre à zéro » l'annule. On voit le
  résultat à chaque pas ; **OK** (ou Entrée) le garde en une annulation, **Annuler** (ou Échap) remet tout
  (`app/push-tool.ts`). Un élément poussé vers un autre corps — le caisson voisin, un mur, un haut au-dessus —
  **s'arrête à son contact**, sans y entrer, et un message dit contre quoi (« Déjà contre « Bas 1 porte 400 » » s'il le
  touche déjà) ; ce qu'il touche déjà en passant (le plan de travail au-dessus, une plinthe) ne l'arrête pas.
  Un caisson poussé **emporte son électroménager** (un four dedans, une plaque ou un évier sur le plan au-dessus, une
  hotte au-dessus, un groupe filtrant dessous) ; un four ou un micro-ondes encastré cliqué pousse son caisson ; une
  plaque, un évier, une hotte, un appareil posable cliqué se poussent entiers. La découpe du plan de travail suit
  l'appareil, le long du plan.
- **Coller par face** (bouton du groupe **Modifier**, après « Coïncidence », sur les onglets Conception 3D, Dressing et
  Cuisine) : on sélectionne une face de l'élément à déplacer (ou on la clique, l'outil ouvert), puis on clique une face
  d'un autre élément, et le premier **se colle sur l'autre** aussitôt, en une annulation. Des faces qui se regardent
  (le côté d'un caisson et celui du voisin, le dessous d'un haut et le dessus d'une colonne), ou d'équerre (le côté
  d'un haut et le devant d'une colonne) : la face se **pose sur l'autre** — tournée d'abord s'il le faut, un caisson
  entier par quarts de tour autour de la verticale, une pièce seule de l'angle qu'il faut —, ses **bords affleurant
  ceux de l'autre au coin le plus proche du clic** ; pas seulement mise dans son plan. Des faces de même sens (deux
  façades, deux dessus) affleurent seulement, le long de leur normale (`features/face-glue.ts`). Un **habillage de
  réfrigérateur** d'un Plan de cuisine bouge en entier par n'importe laquelle de ses faces (un côté, le réfrigérateur) :
  son caisson glisse et le plan refait ses côtés et son réfrigérateur autour (`planUnitCabinet`). Un caisson bouge avec
  ses façades — une **Répartition** avec tous ses panneaux, ses portes et ses niches, son esquisse déplacée d'un bloc
  (`glueKey`) —, par ses **faces extérieures** (la face cliquée ne dit que le côté, jamais il n'entre dans l'autre), ou
  la pièce seule (« Ce qui bouge ») ; deux faces d'un même caisson ne bougent que la pièce. Un « Jeu » écarte (ou met
  en retrait) (`app/face-glue-tool.ts`).
- **Caisson** (groupe « Meuble ») : un meuble complet à partir de ses cotes extérieures, chaque pièce étant un
  corps nommé (« Caisson 1 — Côté gauche », « — Dessus », « — Fond », « — Étagère 2 »…).
  - *Modèles* pour démarrer : bas de cuisine 600 × 870 (socle 150), haut de cuisine 600 × 700, colonne 600 × 2200,
    penderie 1000 × 2400, placard 800 × 2000, **vitrine à portes en verre noir 800 × 2000**, haut vitré en verre noir
    600 × 700 ; tout reste modifiable.
  - *Portes* (à la création) : sans portes, pleines, ou **vitrées (cadre alu)** avec le verre (clair… **noir**) et le
    cadre (brossé ou noir) — les Façades du caisson sont faites avec lui, dans la même annulation : une porte jusqu'à
    600 mm de large, deux au-delà, à la pose, au jeu et à l'épaisseur de son standard ; avec « Remplir une largeur »,
    chaque caisson a les siennes. Elles se règlent ensuite avec l'outil Façades ; le choix est retenu pour le caisson
    suivant de la séance.
  - *Largeur, hauteur, profondeur, épaisseur* ; *socle* (le dessous est relevé, les côtés descendent au sol) ;
    *étagères* (0 à 10, réparties également) ; *fond* vissé derrière (taille extérieure, le caisson est moins
    profond d'autant), encastré entre les côtés, ou sans fond ; *construction* côtés toute hauteur (jusqu'au sol),
    dessus et dessous toute largeur, ou côtés jusqu'au dessous (sur pieds : les côtés s'arrêtent sous le dessous, ses
    pieds réglables, de la « Hauteur des pieds » (le champ « Socle » renommé), posés dessous à l'OK, qui le suivent déplacé, tourné ou redimensionné, et partent avec lui ; ôtés à
    la main, ils ne reviennent pas). Les pièces ne partagent jamais de matière.
  - *Ép. des côtés* et *Ép. des étagères* : les deux côtés et les étagères à leur propre épaisseur (une niche à côtés
    de 30 mm, des étagères de 25 mm), l'épaisseur du caisson restant celle du dessus, du dessous et des cloisons ; le
    dessus, le dessous, le fond encastré, les étagères, les façades encastrées et les coulisses des tiroirs se mettent
    entre eux, et la liste de débit suit. Égales à l'épaisseur du caisson, elles ne sont pas gardées à part. Un meuble
    du Plan de cuisine réglé ainsi le garde, et son caisson en Répartition aussi.
  - Un nouveau caisson se place à droite des corps existants, sur le même sol et le même alignement avant
    (position X, Y, Z modifiable : coin avant gauche en bas). Il se modifie depuis l'historique ou les Propriétés.
- **Répartition** (bouton du ruban **3D**, groupe **Dressing**, à côté d'« Étagères » et « Cloisons ») : elle se
  travaille **directement dans la vue 3D**, comme dans Polyboard, la caméra libre et les corps opaques : les panneaux
  qu'elle fera sont montrés en **volumes orange** (à la profondeur demandée) pendant qu'on règle les valeurs, un clic
  dans la vue pose son coin bas-gauche sur le plan de face, et l'OK (Entrée) les fait. Ses lignes vont dans une
  **nouvelle esquisse du plan XZ** (de face : le meuble est debout, ses niches ouvertes vers l'avant), qu'on n'a pas
  à ouvrir ; « Extruder les panneaux » est coché. C'est un rectangle de **hauteur × longueur** (par exemple 250 × 180 cm) divisé en
  **2 à 12 cases égales, une par porte**, avec ses côtés dessinés à leur épaisseur (deux traits, 18 mm par défaut).
  « Cases » propose aussi **1 case (1 porte)**, **1 case (2 portes)** et **2 cases (1 porte)** : deux cases sans côté
  entre elles pour une seule niche, sous une porte (jointes) ou deux ; ou deux cases et leur côté sous une seule porte
  (`sketcher/partition-cases.ts`). Ses cartes **« Étagères »** et **« Cloisons »**, toujours là, règlent sur place sans
  ouvrir d'outil : le nombre de chaque pose, ✕ pour l'ôter, et une pose de plus dans la niche choisie — la Répartition
  refaite, une annulation chacune (`app/dressing/works-card.ts`, `document/niche-divide.ts`).
  « Épaisseur côtés » donne aux deux côtés extérieurs leur propre épaisseur (30 mm pour une niche à côtés épais) :
  les cases se partagent ce qui reste ; sur la face, la cote « côtés » en bas à droite se tape aussi sur place.
  Son panneau est rangé en **cartes**, comme les Propriétés : Dimensions et cases, Qui passe aux angles, Extrusion,
  Portes, Fond, Position (`asCards` de `ui/panel-close.ts`). Dans tout le panneau de droite (Propriétés, Répartition,
  Plan de cuisine, Plan de dressing et ses zones), **une seule carte est ouverte à la fois** : en ouvrir une replie
  les autres (`alone` de `ui/fields.ts`).
  - **Côtés** : chacun est **simple** (un panneau) ou **double** (deux panneaux dos à dos, où deux modules se
    rejoignent). Au départ : 2 cases = un simple ; 3 = simple et double ; 4 = simple, double, simple ; 5 = simple,
    double, double, simple (les doubles au milieu) ; et chaque côté se change un par un (« Côté 1 », « Côté 2 »…).
  - **Largeur d'une case** : `(longueur − 2 × épaisseur − côtés) / cases` (1500 mm, 18 mm, 3 cases : 470 mm, comme
    l'esquisse du lit), écrite dans la vue pendant qu'on règle.
  - **Face du mur** (en haut du panneau, sous son titre, comme la bande du linéaire de la cuisine) : la Répartition
    vue de face, à l'échelle — ses panneaux, ses niches, les étagères et cloisons qui les divisent, et ce qui les
    équipe (façades de tiroirs, tringles, portes en pointillés ; les poignées n'y sont pas dessinées) — et ses cotes
    (en cm), **dehors comme sur un plan d'atelier** : les lignes dans l'encre de la page (gris, plus de rouge, qui dit
    une erreur), les **chiffres en vert #63df0f et en gras** (un vert plus foncé sur fond clair, pour rester lisible ;
    les totaux plus gras encore, ceux du dedans un peu moins), chaque ligne de cote **fléchée à ses deux bouts, son chiffre au milieu** de la ligne
    (← 70,5 →, et ↑ 30,2 ↓ sur les côtés, le chiffre toujours écrit à l'horizontale), tenue entre deux lignes
    d'attache détachées du dessin ; une cote trop courte
    pour son chiffre (le socle) l'a à côté. Au-dessus, la chaîne des largeurs des cases, puis, une rangée plus haut, la
    longueur, en gras ; à gauche, bout à bout, la hauteur libre des niches de la première case, et le **socle** qui
    ferme la chaîne au sol ; à droite, celle des niches de la dernière case, puis la hauteur, en gras. Dans le dessin,
    **le chiffre seul**, sans ligne, plus discret : la hauteur libre de chaque niche des cases du milieu, au centre,
    la hauteur de chaque façade de tiroir contre son bord droit (son milieu reste au clic qui prend les tiroirs),
    celle d'une tringle depuis le sol sous elle (« tringle 180 »), l'épaisseur d'une étagère ou d'une cloison quand
    elle n'est pas celle des panneaux ; la largeur d'une niche plus étroite que sa case garde sa ligne de cote ;
    l'épaisseur des panneaux (« ép. 1,8 ») sous le coin gauche. Toutes viennent du calcul de la 3D, une niche trop
    petite pour sa cote n'en a pas, et une cote qu'on peut taper passe en bleu au survol. Le dessin suit le
    panneau (hauteur, cases, largeurs, côtés), étagères refaites comprises. Un
    clic dans une case ne choisit rien (pas de cadre). Chaque côté entre deux cases se tire (curseur ↔ au survol,
    sa poignée laiton cachée jusque-là) : la case de gauche change de largeur au centimètre, celle de droite prend la
    différence, la longueur reste, et « Largeur des cases » passe en proportions. Sur la face encore :
    - **Déplacer** : une étagère ou une cloison cliquée (cadre laiton, une barre sous la face) se tire le long de son
      axe ; elle s'accroche au **pas de 32 mm** du système de perçage (`DRILLING_32`), compté depuis le bas de sa
      niche, ou à **l'étagère d'une case voisine** quand elle passe à moins d'un demi-pas (Alt : librement), jamais à
      moins d'un pas de ses voisines ; ses deux niches s'affichent pendant le geste et se partagent le changement. Les
      flèches la poussent d'un pas. Des tiroirs ou une tringle se tirent dans une **niche vide** pour y être portés ;
      une tringle se monte ou se descend (au centimètre depuis le sol, accrochée aux autres tringles ; flèches : 1 cm).
    - **Dupliquer** (Ctrl + D) : une étagère de plus juste au-dessus, au même écart que sous elle (au milieu de la niche
      quand la place manque) — ce qui équipait les niches du dessus monte d'un rang avec elles ; des tiroirs ou une
      tringle copiés dans la niche vide la plus proche (même rangée d'abord). « + tiroir » / « − tiroir » (1 à 8).
    - **Aligner** : l'étagère (ou la cloison, ou la tringle) va à la hauteur de la plus proche d'à côté.
    - **Supprimer** (Suppr) : une étagère ou une cloison retirée, ses deux niches n'en font plus qu'une, les autres
      restent en place ; la niche fusionnée garde ce que contenait celle du bas (de gauche), ou celle du haut quand
      celle du bas était vide, et ce que contenait l'autre s'en va ; la dernière d'une division emporte son étape, ses
      traits et ses corps. Des tiroirs ou une tringle supprimés.
    - **Cotes sur place** : un clic sur n'importe quelle cote l'ouvre dans un champ, dans l'unité du projet — longueur,
      hauteur, largeur d'une case (les autres se partagent le reste), épaisseur des panneaux, d'une étagère (toute sa
      division), du socle, hauteur d'une niche (les niches de la même mesure que sa voisine se partagent la différence et restent égales, une niche de sa propre mesure garde la sienne ; la largeur se règle de même entre
      cloisons), d'une façade de tiroir (la niche grandit d'autant par façade), d'une tringle depuis le sol. Entrée
      règle, Échap laisse. Une cote impossible est refusée avec la raison.
  - **Tout apparaît aussitôt dans la 3D** : chaque réglage du panneau — hauteur, longueur, épaisseur, cases, largeurs, côtés,
    dessus et dessous, socle, qui passe aux angles, extrusion et profondeur, portes et leurs réglages, sens
    d'ouverture, fond, position — et chaque geste sur la face est enregistré dès qu'il est fait (un champ chiffré à
    Entrée ou en le quittant) : la 3D est refaite, le panneau reste ouvert, une étape d'historique et une annulation
    (Ctrl + Z) chacun ; après une annulation, le panneau reprend les valeurs du document. La croix ✕ (ou Échap)
    ferme l'outil sans rien défaire, Entrée enregistre et ferme. Une **nouvelle** Répartition est faite dès son
    premier réglage ou son premier clic dans la vue, puis se règle comme une autre.
  - **Les murs du dressing** (en haut du panneau, sous son titre, comme les linéaires de la cuisine) : pour une
    Répartition faite sur un Plan de dressing, un bouton par zone du plan (« Mur A », « Mur B », les coins…), celle
    qu'on règle marquée ; un clic ouvre la Répartition d'une autre zone — faite d'abord, en une étape, si elle ne
    l'est pas encore. « Voir mur A isolé » la montre seule, de face — ses cotes seulement si l'on allume « Cotes des pièces » (rien ne change dans le projet),
    « Tout montrer » rend tout ; une autre zone ouverte pendant ce temps est celle qu'on voit seule.
  - **Le panneau et la 3D en même temps** : pendant qu'une Répartition déjà faite est ouverte dans son panneau, la
    vue 3D reste libre — sélectionner, tourner, tirer une étagère par sa poignée, supprimer un corps, ouvrir une
    porte — sans message qui l'empêche ; chaque changement fait dans la 3D (ou ailleurs) est relu aussitôt par le
    panneau et sa face, ce qui y était choisi le restant. Échap ou la croix ✕ ferme le panneau.
  - **Socle** (option, décochée au départ) : le **dessous est relevé** de la hauteur du socle (4 cm proposés, à régler) ;
    il reste de la même épaisseur que le reste, et le vide du socle dessous est une zone à part. Les côtés qui
    « passent » descendent jusqu'en bas, au travers du socle ; les autres s'arrêtent sur le dessous relevé.
  - **Sans côté** : chaque liste « Côté n » (quel que soit le nombre de cases, de 2 à 12) propose, en plus de Simple
    et Double, **« Sans côté »** : les deux cases voisines ne font qu'une niche, large des deux cases **plus
    l'épaisseur du côté absent** (les cases gardent la largeur qu'elles auraient avec lui). Par exemple 3 cases,
    Côté 1 Double et Côté 2 Sans côté : une niche étroite et une niche de 2 cases + 1 épaisseur. Le panneau donne la
    largeur de chaque niche.
  - **Largeur des cases** : « Égales » par défaut, ou **« En proportions »** : chaque case reçoit un nombre de parts
    (Case 1, Case 2…), et le panneau montre sa largeur à côté. 1 et 2 : la seconde case est deux fois plus large
    (une armoire d'1 porte + 2 portes) ; 1, 2, 1 : la case du milieu deux fois plus large que les deux autres.
    Les côtés et les dessus gardent leur épaisseur, seule la longueur libre est partagée.
  - **Côté double (3 cases)** : trois niches égales avec un seul côté double, **à droite** (2 portes + 1, par défaut)
    ou **à gauche** (1 + 2 portes), choisi d'une liste ; les listes Côté 1 et Côté 2 suivent.
  - **Qui passe aux angles** : pour les côtés extérieurs, les simples et les doubles, on choisit « Le dessus passe » (le
    dessus et le dessous d'un seul tenant, le côté s'arrête contre eux) ou « Le côté passe » (il monte de bout en bout
    et **coupe** le dessus et le dessous en morceaux). Par défaut les **doubles coupent** le dessus et le dessous : 3
    cases = 2 modules, 5 cases = 3 modules (2 + 1 + 2 portes). Les **côtés extérieurs** peuvent aussi être assemblés
    **« D'onglet (45°) »** : le dessus et le côté se rejoignent sur la diagonale de l'angle, coupés tous deux à 45°, et
    de même pour le dessous quand il n'y a pas de socle (avec un socle, le côté descend jusqu'au sol et le dessous
    s'appuie contre lui). Les **côtés simples et doubles** le peuvent aussi : un côté double d'onglet, ses deux
    panneaux rejoignent chacun son morceau de dessus (et de dessous sans socle) à 45°, comme l'angle d'un caisson ; un
    côté simple d'onglet, en T, finit en pointe à 45° et les deux morceaux du dessus se rejoignent au-dessus de lui,
    au milieu de son épaisseur. Les panneaux d'onglet sont montrés avec leur coupe dans l'aperçu en volume.
  - **Extrusion** (option « Extruder les panneaux », avec sa **profondeur**, 50 cm au départ) : en même temps que la
    répartition, **chaque élément est extrudé en un corps à part** (les panneaux se touchent : une seule extrusion les
    souderait), **nommé** d'après ce qu'il est : **Dessous** et **Dessus** (« Dessous 1 », « Dessous 2 »… quand les
    côtés qui passent les coupent en morceaux) et **Côté 1, 2, 3…** de gauche à droite (la suite si on en ajoute
    d'autres) ; les niches restent vides. L'esquisse et toutes les extrusions forment une seule étape d'annulation.
  - **Position** : un clic dans la vue pose le coin bas-gauche (ou « Coin X / Y »), et la répartition se voit en
    pointillés dans l'esquisse avant OK ; elle s'ajoute à l'esquisse ouverte (qui garde ce qu'elle a), en une étape
    d'annulation. **Chaque panneau, chaque morceau de dessus et de dessous et chaque case est une zone fermée**, prête
    à extruder zone par zone, et chaque niche se divise ensuite avec **Étagères**. Le calcul est dans
    `sketcher/partition.ts`, l'outil dans `sketcher/partition-tool.ts`.
- **Points des lignes** : les petits carrés noirs aux extrémités des lignes ne sont plus affichés au départ (ils
  restent cliquables, et s'affichent quand on les survole ou les choisit) ; le bouton « Points » du groupe Affichage
  les montre de nouveau, le choix est retenu. Les points violets (arêtes de corps) et l'origine restent visibles.
- **Historique paramétrique de la Répartition** : la répartition et chaque division de ses niches par des étagères
  sont des **étapes de l'historique** (la barre « Historique » en bas), dans l'ordre : « Répartition 3 cases »,
  « Étagères 1 », « Étagères 2 »… Cliquez une étape pour ouvrir sa fiche (nom, **Modifier**, **Supprimer**) : **Modifier**
  rouvre l'outil avec ses valeurs, et à l'OK **tout est refait dans l'ordre** : on change le nombre de cases, les côtés,
  l'épaisseur, le socle, ou le nombre d'étagères d'une niche, et les étagères suivent leur niche (une niche désignée
  par sa case, puis par les divisions faites dedans). Une division dont la niche n'existe plus (moins de cases) est
  retirée, en le disant. Les corps extrudés sont refaits aussi (les anciens sont remplacés, et chacun garde sa matière,
  ses chants, son calque et son apparence). Une **pièce sélectionnée** mène à son étape : le panneau Sélection d'une
  étagère propose « **Modifier Étagères 2** », où « Celle du haut fixe » met par exemple 40 cm sous le dessus et répartit
  le reste, les cotes de la vue suivant le réglage avant l'OK. Supprimer la répartition
  supprime aussi les divisions de ses niches. Seules les répartitions faites avec cette version ont leur historique ;
  les anciennes restent des lignes ordinaires. Le moteur est dans `sketcher/partition-history.ts`.
- **Étagères** (bouton du ruban **3D**, groupe **Dressing**, comme la division d'un compartiment de Polyboard) :
  elle se travaille **dans la vue 3D** : les niches de la répartition (celle choisie dans le navigateur, sinon la
  dernière) qui peuvent encore être divisées sont des **volumes bleus** entre les panneaux, celui sous le pointeur
  s'éclaire, un clic le choisit (vert), les étagères à faire sont montrées en **volumes orange**, et l'OK (Entrée)
  les fait, « Extruder les étagères » coché à la profondeur des panneaux ; les niches obtenues sont aussitôt
  cliquables, « Terminer » (Échap) ferme l'outil. Dans l'esquisse de la **Répartition**, on clique une **niche** (une case, une zone fermée rectangulaire) et on la
  divise par des étagères, dessinées à leur épaisseur (deux traits). On peut **choisir plusieurs niches** (un clic
  ajoute une niche, un clic sur une niche choisie la retire) : elles reçoivent toutes les mêmes étagères, en un seul OK. On règle le **nombre d'étagères** (1 à 20),
  l'**épaisseur** (18 mm au départ) et le partage de la hauteur : **niches égales**, ou la **niche du bas** (ou **du
  haut**) à une hauteur donnée, les autres se partageant le reste. Entre le dessous et une étagère, entre deux
  étagères ou entre une étagère et le dessus, on obtient une **niche**, que l'on peut cliquer et **diviser à son
  tour** : l'outil reste actif jusqu'à Échap (« Terminer »). Les étagères se voient en pointillés avant OK, et chaque
  niche et chaque étagère est une zone fermée, à extruder. L'option **« Extruder les étagères »** (même
  profondeur que celle de la Répartition) fait de **chaque étagère un corps** nommé **Étagère 1, 2, 3…** (la suite
  d'une niche à l'autre). Le calcul est dans `sketcher/shelves.ts`.
- **Onglets de projets** (comme Fusion) : une barre au-dessus de la vue, un onglet par projet ouvert, et un **+** pour
  créer un projet ou en ouvrir un autre, jusqu'à 8. Chaque projet garde son éditeur, donc son historique, sa vue et ce qui
  n'est pas enregistré, et passer d'un onglet à l'autre est immédiat. Fermer un onglet modifié propose de l'enregistrer.
  La liste est gardée dans ce navigateur et revient au rechargement, chaque onglet ne se chargeant qu'au premier clic
  (`app/project-tabs.ts`).
- **Supprimer une étagère ou une cloison** d'une Répartition la retire de sa division : ses traits s'en vont, les deux
  niches qu'elle séparait n'en font plus qu'une, les autres pièces restent où elles sont et gardent matière et
  apparence. Ce que contenait une niche fusionnée (divisions, penderie, tiroirs) part avec elle, après confirmation ; la
  dernière étagère d'une étape emporte l'étape, et Supprimer une étape « Étagères n » dans l'Historique emporte ses
  étagères. Une **esquisse dont le dernier corps est supprimé** s'en va avec lui, ses traits et ses équipements compris,
  et supprimer une Répartition dans l'Historique emporte ses corps. Le tout est une annulation
  (`document/shelf-removal.ts`).
- **Niche** (bouton du ruban **3D**, groupe **Dressing**, à côté d'« Étagères » et « Cloisons ») : on clique une niche
  d'une Répartition et on tape sa **hauteur** ; les étagères qui la bordent se déplacent, ce qu'elle contient suit, les
  niches déjà réglées gardent la leur et les autres se partagent le reste. L'aperçu et les cotes suivent le champ, OK est
  une annulation, et l'outil reste pour régler d'autres niches. « Partager avec les autres niches » rend une niche réglée
  au partage. L'étape « Étagères n » garde ces hauteurs (`app/dressing/niche-height-tool.ts`, `heights` de `sketcher/shelves.ts`).
- **Cloisons** (bouton du ruban **3D**, groupe **Dressing**, à côté d'« Étagères ») : la même division que les
  étagères, mais **en travers** : des panneaux **debout**, du bas au haut de la niche, qui la coupent **de gauche à
  droite**. On clique une ou plusieurs niches de la répartition, on règle le **nombre de cloisons** (1 à 20), leur
  **épaisseur** et le partage de la largeur (niches **égales**, ou **celle de gauche** / **celle de droite** à une
  largeur fixe) ; elles sont dessinées en pointillés avant l'OK. Chaque cloison devient un corps « **Cloison n** »
  (extrusion cochée, à la profondeur des panneaux). Les niches obtenues se divisent à leur tour, par des étagères ou
  d'autres cloisons. Chaque division est une étape « **Cloisons n** » de l'historique paramétrique, modifiable ou
  supprimable comme celles des étagères ; quand la répartition est refaite, les corps refaits sont numérotés à partir
  de 1. Changer une étape (Répartition, Étagères, Cloisons) depuis l'**Historique** rouvre son outil dans la vue 3D,
  sa niche choisie. Le calcul est celui des étagères (`sketcher/shelves.ts`, champ `vertical`) ; la vue 3D de ces
  outils est dans `app/joinery-3d.ts` et `viewport/joinery-view.ts`.
- **Portes à cadre** (rubrique « Portes » de la Répartition, « Style des portes ») : une porte plate, ou **à cadre**,
  dite « shaker » : un cadre (70 mm par défaut) autour d'un panneau en retrait (6 mm), usinée dans la masse comme
  en MDF. La porte reste une seule pièce dans la liste de débit ; charnières, poignées, ouverture d'un clic et sens
  d'ouverture ne changent pas. Un cadre trop large pour la porte, ou un panneau de moins de 3 mm, sont refusés.
- **Portes vitrées (cadre alu)** (« Style des portes » de la Répartition et de Façades sur une Répartition, Porte sur
  niches, Façades d'un caisson de cuisine, clic droit sur une porte) : un cadre en profilé aluminium (20 mm de large
  par défaut, réglable ; brossé ou noir) autour d'un verre trempé de 4 mm (clair, extra-clair, dépoli, fumé, bronze ou noir),
  au milieu de l'épaisseur, engagé de 5 mm dans la rainure du profilé. Le verre est un corps à part (« Vitre porte n »)
  qui pivote avec sa porte ; cadre et verre prennent l'apparence de l'aluminium et du verre choisis (tant qu'on ne
  leur en donne pas une autre). Ni l'un ni l'autre ne se scie : ils sortent de la liste de débit et vont au devis et
  à la liste d'achat, le verre au m² (« Verre trempé 4 mm … »), le profilé au mètre (tour de chaque porte), avec des
  charnières pour cadre alu ; tarifs indicatifs en MAD (`features/glass-door.ts`). Un cadre de moins de 10 mm, trop
  large pour la porte, ou une porte de moins de 8 mm d'épaisseur sont refusés.
- **Poignées en 3D** : les portes de la Répartition et les tiroirs des niches qui ont leurs trous de poignée
  reçoivent aussi la poignée elle-même, devant ses trous, à l'entraxe de la poignée choisie dans la Quincaillerie :
  deux pieds et une barre qui dépasse de 15 mm, ou un bouton. C'est de la quincaillerie (hors liste de débit, comptée
  au devis). Une poignée de porte tourne avec sa porte quand on l'ouvre d'un clic (un clic sur la poignée ouvre
  aussi la porte), une poignée de tiroir sort avec son tiroir.
- **Portes de la Répartition** (rubrique « Portes » de son panneau, quand les panneaux sont extrudés) : « Une porte
  par case » pose une porte en applique devant chaque case. Elle couvre le dessus, le dessous (au-dessus du socle) et
  le **côté extérieur** en entier. Sur un **côté simple**, deux portes voisines s'en partagent l'épaisseur (la moitié
  chacune). Sur un **côté double**, chaque porte couvre en entier le panneau de sa case. Des cases **sans côté**
  entre elles ont chacune leur porte, jointives au milieu de la place du côté absent (le fond « un par case » reste
  d'un seul tenant derrière elles). Réglages : le jeu entre les portes (3 mm, la moitié aux bords extérieurs),
  l'épaisseur (18 mm) et les trous de poignée (entraxe 128 mm, le long du bord opposé aux charnières). Le **sens
  d'ouverture** se choisit porte par porte (« S'ouvre à gauche » ou « à droite », charnières de ce côté) ; par défaut
  il alterne, gauche puis droite. Dans la vue 3D, un clic sur une porte l'**ouvre** (elle tourne de 100° vers l'avant
  autour de ses charnières) et un second clic la referme, comme les tiroirs. Un clic donné pendant qu'un outil
  est ouvert va à cet outil seul : il n'ouvre aucune porte, même si l'outil se ferme sur ce clic. Les portes sont fabriquées par une opération « Portes » qui suit la répartition quand on la
  modifie ; décocher, ou ne plus extruder, les retire — de même supprimer l'opération « Portes » (ou « Fond ») à la main
  (Suppr, l'arbre) la décoche dans la répartition, sinon elle revenait à l'étagère ou à la cloison suivante
  (`withoutAskedEquipment`). Les charnières (2 à 4 par porte selon la hauteur) et les
  poignées vont au devis (`document/partition-doors.ts`, `features/niche-parts.ts`).
- **Fond de la Répartition** (rubrique « Fond », quand les panneaux sont extrudés) : « Panneau de fond » pose un fond
  en applique **derrière** les panneaux. Il couvre jusqu'à leurs bords le dessus, le dessous et les côtés, sur toute
  la hauteur et toute la longueur du placard. Réglages :
  - l'épaisseur (8 mm par défaut) : jusqu'à 10 mm le fond est en HDF, au-delà il est de la matière des panneaux ;
  - la découpe : **un seul fond** pour tout le placard, ou **un fond par case**. Par case, le fond suit les côtés comme
    les portes : coupé au milieu d'un côté simple, entier sur un côté double, un seul pour des cases sans côté.

  Une opération « Fond » le fabrique. Un fond supprimé pièce par pièce (Suppr) alors que « Panneau de fond » reste
  coché revient au prochain enregistrement de la Répartition (une case cochée, un réglage changé) ; une case seule
  ôtée d'un fond par case reste ôtée (`document/partition-doors.ts` `withBackShown`). Elle suit la répartition quand on la modifie ; décocher la rubrique, ou ne plus
  extruder les panneaux, retire le fond.
- **Penderie** et **Tiroirs** (groupe **Dressing**, pour les dressings) : on **équipe une niche** d'une répartition,
  dans la vue 3D comme avec Étagères — on clique une ou plusieurs niches (une niche choisie se reclique pour la
  retirer), on règle, les pièces sont montrées en **orange**, puis OK (une seule annulation). La liste « Équipement »
  du panneau passe de l'un à l'autre. Une niche choisie qui a déjà cet équipement montre **« Supprimer les tiroirs »** (la penderie, la
  porte, l'accessoire) : il est retiré seul, la niche, ses étagères, ses cloisons et le reste du meuble restant, en une
  annulation.
  Un équipement déjà posé qu'on rouvre (« Modifier ») — tiroirs, penderie, porte sur niches, accessoire, et de même des
  étagères ou des cloisons — est **enregistré à chaque réglage**, un instant après, sans attendre OK : la vue 3D montre
  aussitôt le changement (une poignée ôtée disparaît), comme Module et la Répartition qu'on modifie (`ui/live-store.ts`).
  - **Penderie** : une **tringle Ø25** (diamètre réglable de 10 à 50 mm) d'un côté à l'autre de la niche, à
    **mi-profondeur**, son axe à **6 cm sous le haut** (réglable), sur **deux supports** contre les côtés. Le panneau
    donne la longueur de la tringle et sa hauteur au-dessus du bas de la niche. Tringle et supports comptent au
    **devis** (la tringle **au mètre**, 86,40 MAD HT/m, les supports à la pièce, 27 MAD, prix réglables) mais **ni au débit
    ni à l'export CNC**. Pour une double penderie, on divise d'abord la niche par une étagère, puis une tringle dans
    chaque niche.
  - **Tiroirs** : **1 à 8 tiroirs encastrés** qui se partagent la hauteur de la niche : façades au nu des panneaux,
    avec un **jeu en haut** (au-dessus de la première façade), un **jeu entre façades** et un **jeu en bas** (au-dessous
    de la dernière), 3 mm chacun et réglés à part (les anciens tiroirs gardent le même jeu partout), et un **jeu de côté**
    (à gauche et à droite, 3 mm), réglés à part, à l'**épaisseur** voulue (18 mm), chacune avec son
    **caisson** (côtés, avant, arrière en contreplaqué bouleau, fond en HDF) sur **coulisses** de 12,5 mm, de la
    longueur du commerce qui tient dans la profondeur (350 mm pour 40 cm de profondeur), et ses **trous de poignée**
    (entraxe 128 mm) si on le demande. Coulisses et poignées vont au devis, les pièces au débit. Pour des tiroirs sous
    une penderie, on divise d'abord la niche par une étagère.
  - **Porte sur niches sans condition** : les niches choisies n'ont plus à former un rectangle. Celles qui en forment
    un (sans autre niche au milieu) partagent une porte, les autres ont chacune la leur — regroupées deux à deux tant
    que l'ensemble reste un rectangle ; « OK » pose toutes ces portes en une étape (« 2 portes posées sur 3 niches »).
    Une porte qu'on modifie garde ses niches telles qu'elles sont choisies (`app/dressing/niche-tool.ts` `doorGroups`).
  - **Porte sur niches : commune ou une par niche, et plusieurs portes avant OK** : plusieurs niches choisies, la liste
    « Portes » propose « Une porte commune » (celles qui forment un rectangle en partagent une) ou « Une porte par niche »
    (chacune la sienne) — sur une porte qu'on modifie aussi, qui devient alors autant de portes. « + Autre porte » met
    de côté la porte réglée (elle reste en orange, ses réglages avec elle) pour choisir les niches d'une autre, ses
    charnières, son style ; un clic sur une niche mise de côté l'en retire ; « OK » pose toutes ces portes en une étape
    (`app/dressing/niche-tool.ts` `setAside`).
  - **Porte sur niches vers le haut ou vers le bas** : « Charnières » propose aussi « En haut » (elle se relève, sur
    une paire de compas de porte relevable choisie d'après sa hauteur et son poids) et « En bas » (abattant, sur un
    compas d'abattant) ; ses charnières vont alors le long de ce bord (autant que sa largeur en demande), sa poignée
    couchée en travers près du bord libre. Un clic l'ouvre en tournant autour de ce bord (100° vers le haut, 90° vers
    le bas) ; son menu (clic droit) la fait s'ouvrir vers le haut, vers le bas ou de nouveau sur le côté, et « Ouvrir de
    l'autre côté » passe de l'un à l'autre. Compas et charnières vont au devis (`NicheFeature.hinges` « top » /
    « bottom », `features/niche-parts.ts`, `app/drawer-toggle.ts` `doorSwing`, `document/door-edit.ts` `withDoorHinge`).
  - **Pose des façades** (liste « Façades » des Tiroirs, « Pose » de la Porte sur niches) : **encastrée** (dans la
    niche, au nu des panneaux) ou **en applique** (devant les panneaux, sur la moitié de ceux autour de la niche — le
    panneau entier au bord du meuble —, comme une porte de case). Des tiroirs encastrés d'office, en applique au choix :
    leurs jeux de bord (haut, bas, côtés) sont alors partagés avec la façade voisine (la moitié de chaque côté), et
    leurs caissons restent dans la niche. Une porte sur niches en applique d'office, encastrée au choix : un jeu tout
    autour dans ses niches (`NicheFeature.mount`, `drawerFronts` et `doorBox` dans `features/niche-parts.ts`).
  - **Porte en applique au bord d'une étagère** (« Sur une étagère » de la Porte sur niches, en applique) : sur une
    étagère ou une cloison du meuble, son bord s'arrête **à mi-épaisseur** (d'office, comme une porte de case), la
    **recouvre entière** (le bord au niveau de son autre face) ou s'arrête **au ras** de sa face (l'étagère se voit) ;
    au bord du meuble, elle couvre toujours le panneau entier (`NicheFeature.cover`, `doorBox`).
  - **Tiroirs à l'anglaise** (« À l'anglaise (derrière une porte) » dans la liste « Façades ») : des tiroirs intérieurs
    derrière une porte. Leurs devants sont encastrés 25 mm en retrait de la face des panneaux (une porte encastrée et
    son jeu passent devant), leurs coulisses vissées sur des **cales** de 15 mm (« Cale gauche 1 »… : achetées, au
    devis par paire, fixes quand le tiroir sort) pour passer les platines des charnières, leurs caissons rétrécis
    d'autant ; pas de poignée (une entaille). Le panneau dit si les charnières choisies pour le projet ouvrent assez
    (110° au moins, sinon la porte gêne le tiroir). La porte se pose ensuite par « Porte sur niches » sur la même niche
    (`NicheFeature.inner`, `INNER_SET_BACK` et `INNER_SPACER` dans `features/niche-parts.ts`).
  - Chaque niche équipée est une opération de l'historique (« **Penderie 1** », « **Tiroirs 1** »), dont les pièces
    sont des corps (« Penderie 1 — Tringle », « Tiroirs 1 — Façade tiroir 1 »…). Elle **suit sa niche** : changer la
    répartition, ses étagères ou ses cloisons la refait à la nouvelle taille ; si la niche disparaît, l'opération le
    dit. La modifier depuis l'historique rouvre l'outil, sa niche choisie. Les calculs sont dans
    `features/niche-parts.ts` (pur), la construction dans `features/niche.ts`, l'outil dans `app/dressing/niche-tool.ts`.
  - **Accessoire intérieur** (bouton du ruban, clic droit dans une niche, ou la liste « Équipement » du même
    outil) : un **accessoire acheté** posé dans la niche. Pour la **cuisine** : range-couverts à recouper, poubelle
    coulissante à 2 ou 3 bacs, panier coulissant fil chromé, range-bouteilles coulissant, égouttoir de meuble haut ;
      pour un **meuble d'angle** : plateaux tournants (2 niveaux sur un axe, niche de 70 à 100 cm), demi-lunes
      pivotantes et « magic corner » (paniers d'angle coulissants), derrière une porte de 40 à 60 cm.
    Pour le **dressing** : porte-pantalons coulissant, panier, porte-chaussures, porte-cravates et ceintures, miroir
    pivotant, penderie escamotable, et la **tablette coulissante** (une planche débitée sur une paire de coulisses).
    - Chaque modèle dit la **largeur de niche** qu'il accepte, la **profondeur** qu'il lui faut (20 mm de retrait
      derrière l'avant des panneaux) et la **hauteur** qu'il prend : le panneau l'écrit, et refuse une niche trop
      étroite, trop large, pas assez profonde ou trop basse, en disant la cote qui manque.
    - « **Bas à (du bas de la niche)** » le monte dans la niche ; la penderie escamotable se pend sous le haut. Dans
      une niche à tiroirs, « **Dans le tiroir** » pose le range-couverts sur le fond du tiroir choisi ; il sort
      avec ce tiroir quand on l'ouvre dans la vue (`drawerBodies` de `app/drawer-toggle.ts`).
    - **Sorti d'un clic** dans la vue 3D, comme un tiroir, et refermé d'un second : paniers, porte-pantalons,
      porte-chaussures, tablette, poubelle, range-bouteilles, porte-cravates et miroir glissent vers l'avant (les
      coulisses restent) ; le magic corner sort ses paniers avant et avance ses paniers arrière ; les demi-lunes
      pivotent de 90° autour de leur montant ; la penderie escamotable descend devant la niche ; l'égouttoir sort son
      bac ; les plateaux tournants font un tiers de tour sur leur axe (une poignée chromée au bord de chacun le
      montre) ; un range-couverts posé dans un tiroir ouvre son tiroir. La vue seulement (`features/accessory-open.ts`, `accessoryOpening` de
      `app/drawer-toggle.ts`).
    - Il **suit sa niche**, reste **hors du débit** et va au **devis** à son prix indicatif (en MAD, qu'un tarif
      réglé à la main remplace) ; il est chromé dans la vue, son miroir en miroir, ses bacs en plastique gris, tant
      qu'on ne lui donne pas une apparence. Les cotes sont des repères du commerce : la fiche du fabricant fait foi.
    - Dans un **meuble de cuisine**, clic droit sur le meuble ou sur sa porte, « Accessoire intérieur… » (ou
      « Étagères… », « Tiroirs… ») : le meuble est isolé et aménagé, et l'outil s'ouvre sur la niche cliquée
      (`openInCabinet` de `app/cabinet-furnish.ts`, `nicheAt` de `app/dressing/niche-pick.ts`). Le catalogue et les pièces sont dans `features/accessory-parts.ts` (pur), les
      lignes du panneau dans `app/dressing/accessory-rows.ts`.
- **Panneaux** (groupe « Meuble », comme la conception de squelette de JoinerCAD) : on dessine le squelette
  du meuble dans une esquisse (par exemple sur le plan de face : le contour du caisson et une ligne par
  étagère), puis chaque ligne devient une planche, un corps à part.
  - *Épaisseur* (18 mm par défaut) et *profondeur* (le long de la normale de l'esquisse, signée) ;
  - *Côté* : sur le contour, les planches vont vers l'intérieur (les traits sont les cotes extérieures), sont
    centrées sur les traits, ou vont vers l'extérieur ; une ligne intérieure (étagère) est toujours centrée ;
  - *Aux coins* : les montants passent (dessus, dessous et étagères s'arrêtent entre eux), l'inverse, ou
    *Coupe d'onglet (45°)* : deux traits qui finissent au même point sont coupés tous deux sur la bissectrice du
    coin (45° d'équerre, la moitié de l'angle ailleurs), les étagères s'arrêtant contre le cadre ; les planches ne
    partagent jamais de matière ;
  - les corps s'appellent « Panneaux 1 — panneau n » ; l'opération se modifie depuis l'historique ou le panneau
    Propriétés, et suit l'esquisse quand on la modifie.
  - **Le squelette d'un meuble devient une Répartition** : dessiné debout (de face ou de côté), un contour
    rectangulaire de traits droits est le caisson (l'épaisseur, la profondeur, le côté et « Aux coins » réglés ici),
    un trait du bas au haut du contour un côté entre deux cases (leurs largeurs tenues), et dans chaque case un trait
    d'un bord à l'autre une étagère, ou une cloison s'il est debout, à sa cote, et ainsi de suite dans les niches
    qu'ils font. On l'aménage ensuite comme toute Répartition (niches, tiroirs, penderie, portes, modules) ; le
    squelette est caché, et ni lui ni la Répartition ne sont plus proposés comme squelette. Un trait en biais, une
    courbe, un contour ouvert, un trait qui s'arrête au milieu d'une niche ou un squelette tracé au sol restent en
    planches, la raison dite dans le panneau (`document/skeleton-partition.ts`).
  - **Extruder une esquisse de lignes seules** (deux traits en L au sol…) ouvre Panneaux sur elle : chaque ligne
    devient une planche debout, sa profondeur étant sa hauteur depuis l'esquisse. C'est le moyen de monter des
    parois à partir de leur tracé au sol.
- **Toit à deux pans ou arrondi** (bouton « Toit » du groupe Créer, à côté d'Extrusion ; comme dans SketchUp) : on trace une
  seule ligne sur le dessus d'un bloc, parallèle à un de ses bords, puis **Toit** (ou Extruder sur cette ligne). Sans
  sélection, l'outil prend la dernière ligne tracée sur un dessus.
  - Une flèche plantée sur la ligne se tire vers le haut, ou on tape la hauteur du faîtage.
  - Le dessus se plie en toit à deux pans, soudé au bloc : une niche à chien, une cabane, un abri.
  - **Forme** : deux pans, ou **arrondi** (une voûte : l'arc passe par les deux bords du dessus et par la ligne
    levée ; levée de la moitié de la largeur, c'est un demi-cercle, plus basse une voûte surbaissée).
  - La coupe (triangle ou arc) est une esquisse sur le pignon, extrudée sur toute la longueur du dessus. Une ligne
    hors du milieu donne deux pans inégaux.
  - Une annulation ; la ligne tracée est cachée (`features/gable.ts`, `app/gable-tool.ts`).
- **Magie extrusion** (groupe « Modifier », `data-action="face-strip"`, `app/magic-extrude.ts`) — **une face tirée sur la
  face d'un autre corps** va jusqu'à elle et la suit toujours (« jusqu'à » gardé, `until` de l'extrusion, comme Prolonger
  élément : sa pente, et là où elle ira ; `FaceToReach`) ; une hauteur tapée reste une hauteur. Un seul outil réunit
  les deux manières de tracer sur un corps puis d'extruder, décrites ci-dessous. Le premier choix de son panneau,
  « Tracé », les donne toutes : « Trait depuis une arête (parallèle) », « Trait depuis une face (parallèle) » (une face cliquée — un chant de la même pièce ou une face d'une autre pièce — : le trait se pose sur la face où l'on amène ensuite le pointeur, là où le plan de la face cliquée la coupe, à la distance tapée depuis lui ; `planeReference`, `sketcher/face-strip.ts`), « Trait depuis un coin (en travers) » (le trait
  puis sa bande tirée ou poussée), « Ligne / polyligne », « Rectangle », « Cercle », « Décalage du contour » (une forme
  sur une face). Changer de tracé passe de l'une à l'autre sans fermer l'outil ; il s'ouvre sur le dernier tracé choisi.
  **Tracer sans extruder** : décochée, la case « Puis tirer / pousser » (la même pour les deux manières, gardée pour la
  session) garde le trait ou la forme seul, en esquisse, dès qu'il est posé.
  **Sur toutes les formes** : faces planes de tout contour — triangle, polygone, bout d'un cylindre, face percée (un
  cercle entier se lit en petits segments ; seuls les vrais angles, plus de 15°, sont des coins où accrocher un trait,
  pas les points le long d'un arc) — et **le flanc d'un cylindre** (face courbe d'axe X, Y ou Z, entière ou morceau) :
  *Rectangle* — deux coins cliqués, il suit la face (largeur mesurée sur elle ; hauteur le long de l'axe) — creusé à la
  « Profondeur » (négative : en relief), *Cercle* — son centre puis un point du bord — percé vers l'axe depuis le plan
  tangent (négative : un bossage), *Décalage du contour* qui fait le tour entier d'un cylindre (sans couture), et le
  *Trait depuis une arête* au **bord rond** : la bande entre le bord le plus proche et le trait, creusée tout autour
  (négative : un collet) ; OK les garde (`features/curved-offset.ts`, `app/curved-offset.ts`). La ligne seule reste
  sur une face plane.
- **Magie extrusion — une forme sur une face** (anciennement « Dessiner sur le corps » ; comme les outils Ligne, Rectangle et Cercle de Curic DIO — *Draw In Object*) :
  on trace directement sur une face d'un corps, depuis la vue 3D, sans ouvrir d'esquisse — ou **sur la grille, sans
  corps** : là où le pointeur ne survole aucun corps, la ligne, le rectangle ou le cercle se pose sur le plan choisi
  dans « Sans corps, sur » — *Dessus (XY)*, *Face (XZ)* ou *Côté (YZ)*, par l'origine, comme « Nouvelle esquisse » (ses
  coins s'accrochant aux coins des corps posés dans ce plan) — et devient une esquisse à lui, tirée en un corps nouveau
  (`groundFace` de `app/magic-extrude.ts`) ; le point s'y accroche aux **trois axes** (à portée) et au **pas de la
  grille** (`groundSnap`). **Les formes de l'esquisse** aussi, dans « Tracé » (`app/face-sketch-tool.ts`, les outils
  de `sketcher/tools.ts` posés dans le plan de la face ou de la grille) : rectangle par le centre ou par 3 points,
  cercle par 2 ou 3 points, arc, arc par 3 points, polygone (« Côtés »), oblong, ovale, courbe — leurs **cotes**
  (longueurs, Ø, R) s'affichent dans la vue pendant le tracé, et une **mesure tapée** puis Entrée place le point
  suivant (une distance vers le pointeur, « distance;angle », « largeur;hauteur » d'un rectangle par le centre ou
  d'un ovale, l'angle d'un arc, la largeur d'un oblong ou d'un rectangle de biais : `typedPoint`), et chaque mesure
  tapée devient une **cote fixe** de l'esquisse, comme avec les outils de l'esquisse (largeur et hauteur d'un rectangle
  par le centre, diamètre d'un cercle par 2 points, rayon des bouts d'un oblong, sinon distance entre les deux points ;
  un angle oriente sans cote, l'ovale n'en prend pas ; une cote que l'esquisse ne tient pas est laissée :
  `typedDimensions`) ; **Ligne**, **Rectangle** et **Cercle** aussi : la longueur tapée d'un segment, la largeur et
  la hauteur, le diamètre (le double du rayon tapé) deviennent des cotes fixes (`withFixed` de `app/magic-extrude.ts`) ;
  une forme fermée se
  tire ou se pousse ensuite — dans l'Extrusion qui suit, tirée hors du corps elle **ajoute**, poussée dedans (une
  hauteur négative sur le dessus) elle le **creuse**, tant qu'aucune « Opération » n'est choisie à la main
  (`intoBody` de `app/extrude-touched.ts`). **Afficher les axes** (case du panneau) montre les trois axes de la vue
  comme dans SketchUp — des droites par l'origine, rouge X, verte Y, bleue Z, pleines côté positif, en tirets côté
  négatif (`viewport/world-axes.ts`) — ou les cache ; le choix est gardé dans ce navigateur (cachés au départ). Choisissez *Ligne / polyligne*,
  *Rectangle* ou *Cercle*, survolez une face : les **distances aux bords les plus proches** (les « SnapDims » de DIO, ↔ et
  ↕, ici en pointillés rouge et bleu avec leur valeur) s'affichent et peuvent être **saisies** (« Bord ↔ », « Bord ↕ »)
  pour placer le premier point exactement. Le **centre de la face** et le **milieu de chaque trait** (arête) sont marqués d'une
  **croix** bleue : le pointeur s'y accroche (de loin : une dizaine de pixels pour un coin, dix-huit pour une croix),
  la croix visée devient orange et la boîte du bas dit « Centre de la face » ou « Milieu du trait » ; les croix restent
  pendant le tracé. Sinon les distances aux bords sont arrondies. Ensuite : *longueur* et *angle* d'une ligne, *largeur* et *hauteur* d'un rectangle,
  *rayon* d'un cercle, à saisir ou à cliquer ; une ligne se poursuit jusqu'à Entrée (ou un clic sur son dernier point),
  Échap reprend le tracé. Le résultat est une esquisse sur la face (le contour de la face en référence), et, comme le
  mode 3D de DIO, un tracé **fermé** (rectangle, cercle) enchaîne avec **tirer / pousser** (case « Puis tirer / pousser »).
  Survoler une autre face avant le premier point change d'objet (le « Get Object » de DIO). Les maths sont dans
  `sketcher/face-draw.ts`.
  Les mesures ne s'écrivent plus dans la vue : elles s'affichent dans une **boîte de valeur en bas** de la vue (comme la
  boîte « Mesures » de SketchUp), en direct quand le pointeur bouge, et les chiffres tapés au clavier y vont
  **directement**, sans cliquer de champ — Entrée les applique : deux distances aux bords pour le premier point
  (`120;45`), puis longueur et angle (`500;90`), largeur et hauteur (`300;150`), rayon, ou décalage ; « ; » sépare deux
  valeurs, une valeur vide est laissée au pointeur, Retour arrière efface, Échap vide la saisie. Seuls restent dans la vue
  les pointillés rouge et bleu qui montrent d'où les distances aux bords sont mesurées.
  **Décalage du contour** (même outil) : le contour de la face survolée, décalé vers l'intérieur de la distance qui sépare
  le pointeur du bord le plus proche (ou de la distance tapée ; négative : vers l'extérieur), angles vifs conservés, même
  pour une face en L. Un clic le pose en esquisse sur la face et enchaîne avec tirer / pousser (cadre, feuillure,
  panneau en creux) ; un décalage trop grand pour la face est refusé.
  - Une face plane bordée d'un arc (le pignon d'un toit arrondi) : son décalage longe l'arc, et l'esquisse reprend
    un vrai arc (concentrique), pour une paroi creusée lisse, sans facettes.
  - Une **face plane inclinée** (le pan d'un toit à deux pans) : le tracé se pose dans le plan de la face, son axe x
    le long de son plus grand bord (l'égout). Ligne, rectangle, cercle et décalage y marchent comme sur les autres
    faces, et tirer / pousser suit la pente.
  - **Sur une face courbe** (le dessus d'une voûte, un morceau de cylindre d'axe X, Y ou Z) : le Décalage suit la
    face.
    - Le contour reste sur elle, à la distance du bord mesurée sur la face, le long de l'axe comme de l'arc.
    - Un clic le fixe ; le panneau règle le décalage et la **profondeur** : un panneau courbe creusé (un trou s'il
      traverse la paroi), ou en relief si elle est négative.
    - C'est une couronne dessinée sur le pignon et extrudée le long de la face, en une annulation
      (`features/curved-offset.ts`, `app/curved-offset.ts`).
    - Les autres tracés (ligne, rectangle, cercle) restent sur les faces planes ; pour évider tout le volume,
      **Vider un corps** (groupe Modifier).
  - **Décalage sur tout le toit** (choix « Décalage sur : Tout le toit (les deux pans) ») : en survolant un pan d'un
    toit à deux pans, le contour passe par-dessus le faîtage, à la même distance des deux égouts (le long des pans)
    et des deux pignons.
    - Un clic le fixe ; la profondeur creuse un panneau en V d'épaisseur constante sous les deux pans, ou le met en
      relief.
    - C'est une coupe dessinée sur le pignon et extrudée le long du faîtage (`features/roof-offset.ts`). L'autre
      égout est pris au bord du corps, à la hauteur du premier, comme les toits de l'outil Toit.
- **Magie extrusion — un trait depuis une arête ou un coin** (comme Curic DIO 2) : on trace sur une face et on tire ou pousse
  aussitôt, en trois gestes :
  1. **Survoler** : un coin de la face sous le pointeur (point orange), une arête (en vert #63df0f, épaissie) ou l'intérieur de la face
     (teintée). **Ctrl** passe d'une ligne au double trait.
  2. **Après un clic sur une arête**, sa copie parallèle suit le pointeur — sur sa face, ou **sur une autre face**
     où on l'amène (arête du haut d'une cloison copiée sur le sol…). **Après un clic sur un coin**, le trait traverse la
     face, à la distance du coin comptée le long du côté suivi. Les **cotes vers les deux bords** s'affichent dans la vue
     et dans le panneau ; la distance se tape aussi (elle fige le trait). En **double trait**, la largeur proposée est
     l'**épaisseur du panneau** ; **Tab** place le pointeur sur le 1er trait, le 2e ou au centre ; le retrait peut
     valoir 0 (le premier trait est l'arête) ; la largeur proposée est l'épaisseur réelle sous le pointeur. Un clic pose le trait ; OK à cette étape crée le tracé seul.
  3. **Tirer ou pousser** la bande (ou la face cliquée à l'étape 1) : **tirer ajoute** de la matière (union : une
     cloison qui sort d'un mur), **pousser creuse** (soustraction : une rainure, une feuillure) ; **Tab** inverse. La
     hauteur suit le pointeur ou se tape. **Viser un coin ou un trait** d'un corps — un autre, ou le même — arrête la
     hauteur à son niveau (point vert), comme la cible de « Déplacer » dans Fusion : une cloison s'arrête pile à la
     hauteur de la paroi d'en face. Clic, OK ou Entrée termine ; Échap revient d'une étape.
  - **Zone d'esquisse** : à l'étape 1, l'intérieur d'une zone fermée d'une esquisse (devant les corps) se tire comme
    une face : un nouveau corps, ou, pour une esquisse dessinée sur un corps, un ajout (tirer) ou un creusement (pousser).
  - Le résultat : une esquisse « Tracé n » sur la face et une « Extrusion n » de sa bande sur le corps, en une seule
    annulation ; la bande suit la forme de la face (face en L, face trouée).
- **Double-clic : le meuble entier** (`app/select-whole.ts`) : un double-clic sur une pièce, dans la vue ou dans le
  navigateur, sélectionne tout le meuble dont elle est une pièce — un caisson avec ses côtés, dessus, dessous, fond,
  étagères, portes et tiroirs, une Répartition avec ses panneaux, portes et niches. Déplacer, Supprimer, Copier, les
  cotes prennent alors le meuble entier. Hors d'un outil et d'une esquisse ; une pièce seule reste seule.
  Le filtre de sélection **« Meuble entier »** (à côté de « Corps », `app/selection-filter.ts`) fait de même d'un
  simple clic.
- **Sélection++** (comme Curic Select++ ; bouton en bas de la colonne Vue, sous « Affichage », pour l'allumer ou l'éteindre, retenu par le navigateur) : en survolant un corps à la souris, ses niveaux
  s'affichent près du pointeur — l'ensemble (toutes les pièces d'un caisson, de panneaux, d'une symétrie…), le **tiroir
  entier** sur une pièce de tiroir (façade et son cadre séparé, côtés, arrière, fond, vitre, poignée :
  `document/drawer-pick.ts`), la pièce, la face — et le niveau courant est en vert dans la vue. Dans le Navigateur, les
  pièces de chaque tiroir sont rangées dans un dossier « Tiroir N » (`ui/body-kinds.ts` `groupByDrawer`), qu'un clic
  sur son titre sélectionne en entier. **Ctrl** descend d'un niveau (puis revient en haut) ; le
  niveau choisi est gardé en passant d'une pièce à l'autre. Un clic sélectionne le niveau courant, Maj + clic l'ajoute.
  Actif avec les filtres « Auto » et « Corps » (en « Auto », une arête sous le pointeur garde son clic habituel) ;
  rien au doigt. Sur une esquisse, les niveaux sont
  l'esquisse puis le trait ou la zone sous le pointeur (avec sa longueur ou son aire).
- **Les outils Curic marchent aussi sur les esquisses** (sélection multiple, esquisse choisie dans l'arbre, ou clic
  sur une esquisse dans la vue pendant l'outil) :
- **Symétrie** (groupe « Modifier », comme Curic Mirror) : copie miroir des corps et des esquisses choisis par rapport à
  un plan perpendiculaire à X, Y ou Z, dessiné en orange. Le plan se place contre le côté + de la sélection (les copies
  viennent juste à côté), au centre, contre le côté −, ou à une position saisie. Les originaux restent ; les copies de
  corps s'appellent « … — symétrie », celles d'esquisses « … (symétrie) » (nouvelles esquisses, retournées dans leur
  plan ou posées sur un plan parallèle).
- **Aligner** (groupe « Modifier », comme Curic Align) : les corps et les esquisses choisis s'alignent sur une référence —
  un corps ou une esquisse — axe par axe : côté − aligné, centré, côté + aligné, accolé après (+) ou avant (−), ou sans
  bouger. Par défaut : accolé après en X, même face avant (Y), même sol (Z) — des caissons côte à côte. Avec plusieurs
  éléments sélectionnés, le dernier est la référence. Un corps aligné sur un corps suit sa référence si l'historique
  change ; sur une esquisse, il est déplacé ; une esquisse est déplacée (son plan et son origine). Une seule annulation.
  Chaque axe aligné a un **écart** : le jeu entre deux faces accolées, le retrait d'une face alignée à l'intérieur de
  celle de la référence, ou le décalage du centre vers +.
  - **Face sur face** (méthode d'Aligner, gardée pour la session ; une face sélectionnée avant d'ouvrir l'outil la
    choisit) : on clique une face plane du corps à déplacer, puis la face où la coller, sur un autre corps — **droite
    ou inclinée**, comme le pan d'un toit. Le corps tourne du plus petit angle pour que sa face se plaque contre
    l'autre, puis **ses bords affleurent ceux de l'autre au coin le plus proche du clic** (« Où » : « Bords affleurés
    au coin cliqué », par défaut) — deux faces de même taille se posent exactement l'une sur l'autre, une plus petite
    se cale dans ce coin ; ou bien le centre de sa face va au point cliqué, ou au centre de l'autre face. Les bords
    sont pris d'équerre au plus long côté de l'autre face (`flushSlide`). **Le meuble entier** : la face d'une pièce
    d'un caisson (un côté, une façade) ou d'une Répartition cliquée, c'est par défaut tout le meuble qui se pose
    (« Ce qui bouge » : le meuble entier ou la pièce seule) — le caisson par son origine, avec ses façades et
    l'électroménager posé dedans, tourné s'il le faut par quarts de tour autour de la verticale ; la Répartition par
    son esquisse, sans tourner — comme Pousser, sans opération par pièce (`app/align-whole.ts`). Le meuble entier se
    plaque par ses **faces extérieures** : la face cliquée ne dit que le côté (l'intérieur du côté gauche d'un caisson
    donne le dehors de ce côté), et c'est la face de la boîte du meuble de ce côté qui vient exactement sur celle de
    l'autre meuble — jamais dedans (`envelopeFace`). On règle un **jeu** et un
    quart de tour sur la face (0°, 90°, 180°, 270°) ; « Recommencer » reprend les deux clics. Le résultat est une
    rotation autour d'un axe quelconque, puis un déplacement, en une annulation (`features/face-mate.ts`,
    `app/align-faces.ts`).
  - **Point sur point** (méthode d'Aligner) : on clique un point du corps à déplacer — un **coin s'accroche** à
    quelques pixels (croix orange), sinon le point de la face —, puis le point où l'amener sur un autre corps : l'élément
    entier glisse pour que les deux points se touchent (un caisson avec ses façades, par sa position ; deux points d'un
    même caisson ne bougent que la pièce). « Bouger » garde certains sens : les trois, à plat (X et Y, même hauteur),
    ou un seul axe. Point rose : il part ; point vert : il arrive (`app/align-points.ts`).
- **Assemblage** (groupe « Modifier », masqué par défaut) : relier deux pièces face contre face, pour que l'une suive
  l'autre. On clique une face de la pièce qui bouge, puis une face de la pièce fixe :
  - des faces opposées se mettent **en contact**, avec un jeu (0 par défaut) ;
  - des faces de même sens **affleurent**, avec un retrait ;
  - deux faces non parallèles sont refusées ; le type se change ensuite dans la liste (contact, affleurant, centré).
  Une liaison par axe, X, Y et Z, jusqu'à trois. Les faces sont celles qui bordent la pièce (la face d'une planche),
  et seuls les corps prennent le clic (pas l'esquisse sous une planche). Le résultat est un alignement calculé sur
  les pièces elles-mêmes : quand la pièce fixe change (un caisson élargi, une cote d'esquisse), l'autre suit. Il se
  rouvre dans Aligner (`app/mate-tool.ts`, test `tests/frontend/mate.test.ts`).
- **Étirer** (groupe « Modifier », comme Curic Stretch) : un plan à travers le meuble (orange), perpendiculaire à X, Y ou Z,
  et une distance. Les corps traversés par le plan s'allongent (la section au plan est prolongée, le résultat reste une
  seule planche), ceux au-delà se déplacent, ceux avant restent : un caisson de 600 passe à 800 en une fois. Les
  esquisses aussi : leurs points au-delà du plan bougent, les traits qui le traversent s'allongent, les cotes suivent.
  Distance négative : raccourcir. Ce qui est concerné : la sélection, sinon tous les corps visibles et les esquisses
  libres (une esquisse déjà extrudée n'est pas étirée deux fois). Un clic sur un corps place le plan à cet endroit.
- **Réseau** (groupe « Modifier », comme les « *n » et « /n » de Curic DIO) : copies répétées des corps et esquisses choisis
  le long de X, Y ou Z — avec un **pas** entre copies (une étagère tous les 32 cm), ou **réparties sur une distance**
  (3 copies sur 60 cm : une tous les 20 cm). 1 à 30 copies ; le pas proposé est la taille de ce qui est copié (copies
  accolées). **« Jusqu'à… (point, arête ou face) »** sous le pas ou la distance, puis un clic dans la vue : la dernière
  copie arrive au coin, à l'arête ou à la face cliqués — plus loin que ce qui est copié, son côté loin y arrive ; en deçà,
  son côté près, de l'autre côté (pas négatif) ; une face ou une arête de biais, là où elle est cliquée (`arrivalOffset`).
  Les originaux restent ; les copies de corps s'appellent « … — Réseau 1 (2) », celles d'esquisses
  « … (copie 2) ». Une seule annulation ; le réseau se modifie depuis l'historique.
  **Réseau rectangulaire** (bouton dans le groupe « Créer », comme le réseau rectangulaire de Fusion) : une grille sur
  **deux directions**, chacune avec son axe, sa quantité (l'original compris : 3 = 2 copies) et son pas ou sa distance
  répartie ; le panneau donne le nombre total de copies. Pour les corps comme pour les esquisses (les copies
  d'esquisses sont de nouvelles esquisses). Une quantité de 1 dans une direction la désactive ; au plus 400 copies.
  **Dans l'esquisse** : le même *Réseau rectangulaire* est dans le groupe « Modifier » de l'éditeur d'esquisse. Cliquez
  points, lignes, cercles ou arcs (ou « Ajouter les contours entiers »), réglez l'**angle** de la direction 1 (0° = le long
  de X ; la direction 2 lui est perpendiculaire), la quantité et le pas ou la distance de chaque direction : les
  copies s'affichent en pointillés, OK les crée en une seule annulation. Les copies gardent les contraintes qui lient
  leurs éléments entre eux (un rectangle reste un rectangle, une cote garde sa valeur) mais ne sont liées ni à
  l'original ni à l'origine.
  **Linéaire dans un rectangle** (même outil, menu « Type ») : choisissez une ligne (un côté du rectangle convient) et un
  nombre de lignes n : elles sont réparties à **égale distance à l'intérieur d'un rectangle** de l'esquisse (n lignes
  font n + 1 espaces égaux) — cloisons, étagères, façades de tiroirs. Le rectangle est celui qui entoure la sélection,
  ou celui dont vous touchez un côté (« Choisir le rectangle ») ; le sens est automatique (une ligne verticale se répartit
  en X, une horizontale en Y) ou imposé. Par défaut chaque copie va **d'un côté à l'autre** et ses extrémités sont
  **liées aux côtés** (point sur courbe) : elle suit le rectangle quand on le redimensionne ; sans cette case, ce sont
  de simples copies de la sélection centrées sur chaque coupe.
  « **Égaliser** » choisit ce qui est égal : par défaut **les ouvertures entre les panneaux** — pour des planches de
  l'épaisseur indiquée (celle de l'outil *Panneaux*, réglage partagé) dont celles du contour sont dans, sur ou hors du
  contour — les lignes sont posées pour que les n + 1 ouvertures libres aient exactement la même largeur (des lignes à
  égale distance donneraient une ouverture du milieu plus large d'une demi-épaisseur) ; ou **les lignes** (axes à égale
  distance). L'aperçu affiche la **mesure de chaque ouverture** (n lignes = n + 1 cotes) sur le bord bas ou gauche du
  rectangle, pour la lire avant de valider.
  **Réseau circulaire** : choisissez « Autour d'un axe » — les copies tournent de k × l'angle autour d'un axe parallèle
  à X, Y ou Z passant par le centre de ce qui est copié (cercle complet à égale distance, ou angle saisi) : pieds de
  table, tiroirs en étoile. Les copies de corps seulement (pas d'esquisses).
  **Composants liés** : une copie est une fonction du corps d'origine ; modifier l'original (cotes de son esquisse, du
  caisson…) met à jour toutes ses copies (test `composants liés` dans `tests/frontend/curic.test.ts`).
- **Tourner** (groupe « Modifier », comme Curic Rotate) : corps et esquisses choisis tournent autour d'un axe parallèle à
  X, Y ou Z, par quarts de tour (−90°, +90°, 180°) ou d'un angle saisi, autour du centre de la sélection ou d'un **coin
  de corps cliqué** (point vert). Une esquisse ne tourne que dans son plan (autour de sa normale) ; ses contraintes
  horizontale/verticale s'échangent au quart de tour. Un **meuble entier** (caisson et ses façades, appareil) tourné
  autour de Z ne se pose jamais dans un voisin ni dans un mur : le pivot est décalé pour qu'il arrive au ras, du côté le
  plus proche — une seule rotation, une annulation (`features/turn-clear.ts`, l'aimant intelligent allumé).
- **Coupe** (groupe « Modifier », comme Curic Section) : un plan perpendiculaire à X, Y ou Z cache ce qui est au-delà, pour
  voir l'intérieur d'un meuble ; un curseur le déplace, « Garder l'autre côté » inverse. C'est la vue seulement : rien
  n'est coupé ni enregistré ; le bouton (ou « Fermer la coupe ») l'enlève.
- **Arêtes cachées** (menu du groupe « Modifier », comme Curic Hidden) : un interrupteur qui efface les lignes de joint
  entre les pièces qui se rejoignent **à fleur** — deux planches côte à côte, une planche posée sur une autre de même
  largeur, un côté sous le dessus qui le recouvre — pour voir le meuble comme une seule surface lisse ; les pièces
  restent séparées (débit, devis, mise en plan inchangés). Un vrai angle reste dessiné : une marche plus basse, une
  planche plus étroite posée sur une autre, deux corps qui ne se touchent que par une arête. Une arête plus longue que
  le joint n'est effacée que le long du voisin. Seuls les corps en boîte (planches, blocs) comptent comme voisins. La
  vue seulement ; l'état est gardé dans ce navigateur (`viewport/joint-edges.ts`, `app/hidden-joints.ts`).
- **Lignes tout autour** (menu du groupe « Modifier », comme l'outil Intersect de Curic OI) : on clique une face plane
  d'un corps, puis on tire la flèche plantée dedans ou on tape la distance : une ligne fait le tour du corps,
  parallèle à la face, à cette distance. C'est la coupe du corps par ce plan, posée en esquisse (« Intersection 1 »,
  un profil fermé qui se tire ensuite avec Extruder ou Magie extrude) ; le corps reste entier. « Nombre de lignes » les
  répète au même pas (le « *n » de Curic), « Répartir dans l'épaisseur » partage l'épaisseur du corps en parts égales
  (son « /n »), « Tous les corps traversés » trace aussi la ligne sur les autres corps que le plan coupe (son « Ctrl :
  prendre un objet »). Les deux autres outils de Curic OI sont déjà là : le *ChalkLine* est **Magie extrude** (trait
  simple ou double depuis une arête), son *Offset* le décalage de **Dessiner sur le corps** (`app/intersect-tool.ts`).
- **Barre d'outils** (comme Fusion) : les outils sont rangés en groupes ; chaque groupe montre ceux dont on se sert le
  plus et son nom (« CRÉER ▾ », « ATELIER ▾ »…) ouvre la liste de **tous** ses outils. Un clic lance l'outil ;
  l'**épingle** 📌 l'affiche dans la barre ou le range dans le menu. Au départ, les outils moins courants sont rangés
  (révolution, coque, lissage, étirer, mise en plan, G-code, lien client, Pièce, Finitions, Ma bibliothèque,
  Quincaillerie, Contrôle, Notice de montage, Fiches, Suivi d'atelier, Standard de construction, Remplacer partout,
  Recouvrement, Copier l'aménagement, Stock de chutes, Fabrication groupée…, et en esquisse polygone, ovale, texte,
  projeter…). Le choix est mémorisé par barre (modèle, esquisse) dans le navigateur ; « Par défaut » dans un menu remet
  son groupe comme à l'origine. Les **icônes sont au trait seul**, vides dedans (aucun aplat ni dégradé : seulement les traits, les
  points et les lettres) ; les outils 3D (Extruder, Panneau, Perçage, Congé, Chanfrein, Combiner, Scinder,
  Réseau, Miroir, Coupe, Usinage…) sont de petits cubes en perspective comme dans Fusion, les autres une vue à plat **en trois couleurs** : le trait en couleur du texte (blanc en thème sombre), la géométrie
  en bleu (points, traits dessinés, contours des faces), et ce qui agit en orange (flèches, crayons, outils, plans de coupe) ; le
  bleu et l'orange ne changent pas avec la palette (`templates/editor/_icons.html`, `--ic-accent` et `--ic-action`). Les **groupes changent de place** en faisant glisser leur nom (« CRÉER ▾ »…) ;
  l'ordre est retenu. Les **icônes se rangent** en glissant l'une sur l'autre, même d'un groupe à l'autre (dans la
  colonne de sélection et de vue, dans leur case) ; l'ordre est retenu, « Par défaut » remet celles d'un groupe. Un groupe dont tous les outils sont rangés garde son menu. La barre reste **sur une
  seule ligne** : quand la fenêtre est trop étroite, les icônes se replient une à une dans le menu de leur groupe —
  celles de **Client d'abord**, puis Fabrication, Atelier, Créer, Modifier, Pièce, Meuble et Dressing (en esquisse : Affichage, Contraintes, Cotes,
  Modifier, Créer), chaque groupe en commençant par sa dernière icône — et reviennent quand la fenêtre s'élargit.
- **Coins carrés partout** : cartes, boutons, champs de saisie, menus, panneaux d'outils, étiquettes et pages n'ont
  plus de coins arrondis (les rayons du thème sont à zéro et les classes d'arrondi retirées) ; seules les pastilles
  rondes (flèche de défilement, points de couleur) restent rondes.
- **Thèmes de « gestion menuiserie »** : l'interface reprend les thèmes de l'application de gestion (Atelier des
  Nobles). En sombre, la palette **Atelier** par défaut (fond bleu nuit #0B1428, accent cyan #08B8FF) ou l'une des
  **douze palettes** : Navy Mirage, Ocean Sunset, Crimson Velvet, Amber Blaze, Crimson Braise, Royal
  Charcoal, Crimson Terre, Mocha Mist (claire), **Forêt Profonde** (vert sapin, accent menthe), **Graphite Laiton**
  (graphite, accent laiton), **Indigo Nuit** (indigo, accent pervenche) et **Chêne Sable** (claire : sable et chêne,
  encre brun foncé, accent noyer) — chacune au moins 4,5:1 pour le texte et l'accent sur ses fonds, et pour le blanc
  sur ses boutons. On la choisit dans le menu **« ⋯ » → Palette**, sur des
  vignettes qui montrent son dégradé et son accent ; le choix est gardé dans le navigateur (`localStorage`
  « palette ») et posé avant le premier affichage, sur toutes les pages. Les cartes (barre d'outils, cartes du
  navigateur et des propriétés) prennent le **dégradé de la palette**, un cadre et un halo de son accent ; les
  boutons principaux (Enregistrer, Créer, les OK) son dégradé de boutons, en blanc, qui se lève au survol. Le thème
  **clair** l'emporte sur les palettes (fonds blancs, accent bleu), les boutons gardant le dégradé de la palette,
  comme dans la gestion. Techniquement, les gris et les bleus de Tailwind (`gray`, `sky`) sont tirés des variables
  de la palette (`styles/palettes.css`) : tout le reste suit sans toucher aux gabarits.
- **Style de l'interface** (menu **« ⋯ » → Style**, gardé dans le navigateur, `localStorage` « style », posé avant le
  premier affichage sur toutes les pages) : **Classique** (angles droits, cartes en dégradé, halo de l'accent),
  **Verre** — comme les apps récentes de macOS : le fond lavé des couleurs de la palette, la barre du haut, les onglets,
  le ruban et les panneaux en **verre givré** (translucides et flous, un liseré clair, coins de 16 px, ombres longues),
  les menus et les fenêtres en verre plus épais, les onglets en contrôle segmenté — ou **Minimal clair**, comme Figma ou
  Onshape : choisi, il passe en thème clair ; les panneaux blancs sont **collés bord à bord** par un filet fin, sans
  carte ni ombre, rayons de 6 px, boutons principaux d'un seul ton, titres et onglets en minuscules. Un style change les
  formes et les matières, pas les couleurs : il va avec chaque palette (`styles/style-verre.css`,
  `styles/style-minimal.css`). Le verre est dessiné derrière chaque panneau (`::before`), pour que ses menus déroulants
  (« ⋯ », « Affichage ») passent toujours par-dessus.
- **Modèle des icônes** (menu **« ⋯ » → Icônes (le dessin)**, gardé dans le navigateur, `localStorage` « icon-model ») :
  le dessin même des icônes. **Volumes** (par défaut : les dessins de la page, de petits volumes en relief) ou un
  jeu **redessiné** sur 24 × 24 : **Glyphe** (formes plates grises, un accent de couleur) ou **Duo** (de petits
  solides en axonométrie peints à plat en deux tons — gris ardoise, bleu pour ce qui compte, orange pour ce qui agit
  —, sans trait de contour ; ses couleurs sont fixes, les mêmes en thème clair et sombre). Deux dessins différents de
  chaque outil, pas deux rendus du même (`tests/frontend/icon-models.test.ts`), et **tous les outils** redessinés :
  ruban, colonne de sélection, esquisse (tracés, contraintes, cotes), modélisation (extrusion, révolution, congés,
  coque, réseaux, coupe…), menuiserie (caissons, niches, dressing, cuisine, quincaillerie, usinage…), vues et
  navigation, fabrication et documents. Les dessins sont décrits dans `scripts/icon_models_set.py` à `_set4.py`
  (Glyphe : une suite de tracés par outil), `scripts/icon_models_studio.py` à `_studio4.py` (Duo : des volumes placés
  dans l'espace, projetés en axonométrie, mis à l'échelle de l'icône, chaque face peinte selon son côté ; les solides
  de forme libre — tronc, toit, cylindre, planche cintrée — dans `icon_models_solid.py`) et
  `scripts/icon_models_flat.py` et `_flat2.py` (les outils plats par nature — tracés, documents, historique —
  dessinés une fois : à plat dans Glyphe, posés sur une petite planche vue en 3D dans Duo,
  `scripts/icon_models_plane.py`) ; `python3 scripts/icon_models.py` écrit `static/icons/glyphe.svg` et `duo.svg`.
  Le modèle choisi, l'éditeur charge son fichier et remplace
  le contenu de chaque symbole du même nom dans la page (`app/icon-models.ts`) : toutes les icônes qui en sont tirées
  changent d'un coup, et « Volumes » rend les dessins de la page. Les rendus ci-dessous ne peignent que les volumes :
  ils sont grisés avec un autre modèle.
- **Style des icônes** (menu **« ⋯ » → Icônes**, gardé dans le navigateur, `localStorage` « icons », posé avant le
  premier affichage) : quatre rendus des volumes, des mêmes dessins. **Relief** (par défaut : de petits volumes blancs en
  dégradés doux), **Contour** (au trait : chaque volume par ses arêtes seules, dans l'encre, ce qui compte en accent, ce qui
  agit en orange), **Plein** (des silhouettes pleines d'une seule couleur, les faces séparées d'un filet) ou **Deux
  tons** (l'accent seul : une teinte claire pour les faces, le plein pour ce qui compte). Dans ces trois styles les
  icônes à plat (esquisse, contraintes) perdent leur touche blanche et sont dessinées en grand, dans l'encre du style.
  Seules des variables atteignent une icône tirée du sprite (`<use>` : un sélecteur n'y voit pas `<html>`) ; un style
  est donc un jeu de variables (`styles/icon-styles.css`) : `--ic-w1…6` le blanc, `--ic-b`, `-o`, `-g`, `-y`, `-d` le
  bleu, l'orange, le vert, le jaune, le foncé (1–2 la face du dessus, 3–4 la gauche, 5–6 la droite), `--ic-edge`,
  `--ic-edge-w`, `--ic-edge-b`, `--ic-edge-o` les arêtes, `--ic-cap-*` la touche des icônes à plat. Les faces prennent
  la couleur du panneau (`--surface-panel`) plutôt que d'être transparentes : un volume cache toujours ce qui est
  derrière lui. Il va avec chaque palette, chaque style et les deux thèmes.
- **Système de design** (`design-system/cao-studio/MASTER.md`) : la référence de l'apparence — couleurs par jeton
  (gris et accent de la palette, l'orange des cotes `text-dimension`), tailles de texte nommées (`text-3xs` 10 px,
  `text-2xs` 11 px, rien en pixels écrits à la main), rayons nommés des pages d'accueil (`rounded-tag`, `chip`,
  `control`, `card`, `pill` ; l'éditeur reste carré), couches (z-index), espacements, cibles de 44 px, mise en page
  par largeur. Sur toutes les pages : un **anneau de focus** dans l'accent au clavier, la main sur ce qui se clique,
  des chiffres de même largeur pour les mesures et les prix, et « Réduire les animations » du système respecté. Sur
  téléphone, les liens de l'en-tête (Guide, Accueil, Paramètres, Mon compte) passent dans un **menu ☰** qui se ferme
  avec Échap ; les dossiers et la Mise en plan ont des icônes dessinées au lieu d'emojis.
- **Écriture des tableaux de « gestion menuiserie »** : la police **Inter** (chargée depuis Google Fonts ; sans
  réseau, la police du système), et le navigateur écrit comme les lignes de ses tableaux : noms des corps,
  esquisses et dossiers **en gras gris argent** (#c0c0c0), **vert vif** (#00ff00) sous le pointeur, la ligne
  sélectionnée gardant ses couleurs ; les en-têtes (« CORPS (n) », « ESQUISSES », titres des panneaux) en petites
  majuscules espacées, de la couleur d'accent. En thème clair et en Mocha Mist : l'encre de la page, un vert foncé.
- **Chiffres sans Maj** (clavier français AZERTY) : dans tous les champs de nombres (cotes, épaisseurs, distances,
  calculatrice…), les touches de la rangée des chiffres tapent leur chiffre même sans Maj ni Verr. Maj (& é " ' ( § è
  ! ç à → 1 2 3 4 5 6 7 8 9 0). Le « - » reste un signe moins ; dans les champs qui calculent (calculatrice,
  distance de « Décaler l'arête »), la « ( » reste une parenthèse (`ui/digit-keys.ts`). **Sur toutes les pages** :
  la règle vit dans `templates/base.html` (la même, en script de la page), et l'éditeur ne la double pas
  (`data-digit-keys`). **Hors des champs aussi** : les mesures tapées sans champ — la case des mesures de « Magie
  extrude » et de « Dessiner sur le corps », Pousser, Déplacer, les cotes d'une forme tracée dans l'esquisse, la
  mise en plan, le nombre de côtés du polygone — lisent la touche par `keyChar`, qui donne le chiffre de la rangée.
- **Les esquisses dans l'Historique** : la bande du bas montre chaque esquisse à sa place dans l'histoire, avant ce
  qui en est fait (son icône d'esquisse), suivie de ses propres étapes (décalages, Répartition, étagères) ; un clic
  l'ouvre, « Modifier » l'édite (`app/navigator.ts` `items`).
- **Fond de la vue 3D** : un dégradé bleu nuit, de #1f2f40 en haut à #101d26 en bas (barre d'historique comprise),
  dans les deux thèmes ; la grille et les couleurs d'esquisse sont choisies pour ce fond sombre (variables
  `--viewport-gradient`, `--viewport-grid`, `--sketch-*` de `app.css`).
- **Couleur des corps par défaut** : #F8F8F8 pour tous, dans la vue, le rendu réaliste et le lien client, tant
  qu'ils n'ont ni apparence ni matière affichée. Leurs arêtes sombres distinguent les pièces
  (`BODY_COLOR` de `viewport/body-layer.ts`).
- **Qualité du rendu des corps** : éclairage de studio (lumière d'ambiance et reflets doux), lumière principale et
  lumière d'appoint qui suivent la caméra, et **ombres douces** portées par une lumière fixe : les étagères ombrent
  leur niche, les faces se distinguent nettement. Les matières unies sont mates (non métalliques). Les **arêtes et
  traits choisis** (vue 3D) sont dessinés en lignes de 2,5 px en vert #63DF0F, lisibles sur tous les corps ; une arête
  droite choisie porte une **flèche à chaque bout** (comme une cote) qui montre où elle commence et s'arrête, de taille
  constante à l'écran (`viewport/edge-arrows.ts`).
  **Pré-sélection et curseur** : comme dans Fusion, ce qu'un clic choisirait s'éclaire en **bleu clair** sous la
  souris, avant le clic : la **face** teintée, l'**arête** (ou le trait d'une esquisse) en trait large, le **point**
  marqué (les coins ne sont plus tous pointés avec le filtre « Points » : seul celui sous la souris s'affiche), ou tout
  le **corps** avec le filtre « Corps » — selon le filtre de la sélection (Auto, Faces, Arêtes,
  Points, Corps), le même choix que le clic (`viewport/preselection.ts`). Rien ne s'éclaire pendant un outil, un
  glissé, une fenêtre de sélection ou Sélection++ (qui montre ses propres niveaux). Le curseur de la vue 3D est une
  **petite croix aux traits très fins** (un pixel blanc bordé d'ombre, lisible sur tous les corps, `ui/cursor.ts`), aussi
  pour les outils qui visent un point.
  **Écart entre deux arêtes parallèles** : quand on choisit exactement deux arêtes droites et parallèles (les deux
  faces d'un panneau, les bords d'une niche), la vue trace en ambre la distance perpendiculaire entre elles, avec sa
  cote, et le panneau Sélection l'affiche (« Écart entre les arêtes ») ; les longueurs des deux arêtes restent dans le
  panneau (`viewport/parallel-gap.ts`).
  La **profondeur de la caméra suit sa distance** (plan proche à 1/200 de la distance) : la précision reste sous le
  centième de millimètre, si bien que deux panneaux qui se touchent et leurs arêtes ne se chevauchent plus en
  pointillés. Les ombres sont calculées en 4096 × 4096.
  Les **coutures** ne sont pas dessinées : une planche extrudée d'un contour dont un bord est en plusieurs morceaux
  (le dessus d'une Répartition, coupé là où les côtés le rejoignent) a une face faite de plusieurs morceaux plats ;
  les arêtes entre deux faces d'un même plan (`geometry/seams.ts`) restent sélectionnables mais ne sont pas tracées,
  et la planche apparaît d'un seul tenant. La numérotation des faces et des arêtes ne change pas : les lignes dessinées
  gardent la table de l'arête que chacune est (`drawnEdges`), si bien qu'un clic sur une arête d'un côté, d'un dessus,
  d'un dessous ou d'une étagère choisit bien cette arête, et non sa voisine.
  Parmi les traits à portée du pointeur, c'est le **plus proche du pointeur à l'écran** qui est pris (à égalité,
  celui de devant), et pas le plus proche de l'œil ; un trait caché derrière une face est ignoré. Les traits serrés
  d'un côté double (trois traits en 3,6 cm) se choisissent donc chacun là où on clique.
  Une esquisse sur le plan **XY** est « à plat » : le meuble dessiné dedans est couché (les étagères font face à la
  vue de face et ferment les niches) ; pour un meuble debout, on dessine dans une esquisse du plan **XZ**, ce que la
  Répartition fait d'elle-même.
- **Présentation en cartes** (grand écran) : la barre d'outils, le navigateur, la vue 3D, la colonne de sélection et
  le panneau de droite sont des cartes aux coins carrés, avec une ombre portée, posées sur un fond gris et séparées
  d'un petit espace (thèmes clair et sombre). Sur téléphone et tablette, les panneaux restent des feuilles qui montent
  du bas.
  Le titre **« Navigateur »** est lui aussi une carte, alignée sur celles des corps et des esquisses. Chaque **corps** (une Répartition, avec ses divisions et les Penderies et Tiroirs de ses niches) a **son propre dossier**, au nom de son esquisse (« Dressing — mur A »…), ouvert au départ. À l'intérieur, ses pièces sont **rangées par sorte**, dans un dossier chacune dès qu'il y en a deux : **Dessous, Dessus, Côtés, Étagères, Cloisons** (avec leur nombre), fermés au départ, ouverts d'un clic (l'état est retenu). Les Étagères de deux meubles ne sont donc jamais mélangées. Chaque dossier (corps, sorte de pièces, penderie, tiroirs, caisson) a **son œil** : un clic masque tous les corps qu'il contient, un autre les réaffiche. On crée aussi **ses propres dossiers**, comme dans Fusion (« Placard », « Dressing »…). Le bouton dossier+ du titre « Corps » en crée un, avec les corps sélectionnés s'il y en a. On y range des corps en les **glissant** sur le dossier, ou par le **clic droit**. Un double clic renomme le dossier. Glisser un corps sur le titre « Corps » le sort de son dossier. Les dossiers sont enregistrés avec le projet (`document/folders.ts`). Une **esquisse dont on choisit une zone, un trait ou un point dans la vue** (en 3D ou de face) est éclairée dans la liste « Esquisses » comme si elle était choisie, et la liste défile jusqu'à elle ; un corps choisi dans la vue aussi (`ui/browser.ts` `reveal`).
  Le **clic droit** ouvre un menu sur tout ce qu'on veut (`ui/browser-actions.ts`) :
  - sur un corps, un groupe ou plusieurs corps sélectionnés : Masquer/Afficher, Modifier, Nouveau dossier, Ranger dans un dossier, Sortir du dossier, Supprimer ;
  - sur un dossier : Renommer, Défaire (garder ses corps), Supprimer avec ses corps ;
  - sur une esquisse : Masquer/Afficher, Modifier, Supprimer ; sur plusieurs esquisses sélectionnées : Masquer/Afficher et Supprimer, toutes d'un coup.

  Le titre **« Esquisses »** a lui aussi son œil (masquer ou afficher toutes les esquisses) et sa corbeille. Tant
  qu'elles sont toutes cachées, une esquisse nouvelle arrive cachée elle aussi (`document/hidden-sketches.ts`) ;
  une seule remontrée, les nouvelles se montrent de nouveau. La corbeille supprime toutes les esquisses en une seule annulation : elle demande d'abord, puis nomme les corps qui partent avec elles.

  Tous les corps que touche la sélection (entiers, ou par une face, une arête ou un coin) sont éclairés dans le
  navigateur. L'élément **sélectionné** (dans le navigateur ou dans la vue 3D) est éclairé en **#F8F8F8**, écrit en encre foncée, avec un liseré bleu à gauche. S'il est dans un dossier fermé, ce dossier s'ouvre. S'il est plus bas dans la liste, elle défile jusqu'à lui.
  Sur Mac, Ctrl + clic ajoute toujours à la sélection. L'écriture du navigateur est plus petite (12 px), et les yeux, les ⋯ et les icônes sont plus petits, en trait fin. Les autres corps et les dossiers d'un caisson restent comme avant (`ui/body-kinds.ts`). La liste du navigateur défile **sans barre de défilement** : une petite flèche ▼ en bas (▲ en haut) montre qu'il y a une suite et y fait défiler d'un clic ; la molette, le pavé tactile et le doigt défilent comme d'habitude (`ui/scroll-arrows.ts`).
- **Fenêtres des outils à droite, en onglets** : les fenêtres des outils (mètre, calques, paramètres, scènes, coupe,
  extrusion, caisson, façades, usinage, réseau, décalage, apparence, rendu…) s'ouvrent dans le panneau de droite,
  chacune dans son **onglet** en haut du panneau, à côté de l'onglet **Sélection** (les propriétés) : l'outil qu'on
  ouvre s'affiche aussitôt, sans faire défiler ; un clic sur un onglet passe de l'outil aux propriétés et
  inversement ; quand l'outil se ferme, son onglet disparaît. La vue 3D reste dégagée. Sur un écran étroit (moins de
  1024 px), où ce panneau est replié, elles restent posées sur la vue.
- **Les étapes** (onglets Cuisine et Dressing, `app/workflow-steps.ts`) : sous les onglets, une barre d'étapes comme
  dans un logiciel de cuisiniste — cuisine : Pièce, Plan, Meubles, Électroménager, Finitions, Fabrication, Client ;
  dressing : Pièce, Plan, Aménagement, Façades, Finitions, Fabrication, Client. Les deux dernières **séparent ce qui
  va à l'atelier** (contrôle avant fabrication, liste de débit, calepinage, dossier de production, mise en plan, DXF,
  étiquettes, notice) **de ce qui va au client** (devis, variantes, rendus, scènes, lien client, commentaires) ; le
  menu du nom du projet a de même ses rubriques « Pour l'atelier » et « Pour le client ». L'étape choisie montre ses outils, avec
  leur nom, à la place du ruban entier (sept à neuf à la fois) ; « Étape › » passe à la suivante ; une étape faite (une
  pièce, un plan, des meubles, de l'électroménager, des façades, des finitions) prend une coche verte ; l'étape Plan
  ouvre le plan à droite. **« Tous les outils »** remet le ruban. L'étape de chaque onglet et ce choix sont retenus par
  le navigateur. Conception 3D garde le ruban seul.
- **Mes outils** (comme le grand jeu d'outils de SketchUp) : une barre verticale à gauche de la vue, avec les outils
  qu'on utilise souvent. On les choisit avec l'étoile ⭐ des menus de groupe (« CRÉER ▾ », « ATELIER ▾ »…) ; un clic
  droit sur une icône la retire. Chaque icône lance l'outil (même rangé ou replié dans la barre du haut) et en reprend
  l'état (enfoncé quand l'outil est actif). Une barre pour l'esquisse, et une par onglet du modèle : Conception 3D (vide
  au départ), **Dressing** et **Cuisine**, qui commencent avec leurs outils de tous les jours (Plan de dressing,
  Répartition, Étagères, Penderie, Tiroirs, Façades, Style du dressing… ; Plan de cuisine, Meubles de cuisine,
  Électroménager, Découpes…), chacune retenue par le navigateur. Cliquer l'onglet Dressing ou Cuisine ouvre aussi son
  plan à droite (Plan de dressing, Plan de cuisine ; un linéaire en cours reste où il en est), Conception 3D la
  Sélection (`ui/favorites.ts`, `app/tab-panels.ts`).
  La barre se **déplace** où l'on veut sur la vue en la saisissant par sa poignée ⠿ (elle reste dans la vue, même
  quand on la redimensionne) ; le bouton ⇄ / ⇅ la met à l'horizontale ou à la verticale ; un double-clic sur la
  poignée la remet en haut à gauche. Sa place et son sens sont retenus. Son « – » la **cache** : il n'en reste
  qu'une étoile ★ à sa place, qui la fait réapparaître (cachée ou non, retenu pour toutes les barres).
- **Recherche du Navigateur** : le champ « Rechercher… » sous son titre garde seulement les corps, dossiers et esquisses
  dont le nom contient le texte tapé, sans tenir compte des accents ni des majuscules (un dossier trouvé par son nom
  garde tout ce qu'il contient ; Échap vide le champ). Le bouton à l'œil barré montre **seulement les éléments
  cachés**, pour les retrouver et les réafficher par leur œil ; les deux vont ensemble. Pendant un filtre, les dossiers
  sont ouverts et la corbeille du titre « Corps » n'est pas proposée (`ui/browser-filter.ts`).
- **Navigateur replié** (grands écrans) : la flèche ‹ de son titre le fait disparaître et la vue prend sa place ; l'onglet
  « › Navigateur », en bas du bord gauche de la vue avec ceux des colonnes repliées, le rouvre. Retenu par le navigateur.
  Sur les petits écrans, le bouton « Arbre » l'ouvre toujours en feuille (`ui/navigator-fold.ts`, `ui/edge-tabs.ts`).
- **Colonne « Projets »** (grands écrans), à gauche du Navigateur : les projets du compte rangés dans leurs dossiers, les
  mêmes que sur « Mes projets » (« Sans dossier » en dernier). Un clic ouvre un projet dans son onglet ; le projet de la
  page est en bleu, un point marque ceux ouverts dans un onglet. On range un projet en le **glissant** sur un dossier ou
  par son « ⋯ » (« Ranger dans… », « Sortir du dossier ») ; le « + » du titre crée un dossier, le « ⋯ » d'un dossier le
  renomme, le **vide** (ses projets supprimés pour de bon, le dossier reste) ou le supprime (ses projets restent, sans
  dossier). Un projet se **supprime** par son « ⋯ » ou la touche **Suppr** sur lui (Suppr sur un dossier : le dossier),
  toujours après confirmation, définitivement avec ses versions et ses liens partagés : son onglet se ferme, et le
  projet de la page supprimé ramène à « Mes projets » ; un clic sur un dossier le plie ; « Chercher un projet »
  filtre par nom. La flèche ‹ la **replie** comme le Navigateur, l'onglet « › Projets » la rouvre ; replis retenus par le
  navigateur. API : `GET/POST /api/folders/`, `PATCH/DELETE /api/folders/<id>/`, `POST /api/folders/<id>/empty/`,
  `DELETE /api/projects/<uuid>/`, `PUT /api/projects/<uuid>/folder/`
  `{folder}` — chaque compte n'a que les siens, ranger ne change pas « modifié le » (`app/project-organizer.ts`,
  `apps/projects/folders_api.py`).
- **Sept colonnes d'outils**, entre le Navigateur et la vue : sept colonnes d'icônes, **vides au départ**, que l'on
  garnit soi-même. Le **« + »** en bas d'une colonne ouvre la liste de tous les outils du ruban et de la colonne de
  sélection et de vue, rangés par groupe, avec une recherche ; un clic ajoute l'outil à la colonne, ou l'en retire s'il
  y est (coché). Un clic sur une icône lance l'outil, le même que celui du ruban (même rangé ou replié), et en reprend
  l'état (enfoncé, grisé). On la **retire** en la glissant hors des colonnes (elle devient rouge) et en la lâchant
  ailleurs, ou par un clic droit ; Échap pendant le glisser l'annule. **L'ordre** des icônes se change en les glissant
  plus haut ou plus bas (un trait bleu montre où elle se pose), ou dans une autre colonne ; au clavier, **Alt + ↑ / ↓**
  monte ou descend l'icône d'une place. Les icônes d'une colonne sont rangées en **cartes**, des cadres comme ceux de la
  colonne « Sélection et vue » : le « + » a en haut **« ＋ Carte »** (une carte vide au bas de la colonne, où glisser
  des icônes) et **« ＋ Espace vide »** (une place vide de la taille d'une icône). Une icône se glisse d'une carte à
  l'autre, sur une icône ou dans le vide de la carte ; la limite entre deux cartes (une bande fine entre elles) se
  glisse aussi, pour couper une carte en deux, et se retire (clic droit, ou glissée dehors) pour n'en faire qu'une.
  Limites et espaces sont retenus comme une icône (« sep:line:1 », « sep:space:2 » ; `cardsOf` de
  `ui/tool-columns-store.ts`). Une carte **vide** se supprime par sa croix × (ou un clic droit). Chaque carte se **replie** par sa flèche ▾, en haut : il n'en reste que la flèche ▸ et
  le nombre de ses icônes, un clic la déplie ; c'est gardé (`closed`, `toggleCard`). Dans la colonne « Sélection et vue », une icône glissée sur une autre passe aussi dans
  la carte de celle-ci (`box` de `cao.side-tools`). Chaque colonne a un **nom**, écrit en haut sous sa flèche (son numéro tant
  qu'elle n'en a pas) : un **double-clic** le change (Entrée garde, Échap laisse l'ancien, vide redonne le numéro), et
  ses icônes se tiennent **au milieu de sa hauteur**. La **flèche ‹** en haut d'une colonne la replie : elle disparaît sans laisser de bande et la vue
  reprend sa place ; seul un petit **onglet** reste en bas du bord gauche de la vue, par-dessus, pour la rouvrir : le
  nom de la colonne écrit debout (› FINITION), ou son numéro si elle n'en a pas (› 1, › 2…). Ce sont **les mêmes colonnes** en Conception 3D, en Dressing et en Cuisine : elles restent en place
  quand on change d'onglet. Les outils, leur ordre, les noms et les colonnes repliées sont retenus par le navigateur. Quand la
  place manque (fenêtre étroite, panneaux ouverts), la vue garde au moins 200 px : les colonnes qui n'y tiennent pas
  passent pour l'instant à leur onglet (celle qu'on rouvre par son onglet prend la place d'une autre) et reviennent
  quand la fenêtre s'élargit. Cachées en esquisse, en rendu et sur les écrans étroits (`ui/tool-columns.ts`, `ui/tool-columns-picker.ts`,
  `ui/tool-columns-store.ts`).
- **Glisser les icônes d'une barre à l'autre**, la même chose dans toutes les barres — le ruban du haut, Mes outils,
  les sept colonnes et la colonne de sélection et de vue : une icône **glissée hors des barres** (sur la vue, le
  panneau…) devient rouge et, lâchée, **quitte sa barre** — du ruban, elle se range dans le menu de son groupe, comme
  par son épingle. **Glissée sur une autre barre**, elle s'y ajoute à la place marquée d'un trait bleu : venue du
  ruban, elle y reste aussi ; venue d'ailleurs, elle change de barre. Une barre ne prend que ce qu'elle sait lancer
  (le ruban du modèle, ses propres outils), sinon l'icône reste où elle était ; Échap annule. La colonne de sélection
  et de vue garde ainsi ses outils cachés et ceux ajoutés d'autres barres, en bas ; son **« + »** liste tous les outils
  pour en remettre ou en ajouter un. Retenu par le navigateur (`ui/tool-drag.ts`, `ui/side-tools.ts`).
- **Colonne de sélection et de vue**, à droite de la vue 3D (contre le panneau Mesures) : les cinq filtres
  (Auto, Faces, Arêtes, Points, Corps) et la sélection par fenêtre, puis « Ajuster » (Échap désélectionne). Elle reste
  en mode modèle (l'esquisse a ses propres outils). Les vues isométrique, de face, de dessus et de droite sont dans le
  menu ⋯ (rubrique « Vue ») et sur le cube de navigation.
- **Atelier** (groupe « Atelier », ébénisterie) :
  - *Standard de construction* (comme les méthodes de fabrication de Polyboard ou les principes de construction
    d'imos) : une façon de construire nommée, que les caissons suivent au lieu de la porter chacun.
    - Un standard dit l'épaisseur du caisson et du fond, le fond vissé, rainuré ou absent, les côtés toute hauteur
      ou dessus et dessous toute largeur, le socle, les façades (en applique ou rentrées, jeu, épaisseur), les
      matières du caisson, des façades et des fonds, le chant des chants visibles, à partir de quelle épaisseur un
      chant est déduit de la cote de coupe, et l'assemblage (confirmat, tourillons ou excentriques Minifix, entraxe).
    - Trois niveaux : les modèles fournis (mélaminé 19 mm système 32, 16 mm économique, démontable 18 mm à
      excentriques, contreplaqué bouleau, haut de gamme 22 mm laqué) et ceux qu'on « enregistre dans l'atelier » (ce
      navigateur) ; le standard du projet ; celui d'un caisson, qui l'emporte (outil Caisson, ligne « Standard » :
      celui du projet, un autre, ou « réglé à la main »).
    - Régler un champ fait du standard une copie propre au projet (gardée dans le document). « Appliquer » dit ce qui
      va changer (caissons, façades, pièces) puis reconstruit tout d'un coup, en une annulation : cotes du caisson,
      façades, matières, chants (le chant avant des pièces du caisson, les quatre chants des façades).
    - Le panneau dit quels caissons « ne suivent plus » leur standard (retouchés à la main), pour les remettre
      d'accord. Un nouveau caisson, de nouvelles façades et les Règles d'assemblage partent du standard
      (`document/standards.ts`, `app/workshop/standards-panel.ts`).
    - **Perçage des assemblages automatique** (réglé ainsi dans les modèles fournis ; « À la main » pour garder
      l'outil Règles d'assemblage) : chaque caisson qui suit le standard est percé de lui-même de ses confirmats,
      tourillons ou excentriques à chaque jonction — côtés contre dessus, dessous et étagères —, à l'entraxe du
      standard. Les perçages sont refaits à chaque changement de cote, de standard ou de façades (étagères reculées
      derrière des façades encastrées comprises), vont dans les fichiers machine (DXF, G-code) comme les autres
      usinages, la visserie au devis, et le contrôle avant fabrication les voit. Calculé pour le noyau seulement,
      comme les gorges : le projet garde ses cotes. Un caisson déjà assemblé à la main garde ses usinages et n'en
      reçoit pas d'autres (`features/cabinet-joints.ts`).
  - *Remplacer partout* (le « Modify Style » de Polyboard) : une matière par une autre, ou une épaisseur de chant par
    une autre, dans tout le projet d'un coup, standards du projet compris, en une annulation (`document/replace.ts`).
  - *Matière et chants* : un panneau flottant règle, pour les corps (ou la face) sélectionnés, la matière (mélaminés,
    MDF, contreplaqué, massif, fond HDF), le sens du fil, les chants (L1/L2 : grands côtés, l1/l2 : petits) et leur
    épaisseur. Enregistré dans le document (`bodyInfo`), avec la pièce qui l'a créée. Les matières sont typées comme
    dans OpenCutList : panneau, massif, panneau de fond, et **tasseau** (sapin raboté en barres de 2,40 m, chêne en
    barres de 2 m). Le massif est **débité avec une surcote** (20 mm en longueur, 10 en largeur pour le chêne) puis
    raboté : la liste de débit montre son « débit brut » et le calepinage le place à cette taille.
  - *Liste de débit* (comme celle d'OpenCutList) : toutes les pièces, groupées quand elles sont identiques (quantité),
    le total du projet, puis un tableau par matière et épaisseur avec ses totaux (m², mètres de chant ; mètres bout à
    bout pour les tasseaux). Une colonne sans information disparaît (coupe égale à la cote finie, fil commun, débit
    brut), les chants sont dessinés sur un petit panneau, et la même présentation sert à l'impression et au téléphone.
    Chaque pièce a son **repère** (A, B, C… puis AA) : il est écrit sur le calepinage et, avec le bouton **Repères des
    pièces** de la colonne Vue, au milieu de chaque pièce vue dans la 3D (les pièces identiques ont le même ; une
    pièce cachée derrière une porte n'a pas le sien). Un **clic sur une ligne** ferme la liste et sélectionne ses
    pièces dans le modèle, ramenées dans la vue si elles n'y sont pas (`app/part-tags.ts`). Cotes finies (L ≥ l ≥
    épaisseur) et **cotes de coupe** (moins les chants), fil, chants. Export CSV (séparateur « ; », repère en
    première colonne, ouvert directement dans un tableur) ou impression / PDF.
  - *Importer une liste de pièces* (l'« Importateur » d'OpenCutList, menu Atelier) : un CSV de tableur, une ligne
    par pièce — nom, quantité, longueur, largeur, épaisseur, matière — devient autant de planches posées à plat
    côte à côte à droite du modèle (rangées de 3 m), nommées « Côté (1) », « Côté (2) »… et dans leur matière, en
    une annulation. Séparateur « ; », « , » ou tabulation, virgule décimale acceptée. L'en-tête dit quelle colonne
    est quoi et l'unité (« Longueur (cm) ») ; sans en-tête, l'ordre ci-dessus ; épaisseur absente : 19 mm. Les lignes
    fausses sont ignorées et signalées. La liste de débit exportée se réimporte telle quelle
    (`document/parts-import.ts`).
  - *Optimisation de découpe* : les pièces placées sur les panneaux standard de leur matière (2800×2070 pour les
    mélaminés), en bandes comme une scie à format, trait de scie 4 mm, marge 10 mm, fil respecté (une pièce sans fil
    peut tourner). Un schéma SVG par panneau avec le taux de chutes ; impression / PDF.
    - **Stock de chutes** : les chutes de l'atelier (même matière, même épaisseur) sont remplies **avant** les
      panneaux neufs, les plus grandes d'abord. Ce qui reste d'un panneau et mesure au moins 300 × 150 mm est
      dessiné en vert : « Garder les chutes » le range dans le stock, « Sortir les chutes utilisées » retire celles
      que le calepinage a prises. Le stock se gère aussi à la main (bouton *Stock de chutes*). Il est gardé par le
      serveur, par compte (`/api/offcuts/`).
    - **Liste d'achat** sous le calepinage : les panneaux neufs par matière et épaisseur (et leur taux
      d'utilisation), les chutes du stock à sortir, le chant au mètre par épaisseur avec 50 mm de surlongueur par
      chant, la quincaillerie arrondie au conditionnement (vis confirmat et tourillons par boîtes de 100,
      excentriques par 50, pieds par 4), et les tasseaux en barres par section (`document/purchase.ts`,
      `app/workshop/production.ts`).
    - **Débit en barres** (le débit 1D d'OpenCutList) : les tasseaux ne vont pas sur des panneaux. Ils sont coupés
      dans des barres du commerce de leur section, mis bout à bout, les plus longs d'abord, chacun dans la première
      barre où il tient (trait de scie 4 mm, 10 mm d'équerrage au début de la barre). Un schéma par barre avec les
      repères et longueurs des pièces, la chute hachurée au bout ; une pièce plus longue qu'une barre est signalée.
      Au devis, les tasseaux se comptent **au mètre** (sapin 32,40 MAD HT/m, chêne 129,60 MAD HT/m, réglables)
      (`document/bars.ts`).
  - *Fabrication groupée* (comme le mode catalogue de Polyboard) : plusieurs projets débités ensemble, chacun en
    quantité. « Ajouter ce projet au lot » y met sa liste de débit et sa quincaillerie du moment (l'ajouter de
    nouveau la remplace). Le lot donne un seul calepinage, avec le stock de chutes, et une seule liste d'achat ; ses
    pièces sont préfixées du nom de leur projet. Gardé par le serveur (`/api/batch/`, `apps/projects/production.py`).
  - *Export DXF commande numérique* : chaque panneau mis à plat sur celle de ses deux grandes faces qui porte le plus
    de perçages (une porte montre ses cuvettes), avec le **contour exact** du noyau (lignes, arcs) et les **perçages
    en cercles**, posés côte à côte avec leur nom et leur épaisseur. DXF R12 en mm, calques CONTOUR, POCHE, PERCAGE
    et TEXTE, lu par les logiciels de FAO.
    - **Calques des machines** : beaucoup de logiciels de commande numérique usinent d'après le nom du calque. À
      l'export, on choisit un modèle — « Générique » (`CONTOUR`, `POCHE_Z8`, `PERCAGE`), « Diamètre et profondeur »
      (`PERCAGE_D8_Z12`, `CONTOUR_Z19`), « Court » (`Z12-D8`, `Z19`), **woodWOP** de HOMAG et Weeke (contour
      `FK-1T101R` : fraisage de contour, Z sous le dessous du panneau, outil, compensation à droite), **ABF**
      (`ABF-Z12-D8`, `ABF_GROOVE-Z8`), **Vectric** (un calque par opération) — ou l'on règle les trois noms soi-même :
      contours, **poches et rainures**, perçages, où `{d}` est le diamètre, `{z}` la profondeur et `{t}` l'épaisseur du
      panneau (31 signes au plus, comme le veut le DXF R12). Seuls le contour woodWOP et les noms ABF suivent ce que
      leurs éditeurs ou utilisateurs publient ; les autres sont des points de départ, à caler sur la table du
      post-processeur de la machine. **Contours enchaînés** (cochés pour les modèles des machines) : chaque contour
      devient une polyligne fermée (arcs gardés par leur bombé), tournant dans le sens des aiguilles d'une montre, si
      bien qu'une compensation à droite met la fraise dans la chute — dehors pour le tour de la pièce, dedans pour
      une découpe intérieure. Un réglage s'**enregistre sous le nom de la machine** (« Weeke de l'atelier »), à
      reprendre d'un clic ; le dernier choix et les machines sont gardés avec le compte (`app/workshop/dxf-machines.ts`).
    - **Rainures qui traversent la pièce** (une rainure de fond sur toute la longueur d'un côté) : elles coupent sa
      face en morceaux, dont aucun n'est le contour de la pièce — elle sortait plus courte, sans sa rainure. Le
      contour vient alors d'une **coupe au milieu de ce qu'aucune rainure n'atteint** (la vraie taille, et les découpes
      qui traversent) ; chaque côté est lu — ses perçages, même sur une face en morceaux, et le **fond de ses rainures
      et poches**, à leur profondeur, dans le calque des poches ; le côté qui porte le plus d'usinages est mis
      dessus, l'autre dit « à retourner » s'il a des perçages borgnes ou des rainures. Une planche sans rainure garde
      le contour de sa face, lu tel quel (la coupe coûte 3 ms de plus par planche) (`io/board-flat.ts`).
    - **Poches et rainures** : un contour intérieur de la face qui ne traverse pas (une rainure, une poche) est
      mesuré sur le maillage et part dans le calque des poches à sa profondeur, au lieu d'être découpé de part en
      part ; une découpe intérieure qui traverse reste un contour (`loopDepthOf`, `io/dxf.ts`). Le G-code ne les
      détoure plus non plus : il les dit à faire à part.
    - Les **perçages sur chant** (tourillons, excentriques : perçage horizontal) ne sont pas sur la pièce à plat :
      l'export les signale, et les fiches de fabrication les cotent, chant par chant (« chant court côté X− :
      2 × Ø8 prof. 34 à 50, 306 », `document/face-ops.ts`).
  - *G-code* : le programme de la défonceuse, prêt à lancer. Les pièces d'une même matière et épaisseur sont
    **imbriquées par leur contour réel** sur les panneaux bruts (`io/sheet-nesting.ts` : la plus grande d'abord, en bas
    à gauche puis glissée tant que son contour le permet — un arrondi, une encoche, deux triangles s'emboîtent —,
    l'écart entre pièces plus la fraise entre deux ; un décor bois ne fait que des demi-tours, un panneau uni aussi des
    quarts de tour), une pause M0 entre deux panneaux ; pour chacun, les perçages au foret de leur
    diamètre (T2, T3…) et à leur **vraie profondeur** (lue sur le maillage : borgne ou traversant), les grands trous
    (cuvettes Ø35) vidés en cercles concentriques à la fraise (T1), les découpes intérieures, puis le contour détouré
    en plusieurs passes jusque dans le martyr. La fraise est compensée dans le calcul (arcs aux angles saillants,
    angles rentrants coupés à l'intersection ; une partie plus étroite que la fraise est signalée), en opposition.
    Réglages retenus par le navigateur : diamètre de fraise, passe, avances, broche, hauteur de sécurité, martyr,
    foret maximal, écarts. Les perçages borgnes de l'autre face sont signalés (pièce à retourner).
  - *Étiquettes* : une par pièce, avec un **QR code**, à imprimer et coller à la sortie de la machine. Un éditeur règle
    ce qu'elle dit et dans quel ordre, la place du QR code, le logo et le format de la planche A4 (3 × 8, 3 × 7, 2 × 4),
    avec son aperçu ; le modèle est gardé par le serveur avec le compte et repris par le dossier de production. Le QR code ouvre la
    page de la pièce du Suivi d'atelier.
  - *Peindre les chants* : les chants posés se voient en vert sur les pièces, un clic sur un bord pose ou retire son
    chant, ou les 4 ; une pipette reporte ceux d'une pièce sur d'autres.
  - *Fil continu* (dans Matière et chants) : des façades sélectionnées se suivent au calepinage, côte à côte, pour que
    le veinage continue de l'une à l'autre ; une rangée trop grande pour son panneau est signalée.
  - *Façades communes* : une seule porte sur plusieurs cases voisines d'une Répartition, et le sens d'ouverture de ses
    portes, par paires en miroir ou d'un seul côté.
  - *Liste de débit* : un champ filtre les pièces par nom, repère, matière, épaisseur ou chant.
    - **Listes au choix** (« Listes par », à côté du filtre, retenu par le navigateur) : par matière et épaisseur
      (comme avant), par **type d'élément** (une liste des côtés, une des dessus, une des étagères, des portes…), par
      **type de bois**, par **épaisseur**, ou par **type d'élément et épaisseur** à la fois. Chaque liste a son total
      (pièces, m², chant) ; les colonnes « Matière » et « Ép. » apparaissent quand le titre de la liste ne les dit pas.
    - Le type d'une pièce se lit dans son nom, sans son meuble, son numéro ni son côté : « Bas 2 portes (A1) — Côté
      gauche » est un « Côté » (`partKind`). Une ligne qui réunit des pièces identiques de types différents (une
      cloison et une étagère de mêmes cotes) est partagée entre leurs listes, sous le même repère
      (`document/cut-groups.ts`). Le filtre, le clic sur une ligne, l'impression et le CSV suivent la liste choisie ;
      le CSV a une colonne « Type ».
  - *Saisie rapide* dans Étagères et Cloisons : `*3` (3 pièces), `/4` (4 niches égales), `30;40;50` (ces hauteurs de niches, puis le reste).
  - *Suivi d'atelier* : où en est chaque pièce. Les étapes sont « Débitée », « Chantée », « Percée » et « Montée ».
    - Sur un téléphone connecté au compte, le QR code d'une étiquette ou d'une fiche ouvre la page de la pièce
      (`/atelier/<projet>/?piece=…`). Un gros bouton par étape la fait avancer, et la page liste les autres pièces
      suivies avec leur étape.
    - Dans l'éditeur, le panneau montre une barre d'avancement par étape (pièces arrivées au moins à cette étape sur
      toutes celles de la liste de débit), et chaque pièce se règle aussi à la main.
    L'avancement est gardé par le serveur, par projet et par nom de pièce : renommer une pièce la fait repartir de
    zéro (API `/api/projects/<id>/workshop/`, `apps/projects/workshop.py`, `app/workshop/workshop-progress.ts`).
  - *Quincaillerie* : on choisit pour le projet la charnière, la coulisse et la poignée dans un catalogue réel :
    - charnières Blum CLIP top (BLUMOTION 110°, réf. 71B3550, ou 155°), Hettich Sensys, Grass Tiomos, Häfele Metalla,
      petit boîtier Ø26 ;
    - coulisses Blum TANDEM et MOVENTO, Hettich Actro 5D et Quadro V6, Grass Dynapro, à billes ;
    - poignées d'entraxe 96 à 320 mm, ou bouton à un trou.
    Chaque modèle montre ses cotes (cuvette, profondeur, distance au bord, entraxe, charge, sortie) et un prix
    indicatif. Le choix est gardé dans le document, en une annulation, et tout le suit :
    - les perçages des façades, des portes et des tiroirs (entraxe et trou des poignées, cuvettes des charnières) ;
    - un nouvel usinage « Charnières » (un usinage déjà fait garde ses cotes) ;
    - le devis et la notice, avec le nom, la référence et le prix du modèle. Un tarif mis à la main dans le devis
      l'emporte.
    Le panneau compte aussi toute la quincaillerie du projet. Les cotes sont les valeurs courantes de chaque gamme :
    à vérifier sur la fiche du fabricant avant une série (`document/hardware-catalog.ts`, `app/workshop/hardware-panel.ts`).
    - **Règles des fabricants** : le panneau dit aussitôt, et le Contrôle avant fabrication avec lui (« Quincaillerie
      choisie »), ce qui ne va pas avec ce choix, chaque ligne avec « Voir » : une porte **trop fine pour la cuvette**
      (il faut 3 mm de porte sous elle : 16 mm au moins pour une cuvette de 13 — erreur, avec l'épaisseur qu'il faut ou
      le petit boîtier) ; une **porte battante de plus de 600 mm** de large (elle se voile : la partager en deux) ; une
      **poignée dont l'entraxe ne tient pas** sur sa façade (20 mm de marge à chaque bout, avec l'entraxe qui irait) ;
      un **tiroir plein plus lourd que ses coulisses** — son poids plus 60 kg de contenu par m² de fond, contre la charge
      du modèle, avec le premier modèle du catalogue qui suffit. Le Contrôle ouvre aussi chaque porte jusqu'à
      **l'angle de la charnière choisie** (110°, 155°…) : une porte qui bute contre un mur se voit proposer un fileur
      côté charnière ou un limiteur d'angle d'ouverture. Ce sont des repères courants : la fiche du fabricant fait foi
      (`document/maker-rules.ts`).
    - **Charnières selon le poids** : une porte de caisson reçoit d'elle-même autant de charnières que son poids en
      demande (4,5 kg par charnière Ø35), si c'est plus que sa hauteur (2, 3 ou 4) — porte battante, relevable ou
      abattant —, et ses cuvettes sont percées en conséquence : le devis, les perçages des fichiers machine et le
      Contrôle comptent les mêmes. Au-delà de cinq, le Contrôle la dit trop lourde (l'alléger ou la partager en deux).
      Le nombre est recopié pour le noyau seulement, d'après la matière de la porte (`document/hardware.ts`
      `stampHinges`, `features/fronts-parts.ts` `hingesFor`).
    - **Règles de quincaillerie de l'atelier** : les articles du catalogue de l'atelier
      (pages `/catalogue/`) comptés d'après le meuble — par caisson, par porte, charnières selon la hauteur des
      portes (2 jusqu'à 90 cm, 3 jusqu'à 1,60 m, 4 au-delà), par étagère, par niche, par côté ou cloison — s'ajoutent
      au devis, à leur prix (modifiable dans les tarifs) ; un article « manuel » donne seulement son prix
      (`document/catalog.ts`).
  - *Flèche des étagères* : pour chaque planche horizontale chargée (étagères, dessus, dessous ; pas les fonds de
    tiroir ni les panneaux de fond), la flèche à long terme sous la charge choisie : livres 25 kg/m, vaisselle
    15 kg/m, linge 10 kg/m, objets légers 5 kg/m.
    - Le calcul est celui d'une planche posée sur ses deux bouts, charge répartie : 5·q·L⁴ / (384·E·I). Le fluage
      des panneaux s'y ajoute (×3,25 pour l'aggloméré et le MDF, ×1,8 pour le contreplaqué, ×1,6 pour le chêne
      massif).
    - La flèche est comparée à une limite : portée / 150, / 200 (par défaut) ou / 300.
    - Une planche qui fléchit trop reçoit l'épaisseur du commerce qui suffit et la portée la plus longue à son
      épaisseur actuelle (un montant, un taquet au milieu). « Voir » la sélectionne.
    Le Contrôle avant fabrication signale aussi les planches qui fléchissent sous 15 kg/m (`features/shelf-sag.ts`,
    `app/workshop/sag-panel.ts`).
  - *Poids et stabilité* : le poids du meuble (volume × masse volumique de chaque matière : aggloméré mélaminé
    650 kg/m³, MDF 750, contreplaqué 680, chêne 700, HDF 900 ; une pièce sans matière est comptée en aggloméré),
    ses cinq pièces les plus lourdes et la hauteur de son centre de gravité.
    - **Essai de basculement** : tous les tiroirs sortis comme un clic les ouvre, chargés de 0 à 35 kg chacun ; le
      centre de gravité doit rester derrière l'arête avant du pied (la face avant se choisit).
    - Un meuble haut d'au moins 1 m et plus de 2,5 fois plus haut que profond est signalé à fixer au mur.
    Le Contrôle avant fabrication reprend l'essai à 15 kg par tiroir (`features/stability.ts`,
    `app/workshop/weight-panel.ts`).
  - *Découpes du plan de travail* (bouton de l'Atelier, masqué par défaut) : sur le plan de travail cliqué ou
    sélectionné, des découpes choisies dans un catalogue aux cotes courantes du commerce : évier 1 cuve (780 × 480),
    1 cuve ½ (960 × 480), 2 cuves (1140 × 480), évier sous plan (500 × 400), plaque de cuisson 60, 80 ou 90 cm
    (560, 750 ou 880 × 490), robinet (Ø35) et passe-câble (Ø60).
    - Chaque découpe se place par son milieu le long du plan et par sa distance au bord avant (centrée dans la
      profondeur par défaut) ; le bord avant se choisit (−Y pour un plan le long de X, +X pour un plan le long de
      Y, comme les fait la Cuisine).
    - Une nouvelle découpe se met au milieu du plan, le robinet derrière l'évier, sinon à la première place libre.
    - Sont refusées une découpe qui sort du plan, qui laisse moins de 50 mm de matière au bord, ou qui en chevauche
      une autre.
    - **Cotes de la notice et angles arrondis** : chaque découpe a sa « Largeur », sa « Profondeur » et son « Rayon des
      angles » (un trou rond, son « Diamètre »), qui remplacent celles du catalogue. Les éviers du catalogue ont des
      angles de 10 mm, les plaques des angles vifs. Une découpe arrondie est faite d'une croix de deux boîtes et d'un
      trou rond dans chaque angle : pas d'usinage nouveau.
    - **Mes découpes** : « Garder dans Mes découpes… » garde ces cotes sous un nom (celui de l'évier ou de la plaque),
      pour tous les projets ; elles s'ajoutent d'un clic depuis « + Ajouter une découpe… » et s'oublient par ✕
      (`app/kitchen/my-cutouts.ts`, gardées par le serveur avec le compte).
    - **Dans un Plan de cuisine**, un meuble d'évier découpe le plan de travail tout seul : l'« Évier » de l'onglet
      Électro., et aussi le « Bas évier » de l'onglet Bas (ou un meuble à soi sur deux traverses), sauf sous un évier
      de la bibliothèque posé à la main, qui a sa propre découpe. Une découpe ajoutée ou retouchée à la main dans les
      découpes du plan (une plaque, les cotes d'un évier) est gardée quand la cuisine est refaite (`mergedCutouts`) ;
      la découpe du plan lui laisse la place quand elles se recouvrent.
    - C'est un usinage du plan (une boîte retirée de part en part, un trou), qui suit la planche. Il se rouvre avec
      « Modifier » (`features/worktop-cutouts.ts`, `app/kitchen/cutout-tool.ts`). Les cotes sont à vérifier sur la notice
      de l'appareil.
  - *Contrôle avant fabrication* : un bouton liste ce qui gâcherait du panneau ou bloquerait le montage, rangé par
    sorte. Chaque ligne a un bouton « Voir » qui sélectionne les pièces en cause.
    - Pièces qui se chevauchent : erreur pour deux panneaux droits, « peut-être » pour une pièce façonnée. Deux
      pièces qui se touchent ne comptent pas. Une pièce façonnée (un congé, une encoche, un contour) est regardée
      telle qu'elle est, pas par sa boîte : des points en grille dans la boîte commune, un seul dans les deux pièces
      à la fois et elles se chevauchent — l'assise d'un canapé qui contourne le dossier et les accoudoirs ne compte
      plus (`features/mesh-overlap.ts`). Un chevauchement se **corrige d'un clic** : « Couper « … » » coupe une pièce
      par l'autre, qui reste entière (une étape Combiner, couper en gardant l'outil ; la plus grande d'abord, elle
      reste d'un tenant), et « Corriger les N chevauchements » les fait tous (`document/overlap-fix.ts`). Une coupe
      de Combiner qui traverse un corps de part en part le laisse en morceaux, un corps chacun, au lieu d'une erreur.
    - Meuble qui entre dans un mur de la Pièce relevée. Quand c'est une cuisine aux cotes tapées à la main (son plan
      n'est pas posé sur la pièce), elle se **corrige d'un clic** : « Corriger : Poser la cuisine sur … » la pose sur
      la pièce, comme « Mur A dans la pièce » du Plan de cuisine — le mur qui la déplace le moins devient son mur A,
      ses longueurs et sa hauteur sous plafond viennent des murs, et elle est refaite en une annulation. Ce qui ne
      tient plus (un meuble trop large pour le mur raccourci) est dit avant d'appliquer (`document/kitchen-room-fix.ts`).
    - Pièce plus grande que le panneau brut de sa matière, le sens du fil respecté.
    - Pièce sans matière.
    - Perçage qui déborde du bord, qui laisse moins de 1 mm jusqu'au bord, ou qui en mord un autre (deux cercles
      de même centre sont un lamage, pas une erreur).
    - Porte ou tiroir qui heurte un autre corps en s'ouvrant (murs compris), testé à 30 %, 60 % et en entier.
    - Meuble qui entre dans un mur, une retombée ou sous un rampant de la Pièce relevée, ou qui cache une prise.
    - **Implantation** : meuble ou appareil qui sort de la pièce, plaque sans plan de travail, hotte
      sans plaque, trop basse ou trop haute, plaque trop près de l'évier, moins de 80 cm devant un four, un
      réfrigérateur, un lave-vaisselle ou un lave-linge, meuble haut trop près de la plaque, tringle hors de 170 à
      190 cm (`document/layout-check.ts`). Le panneau Implantation de cuisine le dit aussi avant l'OK.
    - **Jonctions sans assemblage** : deux planches qui se touchent (le chant de l'une contre la face de l'autre)
      sans vis, tourillon, excentrique, tenon ni mi-bois ; quand rien n'est encore assemblé, une seule ligne le dit.
    - **Charnières** : une porte plus lourde que ses charnières ne portent (≈ 4,5 kg par charnière, repère courant :
      le nombre qu'il faudrait), une charnière qui tombe sur une étagère. Les perçages des façades décalent déjà une
      charnière de 32 mm (le pas du système 32) quand son embase tomberait sur une étagère ; reste ce qu'on ne peut
      pas décaler (`document/hardware-rules.ts`).
    Quand tout va bien, le contrôle le dit (`document/fabrication-check.ts`, `app/workshop/fabrication-check.ts`).
  - *Notice de montage* : un panneau range les pièces en étapes, dans l'ordre où l'on monte un meuble. Les étapes
    sont le bâti (dessous, côtés, dessus, cloisons, avec les vis confirmat et tourillons des usinages), le fond, les
    étagères, les penderies, les tiroirs, les portes, puis le reste. Chaque étape a sa quincaillerie (coulisses,
    charnières, poignées, tringles).
    - Un clic sur une étape la montre dans la vue : les étapes passées restent en place, les pièces de l'étape
      s'écartent du meuble, les suivantes sont cachées. Les boutons « Étape précédente » et « Étape suivante » font
      défiler les étapes.
    - Le curseur « Vue éclatée » écarte toutes les pièces. Chacune part le long de l'axe où elle dépasse le plus, et
      une pièce du milieu vient vers l'œil.
    - « Imprimer la notice » donne une page de garde (le meuble monté et éclaté, toute la quincaillerie), puis une
      page par étape avec son image prise dans la vue, ses pièces et sa quincaillerie.
    Tout est en vue seulement : le document ne change pas, et tout revient en place à la fermeture
    (`document/assembly-steps.ts`, `app/workshop/assembly-guide.ts`).
  - *Fiches de fabrication* : une page A4 à l'italienne par pièce, pour usiner sans ouvrir la 3D. Les pièces
    identiques de la liste de débit partagent une fiche, avec leur quantité. Chaque fiche porte :
    - la pièce à plat à l'échelle, vue de sa face percée, avec son contour exact et ses perçages ;
    - les cotes hors tout ;
    - chaque perçage coté depuis le bord gauche (en haut) et depuis le bas (à droite) ;
    - les chants en trait orangé (L1 en bas, L2 en haut, l1 à gauche, l2 à droite) et le fil en flèche ;
    - les cotes finies et de coupe, la matière, le tableau des perçages (« 4 × Ø5 prof. 12 ») et un QR code (la
      page de la pièce dans le Suivi d'atelier) ;
    - un avertissement quand la pièce doit être retournée (perçages borgnes sur l'autre face).
    Impression ou PDF (`document/part-sheet.ts`, `app/workshop/workshop-sheets.ts`).
  - *Gabarits de perçage 1:1* (caché par défaut) : un PDF téléchargé des pièces percées en vraie grandeur, en pages A4
    à coller (10 mm de recouvrement en pointillés, colonne et rangée écrites sur chaque page), chaque trou avec sa
    croix de centrage et son diamètre, une barre de 100 mm pour vérifier l'impression à 100 % ; les pièces identiques
    n'ont qu'un gabarit (`document/drill-template.ts`, `app/workshop/drill-templates.ts`).
  - *Devis* : d'après la liste de débit, les panneaux au m² par matière (chutes comprises), les chants au mètre, la
    découpe par pièce et le montage à l'heure, puis la marge et la TVA. Tarifs indicatifs réglables (retenus par le
    navigateur ; au départ, le prix au m² des matières du catalogue de l'atelier) ; impression / PDF et CSV, avec
    l'en-tête de l'atelier (profil du catalogue).
    - **En dirhams marocains (MAD)** : tous les prix (devis, prix TTC en bas de l'éditeur, quincaillerie, catalogue
      de l'atelier, liste des projets, fiche et lien client) s'écrivent en MAD. Les tarifs d'origine, fixés en euros,
      ont été convertis à **10,8 MAD l'euro** (`EURO_IN_MAD`, `mad()` dans `document/quote.ts`) : ceux de l'éditeur,
      ceux du catalogue du serveur (migration `catalog/0004_prices_in_mad`, une fois) et ceux qu'un navigateur
      gardait (convertis une fois à leur lecture, `savedRates`). Les montants déjà enregistrés dans un projet (son
      prix dans la liste, les versions de devis, les variantes d'un lien client) ne sont pas réécrits : le prix d'un
      projet se met à jour à sa prochaine ouverture dans l'éditeur.
    - **Perçages** au prix de l'unité si on le veut (le « Tooling Price » de Polyboard) — ceux des usinages et ceux
      que percent les façades (boîtiers de charnière, trous de poignée, `features/fronts-drillings.ts`) — et **remises par paliers**
      (« 30000:5, 60000:8 » : 5 % dès 30 000 MAD HT, 8 % dès 60 000 MAD).
    - Le prix **au mètre linéaire** du meuble, pour comparer avec les prix du marché.
    - **Scénario** (le « What if » de Mozaik) : une matière remplacée par une autre, le prix des deux et l'écart.
    - **Versions** : « Enregistrer comme devis initial » garde le devis dans le projet ; chaque version suivante est
      un **avenant**, avec ce qui a changé ligne par ligne et l'écart TTC, imprimable (`app/workshop/quote-versions.ts`).
  - *Usinage* : un outil, sept préréglages, tous des coupes exactes du noyau (une opération « Usinage » par planche,
    qui remplace la planche et la **suit** quand elle se déplace) —
    sur une **face** cliquée : *perçages 32* (rangée de trous Ø5 × 12 tous les 32 mm, à 37 mm du bord, 1 ou 2 files),
    *charnières* (cuvettes Ø35 × 13 à 22,5 mm du bord, 2 à 5), *rainure de fond* (4 × 8 mm à 10 mm du bord) ; entre
    **deux planches** : *tourillons* (Ø8 × 15, un tous les 96 mm), *confirmat* (Ø7 traversant, Ø5 en pilote),
    *mi-bois* (chaque planche perd la moitié de la hauteur commune), *tenon et mortaise* (tiers de l'épaisseur,
    épaulements de 10 mm). Un usinage qui ne touche pas le corps est une erreur, jamais un silence. Chaque trou suit
    le bout de la planche dont il était le plus près : un dessous allongé emporte ses avant-trous de droite. Une
    rainure qui court sur au moins 80 % de la planche s'allonge avec elle (chaque bout suit le sien) ; une mortaise
    courte se déplace seulement (`features/machining-follow.ts`).
  - *Règles d'assemblage* : une règle (confirmat Ø7 tous les 128 mm, tourillons Ø8 tous les 96 mm, ou excentriques
    Minifix 15 tous les 256 mm, avec la marge aux bouts ; celle du standard de construction pour commencer)
    appliquée d'un coup à toutes les jonctions des planches choisies — la sélection, sinon tout ce qui est
    visible ; un clic ajoute ou retire une planche. Une jonction est le chant d'une planche contre la face d'une autre ;
    les panneaux plus minces qu'un seuil (fonds) ou plus épais que 30 mm (plans de travail), les murs et les
    façades sont ignorés. Une opération « Usinage » par planche, et la visserie
    (vis confirmat, tourillons, excentriques) est comptée dans le devis.
    - **Minifix** (aussi dans l'outil Usinage) : la tige Ø5 × 11 dans la face de la planche contre laquelle l'autre
      vient, le perçage Ø8 depuis le chant de l'autre et le boîtier Ø15 par sa face intérieure (sous un dessus, sur
      un dessous), à 24 mm (ou 34) du chant, 12,5 mm de profondeur jusqu'à 16 mm d'épaisseur, 13,5 au-delà. Cotes
      courantes, à vérifier sur la fiche du fabricant.
  - *Paramètres* : des valeurs nommées (`largeur`, `ep`…), qui peuvent être des formules d'autres paramètres, et des
    **liens** entre une cote d'une fonction (largeur du caisson, déplacement, distance…) et une formule
    (`largeur - 2 * ep`). Changer un paramètre réécrit toutes les cotes liées, en une seule annulation. Formules :
    `+ − * / ^ ( )`, `pi`, `min(a; b)`, `max`, `abs`, `round`, `floor`, `ceil`, `sqrt` (analyseur sûr, sans `eval`) ;
    cycles et noms inconnus signalés. Les **cotes d'une esquisse** se lient aussi (chemin `cote:<id>`) : l'esquisse
    est résolue à nouveau et ses traits suivent ; le panneau de l'esquisse montre la formule à côté de la cote.
  - *Configurations* (dans le panneau Paramètres) : des variantes nommées du meuble (« Petit 600 », « Grand 900 »),
    chacune un jeu de valeurs des paramètres. Un clic applique la variante (les formules et les cotes liées suivent,
    en une annulation) ; la variante active est en surbrillance ; ↻ la remplace par les valeurs du moment.
  - *Calques* (groupe Vue, comme les étiquettes de SketchUp) : créer un calque, le renommer, y mettre les corps
    sélectionnés, le montrer ou le cacher d'un clic sur l'œil ; un calque caché cache ses corps dans la vue, le
    navigateur et la liste de débit. Supprimer un calque rend ses corps (sans calque).
  - *Rapporteur* : troisième mode du mètre (« Angle ») : le sommet puis un point de chaque côté ; l'angle s'affiche.
  - *Scènes* : des vues de la caméra nommées, enregistrées dans le document ; un clic y emmène la caméra.
  - *Visite à pied* (groupe « Client ») : se promener dans la pièce à hauteur d'yeux (1,60 m, de 0,90 à 2 m avec
    Maj + molette ou au champ du panneau). La molette zoome comme des jumelles, sans avancer (aussi + et −, ou le
    curseur « Zoom » du panneau, de ×1 à ×4 ; « ×1 » revient à la vue de l'œil), pour voir de près un détail de la
    cuisine. On regarde en glissant dans la vue, on marche avec les flèches ou Z Q S D (la
    touche à la place de W A S D, quelle que soit la disposition du clavier), Maj pour aller plus vite, ou avec le
    joystick en bas à gauche de la vue sur une tablette. Un clic sur une porte ou un tiroir l'ouvre, un clic au sol y
    emmène. La visite part du milieu de la pièce relevée, sinon à 2,50 m devant le meuble ; les murs et les meubles
    arrêtent le visiteur (un cercle de 25 cm qui glisse le long d'eux), pas une plinthe basse ni le plafond. Échap ou
    « Terminer » rendent la vue d'avant ; le modèle ne change pas (`viewport/walk.ts`, pur ; `app/walk-tool.ts`).
  - *Mètre et guides* (comme le mètre de SketchUp) : deux clics, accrochés aux coins, arêtes et guides, donnent la
    distance et ΔX, ΔY, ΔZ ; en mode « Guide » le second clic pose une ligne de guide enregistrée. « Mesurer entre »
    choisit ce que les deux clics désignent : **points**, **traits** (arêtes), **faces** ou **corps** — la plus courte
    distance entre les deux éléments, calculée exactement sur leur maillage et tracée entre leurs points les plus
    proches (0 quand ils se touchent), avec, pour deux faces planes ou deux traits droits, « parallèles »,
    « perpendiculaires » ou leur angle. Le premier élément choisi est souligné en orange. Après une mesure entre deux
    corps ou deux faces, « Changer cet espace… » ouvre **Espacement** sur ces deux éléments.
  - *Rendu des matières* : chaque corps prend la couleur de sa matière, avec le veinage du bois dans le sens du fil
    (bouton à bascule, mémorisé). Le motif est **décalé d'une planche à l'autre** (d'après l'identifiant du corps,
    toujours le même pour une planche) : deux planches voisines ne montrent pas le même veinage, dans la vue, le rendu
    réaliste et le lien client (`appearance/assign.ts`).
  - **Sélectionner … entier** (clic droit sur n'importe quelle pièce : une porte, un côté, une étagère, le dessus, le
    dessous…, ou double-clic) : tout l'élément de la pièce cliquée — un caisson avec ses façades, une Répartition, un
    appareil (une pièce du réfrigérateur : le réfrigérateur seul) ; une pièce seule dans son élément (un côté de
    l'habillage de réfrigérateur) prend tout l'habillage (`app/whole-element.ts`).
  - *Apparence*, **donnée à toute une sélection** (un dressing entier) : le verre et le métal gardent leur aspect —
    vitres, tringles et leurs supports, poignées, cadres alu des façades vitrées (`document/own-look.ts`) ; un seul de
    ces corps choisi la prend quand même, et un message dit combien de pièces l'ont gardé. De même, **chaque pièce ne
    prend que l'apparence de sa sorte** : un bois, un mélaminé ou une laque vont aux panneaux, un marbre, un Dekton ou
    un béton aux plans de travail (et à ce qui en a l'aspect) ; l'électroménager, les murs et les garnitures achetées
    gardent le leur (`lookFamily`, `lookTargets`). Toute une cuisine sélectionnée prend ainsi un bois sur ses caissons et
    ses façades, sans toucher au réfrigérateur ni au plan de travail.
  - *Apparence* (comme la bibliothèque d'apparences de Fusion) : plus de 100 apparences réelles, en vignettes
    sphériques, par catégorie et avec recherche (accents ignorés) : **bois** (chêne naturel, blanchi, fumé, verni,
    brut, noyer, noyer américain, hêtre, frêne, érable, merisier, pin, teck, wengé, acajou, bouleau, bambou, zebrano),
    **mélaminés et panneaux** (blanc, gris perle, anthracite, noir, chêne, noyer, MDF, HDF, contreplaqué, OSB),
    **laques et peintures** (24 teintes RAL du mobilier, laques brillantes, laque satinée et peinture mate à la
    couleur choisie), **verres et miroirs** (clair, extra-clair, dépoli, fumé, bronze, noir, vert, laqué, miroir), **marbres
    et pierres** (Carrare, Calacatta, Statuario et Calacatta Oro à grandes veines, Arabescato, Emperador foncé et
    clair, Marquina, vert, rose, quartzite Taj Mahal, travertin, granits, quartz, terrazzo, ardoise), **Dekton et
    céramiques frittées** pour plans de travail, crédences et façades (Aura, Entzo, Opera, Rem, Laurent veinés ;
    Zenith, Danae, Kreta, Bergen, Keon, Kelya, Sirius, Trilium unis : motifs « veined » et « sintered » de
    `appearance/textures.ts`, calculés et raccordés sans couture),
    **métaux** (inox et aluminium brossés, anodisé noir, chrome, laiton, or, cuivre, acier), **plastiques** (dont
    plexiglas transparent et opale), **tissus et cuirs** (lin, chiné, velours, cuirs cognac, noir, blanc), **bétons et
    sols** (béton ciré, brut, liège, enduit). Les textures sont calculées (veines du marbre, mouchetures du granit,
    armure du tissu, grain du cuir, métal brossé), avec leur relief, et se raccordent sans couture.
    **Le veinage des bois est un fil droit tiré d'une vraie photo** : chaque essence (chênes, noyers, hêtre, frêne,
    érable, merisier, pin, teck, wengé, acajou, bouleau, bambou, zebrano, mélaminés chêne et noyer, contreplaqué)
    prend les lignes et les pores du placage « noyer fil » ci-dessous (tranché sur quartier), recolorés dans ses
    propres teintes. Les fentes et les nœuds en travers du fil sont lissés, et la photo se raccorde sans couture dans
    les deux sens (`seamlessGrain`). Le relief vient de ce veinage, à l'échelle réelle (un carreau de 1 m). Pour un
    ramage ou un autre dessin, on choisit un bois en photo. Le motif suit le fil de chaque planche, décalé d'une planche à
    l'autre : deux portes voisines n'ont jamais le même dessin. Les matières de l'atelier en profitent, en vue comme au
    rendu : le chêne massif, par exemple, prend le « Chêne verni ».
    **Bois en photo** : 10 vrais bois photographiés. Huit viennent d'ambientCG sous licence CC0 : chêne clair, chêne,
    noyer, wengé, hêtre, bouleau, merisier et pin noueux. S'y ajoutent deux placages de noyer à partir de photos
    fournies : **noyer fil** (tranché sur quartier, fil droit, une photo pour 1 m) et **noyer ramage** (tranché à plat,
    avec ses dessins en cathédrale, une feuille de 600 × 450 mm). Tout est dans `static/textures/bois/`, avec
    `LICENCE.txt`. Leur relief est calculé d'après leurs nuances, et leur fil suit celui de chaque planche. Chaque
    panneau reçoit **une seule photo, d'un seul morceau**, étirée sur toute sa longueur dans le sens du fil et sur
    toute sa largeur, comme une feuille de placage, même pour un panneau de 20 m : jamais de raccord répété. Les
    images de « Mes motifs » gardent la taille qu'on leur a donnée.
    **Mes motifs** : « Importer une image… » fait une apparence d'une image prise ailleurs, depuis son ordinateur
    (photo de bois, de pierre, de tissu… en PNG, JPEG ou WebP). L'image est réduite à 1024 px et gardée avec le
    projet ; la taille en millimètres dit combien elle couvre. Elle est appliquée aux corps sélectionnés et rangée
    dans la catégorie « Mes motifs (images importées) », où ✕ la retire (`appearance/custom.ts`).
    **Pipette** (outil à part, groupe Atelier, `app/pipette-tool.ts`) : un clic sur un corps de la vue prend son
    apparence telle qu'on la voit — celle de sa matière comprise, sa couleur, la transparence d'un verre ou d'un
    plexiglas, ses faces peintes —, chaque clic suivant la donne à un autre corps, **Ctrl + clic** (⌘) à tout son
    caisson (les panneaux de sa Répartition ou de son caisson — un mur d'un Plan de dressing avec ses surmeubles, et
    l'inverse —, pas ses portes, tiroirs ni verres : `caissonOf`) ;
    « Reprendre une autre apparence »
    en prend une autre, Échap ou ✕ l'arrête. Sa matière (débit, devis) ne change pas (`withLookCopied`,
    `appearance/assign.ts`).
    **Pipette de forme** (groupe Atelier, `app/form-pipette-tool.ts`) : un clic prend la
    forme d'un meuble de cuisine, d'un caisson, de façades, d'une porte, de tiroirs ou d'une niche équipée ; chaque clic
    suivant la donne telle quelle, cotes et apparence, à un autre de même sorte, qui garde sa place, son orientation,
    son nom et son identité — un meuble de cuisine prend le modèle, les façades, l'intérieur, la largeur, la hauteur
    et la profondeur de l'autre, et la cuisine est refaite ; un caisson ses cotes et sa construction ; des façades leur
    disposition, leur pose et leur style ; une niche la hauteur et la largeur de sa case (étagères et cloisons
    suivent, la case source gardée, les autres se partageant le reste), ses tiroirs, sa tringle, son accessoire ou
    sa porte telle quelle — son ouverture (de côté, relevante, abattante), sa poignée ou son absence, son jeu, sa
    ferrure et son style : la porte cliquée devient une copie de l'autre ; et **d'une porte de tout genre à une
    autre** — de niche, d'une façade de caisson, d'un meuble de cuisine —, le style, le sens d'ouverture et la poignée
    (la porte haute d'une colonne four s'ouvre alors comme la source, relevante comprise) ; **un corps quelconque**
    (planche, côté, panneau) donne ses trois cotes, sa matière et son apparence à un autre (une pièce de Répartition
    garde les cotes de sa niche) ; **une étagère ou une cloison** donne la division de sa niche (nombre, épaisseur,
    hauteurs, et ce qui la divise encore) à une niche vide qu'on clique, et à une autre étagère seulement son
    épaisseur, sa matière et son apparence (le nombre et la place des étagères restent) ; **une Répartition** (on clique un de
    ses côtés, son dessus ou son dessous) donne son organisation à une autre, qu'on clique par n'importe laquelle de
    ses pièces : cases et proportions, côtés, épaisseur, angles, socle, portes (les siennes et ses Porte sur niches —
    un surmeuble sur un autre avec ses portes relevables), étagères, cloisons, penderies et tiroirs de chaque case,
    refaits à ses propres cotes — elle garde sa longueur, sa hauteur, sa profondeur, sa place
    et son fond (`document/partition-copy.ts`) ;
    chaque panneau
    l'apparence du panneau de même rang ; une porte donne au moins son style et son apparence à toute autre porte ou à
    des tiroirs. Un meuble bas ne donne pas sa forme à un meuble haut. La matière ne change pas (`document/form-copy.ts`).
    **À qui donner le motif** : un clic sur une vignette le donne à ce qui est sélectionné.
    - Dans le navigateur, une ligne de corps ; Ctrl ou Maj pour en ajouter. Un clic sur le titre d'un groupe
      (« Portes 1 », « Étagères », un dossier) sélectionne toutes ses pièces.
    - Dans la vue, une pièce ou une face. Quand des faces sont choisies, le panneau demande « La pièce entière »
      (par défaut) ou « Seulement la face choisie » : le dessus d'un plan en marbre, le côté visible d'un caisson
      en noyer, le reste de la pièce gardant le sien.
    - Plus vite, sans l'outil : une face (ou plusieurs) choisie dans la vue, le panneau Sélection a « Couleur de la face »
      — elle seule prend la couleur choisie (une laque satinée), le reste du corps garde la sienne ; « D'origine » lui
      rend celle de son corps (`app/face-color.ts`). Au-dessous, **« Sens du fil »** des pièces choisies (par un corps
      ou une de ses faces) : « Fil en longueur », « Fil en largeur » ou « Sans fil » — le même réglage que l'Atelier ; la
      vue tourne le veinage, le débit et le calepinage le suivent.
    - Une vignette glissée sur la vue donne le motif à la pièce lâchée dessous, ou seulement à la face dessous avec
      Alt.
    Une face est retrouvée par son orientation et la place de son centre dans la pièce, donc aussi quand la pièce
    change de taille. Donner un motif à la pièce entière efface ceux de ses faces. Les motifs des faces se voient
    dans la vue et dans le Rendu, et sont comptés dans « Dans ce modèle » (`appearance/face-looks.ts`).
    Un clic sur une vignette la donne aux corps
    sélectionnés ; on peut aussi **glisser une vignette sur un corps** de la vue (surligné pendant le glisser) ; lâchée sur un corps
    sélectionné ou à côté des corps, elle va à toute la sélection.
    « Couleur au choix » applique une couleur à une laque, une peinture, un plastique ou un tissu ; « Dans ce
    modèle » montre les apparences utilisées ; « Retirer l'apparence » rend celle de la matière. L'apparence est
    gardée dans le document (annulable), en plus de la matière d'atelier : elle ne change ni la liste de débit ni le
    devis. Elle s'affiche dans la vue d'édition (reflets d'un studio, verre transparent) et dans le Rendu.
  - *Rendu* (comme l'espace Rendu de Fusion, avec des idées de KeyShot et d'Enscape) : la vue passe en **lancer de
    rayons progressif** (three-gpu-pathtracer) — l'image s'affine tant que la caméra est immobile, en basse
    résolution pendant qu'on tourne autour. La barre du rendu remplace les outils de modélisation (Pause,
    Recommencer, Rendre l'image, Quitter le rendu ; Échap pour quitter) et le panneau de droite règle :
    - **Environnement** : studio clair, studio sombre (boîtes à lumière), intérieur avec fenêtre, extérieur avec le
      soleil selon l'**heure** (6 h – 20 h, levant à l'est, plein sud à 13 h), ciel couvert ; luminosité,
      **rotation** de l'éclairage ; fond = l'environnement (flou réglable), une couleur unie ou le fond de l'éditeur.
      Les environnements sont calculés (images HDR équirectangulaires), sans fichier à télécharger.
    - **Sol** : ombres seules (attrape-ombres : le fond reste visible, assombri par les ombres et éclairci par les
      reflets), sol de studio coloré, parquet, ou aucun ; reflets réglables.
    - **Caméra** : focale (12–200 mm), exposition (IL), tonalité (filmique ACES, naturelle AgX, neutre),
      **profondeur de champ** (ouverture f/1,4 à f/22, mise au point au centre du modèle ou sur un point cliqué).
    - **Finitions** : pour chaque apparence du modèle (bois, mélaminés, laques, pierres, plastiques, bétons), celle de
      l'apparence ou mat, satiné, brillant, laqué. Le verre laisse passer la lumière (transmission, réfraction).
    - **Qualité** (échantillons, rebonds) et **Image** : HD, 4K, carré, A4 paysage 300 dpi ou la vue actuelle,
      rendue avec le nombre d'échantillons choisi puis rangée dans la **galerie** du panneau (téléchargement PNG).
    - **Télécharger le rendu final** (bouton en haut du panneau, toujours visible) : rend l'image au format et au
      nombre d'échantillons de la section Image, puis l'enregistre aussitôt en PNG (`rendu_<largeur>x<hauteur>_<date>.png`).
      Elle va aussi dans la galerie ; le bouton dit « Rendu en cours… » jusqu'à la fin.
    Les réglages sont gardés dans le navigateur. La scène du rendu est une copie : elle suit les régénérations, les
    portes ouvertes et les matières, sans toucher au modèle. Le moteur n'est chargé qu'à la première ouverture.
  - *Mouvements* : un corps glisse (tiroir) ou tourne autour d'une charnière (porte) avec un curseur ou en animation,
    et le panneau dit ce qu'il heurte (contrôle sur les boîtes englobantes, exact pour des planches). La vue
    seulement : le modèle ne change pas.
  - *Tiroirs d'un clic* : dans la vue 3D, un clic sur un tiroir (sa façade ou une pièce de son caisson, d'un Tiroirs
    de niche ou de façades de caisson) l'**ouvre** : toutes ses pièces glissent ensemble du côté de sa façade ; un
    clic sur un accessoire intérieur le sort de même (panier, porte-pantalons, demi-lunes, penderie escamotable…). Un
    second clic le **referme**. La vue seulement, comme Mouvements : une régénération du modèle les referme ; rien
    pendant un outil ni avec Ctrl, Cmd ou Maj (`app/drawer-toggle.ts`, `features/drawer-open.ts`).
  - *Mise en plan* (bouton 📐 de la barre du haut, comme l'espace Dessin de Fusion) : un écran à part avec son ruban,
    la feuille au centre (molette : zoom ; glisser le fond : se déplacer ; F : toute la feuille), les onglets des
    feuilles en bas et les réglages à droite. Les feuilles sont gardées avec le projet, et Ctrl+Z annule comme partout.
    Groupe *Affichage* du ruban : *Zoom fenêtre* (tracer la zone à agrandir, en glissant ou par deux coins : elle
    remplit l'écran) et *Ajuster* (toute la feuille à l'écran, comme F).
    - **Mise en plan du caisson sélectionné** (menu du nom du projet, en haut à gauche) : une feuille pour un seul
      caisson — celui dont une pièce est cliquée dans la vue (un côté, une porte, une étagère ; ou le seul caisson du
      modèle) —, nommée « Caisson — … », avec ses vues de face, de dessus, de côté et isométrique à une échelle qui
      tient sur la feuille ; les autres corps n'y sont pas. Un caisson, c'est sa carcasse, ses façades et ses
      finitions, ou une Répartition avec ses étagères, ses cloisons et l'équipement de ses niches, comme dans le
      navigateur. Rouverte, la même feuille est mise à jour et garde ses cotes et ses textes (`document/cabinet-of.ts`,
      `app/drawing/standard-views.ts`, `app/project-menu.ts`).
    - **Feuilles** : A4 à A0 paysage, cartouche à remplir (titre, n° de plan, client — repris de la fiche du projet —, dessiné par, société, date, matière ;
      échelle, format et « feuille n / N » remplis seuls), projection européenne ou américaine. « + Feuille » en
      ajoute une. La première s'ouvre avec les vues standard (face, dessus, gauche, isométrique) à une échelle
      normalisée qui tient sur la feuille. Comme dans Fusion, le **cadre** et le **cartouche** se sélectionnent d'un clic
      (le cartouche n'importe où dedans, le cadre sur son trait) et **Suppr** les retire de la feuille, du SVG, du PDF
      et du DXF ; on les remet par leur œil dans le navigateur ou leurs cases « Cadre » / « Cartouche » du panneau.
      Une vue se prend aussi par son nom (« Vue de face (1:10) ») : même vide, quand il n'y a rien à dessiner, elle
      se sélectionne et se retire avec Suppr.
    - **Plan de pose** (groupe *Vues*) : une feuille par mur (« Pose — Mur A »…), l'élévation vue de la pièce de ce
      qui est posé contre lui (les meubles à moins de 80 cm de sa face, rangés avec le mur le plus proche ; le mur
      avec ses fenêtres et portes), le reste caché, à une échelle qui tient sur l'A3, cotée tout de suite (Cotes
      auto). Les murs sont les corps « Mur … » de la Pièce relevée ou dessinés par l'Implantation et le Dressing
      (`drawing/pose.ts`).
    - **Dossier client** (groupe *Exporter*) : un seul PDF — la vue 3D du projet en couverture, toutes les feuilles,
      puis le devis aux tarifs enregistrés dans Atelier › Devis (`app/drawing/client-file.ts`).
    - **Vues** : *vue de base* (face, arrière, gauche, droite, dessus, dessous, isométriques), posée d'un clic à
      l'échelle choisie ou ajustée. *Vue projetée* : tirée d'une vue, à côté, dessus ou dessous (la vue de gauche à
      droite en projection européenne), ou en biais pour une isométrique ; elle reste alignée sur sa vue mère, qui
      l'emmène quand on la glisse. Chaque vue a son nom, son échelle et ses lignes cachées en pointillés. Toutes
      suivent le modèle : une cote d'esquisse changée, la vue est redessinée.
    - **Coupe** : un trait sur une vue (Maj : d'équerre), puis la place de la coupe. Elle montre ce qui reste derrière
      le plan, les faces coupées hachurées (une pièce sur deux dans l'autre sens). Le trait de coupe porte ses flèches
      et ses lettres (A-A, B-B…), et le sens s'inverse dans les réglages.
    - **Détail** : un cercle sur une vue, puis la place du détail, agrandi deux fois et demie.
    - **Vue éclatée** : dans le panneau d'une vue de base ou projetée, « Éclatée » (10 à 80 %) écarte ses pièces, chacune
      le long de l'axe où elle dépasse le plus (vers l'œil pour une pièce du milieu), comme la notice de montage
      (`drawing/explode.ts`).
    - **Cotes** : *Cote* (un trait, ou deux points accrochés aux coins et aux centres, puis tirer : horizontale au-dessus ou
      dessous, verticale à côté, alignée avec Maj), *Diamètre* et *Rayon* (un cercle vu de face), *Angle* (deux
      traits). La valeur est mesurée sur le modèle et le suit (un caisson élargi, sa cote change) ; on peut imposer
      un texte. Une cote glissée change de place.
    - **Cote d'un trait** : avec l'outil *Cote*, un clic sur un trait (loin de ses coins) pose aussitôt sa cote,
      horizontale, verticale ou alignée selon le trait, hors de la vue du côté le plus proche, sur le premier rang
      libre (jamais sur une cote déjà posée). Les chiffres s'écrivent toujours à l'horizontale, dans la ligne de cote
      coupée autour d'eux (« ←— 123 cm —→ »), cotes verticales comprises. Si la cote est trop courte pour les tenir
      entre ses flèches, ils passent au-dessus, ou à côté vers l'extérieur.
    - **Traits des cotes** (comme les styles de cote de Fusion) : fin ou épais ; lignes d'attache continues ou en
      petits traits, la ligne de cote (flèches et chiffres) restant toujours continue. Le choix se fait pour toute la
      feuille (panneau de la feuille, « Traits des cotes ») ou pour une cote (« Comme la feuille » sinon), et passe
      aussi au PDF et au DXF.
    - **Côté d'une cote** : dans son panneau, « Côté » met une cote verticale à gauche ou à droite de sa vue, une
      horizontale au-dessus ou au-dessous, sur le premier rang libre. Toutes les cotes sélectionnées (Maj + clic) de
      ce sens changent de côté ensemble.
    - **Effacer** (groupe Cotes) retire les cotes des vues sélectionnées, sinon toutes celles de la feuille ; Ctrl+Z
      les rend. En mode *Choisir*, un
      trait cliqué dans une vue donne sa longueur dans le panneau (« Trait cliqué : 50 cm »), avec « Coter ce trait ».
    - **Déplacer et ranger les cotes** (comme Fusion) : une cote glissée suit la souris. En travers de sa ligne, la
      cote s'éloigne ou se rapproche de la vue ; le long de sa ligne, son texte glisse, et hors des lignes d'attache
      la ligne de cote le rejoint.
      - Près d'une autre cote parallèle, elle s'aligne sur elle. Elle s'accroche aussi aux rangs réguliers autour de
        sa vue (tous les 7 mm), avec un guide rose en tirets.
      - Le texte revient au milieu quand on le ramène près du centre.
      - *Réorganiser* range les cotes des vues sélectionnées (sinon de toutes) de chaque côté de la vue : la plus
        courte près d'elle, celles qui ne se chevauchent pas (une chaîne) sur le même rang, sans croisement, textes
        recentrés (`drawing/arrange.ts`).
    - **Cotes auto** : la cotation automatique des vues sélectionnées, sinon de toutes les vues visibles (hors
      isométriques et détails). Elle pose les cotes hors tout (largeur sous la vue, hauteur à sa gauche ; au-dessus
      ou à droite quand une autre vue est tout près de ce côté), les chaînes de cotes entre les niveaux des coins, et
      un diamètre par taille de cercle assez grand pour être lu. Les niveaux à moins de 7 mm l'un de l'autre sur le
      papier sont fondus : l'épaisseur d'une planche ne fait pas une cote illisible. Toutes restent lisibles : les
      chiffres d'une cote se mettent entre ses flèches, sinon au-dessus de sa ligne s'ils tiennent entre ses lignes
      d'attache. Sinon, ils passent au-delà d'un de ses bouts, la ligne prolongée jusqu'à eux, sur le premier rang
      où ils ne touchent ni une autre cote ni une ligne d'attache. Plusieurs petites cotes qui se suivent (un fileur,
      une colonne étroite) font ainsi un escalier. La cote hors tout vient au rang d'après, et le nom de la vue passe
      sous ses cotes, jamais traversé par leurs lignes d'attache. Relancée, elle remplace les siennes.
    - **Navigateur** (à gauche, comme dans Fusion) : les feuilles, et pour la feuille ouverte ses vues, ses pièces,
      ses cotes et annotations, son dessin 2D. Un œil cache ou montre une vue entière, une pièce dans une seule vue
      (en dépliant la vue), une pièce dans toutes les vues de la feuille, une cote ou un trait. Une vue sans ses
      portes montre l'intérieur du meuble. Un clic sur une ligne la sélectionne.
    - **Annoter** : *Texte*, *Note* avec ligne de rappel, *Repère* (bulle numérotée d'une pièce, au numéro de la
      nomenclature) et *Nomenclature* (repère, désignation, quantité, matière, dimensions, tirée de la liste de
      débit).
    - **Dessin 2D libre** : *Ligne*, *Rectangle*, *Cercle* en millimètres réels à l'échelle du dessin de la feuille
      (1:10 par défaut). Ils s'accrochent aux bouts des traits, Maj les garde d'équerre, et la longueur (ou la largeur,
      le rayon) se tape au clavier puis Entrée. Le style du trait se choisit : continu fort ou fin, interrompu, mixte
      (axe). Une feuille sans vue fait ainsi un plan 2D.
    - **Exporter** : *Fichier PDF* (téléchargé directement, sans boîte d'impression : une page par feuille à sa
      taille, A4 à A0, à l'échelle exacte, traits, pointillés, hachures, cotes et cartouche en vectoriel, polices
      Helvetica standard ; `drawing/pdf-writer.ts`, `drawing/svg-pdf.ts`), *Imprimer* (toutes les feuilles), *DXF* de
      la feuille par calques (CADRE, CONTOUR, CACHE, COUPE, COTES, DESSIN), *SVG*.
    Le moteur est dans `drawing/` (projection, vues posées, cotes, SVG, DXF, PDF), l'écran dans `app/drawing/`.
- **Coque** : l'outil est retiré du logiciel (plus de bouton, ni de fiche d'aide) ; une étape Coque déjà dans un
  projet se recalcule et se rouvre toujours depuis l'historique. Pour creuser un corps : **Vider un corps**.
- **Magie extrude : départ et mesures tapées** (`app/face-strip-tool.ts`, `ui/typed-values.ts`) : « Départ » choisit d'où
  part le trait — *sur un trait* (les arêtes seules, même près d'un coin : un trait parallèle) ou *sur un point* (les
  coins seuls : un trait en travers). *Sur un trait* prend aussi un **tracé** fait avant sur la face (une ligne
  d'esquisse posée sur elle) : le nouveau trait lui est parallèle, mesuré depuis lui du côté du pointeur
  (`traceReference`). Les arêtes et les coins du corps passent avant la zone d'un tracé restée devant la face (la
  bande d'une rainure creusée cache le fond de la rainure, dont les arêtes se prennent quand même : `startOnFace` de
  `app/face-strip-view.ts`). Pendant le tracé, la **distance** (retrait;largeur d'un double trait) puis la
  **hauteur** (− : creuser) se tapent au clavier sans cliquer de champ, comme dans « Dessiner sur le corps » : elles
  s'écrivent dans la case des mesures en bas de la vue, et **Entrée** pose le trait, puis termine la poussée ;
  Retour arrière efface, Échap vide la saisie. La case dit aussi, au survol, de quoi partirait un clic (cette arête,
  ce coin, toute la face). **« Nouveau corps »** (étape tirer/pousser, retenu pour la séance) fait de ce qui est
  extrudé un corps à part — la bande, la face ou la zone d'esquisse —, le corps cliqué restant tel quel
  (`operation: "new"`).
- **Les outils de dessin de l'esquisse restent actifs** (Ligne, Rectangle, Cercle, Arc, Polygone, Oblong, Ovale,
  Courbe ; `lay` de `sketcher/shape-entry.ts`) : une forme posée, l'outil attend la suivante — plusieurs formes à la
  suite, chacune son étape d'annulation. **Échap** (ou l'outil Sélection) le quitte ; un second Échap, sans outil ni
  sélection, quitte l'esquisse, comme « Terminer l'esquisse ».
- **Saisie directe dans les outils** (`ui/direct-entry.ts`, `measurements/typed-expression.ts`) : un outil ouvert,
  ce qu'on tape sans cliquer de champ va dans le premier champ de nombre de sa fenêtre (entouré de bleu) — même juste
  après avoir choisi dans un menu, coché une case ou cliqué un bouton du panneau, et avec la rangée des chiffres sans
  Maj d'un clavier AZERTY ; Entrée
  l'applique — comme si on l'avait tapé dans le champ —, Retour arrière efface, Échap abandonne, un clic ailleurs
  aussi. Ce peut être un **calcul** : `(190+100)/2`, `2*70`, `80-2,5` ; et tout champ de nombre tapé à la main prend un
  calcul de même, son résultat écrit à Entrée ou en quittant le champ, avant que l'outil le lise (les nombres tels
  quels dans l'unité du champ ; des unités tapées, « 1 m + 20 cm », dans celle que son nom dit). Les outils qui ont leur
  case des mesures — Magie extrude, Dessiner sur le corps, Déplacer (ses copies « x5 », « /5 » gardées), Pousser — la
  gardent et y prennent les calculs aussi. Sur un clavier AZERTY, la touche 5 sans Maj donne 5, qu'une « ) » refait
  parenthèse (`repairBrackets`). Rien n'est pris dans l'esquisse (ses cotes ont leurs cases), ni avec Ctrl, ⌘ ou Alt.
- **Esquisse seule** (« Corps » du groupe Affichage de l'esquisse, `data-sketch-bodies`) : les corps derrière
  l'esquisse, en transparence, ou cachés — les esquisses seules à l'écran, rien d'un corps à viser. Le choix est
  retenu par le navigateur pour les esquisses suivantes ; en quittant l'esquisse les corps reviennent toujours
  (`app/sketch-bodies.ts`, `Viewport.setSketchAlone`, `BodyLayer.setAllHidden`). Les points de l'esquisse sont des
  **pastilles rondes** : petites pour ceux des arêtes des corps (violets), un peu plus grandes pour l'origine et les
  points visés ou choisis (`sketcher/overlay.ts` `dotTexture`).
- **Cotes tapées pendant le tracé, comme Fusion 360** (esquisse : Ligne, Rectangle, Cercle ;
  `sketcher/typed-dims.ts`, `sketcher/shape-entry.ts`) : le premier point cliqué, les mesures en direct de la forme
  sont des **cases** (`[data-dim-field]`). On tape une valeur, dans l'unité du projet : elle s'écrit dans la case en
  bleu et la forme la prend aussitôt ; **Tab** la garde (cadenas) et passe à la suivante ; **Entrée** — ou un clic —
  pose la forme ; Retour arrière efface, puis libère la valeur gardée. Rectangle : largeur puis hauteur ; ligne :
  longueur puis angle sur l'horizontale ; cercle : diamètre. La souris donne le sens et tout ce qui n'est pas tapé.
  Chaque valeur tapée devient une **cote de l'esquisse** (longueur, diamètre), sauf si l'esquisse ne peut pas la
  prendre ; l'angle oriente le trait sans poser de cote. Sur un clavier AZERTY, les chiffres se tapent sans Maj.
  Une case prend aussi un **calcul**, comme la calculatrice : `(190+100)/2`, `2*70`, `80-2,5` (+ − × ÷ et
  parenthèses, `measurements/expression.ts`) ; son résultat s'écrit à côté (« (190+100)/2 = 145 ») et la forme le
  prend dès que le calcul est complet.
  Une valeur tapée qui fait sortir la forme de l'écran fait **reculer la vue** pour la montrer entière, avec ses
  cases (`showShape` de `sketcher/mode.ts`).
- **Vider un corps** (groupe Modifier ; `data-action="hollow"`) : un clic sur un corps le vide à
  l'intérieur, **quelle que soit sa forme** — prisme à base de triangle, de carré, de cercle, côtés de biais, sphère,
  plaque percée. La face par laquelle on le prend est son **devant** ; **« Ouvertures »** dit ce qui s'ouvre :
  *devant et derrière* (au départ : un **caisson**, les côtés autour **tous de la même épaisseur**), *le devant seul*,
  ou *aucune* (corps creux fermé). On saisit l'**épaisseur des côtés** et on choisit les **côtés** : *chaque côté seul*
  (au départ : un corps par côté, « Corps vidé 1 — côté n », chaque côté plat un panneau pris vers l'intérieur) ou
  *joints* (un seul corps creux) ; l'**assemblage** des panneaux : **bout à bout** (au départ : les plus grands côtés
  passent, les deux d'une paire ensemble — les montants d'un caisson vont sur toute sa hauteur, dessus et dessous
  entre eux) ou **en onglet** à tout angle. Un côté courbe garde sa paroi d'un seul corps (un cylindre : ses deux fonds
  et le tube entre eux). **« Fond »** ferme l'ouverture de derrière d'un panneau à lui (« Corps vidé 1 — fond »,
  premier corps, HDF au départ), de l'épaisseur voulue (8 mm au départ) : *encastré entre les côtés*, au ras du
  dehors, ou *vissé derrière*, toute la face, les côtés s'arrêtant avant lui (`ShellFeature.back`, `backPanel`) —
  un vrai caisson. Une face cliquée ensuite s'ouvre (orange) ou se referme. **Plusieurs corps** : un autre corps
  cliqué, par sa face de devant, est vidé de même — mêmes réglages, ses ouvertures prises de sa face —, une étape
  chacun pour un seul OK et une seule annulation ; Maj + clic sur l'un le retire. Un côté d'un corps déjà vidé ne se
  vide pas à son tour : l'outil le dit et renvoie à son étape de l'Historique. C'est une Coque qui dit ce que sont ses
  côtés (`ShellFeature.sides`, `joint`) : elle se rouvre depuis l'historique avec le même outil. Dans le noyau
  (`features/shell-loft.ts`), le corps est creusé par lui-même rentré de l'épaisseur (`makeOffset`, `carved`) quand
  la coque du noyau ne donne rien — un corps fermé, un trou à travers une face ouverte —, la Coque en profite aussi ;
  des parois que plus rien ne tient ensemble font plusieurs corps ; les côtés plats viennent de `facePanels`
  (`features/paneling.ts`), les côtés courbes de ce qui reste de la paroi une fois ôtés les panneaux.
- **Séparer les côtés** (groupe Modifier, rangé dans son menu ; `data-action="split-sides"`) : **plusieurs corps**
  cliqués l'un après l'autre (les façades de trois tiroirs) sont séparés de même, une étape chacun, OK les faisant tous
  en une seule annulation (Maj + clic retire un corps choisi). Un clic sur un corps —
  un cadre, un caisson sans fond, tout contour extrudé, carré, triangle, polygone, coins arrondis, de biais — et chacun
  de ses côtés devient un corps, un panneau par côté (4 pour un cadre, 3 pour un triangle, autant que de côtés pour un
  polygone ; un coin arrondi est un côté courbe à lui ; un contour à encoches dont le trou n'a pas autant de coins :
  la séparation suit la forme, chaque côté du contour une pièce, le joint allant jusqu'au trou). **« Le corps »** :
  « Séparer seulement (tel qu'il est) » ne vide jamais — le corps est coupé tel qu'il est, une façade vitrée à cadre
  en bois en U en ses deux montants et sa traverse du bas (sa rainure de verre, lue par-dessus — les faces à moins de
  6 mm l'une de l'autre comptent pour une —, reste à chaque pièce) — ; « Vider et séparer » vide d'abord un corps
  plein à l'« Épaisseur des côtés ». **Corps fait de
  panneaux joints** (un caisson d'un seul corps : côtés, dessous, traverses ; toutes ses faces planes et d'équerre) :
  il est redécoupé en ses panneaux, un corps chacun — les plans de ses faces le quadrillent, les cases dans la
  matière sont regroupées en planches entières, la plus grande d'abord (`features/board-split.ts`) ; sans choix, la
  façon qui ne coupe aucun panneau en deux (des côtés qui descendent au sol sous un dessous surélevé passent),
  « les côtés passent » ou « le dessus et le dessous passent » suivis, bout à bout ; **en onglet**, un cadre plat (une
  façade à cadre en U, un cadre de porte) a chaque angle partagé sur sa diagonale, du coin extérieur au coin
  intérieur, la moitié à chaque pièce — à 45° pour deux pièces de même largeur (`features/board-miter.ts`) —, un
  caisson restant bout à bout. Un **profil ouvert extrudé** — un L, un V, un U, un zigzag, autant de côtés et d'angles
  qu'on veut (ses bouts deux faces planes de même aire, tournées l'une contre l'autre, le contour avec un coin
  rentrant, toutes les autres faces d'équerre) — est coupé à chaque coude, du coin intérieur au coin extérieur (en
  onglet) ou le long de la face du côté qui passe (bout à bout), avec les mêmes Joints (`features/chain-sides.ts`) ;
  un profil en T (une étagère contre un côté) reste aux panneaux joints, et rien ne se perd (volume vérifié).
  **Au choix en haut et en bas** (`corners` de l'étape) : les coins du haut (le dessus et
  les deux côtés) et ceux du bas (le dessous et les deux côtés) chacun en onglet, les côtés passant, ou le dessus
  (le dessous) passant sur (sous) les côtés — un cadre coin par coin, au-dessus ou au-dessous de son milieu ; des
  panneaux joints lus côtés passants, puis le dessus ou le dessous allongé au bout choisi (`lyingPass`), l'onglet
  d'un seul bout pour un cadre plat. Le repère des panneaux est lu sur le corps (sa plus grande face, puis la plus grande
  d'équerre) : un
  caisson **tourné de biais** se sépare comme un droit ; puis chaque panneau est recoupé par le corps, ses **perçages**,
  chanfreins, encoches et arrondis lui restent (`features/board-split-shape.ts`). **Corps plein** : il est d'abord vidé à l'« Épaisseur des
  côtés », ouvert aux deux bouts de son axe (le dessus et le dessous quand il en a, sinon ses deux plus grandes faces
  qui se font face, toutes les autres d'équerre ; seulement des bouts assez larges pour y tenir deux côtés de
  l'épaisseur voulue : un panneau de 18 mm s'ouvre d'office par ses deux grandes faces et devient un cadre) — ou par
  **la face qu'on clique** sur le corps (déjà choisi), avec
  celle d'en face : devant et derrière, les côtés… (`ShellFeature.open`, la normale de la face ; « Ouvrir dessus et
  dessous » y revient) ; **déjà creux**, il garde ses côtés tels qu'ils sont. **Joints** :
  « En onglet (tout angle) », le joint du coin intérieur au coin extérieur, ou bout à bout, en choisissant **qui passe
  aux angles** comme dans une Répartition (`ShellFeature.pass`) : « les côtés passent » (debout : d'aplomb pour un
  cadre debout, le long de y pour un cadre couché vu de dessus), « le dessus et le dessous passent », ou « les plus
  longs passent » (deux voisins jamais tous les deux) ; les autres s'arrêtent contre la face intérieure du côté qui
  traverse ; là où deux côtés se rejoignent en tangence (un coin arrondi), le joint reste droit. Le contour se lit sur
  la face du dessus du corps : son contour et son trou, autant de coins l'un que l'autre, chaque coin du contour avec
  le coin du trou le plus proche — la paroi peut être d'épaisseur inégale ; un côté courbe est suivi de près (un point
  tous les 5 mm) ; chaque côté est le corps coupé par son prisme sur toute sa hauteur, rien ne se perd. C'est une étape
  « Vider un corps » marquée `frame` (`ShellFeature.frame`) ; son étape de l'Historique rouvre cet outil.
  `features/ring-sides.ts` (`ringWalls`, le calcul pur dans le plan ; `splitRing`, `frameEnds`),
  `app/split-sides-tool.ts`.
- **Cintrer contre** (groupe Modifier, rangé dans son menu ; `data-action="bend-onto"`) : un panneau droit posé à plat
  contre la face ronde d'un autre corps — un fût, un angle arrondi, l'intérieur d'un anneau — s'y enroule : un clic sur
  le panneau, un clic sur la face ronde. Il garde son épaisseur et sa hauteur le long de l'axe ; sa longueur devient
  l'arc, mesurée au milieu de l'épaisseur, centré là où il était ; dehors contre un fût, dedans contre un anneau. Une
  étape Modificateur (cintrer, `ModifierFeature.onto` : le corps et sa face), qui suit le corps rond (il change de
  rayon, le panneau se recourbe) et se rouvre dans cet outil (`features/bend-onto.ts`, `app/bend-onto-tool.ts`).
- **Copier les opérations** (groupe Modifier, rangé dans son menu ; `data-action="copy-ops"`) : un clic sur un corps —
  découpé, percé, aux côtés séparés, arrondi, usiné — puis sur un ou plusieurs autres corps, et ce qu'on a fait au
  premier est refait sur chacun, à la même place par rapport à lui. Le corps d'origine est celui d'avant ces
  opérations (une pièce d'un corps séparé, ou un corps fait tel quel) ; celles qui ont fait le corps cliqué sont
  cochées, celles faites ensuite sur ses autres pièces proposées. La copie passe de la boîte de l'original à celle de
  la cible : centre sur centre, tournée par quarts de tour pour que leurs côtés se répondent (un côté en travers d'un
  cadre reçoit la poche du côté long, tournée) ; « Autre orientation » essaie les autres sens qui vont aussi bien.
  Chaque opération recopiée est une étape de l'Historique — une découpe avec sa propre esquisse, un perçage, une
  coque, un congé, un chanfrein, des panneaux sur faces, un usinage —, ses références de faces et d'arêtes déplacées
  avec elle ; une opération qui ne se recopie pas (une découpe de plan de travail) est laissée et la suite faite
  sans elle. Un **déplacement** se refait aussi, de la même longueur, tourné avec le reste ; chaque opération est
  placée d'après où étaient alors l'original et la cible (un perçage fait avant un déplacement tombe à la même place
  sur la cible, déplacée ou non). Sous « Aussi », cochés d'office : l'**apparence** de l'original (couleur, matière
  vue, motifs des faces) et, d'une porte à une porte (de niche, de façades, de meuble de cuisine), son **sens
  d'ouverture**, son **style** et sa **poignée** — entre portes sur niches, sa pose, son jeu et sa ferrure aussi
  (`document/form-copy.ts` `withDoorCopied`) ; un corps sans opération donne au moins cela. Tout en une annulation.
  `document/copy-operations.ts` (`operationsOf`, `turnsBetween`, `placing`, `withOperationsCopied`),
  `app/copy-ops-tool.ts`.
- **Aménager ce corps** (clic droit sur un corps creux qui n'est pas déjà un meuble : un cadre fait avec Séparer les
  côtés, un caisson monté à la main, un corps vidé) : son ouverture reçoit une Répartition marquée `inside`, dont les
  côtés, le dessus et le dessous sont ses parois — tracés, pas faits : rien en double, ses découpes et ses onglets
  restent. Étagères, Cloisons, Niche, Tiroirs, Penderie et Porte y marchent alors comme dans un dressing (clic droit
  dans l'ouverture) ; « Étagères… », « Cloisons… », « Tiroirs… » et « Porte… » du même menu font les deux d'un coup, et
  les outils du ruban font de même sur un corps creux sélectionné (s'il n'y a pas de Répartition) ou cliqué. L'ouverture
  se trouve d'un rayon depuis le milieu du corps dans chaque sens jusqu'à la première paroi ; elle se voit par son
  côté ouvert le plus tourné vers l'œil, le haut en haut ; ses parois donnent l'épaisseur des côtés tracés. Un corps
  plein est refusé (le vider d'abord) ; une ouverture compte dès 1 mm (un petit modèle d'un centimètre d'épaisseur).
  Les corps aménagés ensemble sont ceux tirés du même corps séparé, ou ceux sélectionnés ; un côté devenu lui-même un
  cadre propose « Aménager ce cadre » (le plus proche) et « Aménager tout « … » » (le cadre d'origine). `document/body-opening.ts` (`openingOf`, `withBodyFurnished`, `furnishedBodies`),
  `app/body-furnish.ts`, `PartitionParams.inside`. Parois en biais : l'esquisse garde ses parois et son ouverture
  (`SketchFeature.host`, recopié sur chaque extrusion) ; à chaque recalcul, une étagère ou une cloison qui touche le
  bord de l'ouverture est allongée dans son sens puis recoupée par les parois — elle en prend la pente et les suit
  (`features/within-walls.ts`). « Orientation » des étagères d'un corps aménagé (`ShelfParams.lean`) : à plat, selon
  X, Y ou Z, ou d'équerre ou parallèle à une face cliquée (`leanFace`) ; elles sont tournées dans leur plan avant d'aller aux parois
  (`sketcher/shelf-lean.ts`) ; leur tracé bleu est tourné de même, jusqu'aux parois ou à la cloison
  (`sketcher/shelf-lean-outline.ts`), et les niches posées dessus ou dessous suivent leur face (volume vert, remplissage
  bleu, aperçu orange : `shelfSides`). Les cloisons ont la même « Orientation » (« Debout » au lieu de « À plat ») : tournée,
  une cloison l'est aussi dans son tracé et les niches de chaque côté suivent sa face ; une pièce droite qui bute sur une
  pièce tournée va jusqu'à sa face, son volume comme son tracé (`outlinedParts`, `withinWalls(…, parts)`). Dans une niche
  aux parois en biais, des cloisons seules se partagent sa vraie largeur à mi-hauteur (`ShelfParams.within`,
  `sharedWidth`), leurs niches coupées à la boîte et leurs largeurs dites telles quelles (`ShelfLayout.real`). Par défaut, la niche suit aussi la forme du corps : le volume bleu des outils de niche
  est le rectangle prolongé vers les parois qu'il touche, recoupé par leurs faces (`sketcher/niche-outline.ts`), et
  le tracé bleu de l'esquisse aussi, et son remplissage : ses traits et la bande des parois partent, une étagère et
  une niche vont jusqu'aux parois (`linesBetweenWalls`, `regionsBetweenWalls`, `app/sketch-display.ts`) ; une
  étagère tournée dans une niche bordée d'une cloison va jusqu'à elle, et jusqu'à la paroi de l'autre bout ; une
  porte ou un fond posé sur la niche va jusqu'au plan de chaque paroi qu'il longe, en prend la pente et garde son jeu
  ou son recouvrement (`toWallPlanes`), un tiroir reste droit. L'esquisse dépend de ses parois (`featureInputs`) :
  une paroi changée refait ce qui en sort.
- **Outils nouveaux** : un petit **point orange** marque un outil nouveau — sur son icône (ruban, colonne de droite,
  sept colonnes, Mes outils), sur sa ligne dans le menu de son groupe, et sur le nom du groupe quand il y est rangé —,
  jusqu'à ce qu'on s'en serve une fois ; le navigateur retient ceux qu'on a utilisés. La liste est dans
  `ui/new-tools.ts` (`NEW_TOOLS`) : un outil qu'on ajoute à l'application s'y inscrit.
- **Panneaux sur faces** (groupe Modifier), dans l'historique : les faces planes cliquées d'un volume
  deviennent des panneaux de l'épaisseur voulue, pris dans le volume ; un clic prend aussi les **faces pareilles**
  (même aire, même périmètre, à plat : les côtés d'un seau à pans, les deux côtés d'un caisson, `app/face-twins.ts`),
  recliquer retire. Deux assemblages : **en onglet, à tout angle** (deux panneaux voisins se partagent leur coin par
  le plan bissecteur de leurs faces — le seau à 8 pans, la boîte en onglets) ou **bout à bout** (la première face
  cliquée passe, les suivantes s'arrêtent contre les panneaux déjà faits). Les faces non choisies restent ouvertes ;
  les faces se prennent sur le volume d'avant l'opération, comme pour la Coque ; l'opération se rouvre pour la
  reprendre (`features/paneling.ts`, `app/paneling-tool.ts`). **Plusieurs volumes** : une face d'un autre volume
  cliquée l'ajoute, mêmes épaisseur et assemblage, ses faces choisies de même sur sa propre copie ; une étape par
  volume pour un seul OK et une seule annulation ; un volume dont on retire toutes les faces n'est plus pris.
  - **Faces cylindriques** : l'extérieur d'un fût ou d'un anneau, son intérieur, un angle arrondi, une façade cintrée
    deviennent une **planche cintrée** de l'épaisseur voulue, prise dans le volume — sous la face pour un volume
    plein, au-delà pour l'intérieur d'un anneau —, dans le seul secteur qu'occupe la face quand elle ne fait pas le
    tour (`features/curved-panel.ts` : l'axe et le rayon lus à trois points de la face). Une face courbe et sa voisine
    se joignent **bout à bout**, même en onglet : celle prise d'abord passe. Une sphère ou une forme libre est refusée.
- **Lissage** (groupe Modifier, comme Fusion) : un solide passant par les profils fermés de plusieurs esquisses, dans
  l'ordre de l'historique, courbe ou droit entre eux (pied galbé, trémie, moulure qui change de section) ; nouveau
  corps, joindre ou couper. Chaque profil doit être un seul contour fermé, sans trou, dans des plans séparés.
- **Modificateur de planche** (groupe Modifier, comme les modificateurs de 3ds Max), dans l'historique : **plusieurs
  planches** sélectionnées, ou cliquées l'une après l'autre, sont modifiées de même, une étape chacune, OK les faisant
  toutes en une seule annulation (Maj + clic retire une planche choisie). La planche
  (une boîte droite) est reconstruite exactement depuis sa section — *cintrée* sur sa longueur (rayon au milieu de
  l'épaisseur, la longueur est gardée), *effilée* (section réduite à un pourcentage au bout) ou *vrillée* (section
  tournée jusqu'à un angle au bout).
- **Déformer** (groupe Modifier, comme l'échelle centrée de SketchUp, Option · Ctrl), dans l'historique : **plusieurs
  corps** — un clic sur une face d'un autre corps, le cadre posé — prennent la même échelle, chacun dans les sens de sa
  face, une étape chacun, OK les faisant toutes en une seule annulation (Maj + clic retire un corps choisi). Un clic sur
  une face plane y pose un cadre jaune, aligné sur les axes du modèle, et ses poignées vertes. Tirer un coin agrandit
  ou réduit la face dans les deux sens, tirer le milieu d'un côté dans ce sens seulement, toujours depuis son centre
  (le point rouge) ; le champ « Échelle » la donne au chiffre. Les points du corps sur cette face s'écartent du
  centre, tout le reste reste en place et les côtés vont droit de l'ancien bord au nouveau : le dessus d'un prisme
  agrandi fait un seau à pans. La déformation se rouvre pour reprendre le cadre (`features/face-scale.ts`,
  `app/face-scale-tool.ts`).
- **FFD 3×3×3** (l'ancien « Déformer », comme la FFD de C. Phillips dans JHS PowerBar ; plus de bouton, les
  déformations FFD déjà dans les projets se rouvrent toujours), dans l'historique : une grille orange de 3 × 3 × 3 points se tend sur la boîte du corps choisi (sélectionné ou cliqué).
  Un clic sur un point le choisit, Maj + clic en ajoute, Maj + glisser prend tous ceux d'un rectangle (comme la
  fenêtre de sélection de SketchUp), « Choisir » en prend une rangée (les 9 du dessus, du dessous, du milieu, le
  milieu du dessus pour un dôme, les 27). Les trois flèches X, Y, Z tirent les points choisis, ou leurs champs donnent
  le déplacement au millimètre ; « Échelle » rapproche les points choisis de leur centre ou les en écarte (le dessus
  à 50 % fait d'un cylindre un obus, comme dans la démonstration de JHS) ; le corps suit en douceur (polynômes de
  Bernstein). Il marche
  sur n'importe quel corps : le corps est maillé, ses triangles recoupés finement, déformés, puis recousus en un
  vrai solide (environ 1,5 s de calcul) ; comme dans SketchUp, les arêtes entre facettes sont adoucies (moins de
  25°). La déformation se rouvre pour reprendre la grille (`features/ffd.ts`, `app/ffd-tool.ts`).
- **Échanger** (menu du groupe Modifier, comme le Composwapper de JHS PowerBar) : Alt + clic choisit l'élément
  source (un corps, ou toutes les pièces d'un caisson avec ses façades ; l'élément sélectionné en ouvrant l'outil
  l'est d'office) ; chaque clic ensuite remplace l'élément cliqué, et Ctrl (⌘) + clic remplace d'un coup **tous les
  éléments pareils** — tous les caissons du même modèle, toutes les pièces de même taille, tournées ou non. Maj + clic
  rend un élément ; l'élément sous le pointeur s'éclaire. Chacun devient une **copie liée** de la source (elle
  suit l'original), posée à sa place : centrée sur le même sol, centre sur centre, ou coin sur coin. Les remplacés
  sont retirés (ou gardés, si on le coche) ; une seule annulation (`document/swap.ts`, `app/swap-tool.ts`).
- **Espacement** (menu du groupe Modifier) : un clic sur un élément, un clic sur un autre — deux corps, deux
  caissons avec leurs façades, ou une esquisse — et l'espace entre eux s'affiche en cote rouge ; on tape le nouvel espace et le second
  élément s'écarte ou se rapproche (ou le premier, ou les deux de moitié chacun), le long de la plus courte distance
  ou d'un axe X, Y, Z. Un caisson glisse par sa position (ses façades suivent) ; un autre corps, par un déplacement
  dans l'historique ; une **esquisse** aussi se clique (ou se sélectionne dans le navigateur) : elle glisse par son
  plan, et ce qui en est extrudé la suit. Deux pièces d'un même caisson (deux étagères) bougent seules. L'**îlot d'un
  Plan de cuisine** se prend en entier par une de ses pièces (un caisson, son retour de plan) : la cote part de son bord, ses
  caissons glissent tous et son plan refait le reste, dans l'aperçu aussi (`Moving.slide`). L'outil s'ouvre aussi sur deux
  éléments déjà sélectionnés, ou depuis le Mètre ; une seule annulation (`document/spacing.ts`,
  `app/spacing-tool.ts`).
- **Copie liée** (groupe Modifier, comme les composants de SketchUp) : une copie des corps sélectionnés, posée à côté,
  qui suit toute modification de l'original ; on la place avec Déplacer ou Tourner, elle reste liée (c'est un réseau
  d'une copie dans l'historique).
- **Assistant de modélisation** (groupe « Atelier », l'étincelle violette) : on écrit en français ce qu'on veut
  (« un bas de 600 avec trois tiroirs à droite du caisson », « implante une cuisine en L de 3 m sur 2,4 m »,
  « passe les façades en chêne », ou une question de métier). Claude (Opus 5.5, par l'API Anthropic, appelé **depuis
  le serveur** : la clé reste dans la variable d'environnement `ANTHROPIC_API_KEY`) répond et propose des actions
  d'une liste fermée — ajouter ou modifier un caisson, l'habiller de façades, implanter une cuisine, changer une
  matière ou un paramètre, renommer, supprimer — imposée par un schéma JSON (sorties structurées). Les actions
  s'affichent en clair et ne s'appliquent qu'au clic sur « Appliquer », par les mêmes fonctions que les outils, en
  une seule annulation ; une action impossible est refusée avec sa raison. L'assistant reçoit un résumé du modèle
  (opérations, cotes des caissons, paramètres, matières), jamais la géométrie. 40 demandes par utilisateur et par
  heure ; en cas de refus de sécurité, la demande est reprise par le modèle de repli recommandé (`fallbacks`).
- **Planche de présentation** (groupe « Client », masqué d'office) : une seule page en paysage (A3 ou A4) pour montrer
  le projet au client — la vue 3D telle qu'elle est cadrée en grand, sa vue de face et de dessus (prises sur fond blanc,
  les corps seuls, puis la vue remise comme elle était), le titre, le client, la date, un mot pour lui, les dimensions
  hors tout, les matières (une pastille de leur couleur, les plus employées d'abord), ce qu'il range (mètres de
  penderie et d'étagères, tiroirs, accessoires), sa composition (meubles de l'Assistant, Répartitions, caissons) et,
  si on le coche, le prix TTC du devis aux tarifs enregistrés ; imprimée, ou enregistrée en PDF. Le client et le mot
  sont gardés par ce navigateur, pour ce projet (`document/presentation-board.ts`, pur ;
  `app/workshop/presentation-board-tool.ts`).
- **Lien client et commentaires** (groupe « Atelier ») : *Lien client* fige le meuble affiché (sans les murs) en un
  modèle GLB en mètres, posé au sol, avec un résumé (dimensions, nombre de pièces, prix TTC du devis si on le veut),
  et donne une adresse publique `/s/<jeton>/` à envoyer au client (copiée, avec son QR code), révocable d'un clic.
  Sans compte, le client tourne le meuble en 3D, le **pose chez lui en réalité augmentée** depuis son téléphone
  (Scene Viewer sur Android, Quick Look sur iPhone avec un USDZ fabriqué dans la page ; sur ordinateur, un QR code
  ouvre la page sur le téléphone) et laisse des **commentaires**, attachés s'il le veut à un point du meuble (pastille
  numérotée). Dans l'éditeur, *Commentaires* les liste (le bouton s'entoure d'orange quand il y en a à traiter) :
  « Voir » marque le point dans la vue, on répond (le client lit la réponse sur sa page) et on coche « Traité ».
  Côté serveur : modèles `ShareLink` et `Comment` (migration `0002_sharing`), modèle GLB de 20 Mo au plus, messages
  limités (2000 caractères, 10 par adresse et par lien toutes les 10 minutes, 300 par lien), pages non indexées.
  - **Variantes pour le client** (un configurateur borné) : quand le projet a au moins deux configurations
    (Paramètres › Configurations, par exemple « Petit 600 » et « Grand 900 »), le lien peut les proposer toutes
    (huit au plus). Chacune est montrée à son tour, sans toucher au document ni à l'annulation, et figée avec son
    modèle 3D et le prix TTC de son devis. Le client passe de l'une à l'autre (modèle, dimensions, prix, réalité
    augmentée) et « Je choisis cette variante » écrit son choix dans un message. Serveur : modèle `ShareVariant`
    (migration `0005_production`), adresse `/s/<jeton>/variants/<n>.glb`.
- **Implantation de cuisine** (groupe « Cuisine ») : une cuisine entière le long d'un mur (I), de deux murs en
  angle (L) ou de trois (U), avec un îlot si on veut. Chaque mur est découpé en modules du commerce (600 d'abord, puis le plus grand de 300 à 900 qui tient, le
  reste en fileur) ; meubles bas (hauteur, profondeur, socle réglables) avec leurs façades (tiroirs et portes en
  alternance, tiroirs ou portes partout ; deux portes au-delà de 600), plan de travail débordant de 20 mm, meubles
  hauts au-dessus si on veut, et les murs. En L, l'angle est un angle mort fermé par deux fileurs, pour que portes et
  tiroirs s'ouvrent sans se heurter ; les meubles du mur B sont des caissons tournés de 90° ; avec un meuble d'angle, sa porte est la façade de son
  caisson, à côté du panneau d'angle. Tout arrive dans
  l'historique en une annulation et reste modifiable pièce par pièce ; les matières sont posées (caissons mélaminé
  blanc, fonds HDF, façades et plan de travail au choix), les murs vont sur le calque « Pièce », hors du débit, du
  devis et du fichier DXF.
  - **Sur la Pièce relevée** (« Murs : Pièce : mur X en mur A », proposé dès qu'il y a une Pièce) : longueurs et
    plafond viennent du relevé ; le mur B est celui d'avant le mur A (la pièce tourne à droite), le mur C celui
    d'après ; la cuisine est tournée et posée contre eux (les angles utilisés doivent être droits). Les meubles bas
    s'arrêtent à 5 cm d'une porte (deux plans de travail de part et d'autre), les meubles hauts aussi devant une
    fenêtre, et un plafond bas près du mur (retombée, rampant) les ôte ; le panneau dit ce qui a été évité.
  - **Angle** (L, U) : mort et fermé par deux fileurs, ou **meuble d'angle** (un caisson qui file dans l'angle, une
    porte de 45 cm et un panneau fixe dans l'angle).
  - **Électroménager** : l'**évier** sous la fenêtre du mur A (sinon sur ce mur, vers son premier tiers), le
    **lave-vaisselle** juste à côté (sa façade, sans caisson), la **plaque** pas sous une fenêtre ni au bout du plan —
    l'évier et la plaque choisis ensemble pour que le triangle avec le réfrigérateur suive ses conseils (1,20 à 2,70 m
    entre deux postes, mesurés au sol : dans un angle, la plaque ne tombe plus juste à côté de l'évier) —, avec le
    **four** sous elle (ou en **colonne**), la **hotte** et son conduit à la place du
    meuble haut au-dessus, la **colonne réfrigérateur** au bout libre (du mur A, du mur B en U). Le plan de travail
    est **découpé** pour l'évier et la plaque (usinages « Découpes », comme l'outil Découpes) ; les appareils vont
    sur le calque « Électroménager », hors débit et devis.
  - **Crédence** (jusqu'aux meubles hauts, ou 60 cm ; sous une fenêtre, jusqu'à son allège) et **plinthes**.
  - **Îlot** : face au mur A, centré, au **passage** voulu (110 cm proposés), ses meubles tournés vers le mur.
  - **Ergonomie**, dans le panneau : le **triangle** évier – plaque – réfrigérateur (4 à 7 m, chaque côté de
    1,20 à 2,70 m), le passage devant l'îlot (90 cm au moins, 1,20 m pour deux), la plaque contre une colonne ou sous
    une fenêtre, le lave-vaisselle loin de l'évier (`features/kitchen-layout.ts`, `features/kitchen-appliances.ts`,
    `features/room-runs.ts`, `document/kitchen-plan.ts`).
- **Plan de cuisine** (onglet Cuisine, groupe « Cuisine ») : une cuisine commence par son **plan vu de dessus**,
  comme un dressing. On choisit un modèle — droite, en L à gauche ou à droite, en U, **en G** (un mur B ou C et une
  **péninsule**, un retour libre au bout du mur A) ou **parallèle** (deux murs face à face, au passage voulu) —, avec ou
  sans **îlot** face au mur A (110 cm de passage proposés ; au milieu du mur, ou là où on le déplace dans la 3D — un de
  ses meubles poussé, déplacé ou écarté par Espacement emmène l'îlot entier, son plan de travail et sa plinthe, et le
  plan le garde là : `islandShift`, `islandMoved` de `document/kitchen-moves.ts` ; refusé contre un mur ou sur un autre
  linéaire ; ce décalage se tape aussi dans les Cotes du plan, « Décalage de l'îlot », 0 au milieu du mur A, en moins
  d'un côté, en plus de l'autre) ; les cotes des murs, la hauteur sous plafond, la matière des **façades** (seulement ce qui s'y prête : bois, mélaminé, MDF, HDF, stratifié, laque, verre — ni
  marbre, ni métal, ni fond, ni tasseau : `frontChoices`), les **façades de toute la cuisine**, dans leur carte « Façades » à part (avec la case **« Caissons en Répartition »** :
  chaque meuble posé, proposé ou refait devient aussitôt un caisson du dressing à sa place — étagères, cloisons, niches,
  tiroirs s'y règlent comme au dressing, le plan lui garde sa place, le plan de travail et la plinthe le suivent —
  aussi quand il est poussé le long de son mur dans la 3D (Déplacer) : sa place libre va là où il est
  (`caissonsMoved`, `document/caisson-follow.ts`). La matière des façades changée passe sur ses portes et ses façades
  de tiroirs, sauf sur une façade dont la matière a été choisie à la main (`withCaissonsFacing`). Il
  garde tout ce que son meuble avait : évier, plaque, four et leurs découpes, et pour l'habillage de réfrigérateur ses
  côtés et son réfrigérateur autour de son caisson (`heldUnits`) ; une colonne reste sans plan de travail. **Ses
  côtés descendent au sol comme ceux du meuble**, entaillés à l'avant sur la hauteur du socle pour laisser passer la
  plinthe de son linéaire : l'entaille est posée pour le noyau seulement, comme celle des caissons du plan
  (`caissonKickNotches`, `ExtrudeFeature.notch`, `document/kick-notches.ts`), sur ses panneaux « Côté… » ; sans plinthe
  sur le linéaire, pas d'entaille. Un caisson converti quand ses côtés s'arrêtaient au-dessus de la plinthe les
  retrouve jusqu'au sol dès que la cuisine est refaite (`withCaissonsFollowing`). Sur la bande, l'habillage de réfrigérateur aménagé reste dessiné en habillage, la
  face de son caisson entre ses côtés, au-dessus du réfrigérateur ; « Meuble choisi » le nomme et « Remettre le meuble
  d'origine » remet l'habillage, pas un bas deux portes (`heldModel` reconnaît les appareils).
  **Le caisson d'un évier garde ses deux traverses** à la place du dessus — toutes deux sur chant, 10 cm, au ras du
  haut des côtés : le meuble d'évier du plan a d'office sa traverse avant debout, la cuve a toute la place entre les
  deux (`sink-rails-edge` ; un autre meuble à traverses garde celle de devant à plat, `sink-rails`) — et n'a ni dessus ni fond : son dessus est ouvert (`openTop`) et les
  traverses sont un équipement de sa niche (`sink-rails`, `features/accessory-parts.ts`, hors de la liste des
  accessoires à choisir), refait avec lui à toute largeur. De même un meuble à traverses sans étagère.
  **Un caisson aménagé supprimé dans la 3D** (ses panneaux, ou lui entier) refait la cuisine : ni plan de travail ni
  plinthe ne restent à sa place (`withDeletedFreed`).
  Dans « Voir » un linéaire, un caisson aménagé a **sa propre cote** dans la chaîne du bas (ou du haut), comme un
  meuble (`runDims`) ; choisi, il est **entouré en laiton** sur la bande. **L'habillage de réfrigérateur a sa cote de
  hauteur**, à côté de lui : tapée (ou sa « Hauteur » dans « Meuble choisi »), ses côtés montent ou descendent et son
  caisson du dessus prend ce qui reste au-dessus du réfrigérateur, aménagé ou non (`withSurroundHeight`). **Chaque
  colonne a sa cote de hauteur** de même, sur sa face (aménagée : son caisson refait à cette hauteur) ; à gauche, après
  le plan de travail, **l'espace sous les hauts** (55 cm d'habitude ; tapé, ou « Entre le plan de travail et les hauts »
  dans les Cotes du plan : `wallGap`, de 40 à 90 cm) et la rangée haute, **ce qui reste au-dessus d'elle jusqu'au
  plafond**. Une colonne ou un habillage aménagés gardent la rangée haute libre au-dessus d'eux, comme une colonne :
  un meuble haut n'y est plus posé. **La casquette se choisit sur la bande** d'un clic : sa sorte, sa hauteur, sa
  profondeur (tapées, Entrée) et « Supprimer la casquette » (ou Suppr), pour toute la cuisine. Le bouton **« Cacher la
  pièce et les murs »** de la colonne de la vue (groupe « Voir dedans ») cache ses murs, son sol et son plafond, comme
  la case « Pièce (murs) » du menu Affichage.
  **Ses façades restent celles du meuble** : les façades de tiroirs en applique devant le caisson
  (`mount: "overlay"`), chacune à sa hauteur (`NicheFeature.shares`, comme `drawerShares` : deux tiroirs et un
  casserolier restent deux tiroirs et un casserolier), et les poignées percées sans être dessinées en volume, comme
  sur les façades d'un caisson du plan (`bareHandles`, portes et tiroirs) ; les portes étaient déjà aux mêmes cotes.
  Un meuble d'angle et la casquette restent des caissons simples. La même case est au-dessus des cartes
  d'« Ajouter des meubles » ; « Vider le linéaire » enlève aussi les caissons de ses places (`withRoomsLeft`) :
  `asCaissons`, `withCaissonsPlaced`) — pose (en applique ou
  encastrées), style (plate, à cadre, rainurée, à lattes, vitrée), poignées (avec, sur profil gorge, sans), couleur de
  laque (portes et façades de tiroirs seulement), épaisseur (10 à 40 mm), jeu entre deux façades (0 à 6 mm) et, comme
  pour les tiroirs, le jeu de chaque bord — dessus, dessous, côté gauche, côté droit (0 à 10 mm, sinon la moitié du jeu ;
  `edges`, suivi aussi par les portes et les tiroirs des caissons en Répartition, même déjà posés, quand la cuisine
  est refaite : `withFrontLookOnCaissons`) : `frontLook`,
  `app/kitchen/kitchen-front-fields.ts` ; le style ou les poignées donnés à un meuble seul dans la 3D passent avant —, la profondeur
  du plan de travail (64), des caissons bas et des colonnes (58, `BASE_DEPTH`, au plus le plan de travail moins les
  façades) et des hauts (35), la hauteur du plan de travail (90) et les matières. « Créer le plan » pose une esquisse
  au sol « Plan de la cuisine », découpée en **linéaires** (un par mur, un pour la péninsule, un pour l'îlot) séparés par
  leurs côtés, comme les zones du Plan de dressing dont elle reprend les murs (`document/kitchen-plan-shapes.ts`). À
  chaque angle, on choisit le mur qui passe — il va jusqu'au mur et l'angle est à lui —, l'autre s'arrête contre lui.
  Son panneau de réglages est rangé en **cartes** : Modèle, Cotes, Matières et finitions, Pour « Proposer une cuisine »
  (« Créer le plan » reste dehors, toujours visible). Le plan posé, **chaque linéaire est une carte** comme une zone
  du dressing (`zoneCard` de `ui/panel-close.ts`) : son nom et sa longueur, « Voir » et « Aménager » dans son titre, et
  dedans ses meubles et la place libre ; un clic sur le titre la plie.
  - **Angles** (`document/kitchen-corners.ts`, `app/kitchen/kitchen-corner-choice.ts`) : chaque angle a sa solution, choisie
    dans l'éditeur de linéaire (bloc « L'angle », chaque solution dessinée vue de dessus), dans l'onglet « Angles » de
    Meubles de cuisine, ou dans « Modifier le plan ». **Angle mort** fermé par deux fileurs ; **meuble d'angle à
    étagère**, panneau devant l'angle et porte de 45 cm, sur le mur qui passe, à **10 cm du mur de l'angle** pris sur
    sa partie fixe (62 cm de fixe deviennent 52 ; la porte ne bouge pas, `CORNER_WALL_GAP`) — de même pour LeMans et
    Magic Corner ; la porte de ces meubles d'angle (et du haut d'angle à porte), comme chaque vantail d'une porte
    pliante (L, carrousel, haut d'angle en L), est la **façade de son caisson**, sur
    une partie de sa largeur seulement (`FrontsFeature.span`), modifiable dans Façades : le plan garde son style, et le
    sens d'une porte d'angle (`cornerSizes.look`, `wallLook`, par `document/kitchen-sync.ts`) ; sous la bande du linéaire, une cote donne la largeur entière du meuble d'angle (« angle ✓ 97,2 cm ») ; cliqué sur la bande, il
    se **supprime** comme un meuble (Suppr ou « Supprimer le meuble d'angle ») : l'angle redevient un angle mort, et en
    haut, plus de haut d'angle ; **meuble d'angle LeMans**, même
    caisson, deux plateaux pivotants (sur le calque « Quincaillerie », hors débit et devis) ; **Magic Corner**, même
    caisson, deux paniers derrière la porte et deux au fond de l'angle qui viennent devant à l'ouverture ; **meuble
    d'angle en L 90 × 90**, un caisson sur chaque mur et une porte pliante ; **caisson d'angle en L** (`lcase`), un seul
    caisson en L sur les deux murs, bâti planche par planche (`lCorner` de `document/kitchen-shaped.ts`) — dessous,
    étagères (une d'origine, de 0 à 4 dans « L'angle », − / +) et dessus en L, une « Cloison au coin » à cocher entre
    ses deux bras (ses étagères alors coupées en deux), un fond de 3 mm contre chaque mur, un côté au bout de chaque bras qui descend au sol,
    entaillé pour la plinthe ; comme au meuble en L, sa porte pliante (un battant devant chaque bras, qui s'ouvre à plat, à 180°), sa
    plinthe d'angle et le plan de travail sont ceux des linéaires, et la bande donne sa largeur entière et celle de sa
    porte, qui se change d'un clic (le bras suit) ; **carrousel**, le même L avec deux
    plateaux tournants (trois quarts de cercle) dans l'angle ; **en biais**, un pentagone sur les deux murs (90 × 90)
    à porte à 45°, sa plinthe en biais et un triangle de plan de travail devant lui. Plateaux et paniers s'achètent (Kesseböhmer…) : sur le
    calque « Quincaillerie », hors débit et devis. Le meuble d'angle choisi se bâtit même sur un linéaire
    encore vide, et la bande de face le dessine. Ses cotes se règlent : la **porte** du meuble d'angle (30 à 60 cm)
    ou le **côté du L** depuis le mur. **En haut**, chaque angle reçoit aussi, au choix, rien, un **haut d'angle à
    porte** (panneau devant l'angle et porte de 30 cm, sur le mur qui passe ; un fileur sur l'autre), un **haut
    d'angle en L** (60 × 60), porte ou côté réglables, ou un **caisson haut d'angle en L** (`lcase`), comme celui du
    bas : un seul caisson en L bâti planche par planche (`lCorner`, ses côtés du bas des hauts au dessus), étagères en
    L (deux d'origine), un fond contre chaque mur, sa porte pliante ouverte à plat ; les hauts des deux murs s'arrêtent
    contre lui. Avec une **casquette en caissons**, au-dessus d'un caisson haut d'angle en L se pose un **caisson de
    casquette en L** (`capUnitSpans` de `document/kitchen-cap.ts`), aussi profond que les autres (58 cm), ses bras
    allongés d'autant pour que sa porte pliante soit aussi large que celle du dessous.
  - **Réglages de l'Implantation** : le plan a aussi le **socle**, l'**épaisseur du plan de travail**, la
    **crédence** et les **plinthes** (bâtis), le **retour du plan aux bouts libres** (le côté qui se voit d'un
    linéaire, d'une péninsule ou d'un îlot couvert jusqu'au sol dans la matière du plan, là où les meubles vont
    jusqu'au bout ; au choix le plan passe par-dessus, le retour monte par-dessus le bout du plan, ou les deux se
    rejoignent en coupe d'onglet à 45°). Le plan de travail suit le caisson : contre une colonne ou une place
    libre, il s'arrête au flanc du meuble, pas sur le fileur à côté. La crédence d'un mur qui s'arrête contre un
    autre va jusque dans l'angle, contre celle du mur qui passe ; sous la hotte, elle monte jusqu'à elle,
    d'un seul morceau (son contour découpé, dessiné debout). La case **Crédence seulement sous la hotte** ne la met
    que là, de la largeur de la hotte, du plan de travail jusqu'à elle. Les **joues de finition aux bouts libres**
    (case) couvrent, dans la matière des façades, le côté qui se voit de la dernière colonne et du dernier meuble
    haut d'un linéaire (pas celui d'un meuble haut contre une colonne ; celui d'un bas est laissé au retour du
    plan). La **casquette des meubles hauts** (Aucune, Plate ou En caisson ; sa **profondeur** contre le mur, la même partout —
    58 cm, comme les colonnes : un seul morceau sur les hauts et les colonnes ; 0 : celle de chaque meuble dessous plus le
    débord (`capDepth`, aussi celle des caissons à porte relevante) — ; son épaisseur ou sa hauteur, son
    débord, 38, 80 et 30 mm d'habitude ; en caisson, de 4 à 60 cm de hauteur) est posée à plat sur le haut des meubles hauts, des sur-hottes, des fileurs
    hauts, des meubles d'angle hauts et des colonnes, dans la matière des façades : elle déborde devant les façades et
    aux bouts libres (par-dessus la joue de finition), s'interrompt à la hotte, à la place libre et là où la
    profondeur change (une colonne a son morceau), est coupée au droit d'un côté de meuble au-delà d'un panneau brut
    (280 cm) et s'arrête, dans un angle, au bord de la casquette du mur qui passe. En caisson : un dessus, un bandeau
    devant et un bout à chaque bout libre. Elle prévient quand une porte relevante dessous ne peut plus se lever et
    quand le plafond est trop bas (`document/kitchen-cap.ts`). **Caissons à porte relevante** (sur-meubles) : sur chaque
    meuble haut et chaque bras d'un meuble haut d'angle, droit ou en L (pas la hotte, un fileur ; pas une colonne ni
    l'habillage de réfrigérateur, qui montent eux-mêmes jusqu'en haut des caissons — même réglés à une hauteur, quand
    elle arrive au haut des meubles hauts ; aménagés, leur caisson refait avec eux (celui de l'habillage, au-dessus du réfrigérateur), et redescendus
    sans les caissons : `itemSize` et `withCaissonsFollowing`), un caisson de sa largeur,
    de la « Profondeur des caissons » (58 cm d'habitude, comme les colonnes, de 30 à 80, contre le mur : il avance devant un haut de 35 ; celui d'un
    angle aussi, sur le linéaire qui passe : sur l'autre, les caissons commencent au-delà de sa porte, un caisson qui n'y
    tient plus étant omis), de la « Hauteur des caissons » choisie (35 cm d'habitude, de 25 à 60), sa porte se levant — celle du caisson d'angle
    en deux volets, **relevante pliante** (`fold` des façades : « Volet haut » et « Volet bas », le bas plié contre le haut
    en montant, son bord bas le long de la façade, une poignée sur le volet bas, une ferrure de porte relevante pliante au
    devis) ; sur la bande, chaque caisson est dessiné au-dessus de son meuble haut : un clic le choisit, « Ôter ce caisson »
    (ou Suppr) l'enlève de ce meuble seul (`capSkip` du plan, `capUnitSpans`), « Remettre les caissons de casquette » les
    remet tous ; **clic droit › Modifier** sur un caisson de casquette le change en caisson en Répartition à sa place
    (le plan ne le refait plus : `capSkip`, `capUnitOf`) et ouvre son panneau — cases, portes, étagères, niches comme les
    autres caissons ; il reste alors où il est, sans suivre le meuble haut dessous — choisi dans la 3D, sa barre du bas
    a son nom, ses cotes L, H, P (un clic ouvre sa Répartition), « ✥ Déplacer » (il glisse le long de son mur et
    s'arrête contre ses voisins, Maj : librement), « ⧉ Dupliquer » (le même, avec son intérieur, posé à sa droite :
    `withLooseDuplicated`), « Cacher », « Isoler », « ✕ Supprimer » (`selectedLooseHeld`, `app/cabinet-drag.ts`) ; sous un
    plafond trop bas, pas de caisson là et un mot (`capUnits`). Un « Panneau entre hauts et caissons » (0 : aucun ; 1,8 cm
    pour un panneau de finition, jusqu'à 5) se pose sous chaque caisson, de sa largeur, du mur au nu de sa porte, pris sur
    sa hauteur : le haut des caissons et des colonnes ne bouge pas ; sur la bande, ce panneau choisit la casquette, son
    épaisseur se change sous la bande (« Panneau dessous »). Pour poser un caisson à la main : « Casquette
    relevante » (sur un meuble haut) et « Casquette sur colonne » (58 cm de profondeur toutes deux, comme les colonnes) dans les meubles hauts du
    catalogue se posent **sur** le meuble choisi, à sa hauteur, le suivant à côté (`above` de `document/kitchen-catalog.ts`),
    même quand le projet a un Plan de cuisine ; choisies dans un linéaire du plan, elles mettent la casquette du plan en
    caissons à porte relevante, de leur hauteur et de leur profondeur (`capUnits` de `app/kitchen/kitchen-catalog-view.ts`).
    L'**aspect du plan de travail** se choisit dans l'Apparence (marbres et pierres, Dekton, bétons, bois, chacun sur sa vignette)
    pour le plan et la crédence, la matière restant celle du débit et du devis : les deux se choisissent dans **un seul champ**, « Plan de travail » —
    fermé, il montre l'aspect et, dessous, « devis : » la matière ; ouvert, la matière en tête puis les aspects (`lookPicker`, `first` et `note`). Et ce que « Proposer une cuisine » met : les **façades des bas**
    (tiroirs et portes en alternance, tiroirs partout, portes partout), les **meubles hauts**, l'**électroménager**,
    la **colonne réfrigérateur** et le **four en colonne** (la plaque seule dessous ; la colonne four à côté du
    réfrigérateur, au bout libre ; ses deux portes, sous le four et au-dessus, sont ses façades sur une partie de sa
    hauteur, `FrontsFeature.rise`, la haute s'ouvrant comme choisi, relevable comprise). Toute porte d'un caisson de
    la cuisine est ainsi une façade, modifiable dans Façades ; seul le meuble en biais, bâti planche par planche, garde
    une porte en planche.
  **Aimant sur la pièce** : dans un projet qui a une Pièce relevée, un plan neuf s'y pose de lui-même — son mur A sur le
  mur qui le déplace le moins, ses cotes celles des murs —, pour qu'aucun meuble n'entre dans un mur ; une autre forme
  reprend ses cotes sur ses murs ; « Cotes tapées ici » le libère pour la visite (`planOnRoom`,
  `document/kitchen-room-fix.ts`). « Mur A dans la pièce » pose le plan sur la Pièce relevée :
  cotes et plafond en viennent, ses portes, fenêtres, prises et retombées sont marquées sur le schéma, les meubles bas
  laissent les portes libres, les hauts les fenêtres, et un plafond bas ôte les hauts (`document/kitchen-plan-room.ts`).
  **Murs hors d'équerre** : un mur B ou C qui fait avec le mur A un angle relevé jusqu'à 5° de l'équerre est pris (les
  autres assistants le refusent toujours). Les meubles restent d'équerre au mur A, comme les pose un cuisiniste. Un mur
  qui s'ouvre laisse un jour derrière ses meubles, qui grandit jusqu'au bout : le panneau dit sa cote, plan de travail et
  crédence à scribe, joue ou fileur à scribe au bout. Un mur qui rentre fait avancer son linéaire juste assez pour que
  le bout ne touche pas le mur, et les meubles du mur A partent de son devant ; le jour est alors dans l'angle
  (`skewShift`, `skewNotes` dans `document/kitchen-plan-shapes.ts`, `skew` de `features/room-runs.ts`).
  - **Le plan et la 3D restent d'accord, dans les deux sens** (`document/kitchen-sync.ts`) : le plan refait la cuisine
    quand il change ; et un meuble qu'il a fait, changé dans la 3D — sa largeur sous la vue ou dans ses propriétés, une
    cote tapée, Prolonger élément, Déformer — change le plan : la largeur, la profondeur (et la hauteur d'un haut ou
    d'une colonne) de son meuble du linéaire, la porte ou le côté d'un meuble d'angle, bas ou haut. La cuisine est alors
    refaite avec lui dans la même annulation : les voisins se placent, fileurs et plan de travail suivent. Un clic sur
    un angle de la bande de face ouvre ses réglages.
  - **Ce qu'on change sur un meuble dans la 3D, le plan le garde** (`document/kitchen-keep.ts`, `KitchenRunItem.keep`) :
    réglages de son caisson (épaisseur, fond, socle, construction, traverses), de ses façades (pose, jeu, épaisseur,
    charnières, parts des tiroirs), ses étagères et cloisons, ses poignées ôtées, la matière de chacune de ses pièces et
    son nom ; la cuisine refaite le refait ainsi. On compare le meuble à ce que le plan en ferait : ce que le plan change
    lui-même (le socle de toute la cuisine…) n'est pas un choix du meuble, et un réglage remis comme le plan le fait
    est oublié. Seule sa rotation ne se garde pas : un meuble de linéaire regarde toujours la pièce.
  - **La bande et la 3D montrent le même meuble** (`app/kitchen/strip-hover.ts`) : survoler un meuble de la bande
    éclaire son caisson et ses façades dans la 3D ; survoler un caisson du linéaire dans la 3D cerne son meuble sur la
    bande — un meuble d'angle et un caisson de casquette aussi, et un caisson en Répartition rencontré par son esquisse.
  - **Chaque meuble garde sa place** (`features/kitchen-run-absorb.ts`) : un meuble élargi, rétréci, ajouté ou collé avant
    une place gardée libre prend sa largeur sur elle — elle rétrécit ou grandit d'autant, ce qui est après elle ne bouge
    pas. **Rien ne sort du linéaire** : un changement qui en ferait sortir un meuble, ou un caisson en Répartition, est
    refusé avec la raison (un caisson en Répartition compte comme un meuble : il n'est plus perdu en silence).
  - **Un caisson que le plan avait perdu** (`document/caisson-lost.ts`) retrouve sa place là où il est dans la 3D, à
    sa largeur réelle, dès que la cuisine est refaite, si cet endroit est libre sur son mur ; sinon « À revoir » le
    dit. **Sorti de son mur** (Coller par face, Déplacer), un caisson revient à sa place, avancé de ce qu'il a fait le
    long du mur, comme un meuble du plan.
  - **La longueur d'un caisson changée dans la 3D** (Prolonger élément, l'outil Répartition) passe à sa place dans le
    linéaire (`caissonsResized`), le vide gardé après lui prenant la différence ; refusée si elle ferait sortir un
    meuble (le caisson reprend alors sa largeur).
  - **Une modification faite sur une pièce d'un plan reste la sienne** (`handWork`, `document/kitchen-floor.ts` ;
    `document/sketch-extrusion.ts`) : une façade, un côté, une planche déformés, poussés, tournés, alignés ou
    déplacés seuls — ou percés, chanfreinés, usinés — le restent quand le plan refait la cuisine ou la Répartition :
    sur la même pièce du même meuble, refaite. Une pièce cachée le reste aussi. Miroir, la copie liée et les copies de
    Déplacer refusent une pièce d'un plan, en disant où faire (`document/plan-owned.ts`) : une copie partirait avec
    l'original refait — pour un autre meuble pareil : « ⧉ Dupliquer », Ctrl + C / Ctrl + V sur la bande. Un meuble du
    plan n'a plus « ↻ » ni le glisser libre (Maj) : il regarde toujours la pièce, le long de son mur. La hauteur (d'un
    haut, d'une colonne) et la profondeur d'un caisson en Répartition changées dans la 3D passent au plan.
  - **Verrouiller** (clic droit sur une pièce dans la 3D, sur une porte, un tiroir, ou sur un meuble de la bande ;
    `document/locks.ts`) : un meuble — ordinaire ou caisson en Répartition, verrou gardé par son meuble du linéaire —
    ou une pièce verrouillés ne bougent plus. Déplacer, Coller par face, Aligner, Tourner, Déformer, Étirer, Miroir,
    Réseau, la suppression, sa largeur ou sa place changées sur la bande, Resserrer et la cuisine refaite qui le
    pousserait sont refusés en le nommant (`Editor.change`), jusqu'à « Déverrouiller ». Un cadenas le marque sur la
    bande.
  - **Sélectionner tout pareil** (clic droit ; `document/same-kind.ts`) : les pièces de la même sorte que celle
    cliquée — portes, façades de tiroirs, plinthes, fileurs, plans de travail… (sa famille et le premier mot de son
    nom) —, de ce mur ou de tout le projet, choisies d'un coup pour leur donner une apparence, une matière, les cacher.
  - **Le navigateur par mur** (`groupByWall`, `ui/body-kinds.ts`) : les pièces d'un plan de cuisine dans un dossier
    par mur (« Cuisine — Mur A », « Cuisine — Îlot ») ; dedans, ses meubles comme avant, et ses pièces seules — plans de travail,
    plinthes, fileurs — dans un dossier par sorte. Un clic sur un dossier prend tout ce qu'il contient.
  - **Les joints des tiroirs** (`document/front-joints.ts`) : deux voisins dont les joints des façades de tiroirs
    tombent à quelques millimètres l'un de l'autre (1,5 à 30 mm) sont signalés sous « À revoir » de la bande, avec
    « Aligner sur … » : la même répartition des tiroirs, quand ils en ont autant sur la même hauteur.
  - **Tirer le joint d'un tiroir** (`app/drawer-joint-drag.ts`) : une façade de tiroir seule choisie (d'un caisson en
    Répartition ou d'un meuble) a une poignée ⇕ sur le joint sous elle ; tirée, les deux façades autour se partagent
    la différence (au mm, Maj : au cm), leurs hauteurs affichées en direct, les autres restent ; pas sous 6 cm.
  - **La barre d'une finition** (`app/kitchen/trim-bar.ts`, `document/trim-settings.ts`) : un plan de travail, une
    plinthe ou un fileur posé, choisi seul dans la 3D, a sa barre en bas de la vue, comme le caisson. Plan de
    travail : son épaisseur, les retours aux bouts libres, « Ôter de ce mur ». Plinthe : sa hauteur, son retrait,
    « Ôter de ce mur ». Fileur : sa largeur. Tapé, Entrée : la cuisine est refaite.
  - **Mettre un appareil sur un autre meuble** (clic droit sur l'appareil, puis clic sur le meuble ;
    `document/appliance-swap.ts`) : un évier, un four… fait par le plan change de place avec le meuble cliqué sur
    son linéaire (son meuble, sa découpe, son caisson vont avec) ; un appareil posé à la main glisse au milieu du
    meuble cliqué, sa découpe avec lui, et celui qui y était prend sa place. Un autre mur : refusé, en disant pourquoi.
  - **Un appareil qui ne tient plus** (`document/appliance-fit.ts`) : plus large que son meuble (le meuble rétréci),
    il est signalé sous « À revoir » de la bande avec le modèle de sa famille qui tient — le sien d'abord, en une
    autre largeur — et, posé à la main, « Prendre ce modèle ».
  - **Déplacer un caisson dans la 3D** (`app/cabinet-drag.ts`, meuble ou caisson en Répartition, choisi) :
    - **pris par lui-même** : appuyé sur le caisson choisi, il suit le pointeur dès qu'il a bougé de quelques pixels
      (la vue ne tourne pas), posé au lâcher, Échap le rend ; un simple clic choisit toujours une de ses pièces, un
      appui ailleurs tourne la vue ; ce qui est dedans (le réfrigérateur d'un habillage, un four de colonne) ne le
      gêne pas, il va avec ;
    - **la place libre de chaque côté** — pour un meuble d'un plan, celle que le plan lui garde (la place d'un appareil
      sans corps compte) — est écrite dans la 3D, au milieu de chaque vide (`app/kitchen/room-labels.ts`),
      en direct pendant le glisser (aimant contre le voisin et au milieu) ; **cliquée**, elle se tape : le caisson
      glisse pour qu'il en reste autant ;
    - **les flèches ← →** le poussent de 1 cm le long de son mur (Maj : 10 cm), dans le sens de la flèche à l'écran ;
    - **un double-clic sur un de ses côtés** le colle contre ce qu'il y a de ce côté (voisin, mur) ;
    - **lâché sur un autre meuble de son mur**, ils **échangent** leurs places ; **avec Ctrl**, il **s'insère** entre
      deux, ceux d'après s'écartent s'il reste de la place plus loin ; **tiré au-delà d'un angle**, il **passe sur le
      mur d'à côté**, contre l'angle, sa place d'avant restant libre (`document/unit-moves.ts`,
      `app/kitchen/unit-drop.ts`) — la poignée dit ce qui se fera ; le plan refait la cuisine, chaque caisson suit.
      Rien ne sort du linéaire (refusé avec la raison), un meuble verrouillé ne bouge pas.
  - **Le travail d'atelier tient sur une Répartition refaite** (`document/sketch-extrusion.ts`) : perçages, chanfreins,
    congés et usinages posés sur ses panneaux passent au panneau refait à leur place (même sorte, même rang), avec
    leur matière, leur nom et leur état caché — une zone de dressing allongée, un caisson élargi les gardent.
  - **Un perçage suit son panneau** (`anchor` de `HoleFeature`, `features/builders.ts`) : l'outil Perçage garde la
    boîte du panneau au clic ; le panneau déplacé (sa zone, son caisson glissé) ou allongé, le perçage va avec le bout
    dont il était le plus près, comme les usinages (`features/machining-follow.ts`). Un perçage fait avant ne l'a pas :
    reposez-le une fois pour qu'il suive. La hauteur
    (d'un haut, d'une colonne) et la profondeur d'un caisson en Répartition changées dans la 3D passent au plan.
  - **Un numéro qu'un plan cite encore n'est pas redonné** (`uniqueId`, `document/operations.ts`) : la Répartition
    d'une zone de dressing, ses planches, ses surmeubles, le caisson d'un linéaire, même supprimés — une autre pièce
    qui prendrait ce numéro serait prise pour eux par le plan, puis déplacée ou supprimée.
  - **Le Plan de dressing et la 3D restent d'accord** (`document/dressing-sync.ts`) : la Répartition d'une zone ou ses
    surmeubles, déplacés dans la 3D ou leur longueur ou hauteur changée hors du plan, sont refaits tout de suite à leur
    place et à leurs cotes, avec les planches de la zone ; ce qu'on y a mis reste.
  - **Les caissons en Répartition aussi** (`app/kitchen/held-drag.ts`) : survol relié, place libre tapée (0 : aucune, contre le voisin ; plusieurs choisis ensemble : autour du groupe, qui glisse d'un bloc, `app/kitchen/group-slide.ts`) autour du
    caisson choisi, copier-coller (le meuble dont il est fait, à ses cotes, refait en caisson ; pas son aménagement fait à
    la main), « ✥ » et « ↔ » dans la 3D (sa place dans le linéaire glisse ou s'élargit, le caisson refait), ses cotes L, H (en haut
    seulement) et P dans la barre du bas de la vue, à cliquer pour les taper (`app/drivers-3d.ts`), son nom à cliquer pour le renommer, « ⧉ Dupliquer »
    (avec son intérieur, juste après lui : `withHeldDuplicated`), « Cacher », « Isoler » et « ✕ Supprimer » dans la même barre, « Cacher :
    Hauts ».
  - **Un meuble poussé le long de son mur** dans la 3D (Pousser, Déplacer, Coller par face) y reste : le linéaire garde la place libre
    qu'il laisse, un « Espace libre » de sa rangée devant lui, hachuré sur la bande et compté dans la place libre
    (`document/kitchen-moves.ts`) ; l'espace gardé qui suit le dernier meuble poussé rétrécit d'autant (ou grandit),
    de sorte que le plan de travail et la plinthe le suivent même collé contre un autre meuble. Les meubles poussés ensemble gardent leurs écarts. Le linéaire les liste dans
    « Place libre » → « Espaces gardés », chacun à sa largeur tapée ou supprimé (ses meubles se resserrent) ; en bas,
    « Plan dessus » y fait passer le plan de travail et la crédence comme sur un meuble (`topped`). Une colonne
    (ou un habillage de réfrigérateur) remise là où un « Espace libre » est gardé en haut le prend : ce qu'il en reste de
    chaque côté reste gardé, les hauts d'après restent où ils étaient (`keptBesideColumns`). Un linéaire
    **vidé** oublie où allait son reste : son premier meuble se pose là où le plan le met de lui-même, contre l'angle. Une
    **colonne au bout du mur** (le linéaire la garde contre le bout, le reste entre elle et son voisin) poussée contre ce
    voisin y reste aussi : le reste passe derrière elle en espace gardé, et la plinthe et la joue de finition s'arrêtent
    à elle ; poussée à moitié, le reste est partagé devant et derrière. Poussé dans
    son voisin ou au-delà du mur, le plan ne peut pas le dire et ne change pas. Des meubles poussés avant que le plan
    ne les suive : le linéaire le signale, et « Garder leurs places » les reprend.
  - **L'électroménager posé à la main** (« Électroménager ») se voit sur la bande du linéaire devant lequel il est, en
    sombre, là où la 3D l'a (`document/kitchen-hand-appliances.ts`). Quand la cuisine est refaite, ce qui a été fait à
    la main sur ses pièces — la découpe du plan de travail sous une plaque ou un évier, une face tirée d'un fileur — est
    remis sur la pièce du même nom, avec son nom et son apparence.
  - **Voir un linéaire isolé**, comme un mur du Plan de dressing : « Voir » dans la liste des linéaires (ou « Voir mur A
    isolé » dans l'éditeur) ne garde dans la vue que ce que le plan a fait pour lui, vu de face, avec **ses cotes**
    (`document/kitchen-run-dims.ts`, `app/kitchen/kitchen-run-dims-view.ts`) : en bas la chaîne des largeurs — meubles,
    colonnes, fileurs, places libres, angles — et la longueur du mur ; en haut celle des meubles hauts ; à gauche la
    hauteur du plan de travail, la rangée haute et le plafond. **Un clic sur une cote la change** dans la
    **calculatrice** qui s'ouvre à côté d'elle (pavé, + − × ÷, parenthèses, unités : « 360 − 2 × 60 », « 1,2 m + 15 cm » ;
    une valeur refusée y dit pourquoi, `app/dim-editor.ts`, `ui/calculator.ts`)
    (`document/kitchen-dim-edit.ts`) : la largeur d'un meuble (refusée s'il ne tient plus, avec le plus large possible ;
    un appareil garde ses largeurs), la porte ou le côté d'un meuble d'angle, bas ou haut, la longueur du mur, la
    hauteur du plan de travail ou sous plafond (pas celles qui viennent de la Pièce) ; un fileur ou une place libre se
    calculent. La cuisine est refaite d'un coup. L'isolement tient quand la cuisine est refaite ; ouvrir
    un autre mur le montre à son tour ; « Tout montrer » rend tout (`app/zone-view.ts`). La vue seulement.
  - **Agir sur la bande** (`app/kitchen/kitchen-strip-actions.ts`) : ce qui est choisi sur la bande — un meuble (ou
    plusieurs, Maj + clic), un appareil posé à la main, le plan de travail — se règle sans ouvrir un volet.
    - Une **barre sous la bande** : « ← » et « → » (un cran dans sa rangée), « Dupliquer » (une copie juste après, si
      elle tient), « Supprimer ».
    - Le **clavier**, la bande ayant la main : Suppr supprime, Ctrl + D duplique, ← et → déplacent d'un cran.
    - Le **clic droit** sur un meuble : Dupliquer, Copier, Coller après lui, Un cran à gauche ou à droite, Supprimer.
    - **Copier-coller d'un mur à l'autre** : Ctrl + C sur le meuble choisi, Ctrl + V sur la bande d'un linéaire (le même
      ou un autre) le colle après le meuble choisi, sinon au bout de sa rangée — s'il y a la place.
    - **La place libre autour du meuble choisi** est écrite de chaque côté de lui sur la bande : cliquée, elle se tape
      dans la calculatrice et le meuble glisse d'autant, les autres où ils étaient (`app/kitchen/kitchen-strip-edit.ts`).
    - Un **appareil posé à la main** (Électroménager), cliqué sur la bande, se supprime avec la découpe du plan de
      travail faite pour lui (`document/appliance-remove.ts`).
    - Le **plan de travail**, cliqué, se supprime pour ce linéaire (ni plan ni découpes ; la crédence reste) et se remet
      par « Remettre le plan de travail ». La bande le dessine là où il est : au-dessus des meubles. Il **suit
      toujours les caissons** : un caisson supprimé l'emporte avec lui, et un caisson posé sur un linéaire dont le plan
      de travail ou la plinthe avaient été ôtés les y remet (`withFollowing` de `document/kitchen-floor.ts`). **Seul ce
      qui est posé apparaît** : un morceau de plan de travail (et son retour au bout libre) ne se fait que sur un meuble,
      un caisson aménagé ou un meuble d'angle ; un fileur du reste ne se met qu'à côté de l'un d'eux, au bout de son
      tronçon (un mur, un angle, une ouverture, le bout libre), jamais entre deux meubles — une colonne rétrécie ou
      déplacée laisse là une place libre, hachurée comme les autres, pas un fileur qu'on n'a pas demandé — ni entre deux
      places gardées libres ; en haut aussi, une place étroite est libre et hachurée ; un linéaire qui n'a que des places libres ne bâtit que son mur (`fillRun`,
      `worktopSpans`). Un
      **meuble d'angle seul** sur un linéaire sans autre meuble a lui aussi son plan de travail et sa crédence ; sauf
      s'ils sont ôtés dans le même changement.
    - Un meuble ajouté ou dupliqué qui pousserait un autre hors du linéaire est refusé, avec la place qui reste.
    - **Aligner sur le bas** (un meuble haut choisi ; aussi au clic droit) : son bord gauche vient au-dessus de celui
      du meuble bas qu'il recouvre le plus, sinon leurs bords droits, sinon il s'aligne sur le meuble bas suivant. Le
      décalage se fait par de la place gardée libre en haut, mise avant ou après lui ou reprise à celle qui s'y
      trouve ; refusé quand un meuble haut n'aurait plus sa place (`features/kitchen-run-align.ts`).
  - **Dans la 3D**, la barre du caisson choisi a « ✥ Déplacer » (glisser le long du mur, aimanté aux voisins, aux murs
    et au bout du plan ; un clic puis un clic sur une face ou un coin l'y colle), « ↻ », et maintenant
    « ⧉ Dupliquer » (Ctrl + D) — le même juste après lui sur son linéaire quand le Plan de cuisine l'a fait, sinon sa
    copie **juste à côté de lui** (à sa droite d'abord) avec ses façades et ses matières, **les caissons qui sont dans
    le chemin poussés** de sa largeur (chacun d'autant que nécessaire : un écart entre deux absorbe la poussée) — un
    meuble du Plan de cuisine aussi, le long de son mur, le plan gardant la place libre qu'il laisse (comme un meuble
    poussé dans la 3D, `document/kitchen-moves.ts`) ; si un mur ou le bout d'un linéaire l'en empêche, l'autre côté,
    puis la première place libre — jamais dans un meuble ni dans un mur (`document/unit-duplicate.ts`) — et « ✕ » qui
    le supprime.
  - **Éditeur de linéaire** : un clic sur un linéaire ouvre « Linéaire — mur A », sa **bande de face à l'échelle**
    (dessinée avec les dessins du catalogue) sur deux rangées : en bas les meubles bas et les colonnes, en haut les
    meubles hauts, la hotte et le micro-ondes. On y ajoute un meuble du catalogue (largeurs du commerce de 300 à 1200),
    de « Mes meubles » ou un **appareil** — évier, plaque de cuisson, plaque et four, four sous plan, lave-vaisselle,
    **place lave-linge** (`app-washer` : 61 cm gardés vides entre les caissons, le plan de travail dessus, ni caisson
    ni façade ni plinthe, en pointillé sur la bande et sur sa carte ; sa largeur se change dans « Meuble choisi »),
    colonne réfrigérateur, **colonnes d'appareils** (`features/appliance-columns.ts`, d'après l'étude
    `docs/reports/Fours et micro ondes en colonne.md` et `Portes des colonnes four micro ondes.md` : four, four basse,
    four haute, four et micro-ondes, compact et micro-ondes, compact et tiroir chauffant, four et tiroir chauffant,
    four et compact, micro-ondes seul, micro-ondes sous four, four et micro-ondes posable (niche de 370 derrière une
    porte relevante de 429, `behind`, l'appareil 40 mm en retrait ; un abattant au-dessus) ; un appareil posé sur une des trois lignes des meubles bas
    du plan, 5 mm au-dessus de leurs façades — basse, au joint sous leur tiroir du haut (728,3 avec un socle de 150
    et des bas de 870), milieu, sur leurs façades (873,5), haute, un tiroir de plus (1018,7), `columnLines` —, les
    autres dans leur niche (four 590, compact 450, micro-ondes 380, tiroir chauffant 140) sur leur tablette ; le
    micro-ondes entre 850 et 1372 mm sauf sous le four ; dessous, les façades des bas aux mêmes joints, au choix dans
    « Meuble choisi » une porte, un tiroir et une porte, ou un tiroir et deux casseroliers 1 : 2 : 2 (moins le tiroir
    du haut sur la ligne basse, un tiroir de plus sous la haute) — `underOf`, gardé comme `layout` du meuble, que la
    3D ne réécrit pas ; rien entre deux appareils ; au-dessus, une porte comme choisie, relevable ou abattant
    seulement de 180 à 600 mm de haut (`LIFT`, les ferrures), et sous 180 mm un bandeau fixe de la matière des
    façades, posé devant la colonne (`columnBlinds`, « Bandeau … » du plan ; de même un reste de moins de 100 mm
    sous les appareils) ; 5 mm d'air entre un appareil et une façade ; ses
    portes du côté du bout du linéaire le plus proche, sauf choix (`columnUnit`, `end`) ; cuisine à gorge : seul le
    bloc du bas a sa gorge, arrêté comme les bas (822 avec des bas de 870), les appareils sur leurs lignes ; la porte
    du haut, dont le bas passe 1200 mm, a sa poignée 150 mm au-dessus de son bord bas (`fronts-drillings.ts`) ; le
    micro-ondes encastrable de la bibliothèque à 382 mm de haut ; à la colonne, des façades voisines qui tiennent
    70 °C, un caisson 90 °C (95 °C pour un compact micro-ondes), aucune baguette qui ferme les jeux ; le fond découpé derrière les appareils, du bas du premier au haut du dernier, 1 cm en retrait des
    côtés — « Aération … », un usinage du fond, `ventCut` de `document/kitchen-plan.ts` —, pour la lame d'air que
    les notices demandent derrière eux ; chaque appareil sur sa tablette de 18, « Tablette … », arrêtée à 43 mm du dos
    — le fond et 40 mm d'air —, sauf posé sur un autre ou sur le dessous, `columnShelves` ; plus d'étagère répartie
    qui passait au milieu du four), hotte, micro-ondes (en meuble haut : posé sur son dessous, le modèle de 318 mm de
    profondeur, une porte relevable au-dessus, `wallMicrowave` ; son bas au-dessus de 1372 mm, le plan le signale),
    **habillage de réfrigérateur américain** (aussi dans
    l'onglet Colonnes : deux côtés toute hauteur dans la matière des façades, un caisson à portes de 40 cm en haut, le
    réfrigérateur posable entre eux avec 1 cm d'air de chaque côté et 3 cm au-dessus ; de 70 à 120 cm de large, 96,8 cm
    pour un réfrigérateur de 91, ou à sa largeur à soi (« Autre… », « Place libre », comme un meuble : il se fait sur
    mesure), 230 cm de haut d'habitude, la profondeur des colonnes (58 cm), sans plinthe dessous (il pose au sol), réglables dans « Meuble choisi », comme la **hauteur du réfrigérateur**
    (187 cm d'habitude, de 120 cm à 20 cm sous le haut : le caisson du dessus prend le reste, et l'habillage monté plus
    haut ne grandit que son caisson du dessus) : `SURROUND`, `surroundFridge`) —, après celui qui est choisi ; on le glisse pour changer
    sa place, on l'échange contre un autre modèle. Avec « Plan fixe », la carte ouverte reste **seule**, son titre fixé juste sous le plan quand on
    fait défiler, et ses onglets en haut (Bas, Hauts, Casquettes… d'« Ajouter des meubles ») juste sous son titre, sans rien entre eux (ni l'aide de la bande ni « Resserrer les meubles ») que les boutons du meuble choisi (←, →,
    « Modifier dans la 3D », « Supprimer… »), sous « Voir mur isolé » ; les autres cartes reviennent quand on la ferme (`Folds` avec `foldFocus`, `trackFixedPlan`). Chaque carte d'« Ajouter des meubles » a sa **profondeur**, tapée au choix pour **tout ce modèle** dans la
    cuisine (ses meubles posés et ceux qu'on ajoute ensuite : `modelDepths` ; un meuble réglé à part garde la sienne) ou
    pour **le prochain ajouté** seulement (« Profondeur tapée pour » : `app/kitchen/kitchen-model-depth.ts`). Un meuble choisi peut avoir une **porte de côté** (« Porte de côté » :
    à gauche ou à droite) : ce côté n'a plus de panneau, une deuxième façade le ferme, charnières côté devant pour
    s'ouvrir vers la pièce (`CabinetFeature.open`, `FrontsFeature.face`, bâtie sur le caisson tourné d'un quart :
    `frontsCabinet`). Sur un caisson en Répartition (« Caissons en Répartition »), la choisir le remet en son meuble
    d'origine avec cette porte, et la cuisine refaite le laisse ainsi : une Répartition n'a pas de porte de côté
    (`withCaissonUnfurnished`, `withUnitsFurnished`). Un meuble choisi se fait **sur mesure** : sa largeur se tape (ou se
    prend parmi les largeurs courantes) ou se **tire par son bord droit** sur la bande, au centimètre ; un **clic sur
    une largeur écrite sur la bande** — sous un meuble, ou celle d'une porte d'angle, en bas comme en haut, la porte
    pliante d'un L comprise (son bras suit) — ouvre la **calculatrice** à côté d'elle : une valeur ou un calcul, refusé
    hors limites avec ses bornes (`app/kitchen/kitchen-strip-edit.ts` ; la partie fixe d'un angle vient de la
    profondeur de l'autre mur et ne se change pas) ; la hauteur d'un
    haut ou d'une colonne et la profondeur de tout meuble se tapent aussi, dans leurs limites (un bas garde la hauteur
    du plan de travail), et « Cotes du modèle » les rend ; la cuisine 3D est bâtie à ces cotes (`itemSize`). Un appareil
    garde ses largeurs. **Plusieurs meubles** se choisissent ensemble : **Maj (ou Ctrl, ⌘) + clic** sur la bande en
    ajoute ou en retire un (surlignés), « Tous les bas » / « Tous les hauts » les prend d'un coup. Le bloc
    « Meubles choisis (n) » leur donne une **largeur, une profondeur (et la hauteur des hauts et colonnes) commune**
    (« À tous »), la **même largeur pour tous** (leur largeur totale partagée au millimètre), leur **partage la place
    libre** de leur rangée (et ses fileurs), les **échange** tous contre un autre modèle, les **duplique** après eux ou les
    **retire** ; chacun reste dans ses limites, un appareil garde ses largeurs (`features/kitchen-run-multi.ts`,
    `app/kitchen/kitchen-run-multi-view.ts`). **Chaque changement se voit aussitôt dans la 3D**, en aperçu (et sur le mur isolé, avec ses
    cotes) sans être enregistré : **OK** le garde en refaisant la cuisine en une seule annulation, **Annuler** (ou
    fermer le panneau) remet la cuisine d'avant (`app/kitchen/kitchen-run-preview.ts`). Dans l'aperçu, les portes et les tiroirs
    s'ouvrent d'un clic (ou par les boutons de l'atelier) ; un clic droit propose de **garder** l'aperçu (OK) ou de
    l'annuler, ses pièces n'étant pas encore dans le projet. Sur la bande, chaque façade d'un angle — la **porte**, la
    **partie fixe**, un fileur — porte sa largeur (cm), en bas comme en haut. Le reste du mur va **à gauche**, **à droite**
    ou **partagé en deux** — une moitié contre chaque angle ou chaque bout —, ou, avec un meuble d'angle sur un
    linéaire qui va jusqu'au mur, **contre les murs** : le meuble d'angle s'écarte du mur et un **fileur mural** ferme
    l'écart. Des boutons placés sous « Place libre » font ce choix, chacun disant ce qu'il donnera (« 2 fileurs de
    12,1 cm », « 2 fileurs muraux de 12,1 cm ») ; une colonne au bout reste contre lui : la **place** qu'elle laisse entre elle et les meubles
    **reste libre**, quelle que soit sa largeur (pas de fileur entre deux meubles), sans panneau ni plinthe, dessinée en pointillés et **hachurée** avec sa largeur sur la bande (les angles,
    pris par les meubles de l'angle, ne le sont pas), et « Place libre » dit
    combien il en reste en bas et en haut. Le bloc « À revoir » dit ce qui ne tient pas, la hotte hors de la plaque, la plaque sans 30 cm de plan de chaque côté ou sous
    une fenêtre, le lave-vaisselle loin de l'évier (`features/kitchen-run-items.ts`, `app/kitchen/kitchen-run-editor.ts`,
    `app/kitchen/kitchen-run-strip.ts`).
    - En tête du linéaire, **un bouton par mur** (Mur A, Mur B, Mur C, Péninsule, Îlot), gardé en vue quand le
      panneau défile, ouvre un autre linéaire ; ce qui est changé et pas encore appliqué l'est d'abord, sur un oui.
    - Sous la bande, **chaque titre se plie** (`ui/fold.ts`) : Place libre, Meuble choisi, Ajouter des meubles, Les
      angles, À revoir, Prix du projet. Tous sont fermés au départ ; un clic ouvre, un autre ferme, et ouvrir un titre
      ferme les autres ; choisir un meuble sur la bande ouvre ses réglages, et le titre ouvert le reste quand la
      cuisine est refaite. Un meuble cliqué dans la 3D (son caisson, une porte, un côté d'habillage, un caisson
      aménagé) ouvre son linéaire, lui choisi sous « Meuble choisi » (`document/kitchen-plan-add.ts`, `pieceItemOf`). La vue des linéaires plie de même Ergonomie, À revoir et Prix du projet (avec « Ouvrir le
      devis »).
    - **Façades et intérieur** du meuble choisi (`app/kitchen/kitchen-unit-inside.ts`) : sans quitter le plan, ses
      **façades** (ouvert, une porte, deux portes, tiroirs), l'**ouverture** d'une porte (gauche, droite, relevante,
      abattant), le **style** (plates, à cadre, cannelées, à tasseaux, vitrées), le **nombre de tiroirs**, un
      **tiroir au-dessus** des portes, des tiroirs **à l'anglaise**, ses **étagères** et ses **cloisons** par − / +.
      Ces choix sont gardés sur le meuble du linéaire, par-dessus son modèle (`itemEntry`) : la bande le redessine,
      la cuisine est refaite, et « Comme le modèle » les ôte. Un caisson à cloisons (`CabinetFeature.dividers`) a des
      montants également espacés, ses étagères recoupées case par case (8 cm au moins par case) ; des tiroirs n'y
      passent pas. « Aménager case par case… » isole le meuble et ouvre l'aménagement détaillé (une case différente
      de l'autre). Les cotes du meuble sont dans `app/kitchen/kitchen-unit-sizes.ts`. Le caisson ainsi aménagé
      reste sur la bande, dessiné à sa place comme la 3D le montre — ses côtés, ses étagères et cloisons, ses portes,
      ses façades de tiroir et leurs poignées, d'après sa Répartition (`app/kitchen/held-face.ts`), son intérieur
      « Sans portes » : sa place ne compte pas comme place libre, et un
      voisin ne s'y glisse pas (`openRoom`, `features/kitchen-run-items.ts`). Cliqué sur la bande, il se choisit :
      « Modifier dans la 3D » l'isole de face, « Supprimer » (ou Suppr) l'ôte en entier et laisse sa place vide
      (`withCaissonRemoved`, `document/kitchen-delete-sync.ts`). Il se déplace comme un meuble : ← → (boutons ou
      clavier), ou tiré à la souris — au-delà d'un voisin il change d'ordre, lâché dans la place vide il s'y pose ;
      il reste aménagé et la 3D le suit. Sa largeur, cliquée sous lui, se tape dans la calculatrice (15 à 240 cm) :
      sa place la prend et sa Répartition s'y refait, son intérieur adapté (`document/caisson-follow.ts`).
      Choisi, « Meuble choisi » le règle comme un meuble : sa largeur, sa hauteur (en haut) et sa profondeur, sa
      Répartition refaite à ces cotes ; « Remettre le meuble d'origine » ôte l'aménagement fait à la main et remet le
      meuble du catalogue qu'il était, à sa largeur, réglable comme les autres (`document/caisson-unit.ts`,
      `app/kitchen/kitchen-held-rows.ts`). « Garder dans Mes meubles… » le range dans « Mes caissons » sous le nom
      tapé, pour le poser dans un autre linéaire, un autre projet ou une case d'un dressing.
    - **Caisson d'angle choisi sur la bande** : un clic sur son panneau, sa porte ou son fileur, en bas ou en haut, le
      choisit comme un meuble ; « Meuble choisi » montre ses réglages seuls — la solution d'angle, la porte ou le côté
      du L, et le nombre d'étagères (0 à 4, en bas d'un meuble d'angle à étagère ou en L, en haut d'un haut d'angle),
      gardé par angle (`cornerSizes`, `document/kitchen-corners.ts`). Les angles à plateaux ou à paniers gardent les leurs.
    - **Glisser un meuble dans la place vide** (`document/kitchen-slide.ts`) : sur la bande, un meuble tiré
      au-delà d'un voisin change d'ordre, comme avant ; lâché dans la place vide à côté de lui (hachurée), il s'y
      pose à l'endroit exact — il s'arrête au bout de sa place libre et s'y colle à 1,5 cm près — et les autres
      meubles ne bougent pas. Le plan le garde par des « Espaces libres », le reste du linéaire allant « à droite » ;
      les fileurs que le plan mettait dans le reste deviennent des fileurs posés, à leur place. Pendant qu'on le
      tire, une ligne pointillée marque le **milieu** de sa place libre (« milieu, … cm de chaque côté ») ; à 6 cm
      près, il s'y met, la ligne pleine : lâché là, la place est partagée à parts égales de chaque côté — un caisson
      aménagé à la main aussi.
    - **Cacher : Hauts, Casquette, Plan de travail** (`app/kitchen/kitchen-rows-hidden.ts`) : ces cases, en tête du
      linéaire, cachent ces meubles de toute la cuisine dans la 3D pour atteindre ceux du dessous ; la vue seulement,
      rien ne change dans le projet. Un clic sur un caisson dans la 3D le choisit déjà sur la bande.
    - **Sans portes** (`app/kitchen/strip-doors.ts`) : la case, à côté de « Plan fixe », dessine la bande sans les
      portes ni les façades de tiroir — l'intérieur des caissons se voit : étagères, cloisons, tiroirs (leurs caissons
      en pointillés), tiroirs à l'anglaise, traverses d'un bas évier ; les portes et panneaux d'angle en pointillés,
      les étagères des meubles d'angle derrière, en bas et en haut. La 3D aussi les cache, comme les autres cases
      « Cacher » (`app/kitchen/kitchen-rows-hidden.ts`) : les façades des meubles du plan et les portes des caissons en
      Répartition (pas encore leurs façades de tiroir). Le navigateur s'en souvient. Sous
      la bande, chaque titre pliable est une carte détachée par son ombre (`ui/fold.ts`).
    - **Murs de la pièce** (case des réglages du Plan de cuisine, `document/kitchen-walls.ts`) : décochée, elle cache
      les murs — ceux de la pièce relevée où le plan est posé, sans les supprimer, ou ceux que le plan dessine derrière
      ses linéaires quand il n'en a pas ; cochée, elle les remet, même s'ils avaient été supprimés.
    - **La pièce du plan, fermée d'office** (`document/kitchen-plan-shell.ts`) : un plan qui n'est pas posé sur une
      Pièce relevée a sa pièce entière dès « Créer le plan » — aux murs de ses linéaires s'ajoutent ceux qui manquent
      pour faire le tour (« Mur B », « Mur C », « Mur D », et « Mur B, suite » quand le mur du plan est plus court que
      la pièce), un **sol** en chêne et un **plafond**. Elle est large comme le mur A, profonde comme le plus long mur de
      côté (3 m au moins), jusqu'au mur d'en face d'une cuisine parallèle, 1,20 m de passage derrière un îlot ou une
      péninsule. Ces pièces sont de la pièce (hors débit et devis, calque « Pièce »), gardées à part des linéaires
      (`made.room` : « Voir » un linéaire ne les montre pas, un clic dessus n'ouvre aucun linéaire) et refaites avec le
      plan ; « Murs de la pièce » décochée les enlève avec les murs, et **« Pièce fermée (sol, plafond, murs d'en face) »**
      décochée, juste dessous (`noRoom`), ne garde que les murs derrière les linéaires, sans la vue de l'intérieur.
      Elles ne portent pas d'ombre dans la vue.
      **Portes et fenêtres** (sous « Pièce fermée », `openings`, `app/kitchen/kitchen-openings.ts`) : « + Porte »
      (83 × 204 cm) et « + Fenêtre » (120 × 135 cm, allège 90) se mettent sur le mur A, B, C ou D, chacune à sa place
      (sur A et D depuis le côté du mur B, sur B et C depuis le mur A), sa largeur, sa hauteur et son allège tapées, ou
      se retirent ; le mur est refait en morceaux autour du trou — « Mur A avant la fenêtre », « … après », « … sous »,
      « … sur » (`withOpenings`). Un trou seulement, sans cadre ni ouvrant, et les meubles devant ne s'en écartent pas :
      pour cela, relever la pièce avec l'outil Pièce avant de créer le plan.
      **Vue de l'intérieur** (`app/kitchen/kitchen-room-view.ts`) : à la création du plan, à « Proposer une cuisine »
      et au premier linéaire aménagé, la vue se tourne vers le coin des linéaires, l'œil un peu au-dessus des yeux et
      sous le plafond, toute la cuisine dans le cadre ; les murs passés derrière l'œil s'effacent comme d'habitude, et
      le **plafond s'efface vu de dessus** (le sol vu de dessous : `flatsBehind`, `viewport/wall-cutaway.ts`). Le
      rendu réaliste laisse de côté ce qui est ainsi effacé de la vue (`render/render-mode.ts`).
    - **Combler le vide en prolongeant un meuble** (`features/kitchen-run-widen.ts`) : sous « Place libre », une ligne
      par rangée qui a un reste (en bas, en haut) : on choisit un meuble — ou un caisson aménagé — et « Prolonger »
      l'élargit de tout ce reste (la place ouverte, celle des fileurs et des fileurs muraux), dans ses limites, ses
      voisins se poussant ; la place gardée par un « Espace libre » reste, voulue. Refusé, avec la raison, quand la
      rangée ne le tient pas.
    - **Remplir un vide de caissons égaux** (`features/kitchen-run-equal.ts`) : sous « Place libre », chaque vide d'une
      rangée (30 cm au moins, ouvert ou gardé par un « Espace libre ») a ses boutons « 2 », « 3 », « 4 » : autant de
      caissons de même largeur côte à côte le remplissent, bas ou hauts selon la rangée (une porte jusqu'à 60 cm, deux
      au-delà), les autres meubles où ils étaient. Refusé, avec la raison, hors des largeurs d'un caisson.
    - **Supprimer un meuble** sur la bande (Suppr, « Supprimer », « Retirer », ou plusieurs à la fois) **laisse sa
      place vide** (un « Espace libre » de sa largeur, comme un meuble supprimé dans la 3D) : ses voisins ne bougent
      pas. On referme quand on le décide : « Resserrer les meubles » (toutes les places vides), un voisin glissé
      dans la place, ou « Place libre » › « Espaces gardés » › « Supprimer » pour une seule.
    - **Plinthe** du linéaire : sous ses meubles, ses fileurs et ses **caissons aménagés** (sur le même socle), pas
      sous la place gardée libre ; à **6 cm en retrait des façades** au départ (`KICK_BACK.default`), les côtés des
      caissons, qui descendent au sol, entaillés au socle pour la laisser passer (`document/kick-notches.ts`, pour le
      noyau seulement) ; la plinthe d'angle s'arrête contre celle du linéaire voisin, à son retrait. Cliquée sur la
      bande (sous les meubles), elle se **recule** ou s'**avance** par pas de 1 cm (jusqu'à 15 cm en retrait des façades), se **supprime** (Suppr) et se **remet**, et prend un **aspect**
      de l'Apparence (marbres, Dekton, bétons, bois, chacun sur sa vignette : `app/kitchen/look-picker.ts`), commun à
      toutes les plinthes du plan ; sans aspect à elle, la plinthe prend celui du **plan de travail** (son marbre), et sans
      aspect de plan de travail non plus, celui de la matière des façades. Gardé par linéaire (`noKick`, `kickSetback`, `kickLook`) ; une plinthe supprimée
      dans la 3D ne revient pas non plus. Le plan de travail ou la plinthe choisis le restent quand la cuisine est
      refaite.
    - **Fileurs** : des fileurs posés à la main, **en bas** (entre socle et plan de travail) et **en haut** (dans la
      rangée des hauts), au début de la rangée, après le meuble choisi ou à la fin, à la largeur tapée (1 à 30 cm).
      Ils prennent leur place sur le linéaire comme un meuble — se glissent, se règlent, se retirent sur la bande, leur
      largeur se tape sur sa cote — et se bâtissent en panneaux, « Fileur posé A1 », « Fileur posé haut A2 », sans
      caisson ; le reste du mur se partage toujours autour. La liste « Fileurs posés », sous les boutons, les nomme
      (bas ou haut, largeur, place) avec un bouton **Supprimer** chacun, et **Supprimer les fileurs** les ôte tous.
      Dessous, **Tous les fileurs du linéaire** — ceux du plan compris (fileur d'angle, reste du mur) — avec leur
      largeur, et leur **hauteur, épaisseur et matière à régler** : gardées par le plan (`fillerLook`, par nom de
      fileur ; la hauteur garde le haut, l'épaisseur la face avant), la cuisine refaite d'un coup, une annulation
      (`kitchen-run-fillers.ts` `runFillers`, `kitchen-plan-build.ts` `fillerSized`).
      Un fileur que le plan met dans le reste (jusqu'à 15 cm), cliqué sur la bande, devient un fileur posé à sa place
      — tous ceux du reste à la fois, pour que rien ne bouge —, choisi comme un meuble : Suppr, flèches, glisser, cote.
      Un fileur supprimé, sur la bande (Suppr) ou dans la 3D, laisse sa place libre (« Espace libre ») : il ne revient
      pas quand la cuisine est refaite.
      La bande dessine aussi la crédence, les retours du plan et les joues de finition, tels que la 3D les bâtit.
    - **Ajouter des meubles** montre le catalogue comme « Meubles de cuisine » (`app/kitchen/kitchen-catalog-view.ts`) :
      chaque modèle dessiné de face, ce qu'il contient, ses cotes, redessiné à la largeur survolée ; un clic l'ajoute
      après le meuble choisi. Onglets Bas, Hauts, Casquettes, Colonnes, Électro. et Mes meubles.
    - **Largeur libre** : après les largeurs du modèle, « Autre… » ouvre un champ où taper n'importe quelle largeur, dans
      l'unité du projet (28,6 cm par exemple). Entrée l'ajoute, Échap le referme ; une largeur hors limites (10 à 240 cm
      pour un meuble) est refusée. « Place libre · 91,4 » ajoute le meuble à la largeur exacte de la plus grande place
      qui reste dans sa rangée, sans compter celles qu'un caisson aménagé tient (`widestRoom`). Les appareils gardent
      leurs largeurs. Dans « Meubles de cuisine », « Autre… » y est aussi. Le ✕ en haut d'une carte du catalogue retire le modèle
      de la liste, gardé avec le compte (`cao.hidden-widths`) ; « ⋯ » › « Meubles retirés de la liste » le remet
      (`bindRemovedModels`).
    - **Un meuble prend la place gardée libre** : quand il ne reste pas de place ouverte, le meuble ajouté va dans un
      « Espace libre » de sa rangée (la place hachurée), à l'endroit de cet espace, qui garde ce qui reste de lui
      (`settledItems`). La place qu'un caisson aménagé tient n'est pas prise ; ce caisson supprimé, elle redevient libre
      (`kitchenPlanIn` oublie le lien vers un caisson qui n'existe plus). Des places gardées plus longues que le linéaire
      (raccourci depuis, par un meuble d'angle agrandi) n'empêchent pas d'y poser un meuble : un espace qui ne tient plus
      n'est pas un meuble poussé dehors (`noRoomFor`), ni à revoir.
    - **Un meuble qui ne tient pas est refusé** à l'ajout, avec la place qui reste (« il reste 60 cm au plus en bas ») :
      il ne reste plus dans le linéaire sans être vu. Ceux qui s'y trouvent déjà sans place (ajoutés avant, un meuble
      élargi, le mur raccourci) sont listés sous « À revoir », chacun avec « Retirer »
      (`app/kitchen/kitchen-run-missing.ts`).
    - **Voir** un linéaire montre aussi ses caissons aménagés, pas seulement ce que le plan a bâti (`runFeatures`).
    - **Supprimer un meuble dans la 3D** (le caisson choisi entier, puis Suppr) le supprime vraiment : l'opération
      elle-même part, avec ses façades, au lieu de ses planches une à une (`deletionOf`). Sur un linéaire du plan, sa
      place devient un « Espace libre » de sa largeur : il ne revient pas quand la cuisine est refaite, ses voisins ne
      bougent pas, et le prochain meuble ajouté assez étroit va dans cette place (`inKeptRoom`), une seule fois — la
      place prise, un autre meuble est refusé. Un caisson aménagé dont on supprime les panneaux disparaît en entier,
      son esquisse avec, et sa place redevient libre (`document/kitchen-delete-sync.ts`). Une **colonne** supprimée
      (meuble ou caisson aménagé) laisse aussi sa place libre en haut : les meubles et caissons d'après, hauts et
      bas, ne glissent pas dans sa place, chacun reste où il est tant qu'on ne le bouge pas soi-même (`placesKept`). Un **meuble d'angle**
      supprimé : son angle n'en a plus (angle mort en bas, rien en haut) ; des **murs** supprimés : le plan n'en dessine
      plus. Supprimés avec d'autres pièces (un plan de travail, un mur, toute la cuisine d'un coup), le plan les oublie
      aussi, sans rien refaire : sa bande est vide comme la 3D. Un linéaire dont il ne reste rien de ce qu'il a bâti
      perd tous ses meubles, ses appareils et son meuble d'angle, même si le plan a changé depuis (un mur raccourci, des
      caissons plus profonds : le compte des meubles ne tombe plus juste). Pour refermer le vide, « Place libre » du linéaire
      retire l'espace.
  - **OK** refait **toute la cuisine** en une seule annulation, ce que l'Implantation sait bâtir : caissons tournés selon
    leur mur, façades, plan de travail **au-dessus des meubles** de chaque linéaire avec les découpes de l'évier et de
    la plaque, crédence, plinthes — qui passent aussi **sous chaque angle** (« Plinthe d'angle A ») jusqu'au bout de ses façades,
    meuble d'angle, LeMans, L ou fileurs d'angle mort, le linéaire qui passe fermant le coin et l'autre s'arrêtant
    contre lui —, électroménager sur le calque « Électroménager », murs sur le calque « Pièce », matières posées
    (`document/kitchen-plan-build.ts`, `document/kitchen-floor.ts`). « Modifier le plan » change les cotes ou le modèle :
    la cuisine est refaite, et ce qu'un autre modèle n'a plus part après confirmation.
  - **Le plan de travail suit les meubles** : il s'arrête au dernier meuble du linéaire au lieu de couvrir tout le
    mur, et la crédence avec lui ; ils s'allongent quand on ajoute un meuble. Il s'interrompt sur une place gardée
    libre (celle d'une cuisinière à poser) et à une colonne, qu'il ne traverse plus : un linéaire a alors plusieurs
    plans (« Plan de travail A », « Plan de travail A2 »), chacun avec les découpes des meubles qu'il couvre. Il passe
    sur un lave-vaisselle, sur la place d'un caisson aménagé et sur une place libre de moins de 5 cm. Une découpe
    d'évier ou de plaque a besoin de 5 cm de plan à chaque bout : un meuble d'évier tout au bout du plan est signalé.
  - **Dossier de cuisine (PDF)** (dans le Plan de cuisine, dès qu'un linéaire est aménagé) : ce qu'un cuisiniste remet à
    son client, en pages A4 paysage montrées dans une fenêtre puis en un seul PDF. Le **plan vu de dessus coté** —
    chaque linéaire et ses meubles bas numérotés, la longueur de chaque mur, le passage devant l'îlot — ; l'**élévation
    de chaque linéaire**, mur vu de face à l'échelle avec ses meubles bas, hauts et colonnes numérotés, le plan de
    travail, les fileurs, la **chaîne des largeurs** d'un bout du mur à l'autre (angles et vides compris) et les
    hauteurs (plan de travail, dessous et dessus des hauts) ; la **liste des meubles** — numéro, linéaire, désignation,
    largeur × hauteur × profondeur, façades —, trente par page (`document/kitchen-dossier.ts`,
    `app/kitchen/kitchen-dossier-view.ts`).
  - **Proposer une cuisine** remplit tous les linéaires avec l'algorithme de l'Implantation (600 d'abord, puis le plus
    grand qui tient, un fileur ; évier, lave-vaisselle, plaque et four, hotte, colonne réfrigérateur au bout libre) :
    la même cuisine que l'Implantation, à retoucher meuble par meuble (`document/kitchen-propose.ts`).
  - Le **prix TTC** du devis et l'**ergonomie** (triangle d'activité, passage devant l'îlot) s'affichent dans le panneau.
    Cliquer l'esquisse « Plan de la cuisine », ou un meuble fait par le plan, dans le navigateur ou la vue, rouvre l'outil
    sur son linéaire (`app/kitchen/kitchen-plan-tool.ts`).
- **Colonne Sélection et vue**, à droite de la vue : ses icônes rangées par tâche, chacune dans son cadre — filtre de sélection,
  sélection, vue, affichage, voir dedans, puis les outils ajoutés ; une icône se range dans son cadre.
- **Tout ouvrir** (colonne de sélection et de vue, à droite de la vue) : un clic ouvre toutes les portes, sort tous
  les tiroirs et tous les accessoires intérieurs (paniers, porte-pantalons, plateaux tournants, demi-lunes, penderie
  escamotable…) d'un coup, et le bouton reste enfoncé ; un second clic referme tout. Un range-couverts dans un tiroir
  sort avec son tiroir. La vue seulement (`accessoriesAmong`, `app/drawer-toggle.ts`).
- **Ouvrir / fermer les portes** et **Ouvrir / fermer les tiroirs** (onglets Dressing et Cuisine, à côté l'un de
  l'autre) : un clic ouvre toutes les portes du modèle autour de leurs charnières, ou sort tous les tiroirs avec leurs
  caissons, et le bouton reste enfoncé ; un second clic les referme ou les rentre. Si certains sont déjà ouverts, le
  premier clic ouvre les autres ; sans porte ou sans tiroir, un message le dit. L'un ne touche pas à l'autre, et un
  clic sur une porte ou un tiroir n'ouvre toujours que lui. La porte d'un **meuble d'angle** (bas ou haut), bâtie en
  panneau, s'ouvre aussi : sur son bord loin de l'angle, sa poignée côté angle (`ExtrudeFeature.door`) ; dans une
  cuisine bâtie avant cette version, le Plan de cuisine qui l'a faite donne sa charnière (`madeDoor`), sans rien refaire. La vue seulement : le
  modèle ne change pas (`app/drawer-toggle.ts`).
- **Électroménager** (groupe « Cuisine », après « Meubles de cuisine ») : la **bibliothèque d'appareils de cuisine**,
  par familles — **Fours et encastrables** (pyrolyse 60 cm, 90 cm, compact 45 cm, vapeur, machine à café 45 cm,
  tiroir chauffe-plat 14 cm, piano de cuisson posable 90 cm), **Plaques** (induction 60, 80 ou 90 cm, induction
  aspirante 80 cm à hotte intégrée, gaz 60, 75 ou 90 cm, domino induction ou teppanyaki), **Hottes** (murale cheminée, inclinée en verre, îlot, groupe filtrant intégré, et des modernes : **box** — un bloc net,
  sa cheminée —, **verticale verre** — un verre droit contre le mur, aspiration tout autour du bas — et **îlot suspendue** — un
  cylindre pendu au plafond par trois câbles, sans cheminée, posé au milieu du caisson comme la hotte îlot),
  **Réfrigérateurs** (combiné intégrable, sous plan intégrable, congélateur intégrable, combiné posable, américain,
  multi-portes), **Caves à vin** (sous
  plan 60 ou 30 cm, en colonne), **Lave-vaisselle et lave-linge** (lave-vaisselle tout intégrable à porte à habiller
  ou posable, lave-linge intégrable ou posable, sèche-linge posable), **Micro-ondes** (encastrable 38 ou 45 cm,
  posable), **Petit électroménager** (bouilloire, grille-pain, machine expresso, robot pâtissier, posés sur le plan
  contre le mur, sans découpe), **Éviers** (inox 1 bac et égouttoir, inox 2 bacs, granit) et **Robinets** (col de cygne, douchette,
  semi-pro à ressort) —, des modèles **génériques, sans marque**, chacun **dessiné** dans sa carte (de face, de dessus ou
  de profil, dans sa finition) avec ses cotes et son **prix indicatif en MAD** (TTC, par taille : pour information, le
  devis ne compte pas l'électroménager), à ses tailles du commerce (four 595 × 595 × 548, lave-vaisselle
  598 × 815 × 550…) et dans ses **finitions** (inox, noir, blanc ; chromé, noir mat, laiton). On en choisit un puis
  on **clique le caisson** où le poser (ou le plan de travail au-dessus, ou un appareil déjà dedans) : un four ou un
  micro-ondes va **dans** le caisson, centré, au nu de sa face (un four de colonne vers 85 cm du sol) — ses façades et
  ses étagères ôtées ; une plaque, un évier ou un micro-ondes posable **sur le plan de travail**, centrés, le plan
  **découpé** dessous ; un robinet au fond du plan, **percé** Ø35 ; une hotte murale **à 65 cm au-dessus** du plan, contre
  le mur (une hotte îlot au milieu du caisson) ; un groupe filtrant **sous** un meuble haut ; un réfrigérateur ou un
  lave-vaisselle posable **debout** à la place du caisson, contre le mur ; une cave à vin sous plan au sol comme un
  lave-vaisselle (ses façades ôtées), en colonne sur le socle ; un réfrigérateur sous plan ou un lave-linge intégrable
  au sol du caisson bas, derrière sa porte. L'outil reste ouvert pour le suivant ; chaque pose est une annulation.
  Un second clic sur le même caisson ne pose pas un deuxième appareil du même genre par-dessus le premier : on
  le supprime d'abord. Un appareil **suit son caisson** : poussé, déplacé ou mis ailleurs quand la cuisine est refaite,
  le caisson emporte ce qui est dedans, dessus, dessous ou au-dessus de lui, et la découpe du plan de travail faite
  pour lui (`document/appliance-follow.ts`). Chaque appareil est
  une opération « Électroménager » (`ApplianceFeature`) bâtie **pièce par pièce** par le noyau, avec ses détails réels :
  - un **four** : porte en verre noir et son hublot teinté, joint, bandeau de commande avec écran, afficheur et
    manettes à jupe, poignée barre sur ses pieds ; un **micro-ondes** : sa vitre ouverte sur sa cavité aux parois
    claires et son **plateau tournant** en verre, colonne de commandes (manette, touches, afficheur, bouton
    d'ouverture), ouïes et pieds du posable ; une **machine à café** : sa niche à tasses creusée, ses buses et son
    égouttoir ; un **tiroir chauffe-plat** : façade et poignée ; un **piano de cuisson** : four large et sa vitre,
    bandeau de six manettes, dessus gaz à cinq feux et grilles en fonte, tiroir ;
  - une **plaque induction** en vitrocéramique noire, ses foyers cerclés et ses commandes tactiles ; une **plaque gaz** :
    brûleurs et chapeaux émaillés, **grilles en fonte** sur leurs pieds, manettes ; une **plaque aspirante** : sa grille
    d'aspiration au milieu des foyers ;
  - une **hotte** : casquette, corps au devant incliné, cheminée télescopique, filtres en cassettes et éclairage ; la
    hotte en verre a sa façade vraiment inclinée ; la hotte îlot sa cheminée au milieu ;
  - un **réfrigérateur** : portes de 55 mm, joint sombre entre elles, poignées, afficheur (l'américain son
    distributeur) ; une **cave à vin** : porte vitrée dans son cadre et clayettes en bois derrière ; un
    **lave-vaisselle** tout intégrable : porte à habiller, bandeau et touches sur la tranche ; un **lave-linge** : hublot
    cerclé et sa vitre, bandeau, bac à lessive, programmateur ; un **sèche-linge** : grand hublot, bac à eau, trappe
    du condenseur ; un **multi-portes** : deux portes sur deux tiroirs congélateur ;
  - le **petit électroménager** : bouilloire (socle, anse, bec, voyant), grille-pain (deux fentes creusées, levier,
    molette), machine expresso (groupe, porte-filtre, buse vapeur, égouttoir, une tasse), robot pâtissier (tête, bol
    inox, fouet) ;
  - un **évier** : plage, bacs, bonde, trop-plein, égouttoir ; un **mitigeur** : col de cygne, manette, mousseur.

  Chaque pièce a son **apparence réelle** (inox brossé, verre laqué noir, verre de four teinté, vitrocéramique, fonte,
  émail, caoutchouc des joints, afficheurs lumineux — catégorie « Électroménager » de la bibliothèque d'apparences),
  visible dans la vue réaliste et le rendu, et tient dans l'encombrement de son appareil (sa boîte, plus sa porte et
  ses poignées devant, les grilles d'une plaque gaz dessus). Pour qu'une cuisine en porte des dizaines, ce ne sont que
  des pavés, des cylindres et des prismes **mis ensemble sans opération booléenne** (seuls les bacs d'un évier sont
  creusés). Les premières pièces de chaque modèle gardent leur ordre : un projet enregistré avant s'ouvre avec ses
  apparences, et les pièces ajoutées depuis prennent la leur à l'ouverture (`document/appliance-looks.ts`). Sur le
  calque « Électroménager », **hors liste de débit et devis**
  (`features/appliance-library.ts`, `features/appliance-parts*.ts`, `features/appliance-shapes.ts`, `features/appliance.ts`,
  `document/appliance-place.ts`, `app/appliances/appliance-tool.ts`, `app/appliances/appliance-drawings.ts`). Le **Plan de cuisine** et
  l'**Implantation** posent ces mêmes appareils à la place des anciens blocs : plaque induction, four encastrable (sous
  la plaque ou en colonne), hotte cheminée jusqu'au plafond, lave-vaisselle intégrable derrière sa façade, micro-ondes,
  réfrigérateur intégrable dans sa colonne, évier sur sa découpe et robinet derrière. Les dessins sont faits par
  l'application (SVG) : ce ne sont pas des photos de produits de marque.
- **Meubles de cuisine** (groupe « Cuisine ») : la liste des meubles du commerce, chacun à ses largeurs.
  - Chaque modèle montre son **dessin de face** à l'échelle, comme sur une planche de cuisiniste (caisson, socle,
    portes, tiroirs, poignées, four, robinet de l'évier — tout calculé depuis ses cotes, aux tons du thème, les
    poignées en laiton), ce qu'il contient et ses cotes (« L 80 · H 87 · P 58 cm ») ; survoler une largeur redessine
    le meuble à cette largeur (`app/kitchen/unit-elevation.ts`).
  - **Bas** : 1 porte (15 à 60 cm), 2 portes, 3, 4 et 5 tiroirs, tiroir et 2 casseroliers (1 : 2 : 2, aux joints du bloc sous le four d'une colonne d'appareils), 2 tiroirs et
    casserolier (deux petits tiroirs sur un grand,
    `drawerShares` 1, 1, 2 : les tiroirs se partagent la hauteur selon leurs parts) et le même **sans dessus**, deux
    traverses de 9 cm reliant les côtés (`top: "rails"`, `railWidth` 90 ; le plan n'y découpe pas d'évier) ; sur tout
    caisson à traverses, celle de devant est couchée, celle de derrière **debout** (sur chant, de la largeur d'une
    traverse) ; « Porte de côté » de l'outil Caisson (aucune, à gauche, à droite) ôte ce côté et pose sa porte avec le
    caisson neuf ; sur un caisson modifié, la porte est ajoutée, passée de l'autre côté ou ôtée avec lui
    (`CabinetTool.sideKept`) ; sur un meuble d'un Plan de cuisine, le plan garde ce choix (sa « Porte de côté ») et
    bâtit lui-même la porte ; « Traverse avant » de l'outil Caisson la met **debout** aussi, contre l'avant (`railFront: "edge"`,
    gardé par le Plan de cuisine ; les caissons des tiroirs passent dessous) ; le bas évier n'a **pas de fond** : les tuyaux passent derrière, casseroliers, tiroir et porte, tiroir et 2 portes,
    tiroirs à l'anglaise (derrière 2 portes), évier, four, coulissant bouteilles et épices (15 à 40 cm), poubelle
    coulissante, ouvert à étagères, terminal arrondi (quart de rond au bout du linéaire, ouvert ; le plan de travail
    s'arrondit au-dessus et la plinthe s'arrête avant son socle arrondi).
  - **Hauts** : 1 porte, 2 portes, vitré (cadre alu), relevant (porte qui s'ouvre vers le haut), relevant bas
    (36 cm de haut), égouttoir, ouvert à étagères, terminal arrondi, sur hotte.
  - **Colonnes** : rangement, garde-manger, coulissante étroite (15 à 40 cm), balais, vitrine, four, réfrigérateur.
  - Les types et leurs largeurs suivent les catalogues du commerce (Nobilia, IKEA Metod, Lapeyre, Foussier Rapido,
    2024–2026). Un coulissant (bouteilles, épices, poubelle, garde-manger) est bâti en caisson et porte : sa ferrure
    (Kesseböhmer, Blum…) s'achète, hors liste de débit. Les meubles en forme (terminal arrondi, angle en biais) sont bâtis
    planche par planche à leur contour (`document/kitchen-shaped.ts`) ; le débit compte chaque planche dans son
    rectangle.
  - **Avec un Plan de cuisine** dans le projet, un clic **range le meuble dans un linéaire du plan**
    (`document/kitchen-plan-add.ts`) : après le meuble du plan sélectionné, ou celui ajouté juste avant, ou celui choisi
    dans le linéaire ouvert ; sinon au bout du premier linéaire où il tient sans en chasser un autre. Un haut va dans
    la rangée haute. La cuisine est refaite en une annulation : fileurs, plan de travail, crédence et plinthe suivent, et
    ce qu'il faut revoir s'affiche. Chaque pose donne la **place libre** restant sur son mur, en bas et en haut, et le
    panneau la tient à jour pour chaque linéaire, comme la liste du Plan de cuisine. Un linéaire en cours de changement
    le reçoit avec le reste, à son OK. Un meuble qui
    ne tient sur aucun linéaire se pose à part, et un message le dit. Le panneau dit où ira le prochain meuble.
  - Sans plan, un clic ajoute le meuble avec ses façades, à droite du caisson sélectionné (sinon du dernier), à la
    première place libre le long du même mur, son fond sur le même plan.
  - Un haut se pose au-dessus du bas choisi. Il est construit comme son voisin : épaisseurs, fond, standard, façades
    et leurs matières.
  - Le meuble arrive sélectionné ; une annulation par meuble (`document/kitchen-catalog.ts`, `app/kitchen/kitchen-units.ts`).
  - **Mes meubles**, en tête du panneau : ses propres caissons, ajoutés à la liste.
    - On en décrit un (nom, sorte bas / haut / colonne, largeur, hauteur, profondeur, socle, façades : une porte,
      deux, des tiroirs ou aucune, étagères).
    - Ou on reprend le caisson sélectionné, avec ses cotes et ses façades, et **tel qu'on l'a modifié** : épaisseurs
      (côtés, étagères), fond, construction, pose, jeu et épaisseur des façades, cloisons, matières de ses pièces
      (`CatalogEntry.keep`). Posé seul ou dans un linéaire, il est refait ainsi ; ce qu'on change ensuite sur un meuble
      posé reste à lui (`keptOver`, `document/kitchen-catalog.ts`). Un champ donne le nom sous lequel le garder.
    - Un clic le pose dans la cuisine comme les autres, sous son nom ; ✕ le retire de la liste.
    - **Gardé de nouveau sous le même nom**, il est mis à jour au lieu d'être doublé : le bouton devient « Mettre à jour
      « … » dans ma liste », son identifiant est gardé et sa version monte (« v2 » dans la liste). Les meubles déjà
      posés gardent leur copie ; pour garder les deux, on tape un autre nom : le bouton devient « Garder « … » comme
      nouveau » (`withOwnKept`, `document/kitchen-catalog.ts`).
    - **« ↻ » sur un de ses meubles** (ici, et dans le Plan de cuisine, Ajouter des meubles › Mes meubles, quand le
      linéaire ouvert n'est pas en cours de modification) : quand des meubles des linéaires ont été posés d'une version
      plus ancienne, il les refait comme lui, dans une seule annulation ; ce qu'on avait réglé sur place sur chacun reste
      (`withOwnApplied`, `document/kitchen-floor.ts`). Sur un de « Mes caissons », il refait entier chaque caisson posé
      depuis dans un linéaire, à sa place et à sa largeur, l'ancien supprimé avec ce qu'on y avait changé à la main : la
      place garde lequel de « Mes caissons » elle tient et sa version (`ownFrom`, `withOwnCaissonsApplied`,
      `document/cabinet-furnish.ts`). Les caissons posés avant cette trace, et les meubles posés hors d'un plan de
      cuisine, ne sont pas concernés.
    - La liste suit le compte, pour tous les projets (`app/kitchen/my-units.ts`, `persistence/kept-data.ts`).
  - **Isoler et aménager un caisson** : un clic droit sur un caisson de cuisine (ou sur sa porte) propose « Isoler et
    aménager ».
    - Le caisson devient un caisson comme ceux du dressing (une Répartition), de mêmes cotes et à la même place, avec
      son fond, ses étagères et ses façades : portes, ou tiroirs dans sa niche. La carcasse et les façades gardent
      leurs matières.
    - La vue ne montre que lui, de face, comme « Isoler » de Fusion. Le clic droit dans une niche ouvre Étagères,
      Cloisons, Hauteur de la niche, Penderie, Tiroirs, Porte sur niches ou Module. « Tout montrer » rend la cuisine.
    - S'il venait d'un linéaire du Plan de cuisine, le linéaire lui garde sa place, en espace libre de sa largeur : la
      cuisine refaite ne le refait plus, mais il suit cette place. Un meuble ajouté avant lui, un voisin élargi, le
      reste du mur envoyé de l'autre côté ou le plan tourné le déplacent avec elle. Cette place élargie ou rétrécie
      (sa largeur dans la calculatrice), sa Répartition prend la nouvelle largeur sur place : son intérieur s'adapte et
      chaque pièce garde sa matière (`document/caisson-follow.ts`). La cuisine est refaite une fois sa place reliée à
      lui : le plan de travail et la plinthe passent au-dessus et au-dessous comme sur le meuble qu'il était.
    - Ses finitions (« Finitions » posées sur lui seul : joues, fileurs, bandeau, plinthe, pieds) le suivent, déplacées,
      tournées, allongées avec lui (`document/caisson-trims.ts`).
    - Un caisson aménagé avant cette version est relié à sa place à la prochaine cuisine refaite, s'il s'y trouve
      encore. Un meuble d'angle ne s'aménage pas ainsi. Le caisson d'un habillage de réfrigérateur, si : ses côtés et
      son réfrigérateur restent autour de lui, comme l'évier, la plaque ou le four d'un meuble aménagé.
    - L'habillage de réfrigérateur agit comme un seul meuble : son caisson changé dans Caisson (hauteur, largeur,
      profondeur), ses côtés le suivent ; une de ses pièces déplacée (« Le corps entier »), sélectionnée entière ou
      supprimée, c'est tout l'habillage. Un outil qui enregistre à nouveau à la place de son dernier réglage est
      comparé au document d'avant ce réglage, pour que le plan suive chaque fois (`app/editor.ts`, `history/undo.ts`).
    - Un caisson du dressing s'isole aussi, par « Isoler « … » » dans le menu de sa niche
      (`document/cabinet-furnish.ts`, `app/cabinet-furnish.ts`).
  - **Mes caissons** : un caisson aménagé se garde pour tous les projets, avec son intérieur.
    - Clic droit dans une de ses niches → « Garder ce caisson dans Mes caissons… », puis son nom. D'un mur de dressing,
      seule la case cliquée est gardée, ses côtés autour d'elle.
    - Il est gardé : cotes, construction, fond, portes (celles des cases et celles posées sur ses niches, « Porte sur
      niches »), étagères, cloisons, penderie, tiroirs, accessoires, matières (`document/caisson-spec.ts`,
      `niche-recipe.ts`). Reposé à une autre hauteur (une colonne montée en haut des meubles hauts), ses étagères gardent leurs
      hauteurs ; seule la dernière niche prend la différence. Il rejoint « Mes meubles » (bas, haut ou colonne d'après sa place et sa hauteur),
      marqué « Caisson aménagé ». Sous un nom déjà pris, celui de la liste est mis à jour, sa version montant.
    - **Un habillage réfrigérateur se garde entier** : garder le caisson du haut d'un habillage garde l'habillage — ses
      deux côtés, sa largeur, sa hauteur, sa profondeur, la hauteur du réfrigérateur — avec ce caisson aménagé ; reposé,
      c'est de nouveau un habillage (`withSurroundKept`, `document/caisson-unit.ts` ; `CatalogEntry.surround`).
    - **En cuisine** : « Ajouter des meubles » d'un linéaire, onglet « Mes meubles » ou celui de sa sorte (« Bas »,
      « Hauts », « Colonnes », après ceux du catalogue : `familyModels`), ou « Meubles de cuisine ». Il
      entre dans le linéaire à la largeur choisie, l'aperçu le montre aménagé ; à OK, il est fait à sa place, son
      intérieur adapté à sa largeur, et le linéaire lui garde cette place. Haut de 100 cm ou plus, c'est une colonne :
      le plan de travail et la crédence s'arrêtent à ses côtés (`tall`, `kitchenPlanIn`), et sous « Meuble choisi » sa
      hauteur se tape comme celle d'une colonne du catalogue (`heldModel`).
    - **En dressing** : clic droit dans une case → « Poser un de Mes caissons ici… ». Son intérieur va dans cette case
      (et les suivantes s'il en avait plusieurs), à sa largeur, avec sa porte s'il en avait une.
- **Éclairage** (groupe « Pièce ») : des lumières dans la cuisine et le dressing, au choix.
  - **Dedans** : un ruban LED sous le dessus et sous chaque étagère, à 3 cm de la façade (pas sous la planche la plus
    basse).
  - **Dehors** : sous les meubles hauts, un ruban ou des spots (un tous les 60 cm) ; une **corniche** sur les meubles
    qui montent à 1,80 m et plus ; une **plinthe lumineuse** sous les meubles posés sur un socle.
  - **Lumière** : blanc chaud (2700 K), neutre (4000 K) ou froid (6000 K).
  - Pour la sélection (des caissons, un mur du dressing), sinon tous les meubles de la vue. Le panneau dit le
    nombre de rubans, leur longueur en mètres et le nombre de spots.
  - Chaque lumière est un petit corps du calque « Éclairage », qui brille dans la vue. Elle reste hors débit, devis
    et usinage.
  - Dans le **rendu**, chaque ruban est une vraie lumière rectangulaire et chaque spot un projecteur. Elles se voient
    le mieux en « Studio sombre » ou « Intérieur », portes ouvertes pour l'éclairage intérieur.
  - Relancer l'outil **remplace** l'éclairage déjà posé, par exemple après avoir déplacé des meubles
    (`document/lighting.ts`, `app/lighting-tool.ts`).
- **Déplacer un caisson d'un geste** : un caisson sélectionné montre deux poignées dans la barre en bas de la vue, à côté
  de ses cotes.
  - **✥ Déplacer** se tire : le caisson glisse le long de son mur avec ses façades (Maj : librement sur le sol). Il
    suit la souris comme si on l'avait pris par son dessus, et la poignée dit la distance parcourue.
  - Il s'aimante au ras des autres corps : contre le côté d'un voisin, dans l'alignement d'un fond ou d'une façade,
    au bout du plan de travail, contre un mur (Alt : sans aimant ; Échap : annuler).
  - **Le long de son mur, il se tient au milieu de la place libre** entre ses voisins (ou les murs), comme sur la
    bande du linéaire (`features/smart-align.ts`, `middleOfRoom`) ; la poignée dit ce qui reste libre de chaque côté,
    « (milieu) » quand il y est.
  - **Il n'entre jamais dans un autre meuble** (`features/box-clear.ts`, `clearOf`) : amené dans un voisin, sous des
    meubles hauts ou à travers un plan de travail, il est posé **à côté, au ras**, du côté d'où il vient ; il ne passe
    au-delà d'un meuble que s'il l'a déjà dépassé de plus de la moitié de sa largeur, et ne va jamais plus loin que sa
    place de départ (serré entre ses voisins et le mur du bout, il y reste). **Un mur de la Pièce ne se traverse
    jamais**, d'équerre ou de biais : tiré bien au-delà, le caisson reste à son ras, du côté de la pièce
    (`roomKeepOuts`, `keepInRoom`). Ce qu'il touchait déjà — la plinthe qui
    passe sous lui, la crédence derrière — ne le gêne pas. Alt le laisse où on le pose.
  - **Coller** : un clic sur ✥ sans tirer, puis un clic sur une face debout ou un coin d'un autre meuble (ou d'un
    mur). Au survol, un fantôme orange montre où il ira.
    - Sur le côté d'un voisin : son côté contre lui, les fonds alignés.
    - Sur un mur ou une façade : son fond contre elle, centré sur le point, aimanté aux voisins.
    - Sur un coin : son coin le plus proche dessus. Échap annule ; la vue tourne toujours en glissant.
    - **Jamais dans un mur ni dans un voisin** : visé près d'un angle de la pièce (centré, il dépasserait dans le mur
      d'à côté), il est glissé au ras de ce mur, le dos contre celui qu'on a cliqué (`clearOf`).
  - **↔** se tire pour changer sa largeur par son bout, l'autre restant en place : il s'aligne sur la face d'un voisin
    et s'arrête contre le premier corps au-delà (`features/smart-align.ts`, `pulledEdge`) ; lâché, la largeur s'applique
    comme tapée dans la barre (Alt : sans aimant ; Échap : annuler). Un meuble du Plan de cuisine fait suivre le plan.
  - **↻** le tourne d'un quart de tour sur place.
  - Le document ne change qu'au lâcher ou au clic, une annulation (`app/cabinet-drag.ts`, `app/cabinet-stick.ts`).
- **Pièce** (groupe « Pièce ») : le relevé de la pièce, tel qu'on le mesure.
  - Les murs : chacun par sa longueur et l'angle de chaque coin (90° d'équerre, sinon l'angle relevé : une pièce pas
    d'équerre se relève comme elle est), la hauteur sous plafond et l'épaisseur des murs. Le mur A part de l'origine
    vers +X, la pièce à sa droite (vers −Y, là où se posent les meubles) ; les suivants tournent à droite. Les murs se
    rejoignent d'onglet à l'extérieur ; un relevé qui ne se ferme pas le dit, avec l'écart en mm.
  - **Coller un relevé** : les mesures d'un télémètre laser, collées telles que son application les exporte (texte ou
    CSV, au point-virgule, à la tabulation ou à la virgule, en-tête et numéros de mur compris), remplacent les murs : un
    mur par ligne, sa longueur en mètres, centimètres ou millimètres (sans unité : en mètres sous 50, en mm au-delà),
    puis l'angle de son coin s'il a été mesuré (90° sinon). Les ouvertures des murs gardés restent
    (`features/room-survey.ts`).
  - Après OK, l'outil Pièce se ferme (un projet a sa pièce : il ne propose pas d'en poser une seconde par-dessus). Un
    outil laissé ouvert refait son aperçu quand le projet change ailleurs (un plan de cuisine, une annulation), au lieu
    de rester affiché par-dessus ce qui a été fait depuis (`PanelTool.followDoc`).
  - Ce qui gêne : fenêtres et portes (percées dans le mur, depuis le début du mur, avec leur allège), prises,
    retombées de plafond (une poutre ou un soffite le long d'un mur : avancée et retombée) et rampants (une sous-pente
    qui descend vers un mur : hauteur au mur et distance jusqu'au plafond).
  Une opération « Pièce » dont chaque mur et chaque obstacle est un corps de la pièce (« Mur A », « Rampant 1
  (mur C) »…), hors liste de débit, devis et fichiers machine, avec l'aperçu en direct ; elle se rouvre pour être
  retouchée. Les Finitions s'ajustent à ses murs (fileurs) et à son plafond (bandeau). Le Contrôle avant fabrication
  signale le meuble qui entre dans un mur, une retombée ou sous un rampant, et celui qui cache une prise. Les
  assistants Cuisine et Dressing posent leurs meubles sur ce relevé (« Murs » dans leur panneau) (`features/room-plan.ts`,
  `features/room.ts`, `app/room-tool.ts`).
- **Finitions** (groupe « Meuble ») : habiller un meuble (les corps sélectionnés, sinon tout le meuble affiché)
  de planches ajustées à sa taille et à la pièce. Une cuisine en L ou en U, ou avec un îlot, est habillée linéaire par
  linéaire (`document/finish-groups.ts` : les linéaires d'un plan de cuisine, sinon le sens des caissons), chacun de sa
  propre face avant ; pas de joue contre le linéaire voisin, et la joue d'un bout libre n'a que la profondeur de son
  linéaire.
  - Joues de finition, contre ses côtés, sur toute la profondeur (portes comprises), du sol au-dessus, avec un
    dépassement en haut si l'on veut.
  - Fileurs en façade, qui comblent le jour jusqu'au mur voisin, de chaque côté, jusqu'à un écart maximal
    (150 mm par défaut). Un mur plus loin est signalé.
  - Bandeau haut en façade : jusqu'au plafond quand il y en a un, sinon de la hauteur choisie.
  - **Relevé de chantier** (case du même panneau) : ce qu'on a mesuré sur place, par rapport aux murs dessinés. Pour
    chaque mur de côté, de combien il **avance vers le meuble en bas, à mi-hauteur et en haut** (faux aplomb, ventre)
    et **au fond** du meuble (hors d'équerre) ; pour le plafond, de combien il **descend à gauche, au milieu et à
    droite**. Une valeur négative : le mur s'écarte, le plafond remonte.
    - Le fileur est alors **recoupé à la demande** : son contour suit le mur (un point par mesure), le panneau donne
      ses trois largeurs (« Fileur droit à recouper : 60 mm en bas, 52 à mi-hauteur, 40 en haut »), et il va au débit
      dans le rectangle de la plus grande. Le bandeau haut suit de même un plafond qui n'est pas de niveau.
    - Une **joue** contre un mur qui avance un peu est **recoupée** à sa place (en hauteur pour un faux aplomb, au
      fond pour un hors d'équerre : `outline.plane: "top"`), tant qu'il lui reste 6 mm (`joueCut`, `JOUE_MIN`).
    - Le **sol** (de combien il monte à gauche, au milieu et à droite) : la plinthe le suit (`riseAt`) ; le **mur du
      fond** (de combien il avance) : un ventre qui touche le meuble est signalé.
    - Un mur qui avance plus que le jour, ou qui se resserre au fond, est **signalé sur fond orange** avec ce qu'il
      manque (« le meuble ne rentre pas, il manque 15 mm ») ; de même un plafond trop bas. Le fileur n'est pas fait
      (celui fait avant part aussi) ; ce qui manque est gardé avec l'opération (`TrimFeature.issues`) et repris en
      erreur par **Contrôle avant fabrication**.
    - Le **faux aplomb se relève aussi dans la Pièce** (« Murs pas d'aplomb » : de combien chaque mur avance à
      mi-hauteur et en haut, `RoomWall.plumb`) : le mur penche dans la vue (un coin ajouté ou ôté le long de sa face,
      `leanWedges`), le Contrôle signale le meuble qu'il heurte, et les Finitions de tout meuble contre lui s'y
      recoupent sans relevé à elles (`wallLean`, `FinishWall`).
    - Le calcul est dans `features/wall-survey.ts` (pur) ; une planche recoupée garde son contour dans
      `TrimFeature.parts[].outline`, que le noyau pousse de l'épaisseur de la planche (`features/trim.ts`).
  - Pieds réglables (Ø30) sous le dessous relevé d'un socle, de la hauteur du socle : près de chaque angle, à
    50 mm des bords, et tous les 800 mm au plus. Ce sont de la quincaillerie (hors liste de débit, comptés au
    devis et dans la notice) ; un meuble posé au sol sur toute sa surface n'en a pas, et l'outil le dit.
  - Plinthe en retrait sous la façade, seulement là où le bas du meuble est libre (sous le socle d'une
    Répartition), de la hauteur libre. Elle s'arrête contre les côtés qui descendent au sol ; un meuble posé au sol
    sur toute sa façade n'en a pas, et l'outil le dit.
  On choisit la face avant (−Y par défaut, comme une Répartition dessinée de face) ; « gauche » et « droite » sont
  vus de devant. Les murs et le plafond sont ceux de la Pièce relevée, de l'Implantation de cuisine ou de l'Assistant Dressing. Une
  opération « Finitions » dont chaque planche est un corps nommé (« Joue gauche », « Fileur droit »…), de la matière
  du meuble, avec l'aperçu en direct ; elle se rouvre pour être retouchée (`features/finish-parts.ts`,
  `app/finish-tool.ts`).
- **Ma bibliothèque** (groupe « Meuble ») : des modules de son compte, à remettre dans n'importe quel projet.
  - Enregistrer : on sélectionne les corps d'un caisson, d'un tiroir ou d'une colonne réglés (ou une de leurs faces),
    on lui donne un nom. Le module garde ces pièces et tout ce dont elles dépendent : un panneau d'une Répartition
    emporte la Répartition entière, une porte sa répartition. Il garde aussi leurs noms, matières, apparences
    importées, les paramètres de leurs formules, et une vignette prise dans la vue.
  - **Seulement les pièces choisies** (case du panneau) : le module ne montre que les pièces sélectionnées — des cadres
    de façade séparés, une porte d'un dressing — et ce dont elles sont faites ; le reste de leur meuble y reste pour
    les refaire, mais retiré de la vue (`removedBodies`), les esquisses d'où elles viennent cachées. Inséré dans un
    autre projet, on n'y voit qu'elles (`document/library.ts` `moduleOf`, son argument `only`).
    Ses pièces supprimées ensuite (la dernière visible), la Répartition cachée d'où elles venaient part avec elles,
    en une annulation : aucune esquisse fantôme ne reste, et les outils (Module, Étagères…) ne prennent jamais par
    défaut une Répartition dont tous les panneaux sont retirés (`document/empty-partition.ts`).
  - Insérer : un clic recopie le module dans le projet ouvert, sous des identifiants neufs (toutes les références
    suivent), à l'endroit où il était, en une seule annulation. La vue se recadre sur tout le modèle et les pièces
    insérées sont sélectionnées, prêtes pour Déplacer. Un nom déjà pris prend le numéro suivant ; un paramètre que
    le projet a déjà garde sa valeur.
  - **À la place d'une façade** : la face d'une porte ou d'un devant de tiroir cliquée avant « Insérer », le module
    (une façade à cadre gardée seule…) prend sa place — centré sur elle dans son plan, affleurant sa face — et elle
    est retirée avec sa poignée et sa vitre, en une annulation (`document/glue.ts` `inPlaceShift`,
    `document/door-edit.ts` `isFrontPiece`). Sans cela, la face d'une façade collait le module contre tout le meuble.
  - **Collé contre une face** : une face d'un meuble cliquée avant « Insérer » (son côté, son devant, son dessus), le
    module se pose contre elle, dehors (à droite d'un côté droit, sur un dessus…), son bas sur le bas de ce meuble et,
    à l'horizontale, son dos contre le même mur que lui (son bord le plus bas des coordonnées quand son dos n'est pas
    connu). Ses caissons et sa Répartition se déplacent en place, ses autres corps par un déplacement ; l'insertion et
    le collage font une seule annulation. Une face de biais ne colle rien : le module reste où il était
    (`document/glue.ts`, `app/library-panel.ts`).
  - Supprimer un module ne change pas les projets où il a été inséré.
  Les modules sont gardés par le serveur, par compte (500 au plus) : API `/api/library/`, `document/library.ts`,
  `app/library-panel.ts`.
- **Onglets du ruban** : au-dessus du ruban, comme dans Fusion, **Conception 3D**, **Dressing** et **Cuisine** montrent chacun les groupes de leur travail ; Modifier, Fabrication et Client sont dans les trois.
- **Modules à glisser** (groupe « Dressing ») : une palette de modules ; on en glisse un dans une niche de la vue, la niche visée s'allume en orange, et il s'y pose à ses cotes usuelles, en une annulation. Une niche **vide** le prend même quand elle fait partie d'un module posé (la niche sous la seule étagère d'une colonne, le chapeau au-dessus d'une penderie) ; seule une niche qui a déjà une tringle ou des tiroirs le refuse.
  **Ses réglages sont au bas du panneau** (`app/dressing/module-options.ts`, les mêmes lignes que l'outil Module) :
  ceux du module cliqué dans la liste (étagères ou « Selon l'espacement », espacement, chapeau, zone et nombre de
  tiroirs, jeux, tringle), qui servent au prochain module glissé ; puis, sitôt le module posé, « Module posé : … » —
  les siens, relus dans le document, avec la hauteur de chaque niche et l'épaisseur des étagères : chaque réglage
  changé refait le module sur place en une annulation (`withModuleChanged`), un Ctrl + Z les ramène, « Retirer ce
  module » libère sa niche. La palette ouverte, un clic sur un module posé dans la vue le reprend.
  Les étapes d'un module ont toujours des identifiants à elles : `uniqueOffsetId` (`document/operations.ts`) donne
  celui qui suit le plus grand en usage, jamais un identifiant libéré par une étape retirée — reprendre « of4 » quand
  « of5 » servait encore donnait à la seconde étape du module l'identifiant d'une autre (des Cloisons voisines), et
  chaque réglage changé ensuite laissait derrière lui des étagères orphelines qui remplissaient des niches entières.
- **Barre contextuelle** : en haut de la vue, seuls les outils utiles à ce qu'on vient de cliquer. Un clic dans une niche propose ses outils, la niche déjà choisie.
  Ses **outils se choisissent** pour chaque sorte d'élément — pièce, caisson, Répartition, plan de dressing, plan de
  cuisine, niche (ses outils à elle en tête de la liste, ouverts sur la niche cliquée) : son **« + »** ouvre la liste
  de tous les outils, même rangés dans un menu (un clic ajoute ou retire), un **clic droit** sur une icône
  la retire, **« Par défaut »** remet ceux proposés ; le choix reste dans ce navigateur (`ui/context-tools-store.ts`).
- **Contrôle en direct** (groupe « Fabrication ») : un cadre rouge ou ambre autour des pièces à problème pendant la conception, et leur nombre dans la barre d'état ; son bouton montre ou cache les cadres seuls, le nombre reste.
- **Variantes** (groupe « Client ») : jusqu'à six versions du projet gardées dans le projet, comparées côte à côte avec leur prix, et rouvertes d'un clic.
- **Cotes cliquables** : sans outil en cours, un clic sur une cote de pièce ou sur un total de Répartition la change
  **sur place en petit champ** : on y tape une valeur ou un calcul (« 290 − 2 × 1,8 », « 1,2 m + 15 cm » ; « + 5 » tapé
  sur la valeur qui s'ouvre s'y ajoute), Entrée applique, Échap ou un clic ailleurs laisse tel quel. Au doigt
  (tablette, téléphone), la calculatrice et son pavé s'ouvrent à côté d'elle. Les cotes d'une Répartition (total, cases, niches) se changent ainsi **même pendant qu'un outil y travaille**
  (Étagères, Cloisons, Penderie, Tiroirs, Niche…) : l'outil reste ouvert et retrouve ses niches à leurs nouvelles cotes.
- **Plan de dressing** (groupe « Dressing ») : un dressing commence par son **schéma vu de dessus**. On choisit un
  modèle — droit, en L à gauche ou à droite, en U, avec des angles droits ou à **pan coupé**, ou deux linéaires **face à
  face** —, ses cotes, et « Créer le plan » pose une esquisse au sol, zones séparées par leurs côtés. Chaque zone se clique
  ensuite : elle reçoit sa **Répartition** contre son mur, ouverte dans son outil pour régler ses cases, et se rouvre de
  la même façon. Un **angle coupé** est une vraie Répartition, alignée sur le mur A et découpée au pentagone : Étagères,
  Niche, Module et Penderie y marchent, pas les tiroirs ni les portes de Répartition, qui sortiraient par le pan coupé ;
  son côté du bout s'ajoute, et « Porte sur le pan coupé » pose une porte de biais avec ses charnières au devis. « Modifier
  le plan » change les cotes ou le modèle : tout ce qui est fait dessus suit, et ce qu'un autre modèle n'a plus part après
  confirmation. Sous chaque zone répartie, « Dedans : » ouvre d'un clic **Étagères, Cloisons, Tiroirs, Portes** ou
  **Penderie** sur cette zone, isolée de face : on clique la niche à équiper, sans chercher l'outil dans le ruban.
  Cliquer l'esquisse « Plan du dressing », dans le navigateur ou la vue, rouvre l'outil sur ce plan
  (`document/plan-layout.ts`, `app/dressing/plan-layout-tool.ts`).
  Dans son panneau, chaque zone est une **carte pliable** (un clic sur son titre, pas sur ses boutons) : son nom (dans
  la couleur d'accent de la palette, comme les titres des cartes) et sa longueur, « Voir » et « Modifier », et dessous ses outils (Module, Étagères, Cloisons, Tiroirs, Portes, Penderie, et **Fond** : un clic pose un fond de 8 mm derrière tout le mur, un autre le retire — `document/partition-back.ts`) en une
  rangée d'icônes nommées ; ses **réglages** aussi, dans sa carte : ses **portes coulissantes** (vantaux ou aucune) et
  « Mes murs » — « Garder ce mur » sur une zone faite, un mur gardé à « Poser » sur une zone libre
  (`app/dressing/plan-walls-panel.ts`). Surmeubles et Penderies escamotables sont aussi des cartes pliables. **Surmeubles** (`app/dressing/plan-top-panel.ts`, `withTopUnitsSet` de `document/plan-layout.ts`) : leur
  hauteur (20 à 100 cm) et leurs « Portes » (battantes, relevables ou sans), puis « Poser les surmeubles » — au-dessus de chaque zone faite, une
  Répartition « Surmeubles — mur A » de cette hauteur, aux mêmes cases que celle du dessous (largeurs, côtés), posée sur
  son dessus, sans socle ; au débit et au devis comme le reste. Ses portes sont des **Porte sur niches**, une par case,
  battantes à gauche puis à droite ou relevables (charnières en haut) : chacune se règle comme toute porte sur niche
  (pose, sur une étagère, jeu, épaisseur, style, charnières, trous de poignée). Chacun est une Répartition gardée
  (`tops` du plan, `document/plan-top.ts`) : chacun a sa **carte pliable** (son mur et sa hauteur, une ouverte à la fois comme les zones) avec **sa propre hauteur et ses portes** (`top.zones` du plan, `withTopUnitSet`), appliquées dès qu'on les change — « Hauteur de tous » et « Portes de tous », appliquées elles aussi dès qu'on les change, les remettent tous pareils —, « Modifier » l'ouvre dans l'outil Répartition (cases, côtés)
  et ses outils — Module, Étagères, Cloisons, Tiroirs, Portes, Penderie, comme sous une zone — s'y ouvrent ; ce qu'on y fait
  reste ; quand le plan change, ils sont seulement déplacés et mis à sa longueur
  et à sa nouvelle hauteur ; une zone faite ensuite reçoit les siens ; « Retirer les surmeubles » les enlève. Sur un angle, ils sont découpés à son contour comme dessous, avec leur dernier côté, sans porte. Pas sous un
  rampant.
- **Formes du plan** : en plus du droit, des L, des U et du face à face, on trouve le U à un seul pan coupé, le U presque
  fermé (un mur D qui laisse l'entrée), la cloison centrale, le dos à dos, les deux profondeurs sur un même mur et les
  angles arrondis, avec leur porte cintrée, et les **coins en L** (en L à gauche, à droite, ou en U aux deux angles) : le
  meuble d'angle suit les deux murs, un bras le long de chacun, à la profondeur des linéaires, sa façade en équerre ;
  ses étagères sont en L, et « Deux portes sur le coin en L » pose un battant sur chaque face, avec ses charnières
  (`ellFaces`, `document/plan-shapes.ts`). Deux réglages s'ajoutent : un **îlot** à un passage devant le mur A, et un
  **rampant**, plafond en pente qui descend à gauche, à droite ou contre le mur A : panneaux, portes et fonds s'arrêtent
  dessous, et chaque zone reçoit un dessus en pente.
  À chaque angle droit, on choisit le mur qui passe : l'autre s'arrête contre lui, et ce qui est fait dessus suit.
- **Conception guidée** : le prix TTC du devis s'affiche en direct dans la barre d'état, dans le Plan de dressing et dans le Plan de cuisine. « Remplir
  selon les besoins » transforme les mètres de penderie, les paires de chaussures, les tiroirs et les étagères du client en
  modules répartis sur les zones libres, avec un bilan demandé / obtenu. Chaque zone peut recevoir des portes coulissantes,
  de 2 à 6 vantaux. « Mur A dans la pièce » pose le plan sur une Pièce relevée et marque ses ouvertures sur le schéma, et le
  bloc « À vérifier » signale passages étroits, portes et tiroirs bloqués, ouvertures cachées et plafonds bas.
  « Éviter portes, fenêtres et plafonds bas » cale les murs sur ce que la pièce laisse libre, « Dessiner les murs » les pose
  sans Pièce, et le bouton « Penderies escamotables » équipe les tringles trop hautes.
- **Menu d'une porte** : un **clic droit sur une porte** (ou sa poignée) dans la vue ouvre son menu — **Modifier les
  portes…** (celles d'un caisson dans un petit panneau au pointeur, comme les tiroirs : une ou deux portes, pose en
  applique ou encastrée, jeu, épaisseur, style, charnières, poignées, chaque changement fait aussitôt et annulable ;
  celles d'une Répartition ou posées sur des niches rouvrent leur outil, réglé comme elles sont ; `app/door-panel.ts`,
  `withDoorsChanged`) ; Ouvrir / fermer la
  porte ; **Ouvrir de l'autre côté** (ses charnières passent à gauche ou à droite) ; la porte seule d'un caisson,
  comme une porte sur niches ou une porte de Répartition (aussi dans son panneau, « Porte n »), **s'ouvre vers le haut (relevable)**, **vers le bas (abattant)** ou **sur le côté**
  (`withDoorHinge`) — celle d'une casquette du plan reprend sa porte relevable quand la cuisine est refaite (passez-la
  en Répartition par « Modifier » pour garder son choix) ; Ôter ou mettre les poignées ;
  **Renommer…** (un champ au pointeur, Entrée garde) ; Sélectionner le meuble entier ; **Remplacer par des tiroirs**
  ou Porte vitrée / pleine (porte d'un caisson), Portes plates / à cadre / vitrées (Répartition, porte sur niches) ;
  **Supprimer la porte**. Chaque choix est une
  annulation. Une porte de caisson (`FrontsFeature.side`), une porte de case de Répartition (son sens seul, dans
  `DoorSettings.hinges` ; supprimée, sa case reste ouverte), une porte sur niches, une planche qui a sa charnière (`ExtrudeFeature.door`).
  Dans l'outil Répartition, carte « Portes », leurs jeux se règlent comme ceux des tiroirs : « Jeu entre portes », « Jeu
  dessus », « Jeu dessous », « Jeu côté gauche », « Jeu côté droit » (`DoorSettings.edges`, sinon la moitié du jeu).
- **Menu des tiroirs** : un **clic droit sur un tiroir** (sa façade, une pièce de son caisson ou sa poignée) ouvre son menu.
  **Modifier les tiroirs…** ouvre, pour ceux d'un caisson, un petit panneau au pointeur — nombre (1 à 8), pose en
  applique ou encastrés, jeu, épaisseur, poignées —, chaque changement fait aussitôt et annulable ; pour ceux d'une niche
  de Répartition, l'outil Tiroirs réglé comme ils sont. Aussi : Sélectionner le meuble entier, **Remplacer par une
  porte** (deux au-delà de 60 cm), **Supprimer les tiroirs** (`document/drawer-edit.ts`, `app/drawer-menu.ts`).
- **Étagères derrière une porte encastrée** : une porte encastrée entre dans le meuble de toute son épaisseur ; les
  étagères qu'elle ferme reculent donc d'autant à l'avant — celles d'un caisson aux façades encastrées, comme les
  étagères et cloisons d'une case de Répartition fermée par une porte encastrée. C'est calculé pour le noyau seulement,
  comme les gorges : le projet garde ses cotes, et tout suit quand la porte passe en applique, change d'épaisseur ou
  s'en va ; le débit donne les étagères à leur vraie profondeur (`features/inset-setback.ts`).
  Dans une cuisine du Plan de cuisine, le sens choisi passe au meuble du linéaire (`KitchenRunItem.side`) et reste quand
  la cuisine est refaite (`document/door-edit.ts`, `app/door-menu.ts`). Les deux portes d'un caisson s'ouvrent déjà du
  milieu : leur sens ne change pas, et une seule se retire comme une pièce.
- **Concevoir dans la vue** : clic droit sur une niche pour ses outils (et « Poser un fond (8 mm) » / « Ôter le fond » de
  son caisson, `document/partition-back.ts`), cotes de niche cliquables, étagères et cloisons tirées
  à la souris au pas de 32 mm, touche R pour répéter, « Copier une niche » (aussi en miroir), « Aligner les étagères »,
  « Voir » pour isoler un mur et y travailler, « Mes murs » et « Style du dressing ».
- **Une étagère déplacée avec « Déplacer »** : une seule étagère (ou cloison) d'une Répartition, déplacée le long de son
  axe (vers le haut ou le bas ; de côté pour une cloison), bouge dans sa division, comme par sa poignée : ses deux
  niches se partagent le changement et ce qui les équipe (tiroirs, tringle) suit (`shelfMovedBy`,
  `document/niche-size.ts`). Déplacée de travers, ou avec des copies, elle reste un déplacement du corps.
- **Niche mère** : dans Cloisons, « Couper toute la niche mère » pose une cloison à travers une colonne déjà aménagée. Ses
  étagères et tiroirs restent d'un côté, plus étroits, et l'autre côté devient une niche vide.
  Plusieurs niches choisies l'une au-dessus de l'autre partagent une seule cloison, qui coupe les étagères entre elles, même celles d'un module, faites en plusieurs fois, et des
  niches de largeurs différentes ont leurs cloisons sur une même ligne.
- **Validation du client** : le Lien client peut proposer « J'accepte ce projet » : le nom, la date, la variante et le prix
  restent sur le lien, et un commentaire prévient l'atelier.
- **Remplir** (dans le Plan de dressing, sur une zone libre) : on donne la largeur intérieure voulue des caissons, et
  l'outil propose ce qui tombe juste, côtés comptés : tant de caissons et un **fileur** ou un caisson de la largeur exacte
  du reste, au début ou à la fin du mur, ou des caissons égaux. Le résultat est une Répartition ordinaire ; quand le plan
  change, le reste prend la différence et le fileur suit (`fillChoices` de `document/plan-layout.ts`).
- **Dossier de production** (groupe « Atelier ») : le contrôle du projet d'abord, puis tous les fichiers de l'atelier en
  un seul .zip : liste de débit (avec le **fichier de la plaqueuse**, `01-plaqueuse.csv` : une ligne par pièce chantée,
  son repère en code-barres, un chant par colonne L1, L2, l1, l2 — `edgeBanderCsv`), calepinage et liste d'achat,
  fiches, étiquettes, DXF, G-code, notice de montage et, à la
  demande, devis ; le résultat du contrôle est écrit dans `00-lisez-moi.txt` (`app/workshop/production-folder.ts`).
- **Palette de commandes** (⌘K ou Ctrl+K, bouton « Outils ») : on tape quelques lettres, sans se soucier des accents,
  Entrée lance l'outil, même rangé dans un menu ; seuls les outils du mode en cours sont proposés, les derniers utilisés
  en tête (`app/command-palette.ts`). Chaque outil y reçoit **son raccourci clavier** : un clic sur « + touche » au bout
  de sa ligne, puis la combinaison voulue (une lettre, un chiffre, une touche F, avec ⌘ ou Ctrl, ⌥, Maj si l'on veut) ;
  Retour l'enlève, Échap annule. Une touche par outil et un outil par touche ; ceux de l'éditeur (enregistrer,
  annuler, Échap…) restent les siens. Gardés dans ce navigateur, listés dans l'aide (?) sous « Mes raccourcis » ; une
  touche ne lance son outil que quand il est là (une lettre donnée à un outil du modèle reste à l'esquisse)
  (`app/custom-shortcuts.ts`).
- **Assistant Dressing** (groupe « Dressing ») : un dressing entier **en nombres**, le long d'un mur (**I**), de deux
  murs en angle (**L**) ou de trois (**U**). On donne la longueur de chaque mur, la **hauteur** (jusqu'au plafond, 250 cm
  proposés), la **profondeur** (60 cm), l'**épaisseur** des panneaux et le **socle** (8 cm), puis le **programme** de
  chaque mur, module par module, de gauche à droite : **penderie longue** (étagère chapeau à 30 cm du haut, tringle
  dessous), **double penderie** (deux tringles l'une sur l'autre), **étagères** (tous les 35 cm environ), **tiroirs et
  étagères** (3 tiroirs dans 72 cm en bas, étagères au-dessus), **penderie et tiroirs** (3 tiroirs en bas, tringle
  au-dessus). Le programme se présente **comme le navigateur** : une carte, un dossier par mur (replié ou déplié d'un
  clic, son nombre de modules, « + » pour en ajouter un), et une ligne par module avec son icône, sa sorte à choisir
  et une corbeille, écrits comme les tableaux de gestion menuiserie. « Proposer un programme selon les longueurs » met
  environ un module par 80 cm. Le panneau donne la
  largeur de chaque module (une penderie est plus large qu'une colonne d'étagères) et prévient quand une tringle dépasse
  120 cm. L'aperçu se fait en direct ; OK met tout dans l'historique en une seule annulation. Chaque mur devient une
  **Répartition** (« Dressing — mur A ») avec ses **Étagères**, **Penderies** et **Tiroirs** : des étapes ordinaires,
  qu'on retouche ensuite niche par niche avec les outils de menuiserie. En L et en U, l'angle appartient au mur A ; les
  murs B (à gauche) et C (à droite) commencent derrière sa profondeur, leurs façades tournées vers la pièce. Les murs
  sont dessinés (option) sur le calque « Pièce », hors débit et devis. Le calcul est dans `document/dressing-plan.ts`,
  le panneau dans `app/dressing/dressing-tool.ts`.
  - **Sur la Pièce relevée** (« Murs ») : longueurs et hauteur viennent du relevé, le dressing est tourné et posé
    contre ses murs. En I, il prend le plus long passage libre du mur entre portes et fenêtres ; en L et en U, les
    murs B et C s'arrêtent 5 cm avant la première porte ou fenêtre (le mur A doit être libre) ; sous une retombée ou
    un rampant, la hauteur du mur concerné descend sous le plafond le plus bas près du mur, et le panneau le dit.
  - **Portes** : aucune, **battantes** (celles de la Répartition, une par case, avec leur équipement « Portes »), ou
    **coulissantes** (environ une par mètre, sur deux voies qui se recouvrent de 3 cm, du socle au rail haut ; les
    deux rails comptent au devis au mètre).
  - **Modules** en plus : **Chaussures** (étagères tous les 20 cm) et **Porte-pantalons coulissant** (étagère
    chapeau, l'accessoire posé à 90 cm), compté au devis.
  - **Hauteurs** : une tringle à plus de 1,90 m est signalée, ou reçoit une **penderie escamotable** (option, au
    devis) ; des étagères au-dessus de 2 m demandent un marchepied, le panneau le dit (`document/dressing-extras.ts`).
- **Orientation des caissons** : un caisson tourne de 90, 180 ou 270° autour de son coin avant gauche (face vers
  +X, vers le fond, vers −X) ; ses façades tournent avec lui.
- **Recouvrement** (groupe « Atelier », comme les liens de Polyboard) : on clique les deux planches d'un angle (un
  côté et un dessus, un fond et une joue) ; celle qui passait devant le chant de l'autre est raccourcie de
  l'épaisseur de l'autre, l'autre rallongée d'autant. Un dessus posé entre les côtés devient un dessus qui les
  couvre. Ce sont des Étirer (et un Déplacer pour un bout bas) dans l'historique, en une annulation ; les usinages
  suivent les planches (`features/overlap-swap.ts`, `app/overlap-tool.ts`).
- **Copier l'aménagement** (groupe « Atelier », le copier-coller d'intérieur de Polyboard) : un clic sur un caisson
  modèle, puis sur les caissons à aménager pareil. Ils prennent son nombre d'étagères et ses façades (une porte,
  deux portes ou des tiroirs, pose, jeu, épaisseur, charnières, poignées, matière), qui s'adaptent à leurs cotes ;
  chacun garde ses dimensions et sa place (`app/dressing/layout-copy-tool.ts`).
- **Remplir une largeur** (outil Caisson, nouveau caisson) : la largeur à remplir et la largeur maximale d'un
  caisson donnent autant de caissons égaux qu'il faut, côte à côte dans le sens de la largeur (tournés avec le
  caisson), en une annulation (l'AutoFill de Mozaik).
- **Cotes de plan d'une Répartition** (`features/partition-dims.ts`, `app/dressing/plan-dims-view.ts`) : pendant Répartition,
  Étagères, Cloisons, Penderie, Tiroirs, Module et l'assistant Dressing (chaque mur le sien), le meuble est coté comme sur un plan, mais en 3D et sans cacher le dessin.
  Autour du meuble, à l'extérieur : la largeur et la hauteur totales, puis les chaînes des niches (mesures libres entre
  panneaux) en bas et à gauche ; à droite et en haut seulement quand elles disent autre chose que celles de gauche et
  du bas — les mêmes cotes ne sont jamais répétées ; le socle ; la profondeur
  quand on voit le meuble de biais. **Rien n'est écrit dans les niches** : une mesure qu'aucune chaîne ne donne (les
  hauteurs d'une colonne du milieu, les largeurs d'un rang) va dehors elle aussi, une seule fois, sur une ligne de cotes
  à elle — les hauteurs d'une colonne du côté le plus proche, au niveau de ses étagères, les largeurs dessous ou dessus —,
  et le total recule d'un cran. Traits fins (1 px sur un halo blanc). Des portes en vue ont leur largeur et leur
  hauteur, et cachent ces cotes ; portes masquées, elles reviennent. Les cotes suivent le panneau de l'outil avant OK et se placent sur la face tournée
  vers l'œil.
  Le bouton « Cotes des pièces » les masque jusqu'à la fin de l'outil ; allumé hors outil, il les montre aussi, à la
  place des cotes pièce par pièce de la Répartition.
- **Module** (groupe Dressing, `app/dressing/module-tool.ts`, `document/dressing-modules.ts`) : un clic sur une niche d'une
  Répartition, ou plusieurs, et on y pose un module de dressing complet en une seule annulation : penderie longue, double
  penderie, étagères, tiroirs et étagères, penderie et tiroirs, chaussures, porte-pantalons (accessoire au devis). Hauteur
  du chapeau, zone et nombre de tiroirs, espacement et épaisseur des étagères se règlent dans le panneau ; l'aperçu et
  les cotes suivent. L'outil prévient d'une tringle hors de portée (plus de 190 cm) ou trop longue (plus de 120 cm),
  d'une étagère au-dessus de 200 cm ou qui fléchit sous du linge, d'une profondeur trop juste pour des cintres. Un
  réglage se garde sous un nom dans **Mes modules** (dans ce navigateur, d'un projet à l'autre). Ce sont les mêmes
  modules que l'assistant Dressing, et le résultat se retouche niche par niche. Un **clic dans un module déjà posé** le
  rouvre, relu dans ses étapes : nombre d'étagères et de tiroirs, hauteur de chaque niche, jeux des façades, tringle,
  chapeau, zone des tiroirs, épaisseur, type de module ; OK le remplace en une annulation, ses pièces gardant matière et
  apparence, et « Retirer ce module » libère sa niche (`document/module-edit.ts`). Dans l'assistant, le « + » d'un mur
  ouvre la même liste de modules pour choisir celui à ajouter.
  - **Étagères alignées sur la colonne d'à côté** (règle de l'outil) : un module « Étagères » ou « Chaussures » posé
    seul dans une niche prend d'office les hauteurs des étagères de la colonne voisine — à gauche ou à droite, celle
    qui en a le plus dans sa hauteur : autant d'étagères, leur dessus à la même hauteur (la dernière niche prend le
    reste). Changer le nombre ou l'espacement les répartit de nouveau à égalité ; « Aligner sur les étagères
    voisines » les réaligne, sur un module déjà posé aussi (`document/module-align.ts`).
  - **Modules programmables** (section « Formules » du panneau, `app/dressing/module-formulas.ts`) : un module dont les
    cotes se calculent sur la niche où on le pose. La section est une **carte à part** (filet violet à gauche, fond
    teinté, marque « ƒx »), fermée comme ouverte, pour la distinguer des autres réglages du module. Chaque champ y a
    le style des autres : son nom à gauche et sa **calculatrice « ⌨ »** à droite — la valeur d'un paramètre, et chaque
    cote calculée, qu'elle ait déjà une formule ou non : la calculatrice s'ouvre sur ce qu'elle donne sur la niche (ou
    la cote fixe) et écrit son résultat avec son unité (« 35 cm », en mm si l'on travaille en pouces). Des **paramètres** (« pas » : 350), des **conditions** qui changent de
    module selon la niche (« Si largeur > 45 cm alors Tiroirs et étagères ») et une **formule** par cote : nombre
    d'étagères, espacement, chapeau, zone et nombre de tiroirs, tringle sous le haut, épaisseur des étagères — « une
    étagère tous les 35 cm » s'écrit `plancher(hauteur / pas) - 1`. Les formules lisent la largeur et la hauteur libres
    de la niche, la profondeur et l'épaisseur des panneaux de la Répartition (mm) ; elles connaissent les unités mm, cm,
    m, la virgule décimale, + − × ÷ ^, les comparaisons, et `min`, `max`, `arrondi`, `plancher`, `plafond` (avec un pas),
    `si`, `abs`, `et`, `ou`, `non`, les valeurs séparées par « ; ». Elles sont lues et calculées par un petit analyseur
    à elles, sans `eval` ni code exécuté, et donnent toujours le même résultat pour la même niche
    (`document/module-formula.ts`, `document/module-program.ts`, purs et testés). Un nombre de pièces est arrondi et
    borné (0 à 20 étagères, 1 à 8 tiroirs), une longueur arrondie au dixième de mm ; une cote sans formule garde sa
    valeur du panneau. L'aperçu, refait à chaque lettre tapée, donne le résultat sur la niche choisie ; une erreur se dit
    en français avec la formule en cause (« Nombre d'étagères — formule « plancher(hauteur / 350 » : une parenthèse
    fermante manque… »). Posé dans plusieurs niches, le module est calculé pour chacune ; sa première étape garde son
    programme et les mesures de sa niche (`OffsetRecord.formula`), et **il se recalcule quand sa niche change** — la
    Répartition élargie ou haussée, une niche retouchée — dans la même annulation (`document/module-follow.ts`, appelé
    par `withSketchExtrusion`). Cliqué, il rouvre ses formules ; changé sans formules, il redevient fixe. « Mes
    modules » garde le programme avec le reste.
- **Cotes de l'élément** (bouton de la colonne Vue, à côté de « Cotes des pièces ») : l'élément choisi — le meuble
  entier dont on a choisi une pièce, plusieurs avec Ctrl ou Maj — est coté dans la 3D comme une mise en plan : sa
  largeur, sa profondeur et sa hauteur hors tout, sur des lignes de cote fléchées avec leurs lignes d'attache, du côté
  qu'on voit ; elles suivent la vue quand elle s'arrête de tourner. Une cote cliquée se tape sur place et l'élément la
  prend : un caisson ou une planche comme ses cotes de pièce, un caisson en Répartition du plan comme sa barre (largeur
  de sa place, profondeur, hauteur en haut seulement ; `app/element-size.ts`). Gardé dans ce navigateur (`app/element-dims.ts`).
- **Grille** (bouton de la colonne Vue, sous « Cotes des pièces ») : affiche ou cache la grille de la vue 3D ; cachée,
  le dessin s'accroche toujours à son pas. Le choix est gardé dans ce navigateur (`app/grid-toggle.ts`).
- **Rayons X** et **Affichage** (colonne Vue, sous « Grille ») : les corps translucides d'un clic ;
  un menu qui cache ou montre chaque famille de corps (façades, carcasse, fonds, étagères, plinthes et socles, murs,
  électroménager, autres), avec « Vue de travail » (façades, murs et électroménager cachés) et « Tout afficher ». La
  vue seulement, retenu par le navigateur (`app/display-toggles.ts`, `document/display-families.ts`).
- **Orbite** (bouton de la colonne Vue, sous « Ajuster » ; l'outil Orbite de Fusion) : tant qu'il est allumé, glisser
  tourne la vue autour du **centre d'orbite**, le point vert ; un clic sur le modèle y met le centre, « Centre au
  milieu » le remet au milieu de la vue. Sous le bouton, dans la colonne, trois petits boutons apparaissent tant
  qu'il est allumé (rien ne couvre la vue) : « Centre au milieu » et le choix de l'orbite :
  - *Orbite contrainte* : le haut du modèle reste en haut, la caméra s'arrête juste avant d'être au-dessus ou
    en dessous (et un modèle penché par l'orbite libre se redresse) ;
  - *Orbite libre* : un anneau au milieu de la vue. Dedans, le modèle tourne dans tous les sens et passe par-dessus ;
    les poignées de gauche et de droite le tournent seulement autour de la verticale de l'écran, celles du haut et du
    bas autour de l'horizontale ; dehors l'anneau, la vue roule autour de l'axe de vue.
  La molette zoome et le clic droit déplace comme d'habitude ; Échap finit l'orbite seule (l'outil ouvert et la
  sélection restent). **Maj + clic milieu** tourne aussi, outil éteint, autour du point du modèle sous la souris.
  Le choix libre / contrainte est retenu (`app/orbit-tool.ts`, calculs dans `viewport/orbit-math.ts`).
- **Cotes des pièces** (bouton de la colonne Vue, sous « Ajuster ») : la largeur et la hauteur de chaque pièce vue de
  face, traits rouges et chiffres verts (#63df0f) sur sa face tournée vers l'œil, comme un plan de Polyboard.
  - Une planche vue par la tranche (un côté, un dessus, une étagère d'une Répartition vus de face) montre sa
    longueur le long de sa tranche : la hauteur d'un côté, la largeur d'une case.
  - L'élément sélectionné (un caisson avec ses façades, une Répartition entière dès qu'une de ses planches est
    choisie) n'a que les siennes, gardées pendant qu'un outil travaille dessus ; sans sélection, toutes les pièces
    en vue.
  - Seules les cotes visibles s'écrivent (une porte cache le caisson derrière), et deux valeurs qui tomberaient
    l'une sur l'autre (un double côté) n'en font qu'une ; elles suivent la vue quand elle tourne et le modèle quand
    il change.
  - Le bouton les cache ; l'état est gardé dans ce navigateur (`features/piece-dims.ts`, `app/piece-dims.ts`).
  Les traits des cotes (celles des pièces comme celles d'une Répartition) font quelques pixels de large, sur un liseré
  clair qui les détache du bois comme du fond sombre de la vue.
- **Cotes dans la vue** (les étiquettes de modification de TopSolid) : quand les pièces d'un seul caisson sont
  sélectionnées, son nom, sa largeur, sa hauteur, sa profondeur et son nombre d'étagères s'affichent dans une barre en
  bas de la vue, juste au-dessus de l'historique, avec ses poignées ✥ et ↻ (`app/cabinet-bar.ts`). Un clic en fait
  un champ, Entrée reconstruit le caisson. Une cote liée à un paramètre (« largeur ») change le paramètre, et tout ce
  qui le suit ; une cote faite d'une formule plus longue reste à sa formule (`app/drivers-3d.ts`). Un caisson **agrandi contre
  un mur ou un voisin** (ici, ou dans l'outil Caisson rouvert) est décalé d'autant, au ras, au lieu d'y entrer ; sans
  place pour le décaler, la cote est refusée avec le mur ou le meuble qu'il toucherait (`cabinetKeptClear`). Une
  **profondeur changée** garde le dos du caisson où il est, contre son mur, et c'est l'avant qui bouge (`backKept`) —
  dans l'outil Caisson, la barre ou les cotes tapées dans la 3D.
- **Assistant meuble** (bouton du ruban, masqué d'office) : un meuble entier en quelques choix, à la largeur, la
  hauteur et la profondeur voulues, dans la matière et l'épaisseur voulues (`document/furniture-models.ts`, pur).
  - **Meuble TV** : une case tous les 60 cm environ, les extrémités à portes, à tiroirs ou ouvertes, le milieu
    ouvert avec une étagère. **Bibliothèque** : une colonne tous les 80 cm, une étagère tous les 35 cm, ouverte, à
    tiroirs en bas ou à portes. **Bureau** : un plateau de 25 mm sur un caisson de trois tiroirs (à gauche ou à
    droite) et un pied plein, avec un voile de fond. **Banc d'entrée** : une case tous les 40 cm, ouverte avec une
    étagère à chaussures, à tiroirs ou à portes. **Tête de lit** : un panneau coiffé d'une tablette, avec ou sans
    deux chevets à un tiroir. **Bureau d'angle** : un plateau en L (la profondeur est la longueur du retour, à droite
    ou à gauche), un caisson de trois tiroirs au bout du retour, un pied plein et un voile. **Lit** : un cadre (deux
    côtés, traverses de tête et de pied) et un fond de sommier 6 cm sous son haut, ou des tiroirs au pied sous le fond.
    **Sous-escalier** : sous une volée de marches qui monte vers la droite ou la gauche, de la « hauteur basse » à la
    hauteur haute, des caissons de hauteurs décroissantes (une case tous les 60 cm environ, 2 cm sous la pente, à
    portes ou à tiroirs), chacun coiffé d'un **habillage en biais** qui suit la pente (un contour dans le plan de la
    façade : une Finitions « … — habillage » ; de travers sur un mur qui n'est pas d'équerre avec les axes, en boîtes).
    **Îlot de dressing** : deux caissons dos à dos (une case tous les 60 cm environ), l'un tourné vers l'avant, l'autre
    vers l'arrière, en retrait de 45 mm sous un dessus qui déborde, à tiroirs des deux côtés ou à tiroirs d'un côté et
    étagères de l'autre ; posé « Au milieu de la pièce » (le centre entre les murs d'une Pièce), le panneau mesure le
    passage de chacun de ses côtés jusqu'au mur ou au meuble en face et dit ceux de moins de 60 cm
    (`document/passage.ts`, pur), avant OK et après. **Habillage réfrigérateur** : on tape les cotes du réfrigérateur
    (largeur, hauteur, 187 cm par exemple, profondeur) et la « Hauteur totale » des côtés (le réfrigérateur, 3 cm d'air
    et un caisson de 40 cm, d'habitude) : deux côtés toute hauteur, 1 cm d'air de chaque côté du réfrigérateur, et
    entre eux, au-dessus de lui, un caisson à portes ou ouvert qui monte jusqu'à leur haut (20 cm au moins ;
    `FRIDGE`, `fridgeTop`). En option, à droite, une **colonne four et micro-ondes** de 60 cm, de la même hauteur, sur
    un socle de 8 cm : deux tiroirs en bas (70 cm), la niche du four (60 cm), celle du micro-ondes (40 cm) et une porte
    jusqu'en haut (`OVEN_COLUMN`) ; le **four** (pyrolyse 60) et le **micro-ondes** encastrable (38 cm) y sont posés,
    au ras de sa façade, sur le calque Électroménager et hors débit (`FurnitureLayout.appliances`), et refaits avec
    lui ; contre un mur de travers (pas d'équerre avec les axes), ils ne sont pas posés. Repris par l'assistant, il se refait aux cotes d'un autre réfrigérateur.
  - Chaque modèle a ses cotes permises (le panneau les donne et refuse les autres). OK pose le meuble à droite de ce
    qui est déjà là, son dos sur le plan Y = 0, ou **contre un mur d'une Pièce** (« Où le poser », « Depuis le début
    du mur » : il tourne avec le mur, son dos contre sa face ; refusé s'il en dépasse), en une seule annulation, et
    l'assistant reste ouvert ; « Terminer » le ferme.
  - Le document garde chaque meuble posé (`furniture` : ce qui a été demandé, sa matière, son coin arrière gauche et
    son sens). Ouvert avec un de ses corps sélectionné, l'assistant le **reprend** (« Modifier : Bureau 1 ») : OK le
    refait à neuf aux nouvelles cotes, à sa place et sous son nom, ses cases recomptées (`withFurnitureRemade`) ; ce
    qui y avait été retouché à la main est refait.
  - Ses caissons sont des **Répartitions** (`withCaissonPlaced`), avec leur fond en HDF : étagères, tiroirs, portes,
    modules et accessoires s'y retouchent ensuite comme dans un dressing ; ses planches libres (plateau, pied, voile,
    panneau, tablette) sont des extrusions. Tout est nommé d'après lui (« Bureau 1 — Plateau »). Posé par
    `document/furniture-build.ts`, l'assistant est `app/furniture-tool.ts`.
- **Plan technique** (groupe « Cuisine », masqué d'office) : ce que le plombier et l'électricien doivent amener au
  mur avant la pose, d'après la cuisine posée (`document/tech-plan.ts`, pur).
  - Les **murs** sont ceux des plans de travail (« Plan de travail A » : mur A, l'îlot à part) ; chaque point est sur
    la face du mur, coté depuis le début du mur (à gauche, vu de la pièce) et depuis le sol.
  - **Évier** (appareil, ou découpe du plan de travail) : eau chaude à gauche et eau froide à droite à 50 cm,
    évacuation Ø40 entre elles à 40 cm. **Lave-vaisselle** : prise 16 A sur son circuit et, loin d'un évier, son eau
    et son évacuation, dans le meuble voisin. **Plaque** : sortie de câble 32 A ; **four** : prise 20 A (sous le plan,
    ou sous lui en colonne) ; **réfrigérateur**, **micro-ondes**, **cave à vin** : prise 16 A ; **hotte** : prise et
    sortie d'air Ø150 dans sa cheminée. Deux boîtes au même endroit se rangent côte à côte.
  - **Prises du plan de travail** à 10 cm au-dessus, une tous les 1,2 m environ, jamais à moins de 60 cm de l'évier
    ou de la plaque ; le plan dit quand il y en a moins de 4 (NF C 15-100) et quand il n'y a pas d'évier.
  - Une fenêtre montre chaque mur vu de face, ses points numérotés et leur liste ; **« Fichier PDF »** télécharge une
    page A4 paysage par mur (`document/tech-plan-sheets.ts`, `app/kitchen/tech-plan-tool.ts`). Les hauteurs sont
    des repères d'usage, à faire valider par les artisans.
- **Plan de travail en barres** (groupe « Cuisine », masqué d'office) : chaque plan de travail coupé en longueurs du
  commerce (`document/worktop-bars.ts`, pur ; la fenêtre est `app/kitchen/worktop-bars-tool.ts`).
  - **Barres vendues** de 3 m, 3,05 m, 4,10 m ou 4,20 m ; un plan plus long est coupé, chaque **joint** posé sur le
    côté d'un meuble (pour être porté) et à 10 cm au moins d'une découpe d'évier ou de plaque, à 30 cm au moins
    d'un bout ; sans place, le panneau le dit.
  - **À l'angle** de deux plans : **joint droit** (l'un passe, l'autre vient contre) ou **coupe d'onglet** (le plan
    qui vient contre s'allonge de la profondeur de l'autre).
  - Les morceaux (2 cm de plus pour la scie) sont rangés dans le moins de barres possible, par matière, épaisseur
    et largeur de barre (60, 65, 90 ou 120 cm) ; deux **ferrures de jonction** par joint.
  - Le **devis** compte ces barres au prix du m² de leur matière, au lieu de la surface du plan de travail
    (`withWorktopBars`), et les ferrures dans la quincaillerie. Le réglage est gardé avec le compte.
- **Snack et comptoir** (groupe « Cuisine », masqué d'office) : un plan pour s'asseoir qui déborde d'un plan de
  travail (`features/snack-parts.ts`, pur ; l'outil est `app/kitchen/snack-tool.ts`).
  - **Au dos** (le côté opposé aux façades, celui d'un îlot), centré sur la longueur voulue, ou **au bout** du plan ;
    à la **hauteur du plan** (comptoir) ou en **bar à 105 cm** sur une rehausse posée sur le plan.
  - Une **console** sous le débord tous les 60 cm environ (au devis) ; plan et rehausse au débit, dans la matière du
    plan de travail. Le panneau dit les **tabourets** qui tiennent (60 cm chacun, assise 65 cm au comptoir, 75 au
    bar), et ce qui gêne : moins de 25 cm de débord (les genoux), plus de 40 cm (des pieds plutôt).
  - Une opération « Finitions » marquée `snack`, qui se rouvre dans son outil depuis l'historique.
- **Plinthe technique** (groupe « Cuisine », masqué d'office) : sur les plinthes de la cuisine
  (`features/plinth-tech.ts`, pur ; la fenêtre est `app/kitchen/plinth-tech-tool.ts`).
  - **Grilles d'aération** (au devis) dans la plinthe devant chaque réfrigérateur et chaque four encastrés.
  - **Tiroirs de plinthe** sous les meubles bas de 40 cm et plus, ni sous l'évier ni sous un appareil : façade à la
    place de la plinthe, fond et côtés sous le meuble (au débit), coulisses (au devis). Une plinthe qui reçoit des
    tiroirs est mise de côté (suspendue) et refaite en morceaux entre eux, de sa matière.
  - « Appliquer » refait la plinthe technique en une étape ; tout décoché, elle est retirée et les plinthes rendues.
    Une cuisine refaite par le Plan de cuisine demande de l'appliquer de nouveau.
- **Inventaire du client** (groupe « Dressing », masqué d'office) : ce que le client doit ranger — chemises, vestes,
  pantalons, robes longues, manteaux, pulls pliés, paires de chaussures, tiroirs voulus — devient des mètres de
  penderie courte et longue, de tablettes et un nombre de tiroirs (repères : 3 cm de tringle par chemise, 6 par
  veste, 4 par robe, 8 par manteau ; 35 cm de tablette pour 6 pulls, 20 cm par paire), comparés avec 10 % de marge
  à ce que le dressing dessiné offre (tringles, étagères des Répartitions, tiroirs) ; ce qui manque donne les modules
  à ajouter et leur largeur, et « Remplir le Plan de dressing avec cet inventaire » ouvre « Remplir selon les
  besoins » du plan, ces valeurs déjà tapées : un clic sur « Poser les modules »
  (`document/wardrobe-inventory.ts`, `document/wardrobe-have.ts`, `app/dressing/inventory-tool.ts`).
- **Les aides du Plan de dressing** : le schéma et la 3D se montrent la même zone au survol (`app/dressing/plan-hover.ts`) ;
  « Cacher : Portes, Surmeubles » dans la vue seulement ; « Alertes » encadre en ambre, dans la 3D, les niches à revoir
  — rangées hors de portée de main, ou d'une tringle de plus de 120 cm (`document/dressing-alerts.ts`) ; une niche
  pointée, Ctrl + C la copie (sa colonne), une autre pointée, Ctrl + V l'aménage pareil (`app/dressing/niche-copy-tool.ts`).
- **Rangement en hauteur** (groupe « Dressing », masqué d'office) : le tableau des niches hors de portée de main dans
  les Répartitions dessinées debout — leur bas à 2 m du sol ou plus (`REACH`), ou une tringle plus haute que 1,90 m
  (`ROD_TOP`) — avec leur hauteur, leur taille, ce qu'elles portent et un conseil : boîtes de rangement saisonnier
  dans une niche vide, portes ou abattant plutôt que tiroirs là-haut, tringle à baisser. Là où elle tient (45 à 115 cm
  de large, 90 cm de haut, 47 cm de profondeur), « Poser une penderie escamotable » remplace la tringle (ou garnit la
  niche vide) par l'accessoire « Penderie escamotable » (pantographe), au devis, en une annulation
  (`document/high-storage.ts`, pur ; `app/dressing/high-storage-tool.ts`).
- **Bons de commande** (groupe « Fabrication », masqué d'office ; aussi un bouton de la fenêtre de l'Optimisation de
  découpe) : la liste d'achat du projet partagée entre les fournisseurs de l'atelier (`document/purchase-orders.ts`,
  pur ; le panneau est `app/workshop/purchase-orders-tool.ts`).
  - Chaque fournisseur a un nom, des coordonnées et ce qu'il vend : panneaux, tasseaux, chants, quincaillerie. Un
    article va au premier fournisseur qui vend sa famille, ou à celui qu'on choisit dans sa ligne ; ce qu'aucun ne
    vend forme un bon « à attribuer ». Les chutes du stock ne sont pas commandées. Les fournisseurs sont gardés par
    ce navigateur, comme les tarifs du devis.
  - Chaque ligne a un prix unitaire **indicatif** HT tiré des tarifs du devis — le panneau au m² de sa surface, le
    tasseau et le chant au mètre, la quincaillerie à la pièce ou à la boîte (le prix du catalogue pour un modèle
    choisi) —, le bon son total ; une ligne sans tarif est comptée « sans prix ».
  - « Imprimer les bons » donne une page par fournisseur (numéro, projet, date, coordonnées, lignes, total) ;
    « Télécharger (.zip) » la page et un CSV par fournisseur. Le **Dossier de production** les contient aussi
    (`02-bons-de-commande.html`, `02-bon-<fournisseur>.csv`).
- **Façades** (groupe « Meuble », après le caisson) : **plusieurs caissons** cliqués dans la vue l'un après l'autre (le
  premier clic remplace le caisson proposé) reçoivent les mêmes façades, une opération chacun, OK les faisant toutes en
  une seule annulation (Maj + clic retire un caisson choisi). Habille un caisson d'une porte, de deux portes ou de 1 à 8
  tiroirs de même hauteur, en applique (devant le caisson) ou encastrés (dans l'ouverture), avec le jeu et l'épaisseur
  voulus. Chaque tiroir a son caisson (côtés, avant, arrière, fond) sur coulisses de 12,5 mm, de la longueur du
  commerce (250 à 600 mm) qui tient dans la profondeur. Charnières à boîtier Ø35 × 13 (2 à 4 selon la hauteur de la
  porte) et poignées entraxe 128 mm percées à la demande. L'opération suit les cotes du caisson ; les façades prennent
  sa matière, les tiroirs du contreplaqué bouleau (fonds en HDF), et la quincaillerie s'ajoute au **devis** (prix
  unitaires réglables avec les autres tarifs).
  - **Porte relevable et abattant** (liste « Ouverture » d'une porte seule) : charnières à gauche, à droite, **en
    haut** (relevable) ou **en bas** (abattant). Les boîtiers de charnière se percent alors le long du chant haut ou
    bas (2 à 4 selon la largeur), les trous de poignée au milieu du chant qui s'ouvre. Une relevable tient sur une
    **paire de compas** choisie d'après son **facteur** — sa hauteur (mm) × son poids (kg, d'après sa matière) :
    force 1 jusqu'à 1600, force 2 jusqu'à 2800, force 3 jusqu'à 5200, force 4 jusqu'à 9000 ; le panneau l'écrit, et
    « Contrôle avant fabrication » signale une porte au-delà. Un abattant a ses compas d'abattant. Un clic dans la vue
    l'ouvre vers le haut (ou vers le bas, à l'horizontale) ; le menu de la porte la retourne. Ces forces sont des
    repères : la fiche du fabricant fait foi (`liftStay`, `LIFT_CLASSES` dans `features/fronts-parts.ts`).
  - **Sans poignée (gorge)** (case du même outil, `FrontsFeature.grip`) : pas de trous de poignée ; chaque façade
    laisse **30 mm de prise de main** au-dessus de son chant haut — sous le dessus du caisson pour la façade du haut,
    entre deux façades de tiroir — devant un **profilé alu** de 57 mm, en retrait de 26 mm, qui court sur **toute la
    largeur** du caisson : les **côtés sont entaillés** à l'avant (57 × 26 mm, une entaille par profilé) pour le
    recevoir. Les entailles viennent des façades (`gorgeNotches`) et ne sont recopiées dans le caisson que pour le
    noyau (`stampGorges`, comme les cotes de la quincaillerie) ; redonner des poignées les referme. Les caissons de
    tiroir passent sous les profilés.
    En **fabrication** : la liste de débit range les côtés entaillés à part, marqués « entaillé » (leurs entailles au
    survol, et dans le CSV), sans les dire approximatifs ; les fiches de fabrication ont une ligne « Entailles »
    (combien, leur taille, la hauteur de leur bas depuis le bas du côté) ; la face mise à plat, donc le dessin des
    fiches, le DXF et le G-code, suit le contour entaillé du côté (`document/side-notches.ts`). Le profilé s'achète au mètre : il va au devis (« Profil gorge alu
    (m) ») et reste hors du débit. La gorge demande des façades en applique et des portes pleines, et 80 mm de façade
    au moins sous chaque gorge.
  - Dans une **cuisine**, le Plan de cuisine garde la porte relevable et la gorge d'un meuble : la cuisine refaite
    les remet (`KitchenRunItem.side`, `grip`, `document/kitchen-sync.ts`).
  - **Façades décor** (« Style des portes », pour un caisson, une Répartition, « Façades du dressing », « Porte sur
    niches » et le menu d'une porte) : **à cadre** (un cadre de 70 mm autour d'un panneau en retrait de 6 mm, usiné
    dans la masse — les portes de caisson l'ont aussi maintenant), **cannelée** (cannelures rondes de 28 mm à
    l'entraxe de 30, 3 mm de profondeur, taillées à la fraise hémisphérique) ou **à tasseaux** (rainures droites de
    10 mm à l'entraxe de 45, 4 mm de profondeur, qui laissent des lames en relief). Les rainures sont verticales,
    centrées sur la largeur de la porte ; elles courent sur toute sa hauteur ou s'arrêtent à une **bordure** en haut
    et en bas. Avec « **Rainures horizontales** » (`grooves: "horizontal"`), elles sont réparties sur la hauteur et
    courent sur la largeur, la bordure étant à gauche et à droite. Quand des boîtiers de charnière sont percés au dos
    et que la rainure les rejoindrait, les verticales restent à 45 mm des chants de côté, les horizontales s'y
    arrêtent à 45 mm. Le **devis** compte l'usinage des rainures au mètre (« Rainures décor (usinage) », tarif
    « Rainure décor » réglable ; `features/decor-length.ts`). La porte reste une seule planche, débitée comme une porte plate. Le panneau refuse des
    rainures trop profondes (3 mm de bois au moins), un entraxe impossible, une bordure trop large
    (`features/door-decor.ts`, pur ; les rainures sont creusées d'un coup par `features/decor-cut.ts`).
  - Les **façades de tiroir** prennent les mêmes styles (à cadre, cannelée, à tasseaux) : celles d'un
    caisson (« Style des façades » de l'outil Façades) et celles d'une niche (outil Tiroirs). Chaque façade a ses
    rainures sur sa propre hauteur ; sans boîtier de charnière derrière, elles courent jusqu'aux chants.
  - **Tiroirs vitrés** (« Style des façades » : « Vitrée (cadre alu) », dans l'outil Façades pour ceux d'un caisson,
    dans l'outil Tiroirs pour ceux d'une niche de Répartition ; une porte vitrée changée en tiroirs le reste) : chaque
    façade est un cadre en profilé alu ouvert sur un verre trempé de 4 mm, comme une porte vitrée — largeur du cadre,
    verre (clair, extra-clair, dépoli, fumé, bronze, noir) et cadre (alu brossé ou noir, ou **bois** : la façade
    elle-même évidée dans la matière des façades, débitée, sur charnières à boîtier, seul le verre acheté ; ou **bois en U** : les deux côtés et
    la traverse du bas, ouvert en haut, le verre montant jusqu'au bord) au choix. Le verre de chaque
    tiroir (« Vitre tiroir 1 »…) sort avec lui ; derrière le verre, le caisson du tiroir n'a pas de devant : ses deux côtés
    montent jusqu'au cadre, fixé sur eux ; sa poignée se perce au milieu de la traverse du haut du cadre (du bas
    pour un cadre en U), pas dans le verre. Cadre et verre ne sont pas sciés : ils sortent du débit et vont au devis, le verre au m², le profilé
    au mètre. Pas pour des tiroirs à l'anglaise (derrière une porte) ni sans poignée (gorge), ni sous 8 mm d'épaisseur
    ou avec un cadre trop large pour la façade.
  - Les **modules de dressing** (Module, « Modules à glisser ») choisissent le style des façades de leurs tiroirs dans
    leurs réglages (« Style des façades », avec l'entraxe, la profondeur et la bordure, ou le cadre) : avant d'être
    glissés, ou une fois posés, où le module est refait sur place ; un module posé relit son style
    (`ModuleSizes.front`, `document/module-edit.ts`). « Mes modules » le garde avec le reste.
  - L'**Assistant Dressing** a son « Style des façades » (`DressingSettings.facade`) : ses portes battantes et ses
    tiroirs le prennent, avec ses cotes ; les portes coulissantes restent plates.
  - Le **Plan de cuisine** garde le style des façades d'un meuble (`KitchenRunItem.facade`, avec la porte relevable
    et la gorge) : la cuisine refaite le remet ; des façades redevenues plates le lui font oublier.
  - Il garde aussi leur disposition et leurs tiroirs changés dans Façades (une porte, deux, des tiroirs et combien, un
    tiroir au-dessus, des tiroirs à l'anglaise : `KitchenRunItem.layout`, `drawers`, `topDrawer`, `innerDrawers`, comme
    « Façades et intérieur » du linéaire) : l'aperçu d'un linéaire et la cuisine refaite ne remettent plus ceux du modèle.
- **Suivre-moi** (groupe « Atelier », comme Follow Me de SketchUp) : un profil fermé balayé le long du chemin (lignes
  et arcs) d'une autre esquisse — plinthe, moulure, corniche ; nouveau corps, union ou soustraction. Le profil se
  dessine dans un plan qui passe par un bout du chemin ; le balayage part de ce bout.
- **Extruder le long d'un chemin** (menu du groupe « Atelier », comme Extrude Along Path de JHS PowerBar) : le même
  balayage, mais le profil fermé se dessine **n'importe où** (à plat sur le sol, par exemple) : il est posé debout au
  début du chemin, perpendiculaire à lui, son haut vers le haut, par son point choisi (coin bas gauche, coin bas
  droit, centre ou origine de l'esquisse). « Tourner le profil » le couche d'un quart de tour, « Retourner » le passe
  de l'autre côté du chemin (à l'extérieur d'un tour de meuble, par exemple). Un chemin fermé (le tour d'un dessus)
  donne une moulure ou une corniche continue, coins d'onglet ; c'est aussi une case du panneau de Suivre-moi
  (`features/sweep.ts`). Comme dans JHS, il marche aussi **sans profil dessiné** (« Profil : Rectangle », le choix
  d'office) : un rectangle largeur × hauteur debout sur le chemin, centré sur lui, à sa gauche ou à sa droite, balayé
  tout du long — un mur, une plinthe, un rebord autour d'un dessus ; « Commencer » part d'un bout ou de l'autre (un
  point rouge le montre dans la vue, la gauche se lit depuis lui).
- **Scinder le corps** (bouton « Scinder le corps », ou dans le panneau Sélection) : coupe un corps
  solide par un plan, avec la fonction de découpe d'OpenCascade (une vraie opération booléenne, jamais
  un effet visuel) :
  - *corps* : un ou plusieurs, cliqués dans la vue (le corps survolé s'éclaire ; un clic l'ajoute, un second le
    retire ; un morceau de l'aperçu vaut le corps dont il vient). Les corps sélectionnés avant d'ouvrir l'outil sont
    pris d'emblée. En mode « Face plane », le premier clic choisit la face de coupe, les suivants les corps.
    Chaque corps est coupé par sa propre scission, avec le même outil. Un corps que le plan ne traverse pas est
    laissé entier (le panneau le dit) ;
  - *outil de coupe* : un **plan de construction** (XY, XZ ou YZ, décalé le long de sa normale : on
    tire la flèche dans la vue ou on tape la valeur ; il passe d'abord par le centre des corps) ou
    le plan d'une **face plane** cliquée dans la vue (de ce corps ou d'un autre) ;
  - *conserver* : les deux parties, ou seulement le côté positif (+) ou négatif (−) ; la normale du
    plan indique le côté +. Un plan oblique est possible avec une face inclinée ;
  - l'**aperçu** est le résultat réel du noyau, avec un plan orange pour situer la coupe ; OK reste
    désactivé tant que la coupe est refusée ;
  - chaque morceau séparé est un corps distinct (« Corps 1 — pièce 1 », « pièce 2 »…), même quand un
    seul plan en donne plusieurs d'un même côté (un U coupé à travers ses bras) ; s'il ne reste qu'un
    solide, c'est le même corps, coupé ;
  - les pièces se renomment, se masquent et se modifient une à une (perçage, congé…) ;
    supprimer la scission rétablit le corps d'origine et retire ce qui dépend de ses pièces ;
  - refus avec un message clair, sans toucher au modèle : plan qui ne traverse pas le corps (ou
    qui l'effleure seulement), face non plane, résultat incohérent (volume des pièces différent de
    celui du corps) ou solide invalide. La scission est une opération de l'historique : annulable,
    rétablissable, enregistrée avec le projet, modifiable depuis la barre « Historique ».
- **Sélection dans le modèle 3D** :
  - un clic sur une arête ou une face la sélectionne ; un nouveau clic la retire, un clic dans le vide
    vide la sélection ;
  - **éléments d'esquisse** : avec les filtres « Points », « Arêtes » et « Faces », un clic choisit aussi un point,
    un trait ou une zone d'une esquisse affichée (en orange), avec ses coordonnées, sa longueur ou son aire
    dans le panneau Sélection ; en « Auto », un clic sur une esquisse la sélectionne en entier ;
  - **plusieurs corps et esquisses** : Ctrl (Cmd sur Mac) ou Maj + clic ajoute ou retire un corps entier ou une
    esquisse entière, dans la vue comme dans l'arbre ; avec le filtre « Corps », un simple clic suffit. L'esquisse
    déjà sélectionnée seule rejoint la sélection. Les esquisses choisies sont en rose, les lignes de l'arbre surlignées ;
  - **supprimer la sélection** : touche **Suppr** (ou « delete » sur Mac) ou bouton « 🗑 Supprimer » du panneau Sélection,
    quelle que soit la sélection, en une seule annulation (Ctrl+Z remet tout) : corps et esquisses entiers ; un corps
    dont seule une face, une arête ou un coin est sélectionné (le corps entier, après confirmation) ; les traits et
    points d'esquisse choisis dans la vue, retirés de leur esquisse avec leurs contraintes (une zone ne se supprime
    pas : ses traits, ou l'esquisse entière). Les questions s'affichent dans la page (Entrée confirme, Échap annule), et
    non dans une boîte du navigateur, que certains navigateurs intégrés bloquent. Supprimer un corps supprime
    l'opération qui l'a créé, et la suppression est **totale** : l'esquisse dont il était fait part avec lui quand
    rien d'autre ne s'en sert (pas une Répartition, qui fait ses propres panneaux, ni un plan de cuisine ou de
    dressing : `withSources` de `app/delete-selection.ts`), avec son nom, sa matière, son dossier, et la fiche d'un
    meuble de l'Assistant meuble (ses cotes, sa place) dont plus rien ne reste ; une **pièce** d'un caisson, de façades, de panneaux ou d'une scission
    (le dessus d'un caisson…) est retirée **seule** — l'opération et ses autres pièces restent (`removedBodies` du
    document ; Ctrl+Z la fait revenir) ; une porte ou une façade de tiroir supprimée seule (dans la vue, ou par « ⋯ »
    du Navigateur) emporte sa poignée et sa vitre (`document/door-edit.ts` `withHangingParts`) — et les opérations qui dépendent de ce qui est supprimé partent avec (elles sont
    nommées) ;
  - **sélection par fenêtre** (comme Fusion) : Maj + glisser dans la vue, ou bouton « Fenêtre » (pratique au doigt :
    tant qu'il est enfoncé, glisser trace la fenêtre au lieu de tourner la vue). De gauche à droite (cadre bleu), seuls
    les corps et esquisses entièrement dedans sont pris ; de droite à gauche (cadre vert pointillé), tout ce qui est
    touché. La fenêtre ajoute à la sélection ; un clic dans le vide la vide ;
  - **éléments superposés** : un nouveau clic au même endroit sélectionne l'élément suivant sous le curseur
    (arête, puis ligne d'esquisse, puis face, puis zone d'esquisse) ; une esquisse posée sur une face ou liée
    aux coins d'un corps par des coïncidences reste ainsi sélectionnable dans la vue ;
  - le filtre (cinq icônes carrées : un A, une face, une arête, un coin, le corps plein ; leur nom en infobulle) choisit ce qu'un clic sélectionne : « Auto » (arête en priorité,
    sinon face), « Faces », « Arêtes », « Points » (un sommet d'un corps : des points bleus marquent
    ceux qu'on peut cliquer, ses coordonnées s'affichent dans le panneau et la barre d'état) ou « Corps »
    (le corps entier, avec « Combiner » pour plusieurs corps). Le choix est mémorisé ;
  - la cote de chaque arête sélectionnée s'affiche dans la vue (longueur, Ø ou R) ;
  - le panneau « Sélection » donne les mesures et propose les actions : congé ou chanfrein sur les
    arêtes, extrusion ou perçage sur les faces.
- **Extrusion de faces** (pousser-tirer) :
  - sélectionnez une ou plusieurs faces planes, puis Extrusion ;
  - **plusieurs corps** : des faces de plusieurs corps sélectionnées, ou, l'outil ouvert, Maj + clic sur la face d'un
    autre corps (le bout de trois étagères), sont tirées de même, une étape par corps, OK les faisant toutes en une
    seule annulation (Maj + clic sur un corps choisi le retire) ;
  - tirez la flèche (ajout de matière) ou poussez-la (creusement), ou cliquez sa valeur pour la saisir ;
  - **Direction** : perpendiculaire à la face, **selon X, Y ou Z**, ou **comme une autre face** (cliquée :
    perpendiculairement à elle) ; refusée si elle longe la face (`app/extrude-direction.ts` `WayChoice`, `direction` de
    l'extrusion) — la même dans Magie extrusion, une fois la face tirée ;
  - **depuis une arête** : une seule arête sélectionnée, le bouton « Tirer une face depuis cette arête » (panneau
    Sélection, toujours écrit en entier) ouvre l'extrusion sur
    une des deux faces le long de l'arête — la plus petite d'abord (le bout d'une planche), l'autre au choix dans
    « Face tirée » ; « Tirer : le long de l'arête seulement » (le choix d'office) ne tire que la **bande de la face
    le long de l'arête**, entre les plans perpendiculaires à l'arête par ses deux bouts — comme si un trait coupait la
    face —, « Toute la face » la tire en entier. Si un autre corps est **devant la face** (le côté d'un caisson, un
    mur), « Jusqu'au corps voisin » la tire jusqu'à le toucher ; un clic sur un mur ou un autre corps arrête la face à
    son niveau (`viewport/body-points.ts`, `features/solids.ts`, `features/touch.ts`).
  - **dans une zone isolée** (« Voir angle droit isolé », un caisson ou des éléments isolés) : la face d'une étagère,
    même d'un coin coupé en biais, se tire comme ailleurs. L'étagère **reste en vue pendant l'aperçu** (la vue isolée
    lit le document montré, aperçu compris), et un corps tiré d'une face en « Nouveau corps » reste avec le corps d'où
    il vient (`app/zone-members.ts`). Si le noyau ne peut pas tirer la face, le panneau dit pourquoi et OK attend :
    rien ne disparaît. Une distance **en cours de frappe** reste telle quelle quand un aperçu se termine pendant ce
    temps (le panneau redessiné garde ce qui est tapé et le curseur, `app/panel-tool.ts`, pour tous les outils à
    panneau) : sur un gros projet, le premier aperçu ne remet plus 1 cm à la place des 3 cm qu'on tape.
- **Déplacer ce trait** (comme déplacer une arête dans SketchUp) : une seule arête sélectionnée, le bouton « Déplacer
  ce trait (les faces suivent) » du panneau Sélection la déplace et **les faces du corps qui la bordent s'étirent**
  pour la suivre — le bout d'une planche amené en biais contre le côté d'un caisson, un dessus incliné. Les flèches X,
  Y, Z la tirent, les champs donnent le déplacement, « Bouger » garde certains sens, **un clic sur un coin** (ou un
  trait) d'un corps y amène le bout du trait le plus proche, et **un clic sur une face plane** y colle le trait
  (chaque bout va droit sur elle : le bout d'une planche contre le côté du caisson). Sous la souris, le coin (anneau
  orange), le trait ou la face (teintée) qu'un clic prendrait s'éclaire ; un coin ou un trait caché derrière la face
  n'est pas pris. Le corps est refait exactement (ses coins déplacés, ses
  faces restées planes fusionnées) ; c'est un « Trait déplacé » de l'historique, qui se rouvre
  (`app/edge-move-tool.ts`, `features/modifiers.ts`).

**Références topologiques.** Une arête ou une face choisie est enregistrée par :
- son type (droite, cercle, plan…) ;
- sa direction ;
- sa position relative à la boîte englobante du corps.

Ainsi un congé posé sur les arêtes verticales des coins reste sur ces arêtes quand la plaque
s'élargit, et un perçage sur une face latérale suit cette face si la pièce s'allonge. Si aucune
arête ne correspond plus, l'opération passe en erreur avec le message « … introuvable après
recalcul : sélectionnez-la à nouveau » ; elle ne choisit jamais une autre arête en silence. Quand deux candidates
se ressemblent presque autant (deux trous voisins, deux étagères), c'est le point gardé en millimètres au moment du
choix qui les départage ; si lui non plus ne les sépare pas, l'opération dit que la face ou l'arête est **ambiguë**
plutôt que d'en prendre une au hasard (`geometry/references.ts`, `pick`).
Une face choisie dans la vue n'est gardée après un recalcul que si son corps est resté le même ; une question
posée au noyau sur une face (mesure, contour, référence) porte le numéro du recalcul montré, et le noyau la refuse si
le corps a changé depuis (`viewport/selection-layer.ts`, `geometry/worker.ts`). Une **zone d'esquisse** extrudée est
retenue par les points de son contour : quand une cote change, elle suit ses points au lieu de passer à la zone
voisine où tomberait son ancien point ; si son contour a changé, l'extrusion demande de la rechoisir
(`sketcher/loops.ts` `loopKey`, `regionKeys`).

## Utilisation de l'éditeur

- **Ruban et barre des étapes cachés d'office** : la barre des étapes (Pièce, Plan, Aménagement… Tous les outils) et
  le ruban d'outils ne s'affichent plus en haut ; les outils restent dans les colonnes à gauche et dans « Outils ».
  Deux cases du menu ⋯ (Réglages) les remettent chacun : « Ruban d'outils en haut » et « Barre des étapes » (la
  barre cachée, le ruban montre tous les outils de l'onglet) ; chaque choix est gardé par le navigateur, la barre des
  étapes jamais choisie suit le ruban, et ils restent montrés si les colonnes d'outils sont fermées
  (`app/ribbon-toggle.ts`).
- **Le haut du panneau Répartition reste en vue** : son titre (avec ✕), les boutons des murs, « Voir mur … isolé » et
  la face du mur restent en haut quand on fait défiler les réglages dessous ; de même les murs et la bande d'un
  linéaire du Plan de cuisine. La case **« Plan fixe »**, en haut de ce plan, le laisse défiler avec les réglages
  une fois décochée ; le choix vaut pour le dressing et la cuisine, et le navigateur le garde (`ui/fixed-plan.ts`).

- **Pas de « OK » ni d'« Annuler »** (dans tout le projet) : chaque outil enregistre son résultat **dès que le
  réglage est valable** et que l'aperçu du noyau est sans erreur, un instant après le dernier geste
  (`app/panel-tool.ts`, `ui/panel-close.ts`). Tant que l'outil reste ouvert, ses réglages suivants **remplacent**
  ce qu'il a enregistré : une seule étape d'historique par utilisation d'outil, que Ctrl + Z reprend (une annulation
  faite entre-temps, ou un autre changement, fait repartir de l'état du moment, sans rien écraser). La **croix ✕**
  en haut de chaque panneau (ou Échap) le ferme en gardant tout ; Entrée enregistre tout de suite. Une opération
  faite se change ensuite par son étape dans l'**Historique** (« Modifier »), ou, pour une Répartition, sur sa face
  et dans son panneau. Ainsi pour les outils de modélisation (Extrusion, Congé, Combiner, Déplacer…), ceux du
  dressing (Répartition, Hauteur de niche, Module, Façades),
  ceux de l'esquisse (Déplacer, Décalage, Réseau), le **linéaire de la cuisine** (chaque changement enregistré un
  demi-instant après, la cuisine refaite) et « Modifier le plan » (cuisine, dressing : chaque réglage appliqué,
  confirmé seulement quand il retirerait des zones déjà faites). **Sauf Étagères, Cloisons, Penderie, Tiroirs et
  Porte sur niches**, qui ont de nouveau **« OK » et « Terminer »** : on clique une ou plusieurs niches, on règle,
  puis « OK » (ou Entrée) les équipe en une étape, l'outil restant ouvert pour d'autres niches ; « Terminer », la
  croix ✕ ou Échap le ferme sans rien ajouter (`sketcher/shelves-tool.ts`, `app/dressing/niche-tool.ts`). Restent aussi des boutons : « Créer le plan », les
  questions de confirmation (supprimer, retirer des zones), et les petites boîtes de saisie (texte d'esquisse,
  import). Plus bas dans ce fichier, « OK » désigne le moment où l'opération est enregistrée : elle l'est
  désormais d'elle-même.

- **Esquisses visibles** : les esquisses restent affichées dans la vue 3D (nettes devant les corps,
  atténuées à travers) ; l'icône œil à côté de chaque esquisse, dans le navigateur, la masque ou la réaffiche.
  Le choix est enregistré avec le document (champ `hidden`) et s'annule comme le reste ; il ne
  recalcule rien. Les lignes de construction et les arêtes projetées ne sont pas dessinées.
- **Tout replier / tout déplier** : le triangle à droite de « CORPS (n) » replie d'un clic tous les assemblages et
  corps du navigateur (▾), puis les déplie tous (▸).
- **Masquer ou supprimer tous les corps** : à côté de ce triangle, l'**œil** masque d'un clic tous les corps
  (les esquisses restent), puis les réaffiche tous ; la **corbeille** supprime tous les corps après
  confirmation (« Supprimer les 40 corps ? »). Chacun ne fait qu'une modification : un seul Ctrl+Z la défait
  (`setHidden` dans `document/operations.ts`).
- **Menu du nom du projet** (en haut à gauche, ▾) : retour à Mes projets, Mise en plan du caisson sélectionné, Mise en
  plan du projet (rubrique « Pour l'atelier », avec le dossier de production et la liste de débit), le devis et le
  lien client (« Pour le client »), la fiche du projet et les paramètres de l'atelier (`/catalogue/`).
- **Navigateur** (à gauche) : les **corps** et les **esquisses** du document. Chaque ligne a un œil pour
  l'afficher ou la masquer (un corps masqué reste dans le document, il n'est pas dessiné ; le choix est
  enregistré et s'annule). Un clic sélectionne ; le bouton « ⋯ » ouvre la fenêtre de l'élément.
  Un corps s'appelle « Corps 1 », « Corps 2 »… dans l'ordre de création, quelles que soient ses
  opérations, et se renomme (le nom suit le corps à travers ses opérations suivantes) ; supprimer un
  corps supprime l'opération qui l'a créé et celles qui en dépendent, après confirmation.
  Les corps forment un **arbre dépliant** (flèche ▸ à gauche) : les corps faits ensemble par une même
  opération (pièces d'une scission, panneaux d'un squelette, pièces d'un caisson, copies d'un réseau ou
  d'une symétrie) sont rangés dans un dossier à leur nom (« Corps 1 » › « pièce 1 », « pièce 2 ») ; chaque
  corps se déplie sur l'historique qui l'a construit (esquisses et opérations, de la plus ancienne à la
  plus récente) : un clic sélectionne l'opération, « ⋯ » ouvre sa fenêtre. Ce qui est déplié est
  retenu par le navigateur web.
- **Historique** (barre du bas) : les opérations dans l'ordre (extrusion, perçage, révolution, congé,
  chanfrein, combinaison, et les décalages, placés où est leur esquisse), chacune par l'**icône de son outil** — l'outil réellement utilisé : un prolongement montre « Prolonger élément », des
  côtés séparés « Séparer les côtés », pas l'extrusion ou le corps vidé qui les font (`ui/feature-tool.ts`) — (le
  nom, l'outil et l'état sont dans l'info-bulle ; une opération en erreur ou désactivée porte un point de couleur,
  et la désactivée est grisée). Un clic **sélectionne dans la vue ce que l'opération a fait** (les corps qu'elle a
  faits ou changés, ceux d'une étape de Répartition) et ouvre une fenêtre pour
  **renommer**, **modifier** (rouvre l'outil de l'opération : flèche de l'extrusion, panneau de l'outil,
  esquisse et outil Décalage), **désactiver** ou **supprimer** l'opération. Supprimer un perçage relie
  les perçages suivants au corps précédent. Cette fenêtre s'ouvre dans le panneau de l'élément cliqué : sous la ligne
  dans le Navigateur (à la largeur du panneau), au-dessus de l'opération dans l'Historique. Ses actions sont des
  boutons-icônes, dans le style de la barre d'outils (pièce et crayon : modifier ; pièce et pastille
  « pause » : désactiver, pièce et pastille verte : réactiver ; corbeille rouge : supprimer), le nom en info-bulle.
- **Décalages** : chaque décalage validé est enregistré avec son esquisse (nom, courbes créées,
  courbes décalées, distance, côtés, coins). Dans l'historique, « Modifier » rouvre l'esquisse avec la
  sélection et les réglages restaurés ; valider remplace les courbes du décalage. « Supprimer » retire
  le décalage et les courbes qu'il a créées, jamais l'original.
- **Unité d'affichage** : les **centimètres** par défaut, pour tous les projets ; menu ⋯ › Unités pour choisir mm, cm,
  m ou pouces (le choix est retenu par le navigateur et vaut pour tous les projets). Le modèle reste enregistré en
  millimètres : seuls l'affichage et la saisie changent — cotes, mesures, mètre, liste de débit (et son CSV),
  optimisation de découpe, devis, étiquettes, page client. Restent en millimètres : les paramètres et leurs formules,
  l'épaisseur des chants, les réglages et le programme de la commande numérique (G21).
- **Propriétés** : saisir les cotes dans l'unité d'affichage (virgule acceptée), puis Entrée
  pour recalculer. Chaque rubrique (Nom, Esquisse, Cotes, Contraintes, Sélection, Caisson…) est une **carte
  dépliable** : un clic sur son titre (▶) la plie ou la déplie, et une carte pliée le reste (retenu par le navigateur). Les champs sont compacts (même hauteur que dans les fenêtres des outils) ; le panneau ne
  montre plus le bloc « Mesures » du corps (volume, surface, encombrement) — le Mètre mesure à la demande.
  Les boutons d'action de la sélection (Extruder, Esquisse sur la face, Scinder, Supprimer, Déplacer, Congé,
  Chanfrein, Combiner) portent les mêmes icônes que la barre du haut : l'icône seule quand le panneau est étroit (le
  nom en info-bulle), le nom aussi quand il est large. Le Perçage reste dans la barre (groupe Créer).
- **Panneaux redimensionnables** (grands écrans) : glisser le bord intérieur du navigateur (à gauche) ou des
  propriétés (à droite) pour les élargir ou les réduire ; flèches du clavier sur la poignée, double-clic pour revenir
  à la largeur d'origine. La largeur est retenue d'une session à l'autre.
- **Plaque** : nouveau corps (esquisse rectangle + extrusion).
- **Perçage** : Ø10 traversant au point cliqué sur une face, sinon au centre du corps.
- **Raccourcis** : touche **?** pour la liste complète (3D et esquisse). ⌘Z / ⇧⌘Z annuler/rétablir, ⌘S
  enregistrer, E extrusion, H perçage, F cadrer, Échap désélectionner, Suppr supprimer.
- **Opérations booléennes** : les mêmes mots partout, ceux de Fusion — Nouveau corps, Joindre, Couper, Intersection.
- **Navigation** : clic gauche pour l'orbite, clic droit ou molette-clic pour le panoramique,
  molette pour le zoom. Au doigt : un doigt pour l'orbite, deux doigts pour le zoom et le
  panoramique.
- **Petits écrans** (moins de 1024 px) : le navigateur et les propriétés s'ouvrent en feuilles
  basses.

## Limites connues (incrément 1)

- **Déplacer** : translations seulement (la rotation est l'outil « Tourner »), un corps à la fois ; pour qu'une pièce
  suive une autre, l'Assemblage (faces parallèles aux axes, translations seulement). Les opérations suivantes qui désignent une position absolue (un
  perçage en x, y) la gardent : après un déplacement, elles se placent sur le corps déplacé. En 2D, le
  message d'un déplacement refusé liste l'ensemble des contraintes en conflit détectées par le solveur,
  pas seulement celle qui en est la cause.
- **Scission** : par des plans seulement (plan de construction ou face plane). Le moteur coupe un
  solide par un plan et indique de quel côté chaque morceau se trouve ; il n'y a pas de côté défini
  pour une surface courbe (cylindre, sphère), qui est refusée avec un message. Pour couper selon
  plusieurs plans, enchaîner plusieurs scissions. Les numéros de pièces suivent leur position
  (x, puis y, puis z) : un nom ou un masquage donné à « pièce 2 » suit ce numéro si la scission change.

- **Esquisses** :
  - Pas d'ellipse ni de polygone régulier.
  - Pas de détection des auto-intersections : les profils qui se croisent sont refusés par le noyau.
  - Les DDL sont globaux, il n'y a pas de couleur par entité.
  - Un îlot dans un trou donne un second solide, refusé (une extrusion produit un seul corps).
- **Décalage** : 2D seulement. Le noyau sait décaler une face 3D, mais le résultat est une surface
  (coque sans volume) et le modèle ne gère que des corps solides ; pour déplacer une face, utiliser
  l'extrusion de face.
- **Plans** : les scissions coupent par un plan principal ou une face plane, pas encore par un plan de
  construction incliné. Le perçage suit toujours l'axe −Z depuis le dessus du corps.
- **Références topologiques** : la correspondance est heuristique (type, direction, position
  relative). Une modification qui change fortement la forme (par exemple ajouter des arêtes au
  même endroit relatif) peut demander de resélectionner les arêtes.
- **Congés et chanfreins** : le rayon variable change de façon linéaire d'un bout de l'arête à l'autre (pas de loi
  libre ni de rayons intermédiaires). Le sens d'une arête est celui du noyau : on l'inverse au besoin.
- **Chargement** : le noyau WASM pèse 23 Mo (5 Mo servi en brotli). Le premier chargement prend quelques secondes,
  les suivants viennent du cache du navigateur.
- **PostgreSQL** : testé par la CI ; ajouter `psycopg[binary]` si `POSTGRES_DB` est défini.
- **Export DXF** : une vue à plat par panneau (sa grande face) ; les usinages qui ne débouchent pas sur cette face
  (rainures sur la tranche, perçages de chant) n'y figurent pas.
- **Assemblage** : des liaisons de faces parallèles aux axes, en translation ; pas de liaison qui fasse tourner une
  pièce (charnière, axe) ni de face inclinée.

## Dépendances et licences

| Paquet | Version | Licence |
|---|---|---|
| Django | 6.1.2 | BSD-3-Clause |
| three | 0.186 | MIT |
| replicad | 1.1.0 | MIT |
| replicad-opencascadejs (OCCT WASM) | 1.1.0 | LGPL-2.1 |
| @salusoft89/planegcs (solveur FreeCAD, WASM) | 1.3.0 | LGPL-2.0-or-later |
| tailwindcss | 4.3 | MIT |
| vite / vitest / typescript | 8.3 / 5.0 / 7.0 | MIT / MIT / Apache-2.0 |
| whitenoise (+ brotli) | 6.12 | MIT |
| anthropic (SDK Python de l'API Claude) | 1.17.0 | MIT |
| qrcode-generator | 2.0.4 | MIT |
| three-gpu-pathtracer (+ three-mesh-bvh, xatlas-web) | 0.0.27 (0.9.16, 0.1.0) | MIT |
| @playwright/test (tests seulement) | 1.56 | Apache-2.0 |

OpenCascade et planegcs sont distribués sous forme de fichiers `.wasm` séparés, non modifiés et
remplaçables (`static/js/assets/*.wasm`), ce qui respecte la LGPL. Conserver leurs notices de
licence lors d'une distribution.
