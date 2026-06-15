// ═══════════════════════════════════════════
// NAVIGATION ENTRE PAGES
// ═══════════════════════════════════════════
function afficherPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function allerAuMenu() { afficherPage('page-menu'); }
function allerAuxChansons() { afficherPage('page-chansons'); chargerChansons(); }
function allerAlaRecherche() { afficherPage('page-recherche'); document.getElementById('search-input').value = ''; document.getElementById('liste-recherche').innerHTML = ''; }
function allerAAdmin() { afficherPage('page-admin-login'); document.getElementById('admin-password').value = ''; document.getElementById('login-error').classList.add('hidden'); }

// ═══════════════════════════════════════════
// CHANSONS
// ═══════════════════════════════════════════
async function chargerChansons() {
  const res = await fetch('/api/songs');
  const songs = await res.json();
  const liste = document.getElementById('liste-chansons');
  liste.innerHTML = '';
  songs.forEach(song => {
    const li = document.createElement('li');
    li.textContent = song.titre;
    li.onclick = () => ouvrirPresentation(song);
    liste.appendChild(li);
  });
}

// ═══════════════════════════════════════════
// RECHERCHE
// ═══════════════════════════════════════════
async function rechercherChanson() {
  const query = document.getElementById('search-input').value.toLowerCase();
  const liste = document.getElementById('liste-recherche');
  liste.innerHTML = '';

  if (query.length === 0) return;

  const res = await fetch('/api/songs');
  const songs = await res.json();
  const resultats = songs.filter(s => s.titre.toLowerCase().includes(query));

  if (resultats.length === 0) {
    liste.innerHTML = '<li style="color:#aaa;cursor:default;">Aucune chanson trouvée</li>';
    return;
  }

  resultats.forEach(song => {
    const li = document.createElement('li');
    li.textContent = song.titre;
    li.onclick = () => ouvrirPresentation(song);
    liste.appendChild(li);
  });
}

// ═══════════════════════════════════════════
// MODE PRÉSENTATION
// ═══════════════════════════════════════════
let chansonActuelle = null;
let coupletActuel = 0;

function ouvrirPresentation(song) {
  chansonActuelle = song;
  coupletActuel = 0;
  document.getElementById('presentation-titre').textContent = song.titre;
  afficherCouplet();
  document.getElementById('presentation').classList.remove('hidden');
}

function afficherCouplet() {
  document.getElementById('presentation-texte').textContent = chansonActuelle.couplets[coupletActuel];
  document.getElementById('presentation-counter').textContent =
    `${coupletActuel + 1} / ${chansonActuelle.couplets.length}`;
}

function coupletSuivant() {
  if (coupletActuel < chansonActuelle.couplets.length - 1) { coupletActuel++; afficherCouplet(); }
}

function coupletPrecedent() {
  if (coupletActuel > 0) { coupletActuel--; afficherCouplet(); }
}

function quitterPresentation() {
  document.getElementById('presentation').classList.add('hidden');
}

// ═══════════════════════════════════════════
// ADMIN - CONNEXION
// ═══════════════════════════════════════════
async function seConnecter() {
  const password = document.getElementById('admin-password').value;
  const res = await fetch('/api/check-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  });
  const data = await res.json();
  if (data.success) {
    afficherPage('page-admin');
    chargerListeAdmin();
    afficherTab('tab-ajouter');
  } else {
    document.getElementById('login-error').classList.remove('hidden');
  }
}

function seDeconnecter() { afficherPage('page-menu'); }

// ═══════════════════════════════════════════
// ADMIN - TABS
// ═══════════════════════════════════════════
function afficherTab(tabId) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  const index = ['tab-ajouter', 'tab-modifier', 'tab-password'].indexOf(tabId);
  document.querySelectorAll('.tab')[index].classList.add('active');
  if (tabId === 'tab-modifier') chargerListeAdmin();
}

// ═══════════════════════════════════════════
// ADMIN - AJOUTER UNE CHANSON
// ═══════════════════════════════════════════
async function ajouterChanson() {
  const titre = document.getElementById('new-titre').value.trim();
  const texte = document.getElementById('new-couplets').value.trim();
  if (!titre || !texte) return alert('Remplis le titre et les couplets !');
  const couplets = texte.split(/\n\s*\n/).map(c => c.trim()).filter(c => c.length > 0);
  await fetch('/api/songs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre, couplets })
  });
  document.getElementById('new-titre').value = '';
  document.getElementById('new-couplets').value = '';
  document.getElementById('add-success').classList.remove('hidden');
  setTimeout(() => document.getElementById('add-success').classList.add('hidden'), 3000);
}

// ═══════════════════════════════════════════
// ADMIN - LISTE MODIFIER / SUPPRIMER
// ═══════════════════════════════════════════
async function chargerListeAdmin() {
  const res = await fetch('/api/songs');
  const songs = await res.json();
  const liste = document.getElementById('liste-admin');
  liste.innerHTML = '';
  songs.forEach(song => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${song.titre}</span>
      <div class="actions">
        <button class="btn-edit" onclick="ouvrirModal(${song.id})">✏️ Modifier</button>
        <button class="btn-delete" onclick="supprimerChanson(${song.id}, '${song.titre.replace(/'/g, "\\'")}')">🗑️ Supprimer</button>
      </div>
    `;
    liste.appendChild(li);
  });
}

// ═══════════════════════════════════════════
// ADMIN - MODIFIER UNE CHANSON
// ═══════════════════════════════════════════
let editId = null;

async function ouvrirModal(id) {
  const res = await fetch('/api/songs');
  const songs = await res.json();
  const song = songs.find(s => s.id === id);
  if (!song) return;
  editId = id;
  document.getElementById('edit-titre').value = song.titre;
  document.getElementById('edit-couplets').value = song.couplets.join('\n\n');
  document.getElementById('modal-modifier').classList.remove('hidden');
}

function fermerModal() {
  document.getElementById('modal-modifier').classList.add('hidden');
  editId = null;
}

async function sauvegarderModification() {
  const titre = document.getElementById('edit-titre').value.trim();
  const texte = document.getElementById('edit-couplets').value.trim();
  const couplets = texte.split(/\n\s*\n/).map(c => c.trim()).filter(c => c.length > 0);
  await fetch(`/api/songs/${editId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titre, couplets })
  });
  fermerModal();
  chargerListeAdmin();
}

// ═══════════════════════════════════════════
// ADMIN - SUPPRIMER UNE CHANSON
// ═══════════════════════════════════════════
async function supprimerChanson(id, titre) {
  if (!confirm(`Supprimer "${titre}" ?`)) return;
  await fetch(`/api/songs/${id}`, { method: 'DELETE' });
  chargerListeAdmin();
}

// ═══════════════════════════════════════════
// ADMIN - CHANGER MOT DE PASSE
// ═══════════════════════════════════════════
async function changerMotDePasse() {
  const old_password = document.getElementById('old-password').value;
  const new_password = document.getElementById('new-password').value;
  const confirmPwd = document.getElementById('confirm-password').value;
  const msg = document.getElementById('pwd-message');

  if (new_password !== confirmPwd) {
    msg.textContent = '❌ Les mots de passe ne correspondent pas !';
    msg.className = 'error';
    msg.classList.remove('hidden');
    return;
  }

  const res = await fetch('/api/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ old_password, new_password })
  });
  const data = await res.json();
  if (data.success) {
    msg.textContent = '✅ Mot de passe changé avec succès !';
    msg.className = 'success';
    document.getElementById('old-password').value = '';
    document.getElementById('new-password').value = '';
    document.getElementById('confirm-password').value = '';
  } else {
    msg.textContent = '❌ Ancien mot de passe incorrect !';
    msg.className = 'error';
  }
  msg.classList.remove('hidden');
  setTimeout(() => msg.classList.add('hidden'), 3000);
}

// ═══════════════════════════════════════════
// CLAVIER
// ═══════════════════════════════════════════
document.addEventListener('keydown', e => {
  const pres = document.getElementById('presentation');
  if (pres.classList.contains('hidden')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') coupletSuivant();
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') coupletPrecedent();
  if (e.key === 'Escape') quitterPresentation();
});

document.getElementById('admin-password').addEventListener('keydown', e => {
  if (e.key === 'Enter') seConnecter();
});