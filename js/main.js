

(function () {
  "use strict";

  const DB_KEY = "pocketbook_v1";

  let roster = readRoster();

  const qs = (sel, ctx = document) => ctx.querySelector(sel);

  const btnNew = qs("#btn-new-contact");
  const searchField = qs("#search-field");

  const overlay = qs("#dialog-overlay");
  const dialogBg = qs("#dialog-backdrop");
  const btnClose = qs("#btn-close-dialog");
  const btnCancel = qs("#btn-cancel-dialog");
  const dialogHeading = qs("#dialog-heading");
  const entryForm = qs("#entry-form");

  const fId = qs("#f-id");
  const fName = qs("#f-name");
  const fPhone = qs("#f-phone");
  const fEmail = qs("#f-email");
  const fAddress = qs("#f-address");
  const fGroup = qs("#f-group");
  const fNotes = qs("#f-notes");
  const fStarred = qs("#f-starred");
  const fSos = qs("#f-sos");

  const photoFile = qs("#photo-file");
  const photoRing = qs("#photo-ring");
  const photoData = qs("#photo-data");

  const errName = qs("#err-name");
  const errPhone = qs("#err-phone");
  const errEmail = qs("#err-email");

  const snackbar = qs("#snackbar");
  const snackIcon = qs("#snack-icon");
  const snackText = qs("#snack-text");

  const RE = {
    name: /^[a-zA-Z\u0600-\u06FF ]{2,50}$/,
    phone: /^(010|011|012|015)\d{8}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  };


  function readRoster() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeRoster() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(roster));
    } catch (e) {
      console.warn("Storage write failed", e);
    }
  }

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function initials(name) {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    return parts.length === 1
      ? parts[0][0].toUpperCase()
      : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function paletteClass(name) {
    let n = 0;
    for (const c of name) n += c.charCodeAt(0);
    return `pal-${n % 8}`;
  }

  const groupLabels = {
    family: "Family",
    friends: "Friends",
    work: "Work",
    school: "School",
    other: "Other",
  };


  let snackTimer = null;

  function showSnack(msg, isErr = false) {
    snackText.textContent = msg;
    snackIcon.className = isErr
      ? "fas fa-circle-exclamation snack-ico"
      : "fas fa-check-circle snack-ico";
    snackIcon.style.color = isErr ? "#f87171" : "#34d399";

    snackbar.style.display = "flex";
    snackbar.style.animation = "snackIn 0.3s cubic-bezier(0.34,1.56,0.64,1)";

    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => {
      snackbar.style.animation = "snackOut 0.25s ease forwards";
      setTimeout(() => {
        snackbar.style.display = "none";
      }, 250);
    }, 2800);
  }

 
  function applyValidState(errEl, inputEl, valid) {
    if (valid) {
      errEl.classList.remove("show");
      inputEl.classList.remove("invalid");
    } else {
      errEl.classList.add("show");
      inputEl.classList.add("invalid");
    }
  }

  function checkName() {
    const ok = RE.name.test(fName.value.trim());
    applyValidState(errName, fName, ok);
    return ok;
  }
  function checkPhone() {
    const ok = RE.phone.test(fPhone.value.trim());
    applyValidState(errPhone, fPhone, ok);
    return ok;
  }
  function checkEmail() {
    const v = fEmail.value.trim();
    const ok = !v || RE.email.test(v);
    applyValidState(errEmail, fEmail, ok);
    return ok;
  }

  function validateForm() {
    const okN = checkName();
    const okP = checkPhone();
    const okE = checkEmail();

    if (!okN || !okP || !okE) {
      let list = "";
      if (!okN)
        list +=
          "<li>Full Name: must be 2–50 letters (Arabic or English) — no numbers or symbols</li>";
      if (!okP)
        list +=
          "<li>Phone Number: must start with 010 / 011 / 012 / 015 and be exactly 11 digits</li>";
      if (!okE)
        list +=
          "<li>Email Address: enter a valid address like name@example.com</li>";
      Swal.fire({
        icon: "error",
        title: "Please fix the following",
        html:
          '<ul style="text-align:left;padding-left:18px;margin:10px 0;line-height:2.4;font-size:0.9rem;">' +
          list +
          "</ul>",
        confirmButtonColor: "#7c3aed",
        confirmButtonText: "Got it",
        customClass: { popup: "swal-rounded" },
      });
      return false;
    }
    return true;
  }

  fName.addEventListener("input", checkName);
  fName.addEventListener("blur", checkName);
  fPhone.addEventListener("input", checkPhone);
  fPhone.addEventListener("blur", checkPhone);
  fEmail.addEventListener("input", checkEmail);
  fEmail.addEventListener
  photoFile.addEventListener("change", function () {
    const file = this.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showSnack("Please upload a valid image file.", true);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      photoData.value = e.target.result;
      photoRing.className = "photo-ring";
      photoRing.innerHTML = `<img src="${e.target.result}" alt="avatar" />`;
    };
    reader.onerror = () => showSnack("Failed to read image file.", true);
    reader.readAsDataURL(file);
  });


  function openDialog() {
    overlay.classList.remove("closing");
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeDialog() {
    overlay.classList.remove("open");
    overlay.classList.add("closing");
    document.body.style.overflow = "";
    setTimeout(() => {
      overlay.classList.remove("closing");
      overlay.setAttribute("aria-hidden", "true");
      clearForm();
    }, 310);
  }

  function clearForm() {
    entryForm.reset();
    fId.value = "";
    photoData.value = "";
    photoRing.className = "photo-ring";
    photoRing.innerHTML = '<i class="fas fa-user"></i>';
    [errName, errPhone, errEmail].forEach((e) => e.classList.remove("show"));
    [fName, fPhone, fEmail].forEach((i) => i.classList.remove("invalid"));
  }

  function launchAddDialog() {
    clearForm();
    dialogHeading.textContent = "Add New Contact";
    openDialog();
    setTimeout(() => fName.focus(), 200);
  }

  function launchEditDialog(id) {
    const contact = roster.find((c) => c.id === id);
    if (!contact) return;

    clearForm();
    dialogHeading.textContent = "Edit Contact";

    fId.value = contact.id;
    fName.value = contact.name;
    fPhone.value = contact.phone;
    fEmail.value = contact.email || "";
    fAddress.value = contact.address || "";
    fGroup.value = contact.group || "";
    fNotes.value = contact.notes || "";
    fStarred.checked = !!contact.starred;
    fSos.checked = !!contact.sos;

    if (contact.photo) {
      photoData.value = contact.photo;
      photoRing.className = "photo-ring";
      photoRing.innerHTML = `<img src="${contact.photo}" alt="avatar" />`;
    } else {
      photoRing.className = `photo-ring ${paletteClass(contact.name)}`;
      photoRing.textContent = initials(contact.name);
    }

    openDialog();
  }

  entryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const editId = fId.value;
    const payload = {
      id: editId || makeId(),
      name: fName.value.trim(),
      phone: fPhone.value.trim(),
      email: fEmail.value.trim(),
      address: fAddress.value.trim(),
      group: fGroup.value,
      notes: fNotes.value.trim(),
      starred: fStarred.checked,
      sos: fSos.checked,
      photo: photoData.value || null,
      ts: editId
        ? roster.find((c) => c.id === editId)?.ts ?? Date.now()
        : Date.now(),
    };

    closeDialog();

    if (editId) {
      applyEdit(editId, payload);
      Swal.fire({
        icon: "success",
        title: "Contact Updated!",
        html: `<p style="color:#6b7280;font-size:0.95rem;"><strong style="color:#0f172a;">${payload.name}</strong>'s information has been saved.</p>`,
        confirmButtonColor: "#7c3aed",
        timer: 2500,
        timerProgressBar: true,
        showConfirmButton: false,
      });
    } else {
      applyAdd(payload);
      Swal.fire({
        icon: "success",
        title: "Added! ",
        html: `<p style="color:#6b7280;font-size:0.95rem;"><strong style="color:#0f172a;">${payload.name}</strong> has been added to your contacts.</p>`,
        confirmButtonColor: "#7c3aed",
        timer: 2500,
        timerProgressBar: true,
        showConfirmButton: false,
      });
    }
  });

  function applyAdd(data) {
    roster.push(data);
    writeRoster();
    refresh();
  }

  function applyEdit(id, data) {
    const idx = roster.findIndex((c) => c.id === id);
    if (idx !== -1) roster[idx] = data;
    writeRoster();
    refresh();
  }

  function removeContact(id) {
    const contact = roster.find((c) => c.id === id);
    if (!contact) return;

    Swal.fire({
      title: "Delete Contact?",
      html: `<p style="color:#6b7280;font-size:0.95rem;">You're about to remove <strong style="color:#0f172a;">${contact.name}</strong>.<br>This cannot be undone.</p>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: '<i class="fas fa-trash"></i>&ensp;Yes, Delete',
      cancelButtonText: "Cancel",
      confirmButtonColor: "#f43f5e",
      cancelButtonColor: "#6b7280",
      focusCancel: true,
    }).then((result) => {
      if (!result.isConfirmed) return;

      const card = document.querySelector(`.entry-card[data-cid="${id}"]`);
      const doDelete = () => {
        roster = roster.filter((c) => c.id !== id);
        writeRoster();
        refresh();
        Swal.fire({
          icon: "success",
          title: "Deleted!",
          html: `<p style="color:#6b7280;font-size:0.95rem;"><strong style="color:#0f172a;">${contact.name}</strong> has been removed.</p>`,
          confirmButtonColor: "#7c3aed",
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
        });
      };

      if (card) {
        card.classList.add("leaving");
        setTimeout(doDelete, 390);
      } else {
        doDelete();
      }
    });
  }

  function toggleStarred(id) {
    const c = roster.find((x) => x.id === id);
    if (!c) return;
    c.starred = !c.starred;
    writeRoster();
    refresh();
    animateStat("num-favs");
    showSnack(
      c.starred
        ? `${c.name} added to Favorites ⭐`
        : `${c.name} removed from Favorites`
    );
  }

  function toggleSos(id) {
    const c = roster.find((x) => x.id === id);
    if (!c) return;
    c.sos = !c.sos;
    writeRoster();
    refresh();
    animateStat("num-sos");
    showSnack(
      c.sos
        ? `${c.name} marked as Emergency 🚨`
        : `${c.name} removed from Emergency`
    );
  }

  function animateStat(elId) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
    el.addEventListener("animationend", () => el.classList.remove("pop"), {
      once: true,
    });
  }

  window._pb = { launchEditDialog, removeContact, toggleStarred, toggleSos };


  function filtered() {
    const q = searchField.value.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }

  function avatarEl(contact, size) {
    if (contact.photo) {
      const cls = size === "card" ? "card-avatar" : "mini-avatar";
      return `<div class="${cls}"><img src="${contact.photo}" alt="${contact.name}" /></div>`;
    }
    const pal = paletteClass(contact.name);
    const ini = initials(contact.name);
    if (size === "card") return `<div class="card-avatar ${pal}">${ini}</div>`;
    return `<div class="mini-avatar ${pal}">${ini}</div>`;
  }

  function buildCard(c) {
    const sosDot = c.sos
      ? `<span class="sos-dot"><i class="fas fa-heart-pulse"></i></span>`
      : "";

    let chips = "";
    if (c.group)
      chips += `<span class="chip chip-${c.group}">${
        groupLabels[c.group] || c.group
      }</span>`;
    if (c.sos)
      chips += `<span class="chip chip-sos"><i class="fas fa-heart-pulse"></i> Emergency</span>`;

    let extras = "";
    if (c.email)
      extras += `<div class="extra-row"><div class="extra-ico ico-mail"><i class="fas fa-envelope"></i></div><span>${c.email}</span></div>`;
    if (c.address)
      extras += `<div class="extra-row"><div class="extra-ico ico-loc"><i class="fas fa-location-dot"></i></div><span>${c.address}</span></div>`;
    if (c.notes)
      extras += `<div class="extra-row"><div class="extra-ico ico-note"><i class="fas fa-note-sticky"></i></div><span>${c.notes}</span></div>`;

    const mailBtn = c.email
      ? `<a class="act-btn act-mail" href="mailto:${c.email}" title="Email ${c.name}"><i class="fas fa-envelope"></i></a>`
      : `<span class="act-btn act-dim"><i class="fas fa-envelope"></i></span>`;

    return `
<div class="entry-card" data-cid="${
      c.id
    }" style="animation: cardRise .45s cubic-bezier(.34,1.56,.64,1) both;">
  <div class="card-header-row">
    <div class="card-avatar-holder">
      ${avatarEl(c, "card")}
      ${sosDot}
    </div>
    <div class="card-text">
      <p class="card-name">${c.name}</p>
      <p class="card-phone-num"><i class="fas fa-phone"></i>${c.phone}</p>
    </div>
  </div>
  ${extras ? `<div class="card-extras">${extras}</div>` : ""}
  ${chips ? `<div class="card-chips">${chips}</div>` : ""}
  <div class="card-actions">
    <div class="actions-left">
      <a class="act-btn act-call" href="tel:${c.phone}" title="Call ${c.name}">
        <i class="fas fa-phone"></i>
      </a>
      ${mailBtn}
    </div>
    <div class="actions-right">
      <button class="act-btn ${c.starred ? "act-star-on" : "act-star-off"}"
        onclick="_pb.toggleStarred('${c.id}')"
        title="${c.starred ? "Remove from favorites" : "Add to favorites"}">
        <i class="fas fa-star"></i>
      </button>
      <button class="act-btn ${c.sos ? "act-sos-on" : "act-sos-off"}"
        onclick="_pb.toggleSos('${c.id}')"
        title="${c.sos ? "Remove emergency" : "Mark as emergency"}">
        <i class="fas fa-heart-pulse"></i>
      </button>
      <button class="act-btn act-edit"
        onclick="_pb.launchEditDialog('${c.id}')"
        title="Edit ${c.name}">
        <i class="fas fa-pen"></i>
      </button>
      <button class="act-btn act-del"
        onclick="_pb.removeContact('${c.id}')"
        title="Delete ${c.name}">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  </div>
</div>`;
  }

  function buildMiniRow(c) {
    return `
<div class="mini-row">
  ${avatarEl(c, "mini")}
  <div class="mini-details">
    <p class="mini-name">${c.name}</p>
    <p class="mini-phone">${c.phone}</p>
  </div>
</div>`;
  }

  function renderGrid() {
    const grid = qs("#card-grid");
    const list = filtered();

    if (!list.length) {
      const searching = searchField.value.trim().length > 0;
      grid.innerHTML = `
<div class="no-results">
  <div class="no-icon"><i class="fas fa-${
    searching ? "magnifying-glass" : "address-book"
  }"></i></div>
  <p class="no-title">${
    searching ? "No results found" : "No contacts found"
  }</p>
  <p class="no-hint">${
    searching
      ? "Try a different search term."
      : 'Click "Add Contact" to get started.'
  }</p>
</div>`;
      return;
    }
    grid.innerHTML = list.map(buildCard).join("");
  }

  function renderPanels() {
    const stars = roster.filter((c) => c.starred);
    const sosList = roster.filter((c) => c.sos);

    const starHTML = stars.length
      ? stars.map(buildMiniRow).join("")
      : '<p class="panel-empty">No favorites yet</p>';
    const sosHTML = sosList.length
      ? sosList.map(buildMiniRow).join("")
      : '<p class="panel-empty">No emergency contacts</p>';

    qs("#fav-panel").innerHTML = starHTML;
    qs("#fav-panel-m").innerHTML = starHTML;
    qs("#sos-panel").innerHTML = sosHTML;
    qs("#sos-panel-m").innerHTML = sosHTML;
  }

  function renderStats() {
    qs("#num-total").textContent = roster.length;
    qs("#num-favs").textContent = roster.filter((c) => c.starred).length;
    qs("#num-sos").textContent = roster.filter((c) => c.sos).length;
    qs("#count-label").textContent = roster.length;
  }

  function refresh() {
    renderStats();
    renderGrid();
    renderPanels();
  }


  btnNew.addEventListener("click", launchAddDialog);
  btnClose.addEventListener("click", closeDialog);
  btnCancel.addEventListener("click", closeDialog);
  dialogBg.addEventListener("click", closeDialog);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("open")) closeDialog();
  });
  searchField.addEventListener("input", renderGrid);

  refresh();
})();
