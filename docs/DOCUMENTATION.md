# Documentation – Site Hôtel Chambord (Atelier professionnel 3)

## 1. Contenu livré

| Élément | Fichiers |
|---|---|
| Pages existantes complétées | `index.html`, `pages/chambres.html`, `restaurant.html`, `spa.html`, `avis.html`, `contact.html`, `gestion_restaurant.html` |
| Pages créées | `activites`, `reservation`, `recrutement`, `connexion`, `inscription`, `recherche`, `mentions-legales`, `politique-protection-donnees`, `politique-cookies` |
| Style | `css/global.css` (responsive, accessibilité, formulaires), `css/recrutement.css` (limité aux offres) |
| JavaScript | `js/main.js` (validation, cookies, recherche, recettes) |
| Exemple Bootstrap | `ref/exemple_bootstrap.html` (à dupliquer en `nom_eleve_bootstrap.html`) |

### Corrections apportées aux pages existantes
- Liens du pied de page cassés dans `/pages` (`pages/contact.html` → `contact.html`), lien `pages/hotel.html` → `pages/activites.html`.
- Menu : « Accueil » était actif sur toutes les pages ; ajout de **Activités**, **Réservation** et du bouton **Connexion**.
- Barre de recherche désormais fonctionnelle (`pages/recherche.html`).
- Suppression du code PHP résiduel (`data-res="<?php … ?>"`) dans le bouton du formulaire de contact.
- `recrutement.css` redéfinissait `body`, `header`, `footer` pour tout le site : réécrit et limité aux composants de la page.
- Suppression de la classe de test `.test` ; ajout de textes alternatifs, lien d'évitement, `aria-label`.
- Page `gestion_restaurant.html` : ajout, modification et suppression de recettes opérationnels (stockage `localStorage`).

## 2. Formulaires prêts pour le backend

Tous les formulaires utilisent `method="post"`, des attributs `name` explicites, la validation Bootstrap (`needs-validation`) et un champ caché `form_type`.
Le chemin `php/…` est celui attendu par le front ; **les scripts PHP restent à écrire par l'équipe backend**.

| Formulaire (page) | `action` | Champs (`name`) |
|---|---|---|
| Contact (pied de page) | `php/contact.php` | `your-name`, `your-surname`, `your-email`, `your-subject`, `your-message` |
| Connexion | `php/connexion.php` | `email`, `password`, `remember` |
| Mot de passe oublié (modale) | `php/mot-de-passe-oublie.php` | `email` |
| Inscription | `php/inscription.php` | `nom`, `prenom`, `email`, `telephone`, `password`, `password_confirm`, `consentement`, `newsletter` |
| Réservation chambre | `php/reservation-chambre.php` | `room_type`, `arrival_date`, `departure_date`, `guests` |
| Réservation soin | `php/reservation-soin.php` | `care_type`, `arrival_date`, `departure_date` |
| Réservation table | `php/reservation-table.php` | `table_type`, `date`, `time`, `guests` |
| Candidature (`multipart/form-data`) | `php/recrutement.php` | `nom`, `prenom`, `email`, `telephone`, `poste`, `cv` (PDF ≤ 2 Mo), `lettre` (PDF ≤ 2 Mo), `consentement` |
| Avis | `php/avis.php` | `nom`, `email`, `categorie`, `note` (1-5), `commentaire`, `consentement` |

Valeurs des listes : chambres `toue | suite-chateau | deluxe-chateau | cosy-riviere | cosy` ; soins `acces-spa | demi-journee | morning-spa | parenthese-dejeuner | evjf | abonnement` ; tables `grand-saint-michel | armes-chateau | bar-relais` ; postes `commis | accueil | chambre | spontanee`.

**Important pour le backend** : la validation JavaScript est un confort utilisateur. Le serveur doit **revalider** toutes les données, hacher les mots de passe (`password_hash`), utiliser des requêtes préparées (PDO) et protéger les formulaires par un jeton CSRF.

### Activer l'envoi réel
Dans `js/main.js`, `const BACKEND_ENABLED = false;`
- `false` : mode démonstration (GitHub Pages) – le formulaire est validé, un message de confirmation s'affiche, rien n'est envoyé.
- `true` : une fois validé, le formulaire est envoyé au serveur LAMP.

### Règles de validation front
Dates dans le futur et départ > arrivée ; table réservable de 12h00 à 14h30 et de 19h00 à 22h00 ; mot de passe ≥ 8 caractères avec majuscule, minuscule et chiffre ; confirmation identique ; CV/lettre en PDF de 2 Mo maximum ; téléphone français ; consentement obligatoire.
Pré-remplissage possible via l'URL : `reservation.html?chambre=suite-chateau`, `?soin=morning-spa`, `?table=bar-relais`, `recrutement.html?poste=accueil`.

## 3. Installation sur le poste du client (Linux + LAMP)

Le site est statique : il suffit de copier le dossier dans la racine web d'Apache.

```bash
sudo cp -r AP3-chambord-html-css-bootstrap-js-eleves /var/www/html/chambord
sudo chown -R www-data:www-data /var/www/html/chambord
sudo systemctl restart apache2
# test : http://localhost/chambord/
```
Les scripts PHP du backend seront déposés dans `/var/www/html/chambord/php/` (dossier à créer).

### Résumé type d'un tutoriel d'installation LAMP (Ubuntu)
> Lien du tutoriel utilisé : **à renseigner par l'équipe** (la consigne demande de trouver et résumer un tutoriel).

1. `sudo apt update && sudo apt upgrade`
2. Apache : `sudo apt install apache2` puis `sudo systemctl enable --now apache2` ; vérifier `http://localhost`.
3. MySQL/MariaDB : `sudo apt install mysql-server` puis `sudo mysql_secure_installation`.
4. PHP : `sudo apt install php libapache2-mod-php php-mysql` ; vérifier avec `php -v`.
5. Pare-feu : `sudo ufw allow "Apache Full"`.
6. Test PHP : créer `/var/www/html/info.php` contenant `<?php phpinfo();`, l'ouvrir, puis **le supprimer**.

## 4. Mise en production sur GitHub Pages (drag & drop)

D'après `ref/tuto.md` :
1. Créer un dépôt **public** (ex. `hotel-chambord`) sur github.com.
2. *Add file → Upload files* : glisser tout le contenu du dossier (avec `index.html` à la racine), puis *Commit changes*.
3. *Settings → Pages* : Branch `main`, dossier `/ (root)`, *Save*.
4. L'URL est `https://<pseudo>.github.io/hotel-chambord/` (quelques minutes).
5. Attention à la casse des noms de fichiers (GitHub Pages est sensible aux majuscules) : les images `Bar-salon.jpg`, `Assiette-vege.jpg`… sont référencées avec leur casse exacte.

À consigner : URL du site en ligne : _à compléter_ ; lien du tutoriel vidéo suivi : _à compléter_ ; capture d'écran du dépôt/Pages : _à ajouter_.
Rappel : sur GitHub Pages, aucun PHP ne s'exécute ; le site fonctionne en mode démonstration (`BACKEND_ENABLED = false`).

## 5. Rapport de tests (réalisé le 10/11/2026, Chromium automatisé)

| Test | Résultat |
|---|---|
| Liens internes et ressources (images, CSS, JS) de toutes les pages | 0 lien cassé |
| Débordement horizontal à 1280 px et 390 px (iPhone 12 Pro) sur les 17 pages | Aucun |
| Erreurs JavaScript en console | Aucune |
| Réservations : champs obligatoires, date de départ ≤ arrivée, heure hors service | Messages d'erreur corrects |
| Pré-remplissage `?chambre=…`, bouton « Postuler » | OK |
| Inscription : mot de passe faible / différent, bouton œil | OK |
| Connexion : modale « mot de passe oublié » | OK |
| Recrutement : refus d'un fichier non PDF | OK |
| Avis : notation par étoiles obligatoire | OK |
| Recherche (`montgolfière` → Activités) | OK |
| Gestion des recettes : ajout, suppression, persistance | OK |
| Bandeau cookies | Affiché à la première visite |

**Restent à faire manuellement** (non automatisables ici) : tests Firefox/Edge/Safari, test sur la machine Linux/LAMP et sur l'URL GitHub Pages, contrôle de contraste, captures d'écran, mise à jour du Trello.

### Checklist de validation
- [ ] Liens et ressources en production
- [x] Responsive validé (desktop, mobile ; tester aussi une tablette)
- [x] Formulaires testés et messages d'erreur cohérents
- [x] Composants Bootstrap opérationnels (navbar, carrousel, modale, accordéons)
- [ ] Tests multi-navigateurs
- [ ] Accessibilité de base (labels, alt, focus : faits ; contrastes à contrôler)
- [ ] Déploiement Linux et GitHub vérifié

## 6. Ressources
- Bootstrap 5.2 : https://getbootstrap.com/docs/5.2/
- GitHub Pages : https://docs.github.com/pages
- Trello (guide) : https://trello.com/guide
- Trello du projet : _lien à ajouter_
