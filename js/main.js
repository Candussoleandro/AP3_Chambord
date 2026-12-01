/* ==========================================================================
   Hôtel Chambord – JavaScript du site
   --------------------------------------------------------------------------
   1. Configuration (BACKEND_ENABLED)
   2. Apparition des sections au défilement
   3. Validation Bootstrap des formulaires + règles métier
   4. Affichage / masquage des mots de passe
   5. Pré-remplissage des formulaires via l'URL (?chambre=…, ?poste=…)
   6. Bandeau cookies
   7. Recherche dans le site
   8. Gestion des recettes (pages/gestion_restaurant.html)
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. CONFIGURATION
   BACKEND_ENABLED = false  → mode démonstration (GitHub Pages, pas de PHP) :
                              le formulaire est validé puis un message de
                              confirmation s'affiche, sans envoi réel.
   BACKEND_ENABLED = true   → après validation, le formulaire est envoyé
                              normalement (method="post", action="php/…")
                              au serveur LAMP.
   -------------------------------------------------------------------------- */
const BACKEND_ENABLED = false;

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 Mo pour les CV / lettres

/* Utilitaire : échappe le texte avant de l'insérer dans du HTML */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/* Utilitaire : date du jour au format AAAA-MM-JJ (heure locale) */
function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

/* Utilitaire : chemin vers la racine du site ("" pour index.html, "../" dans /pages) */
function siteRoot() {
  const brand = document.querySelector("a.navbar-brand");
  const href = brand ? brand.getAttribute("href") : "index.html";
  return href.replace("index.html", "");
}

/* --------------------------------------------------------------------------
   2. APPARITION DES SECTIONS AU DÉFILEMENT
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", function () {
  const sections = document.querySelectorAll("section");

  function handleScroll() {
    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        section.classList.add("fade-in");
      }
    });
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleScroll);
  handleScroll();

  initForms();
  initPasswordToggles();
  prefillFromUrl();
  initCookieBanner();
  initSearchPage();
  initRecipeManager();
});

/* --------------------------------------------------------------------------
   3. VALIDATION DES FORMULAIRES
   Chaque formulaire porte la classe .needs-validation et l'attribut novalidate.
   Les règles supplémentaires s'activent selon les attributs data-* des champs.
   -------------------------------------------------------------------------- */
function setError(field, message) {
  field.setCustomValidity(message || "");
  const feedback = field.parentElement.querySelector(".invalid-feedback");
  if (feedback && message) feedback.textContent = message;
}

/* Règles métier propres aux formulaires du site */
function applyCustomRules(form) {
  // 3.1 dates : arrivée ≥ aujourd'hui, départ > arrivée
  form.querySelectorAll("[data-date-start]").forEach((start) => {
    const end = form.querySelector(start.dataset.dateStart);
    start.min = todayISO();
    if (end) end.min = start.value || todayISO();
    if (start.value && start.value < todayISO()) {
      setError(start, "La date ne peut pas être dans le passé.");
    } else {
      setError(start, "");
    }
    if (end) {
      if (end.value && start.value && end.value <= start.value) {
        setError(end, "La date de départ doit être après la date d'arrivée.");
      } else if (end.value && end.value < todayISO()) {
        setError(end, "La date ne peut pas être dans le passé.");
      } else {
        setError(end, "");
      }
    }
  });

  // 3.2 date simple (réservation de table) : pas dans le passé
  form.querySelectorAll("[data-future-date]").forEach((input) => {
    input.min = todayISO();
    if (input.value && input.value < todayISO()) {
      setError(input, "La date ne peut pas être dans le passé.");
    } else {
      setError(input, "");
    }
  });

  // 3.3 heure du restaurant : déjeuner (12h00-14h30) ou dîner (19h00-22h00)
  form.querySelectorAll("[data-service-hours]").forEach((input) => {
    if (!input.value) return setError(input, "");
    const [h, m] = input.value.split(":").map(Number);
    const minutes = h * 60 + m;
    const midi = minutes >= 12 * 60 && minutes <= 14 * 60 + 30;
    const soir = minutes >= 19 * 60 && minutes <= 22 * 60;
    setError(
      input,
      midi || soir ? "" : "Services : déjeuner 12h00–14h30, dîner 19h00–22h00."
    );
  });

  // 3.4 confirmation du mot de passe
  form.querySelectorAll("[data-match]").forEach((confirm) => {
    const original = form.querySelector(confirm.dataset.match);
    setError(
      confirm,
      original && confirm.value !== original.value
        ? "Les mots de passe ne correspondent pas."
        : ""
    );
  });

  // 3.5 mot de passe robuste : 8 caractères, majuscule, minuscule, chiffre
  form.querySelectorAll("[data-strong-password]").forEach((pwd) => {
    if (!pwd.value) return setError(pwd, "");
    const ok =
      pwd.value.length >= 8 &&
      /[a-z]/.test(pwd.value) &&
      /[A-Z]/.test(pwd.value) &&
      /\d/.test(pwd.value);
    setError(
      pwd,
      ok ? "" : "8 caractères minimum avec une majuscule, une minuscule et un chiffre."
    );
  });

  // 3.6 fichiers : PDF uniquement, 2 Mo maximum
  form.querySelectorAll('input[type="file"][data-pdf]').forEach((input) => {
    const file = input.files && input.files[0];
    if (!file) return setError(input, "");
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
      setError(input, "Le fichier doit être au format PDF.");
    } else if (file.size > MAX_FILE_SIZE) {
      setError(input, "Le fichier dépasse 2 Mo.");
    } else {
      setError(input, "");
    }
  });
}

function showFeedback(form, success) {
  let box = form.querySelector("[data-feedback]");
  if (!box) {
    box = document.createElement("div");
    box.setAttribute("data-feedback", "");
    box.setAttribute("role", "alert");
    form.appendChild(box);
  }
  box.className = "alert " + (success ? "alert-success" : "alert-danger") + " mt-3";
  box.textContent = success
    ? "Merci ! Votre demande est valide (mode démonstration : aucune donnée n'a été envoyée)."
    : "Le formulaire contient des erreurs. Merci de les corriger.";
}

function initForms() {
  document.querySelectorAll("form.needs-validation").forEach((form) => {
    // Revalidation en direct pendant la saisie
    form.addEventListener("input", () => applyCustomRules(form));
    form.addEventListener("change", () => applyCustomRules(form));

    form.addEventListener("submit", (event) => {
      applyCustomRules(form);
      const valid = form.checkValidity();
      form.classList.add("was-validated");

      if (!valid) {
        event.preventDefault();
        event.stopPropagation();
        const firstInvalid = form.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (!BACKEND_ENABLED) {
        // Mode démonstration : on n'envoie rien, on affiche une confirmation
        event.preventDefault();
        const data = {};
        new FormData(form).forEach((v, k) => {
          // jamais de mot de passe dans la console
          data[k] = /password|mdp/i.test(k) ? "••••••••" : v instanceof File ? v.name : v;
        });
        console.info("[Démo] Données prêtes pour le backend :", data);
        showFeedback(form, true);
        form.reset();
        form.classList.remove("was-validated");
      }
      // BACKEND_ENABLED = true : le navigateur envoie le formulaire au PHP
    });
  });
}

/* --------------------------------------------------------------------------
   4. MOT DE PASSE : bouton œil
   <button data-toggle-password="#id-du-champ">
   -------------------------------------------------------------------------- */
function initPasswordToggles() {
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.querySelector(btn.dataset.togglePassword);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute(
        "aria-label",
        show ? "Masquer le mot de passe" : "Afficher le mot de passe"
      );
      const icon = btn.querySelector("i");
      if (icon) icon.className = show ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
    });
  });
}

/* --------------------------------------------------------------------------
   5. PRÉ-REMPLISSAGE VIA L'URL
   reservation.html?chambre=suite  → sélectionne la valeur dans #room-type
   recrutement.html?poste=accueil  → sélectionne la valeur dans #job-position
   -------------------------------------------------------------------------- */
function prefillFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const map = {
    chambre: "#room-type",
    soin: "#care-type",
    table: "#table-type",
    poste: "#job-position",
  };
  Object.entries(map).forEach(([param, selector]) => {
    const value = params.get(param);
    const select = document.querySelector(selector);
    if (value && select && [...select.options].some((o) => o.value === value)) {
      select.value = value;
    }
  });
}

/* Bouton « Postuler » d'une offre : choisit le poste dans le formulaire */
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-apply]");
  if (!btn) return;
  const select = document.querySelector("#job-position");
  if (select) select.value = btn.dataset.apply;
});

/* --------------------------------------------------------------------------
   6. BANDEAU COOKIES (consentement mémorisé dans localStorage)
   -------------------------------------------------------------------------- */
function initCookieBanner() {
  let choice = null;
  try {
    choice = localStorage.getItem("chambord-cookies");
  } catch (e) {
    /* stockage indisponible : le bandeau s'affiche à chaque visite */
  }
  if (choice) return;

  const root = siteRoot();
  const legalUrl = (root === "" ? "pages/" : "") + "politique-cookies.html";
  const banner = document.createElement("div");
  banner.id = "cookie-banner";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-label", "Gestion des cookies");
  banner.innerHTML =
    '<div class="container d-flex flex-column flex-md-row align-items-md-center gap-3">' +
    '<p class="mb-0 flex-grow-1 small">Ce site utilise uniquement des cookies techniques nécessaires à son fonctionnement. ' +
    "Les cookies de mesure d'audience ne sont activés qu'avec votre accord. " +
    '<a href="' + legalUrl + '">En savoir plus</a></p>' +
    '<div class="d-flex gap-2">' +
    '<button type="button" class="btn btn-outline-light btn-sm" data-cookie="refuse">Refuser</button>' +
    '<button type="button" class="btn btn-light btn-sm fw-bold" data-cookie="accept">Accepter</button>' +
    "</div></div>";
  document.body.appendChild(banner);

  banner.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cookie]");
    if (!btn) return;
    try {
      localStorage.setItem("chambord-cookies", btn.dataset.cookie);
    } catch (err) {
      /* ignoré */
    }
    banner.remove();
  });
}

/* --------------------------------------------------------------------------
   7. RECHERCHE DANS LE SITE (index statique, fonctionne sans serveur)
   Le formulaire de la barre de navigation envoie ?q=… vers pages/recherche.html
   -------------------------------------------------------------------------- */
const SEARCH_INDEX = [
  { title: "Accueil", url: "../index.html", text: "bienvenue hôtel chambord domaine château loire relais séjour" },
  { title: "Chambres", url: "chambres.html", text: "chambre toue relais suite junior deluxe luxe cosy vue château rivière hébergement nuit" },
  { title: "Restaurant et bar", url: "restaurant.html", text: "restaurant grand saint-michel armes du château bar du relais chef cuisine carte menu dîner déjeuner gastronomie" },
  { title: "Spa", url: "spa.html", text: "spa soin massage hammam sauna jacuzzi anne semonin abonnement morning parenthèse déjeuner evjf bien-être détente" },
  { title: "Activités", url: "activites.html", text: "activités vélo balade montgolfière golf nature forêt loire à vélo loisirs" },
  { title: "Avis des clients", url: "avis.html", text: "avis témoignages notes commentaires clients" },
  { title: "Réservation", url: "reservation.html", text: "réservation réserver chambre soin table date arrivée départ" },
  { title: "Contact et accès", url: "contact.html", text: "contact accès adresse plan paris voiture a10 a85 blois téléphone email" },
  { title: "Recrutement", url: "recrutement.html", text: "recrutement emploi offre commis cuisine agent accueil femme de chambre candidature cv postuler" },
  { title: "Connexion", url: "connexion.html", text: "connexion se connecter compte identifiant mot de passe" },
  { title: "Créer un compte", url: "inscription.html", text: "inscription créer compte client" },
  { title: "Mentions légales", url: "mentions-legales.html", text: "mentions légales éditeur hébergeur propriété intellectuelle" },
  { title: "Protection des données", url: "politique-protection-donnees.html", text: "rgpd données personnelles protection droits cnil" },
  { title: "Politique cookies", url: "politique-cookies.html", text: "cookies traceurs consentement" },
];

function normalize(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function initSearchPage() {
  const container = document.querySelector("#search-results");
  if (!container) return;
  const q = (new URLSearchParams(window.location.search).get("q") || "").trim();
  const label = document.querySelector("#search-query");
  if (label) label.textContent = q;

  if (q.length < 2) {
    container.innerHTML =
      '<p class="text-muted">Saisissez au moins 2 caractères dans la barre de recherche.</p>';
    return;
  }
  const words = normalize(q).split(/\s+/).filter(Boolean);
  const results = SEARCH_INDEX.filter((page) => {
    const haystack = normalize(page.title + " " + page.text);
    return words.every((w) => haystack.includes(w));
  });

  if (!results.length) {
    container.innerHTML =
      "<p>Aucun résultat pour « " + escapeHtml(q) + " ». Essayez un autre mot-clé (chambre, spa, vélo…).</p>";
    return;
  }
  container.innerHTML =
    '<div class="list-group">' +
    results
      .map(
        (r) =>
          '<a class="list-group-item list-group-item-action" href="' + r.url + '">' +
          "<strong>" + escapeHtml(r.title) + "</strong></a>"
      )
      .join("") +
    "</div>";
}

/* --------------------------------------------------------------------------
   8. GESTION DES RECETTES (pages/gestion_restaurant.html)
   Les recettes déjà présentes dans le HTML sont lues puis conservées dans
   localStorage. Ajout, modification et suppression sont gérés ici.
   -------------------------------------------------------------------------- */
function initRecipeManager() {
  const form = document.querySelector("#recipe-form");
  const list = document.querySelector("#recipe-list");
  if (!form || !list) return;

  const STORAGE_KEY = "chambord-recettes";
  let recipes = [];
  let editingId = null;

  function readInitialRecipes() {
    return [...list.querySelectorAll("[data-recipe-card]")].map((card, i) => ({
      id: Date.now() + i,
      name: card.querySelector(".card-title").textContent.trim(),
      ingredients: card
        .querySelector("[data-ingredients]")
        .innerText.replace(/^Ingrédients\s*:/i, "")
        .split("\n")
        .map((l) => l.replace(/^-\s*/, "").trim())
        .filter(Boolean)
        .join("\n"),
      steps: card
        .querySelector(".accordion-body")
        .innerText.split("\n")
        .map((l) => l.replace(/^\d+\.\s*/, "").trim())
        .filter(Boolean)
        .join("\n"),
      image: card.querySelector("img").getAttribute("src"),
    }));
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    } catch (e) {
      /* quota dépassé ou stockage indisponible : on garde en mémoire */
    }
  }

  function render() {
    if (!recipes.length) {
      list.innerHTML = '<p class="text-muted">Aucune recette pour le moment.</p>';
      return;
    }
    list.innerHTML = recipes
      .map((r) => {
        const ingredients = r.ingredients
          .split("\n")
          .filter(Boolean)
          .map((l) => "- " + escapeHtml(l))
          .join("<br />");
        const steps = r.steps
          .split("\n")
          .filter(Boolean)
          .map((l, i) => i + 1 + ". " + escapeHtml(l))
          .join("<br />");
        return (
          '<div class="col-md-6 col-lg-4 mb-4"><div class="card h-100" data-recipe-card data-id="' + r.id + '">' +
          '<img src="' + escapeHtml(r.image) + '" class="card-img-top" alt="' + escapeHtml(r.name) + '" style="height:200px;object-fit:cover" />' +
          '<div class="card-body"><h5 class="card-title">' + escapeHtml(r.name) + "</h5>" +
          '<p class="card-text" data-ingredients><strong>Ingrédients :</strong><br />' + ingredients + "</p>" +
          '<div class="accordion" id="acc-' + r.id + '"><div class="accordion-item">' +
          '<h2 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#col-' + r.id + '" aria-expanded="false" aria-controls="col-' + r.id + '">Étapes</button></h2>' +
          '<div id="col-' + r.id + '" class="accordion-collapse collapse" data-bs-parent="#acc-' + r.id + '"><div class="accordion-body">' + steps + "</div></div></div></div>" +
          '<div class="mt-3"><button type="button" class="btn btn-warning me-2" data-action="edit">Modifier</button>' +
          '<button type="button" class="btn btn-danger" data-action="delete">Supprimer</button></div>' +
          "</div></div></div>"
        );
      })
      .join("");
  }

  // Chargement : localStorage, sinon recettes présentes dans le HTML
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    stored = null;
  }
  recipes = Array.isArray(stored) && stored.length ? stored : readInitialRecipes();
  render();
  save();

  // Boutons Modifier / Supprimer (délégation d'événements)
  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = Number(btn.closest("[data-recipe-card]").dataset.id);
    const recipe = recipes.find((r) => r.id === id);
    if (!recipe) return;

    if (btn.dataset.action === "delete") {
      if (confirm("Supprimer la recette « " + recipe.name + " » ?")) {
        recipes = recipes.filter((r) => r.id !== id);
        save();
        render();
      }
    } else {
      editingId = id;
      form.querySelector("#recipe-name").value = recipe.name;
      form.querySelector("#recipe-ingredients").value = recipe.ingredients;
      form.querySelector("#recipe-steps").value = recipe.steps;
      form.querySelector("[type=submit]").textContent = "Enregistrer les modifications";
      form.scrollIntoView({ behavior: "smooth" });
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.classList.add("was-validated");
    if (!form.checkValidity()) return;

    const name = form.querySelector("#recipe-name").value.trim();
    const ingredients = form.querySelector("#recipe-ingredients").value.trim();
    const steps = form.querySelector("#recipe-steps").value.trim();
    const file = form.querySelector("#recipe-image").files[0];
    const existing = recipes.find((r) => r.id === editingId);

    function commit(image) {
      if (existing) {
        Object.assign(existing, { name, ingredients, steps, image: image || existing.image });
      } else {
        recipes.push({ id: Date.now(), name, ingredients, steps, image: image || "../img/Assiette-vege.jpg" });
      }
      editingId = null;
      form.reset();
      form.classList.remove("was-validated");
      form.querySelector("[type=submit]").textContent = "Ajouter la recette";
      save();
      render();
    }

    if (file) {
      if (file.size > 1024 * 1024) {
        alert("L'image dépasse 1 Mo.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => commit(reader.result);
      reader.readAsDataURL(file);
    } else {
      commit(null);
    }
  });
}
