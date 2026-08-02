const weddingDate = new Date("2026-10-10T12:00:00+02:00").getTime();

const RSVP_ENDPOINT =
  "https://script.google.com/macros/s/AKfycby8Q8-87OCHyimg-kfykko4R9OXED5xXzMI2ksKwJY5EP_HpUXKGRubqka1ydU20XI_ow/exec";

let guestProfile = null;
let currentStep = 0;

function updateCountdown() {
  const distance = weddingDate - Date.now();

  if (distance <= 0) {
    document.querySelector(".countdown").innerHTML =
      "<p>Oggi è il grande giorno.</p>";
    return;
  }

  document.getElementById("days").textContent =
    Math.floor(distance / (1000 * 60 * 60 * 24));
  document.getElementById("hours").textContent =
    Math.floor((distance / (1000 * 60 * 60)) % 24);
  document.getElementById("minutes").textContent =
    Math.floor((distance / (1000 * 60)) % 60);
  document.getElementById("seconds").textContent =
    Math.floor((distance / 1000) % 60);
}

updateCountdown();
setInterval(updateCountdown, 1000);

const menuToggle = document.getElementById("menuToggle");
const menu = document.getElementById("menu");

menuToggle.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  document.body.classList.toggle("menu-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
});

menu.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    menu.classList.remove("open");
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

const rsvpForm = document.getElementById("rsvpForm");
const rsvpSuccess = document.getElementById("rsvpSuccess");
const rsvpStatus = document.getElementById("rsvpStatus");
const submitRsvp = document.getElementById("submitRsvp");
const guestFields = document.getElementById("guestFields");
const declineMessage = document.getElementById("declineMessage");
const detailsTitle = document.getElementById("detailsTitle");
const successTitle = document.getElementById("successTitle");
const successText = document.getElementById("successText");
const newResponse = document.getElementById("newResponse");
const steps = [...document.querySelectorAll(".rsvp-step")];

function showStep(index) {
  currentStep = Math.max(0, Math.min(index, steps.length - 1));
  steps.forEach((step, i) => step.classList.toggle("active", i === currentStep));
}

function selectedAttendance() {
  return rsvpForm.querySelector('input[name="presenza"]:checked')?.value || "";
}

function prepareFinalStep() {
  const no = selectedAttendance() === "No";
  guestFields.hidden = no;
  declineMessage.hidden = !no;
  detailsTitle.textContent = no
    ? "Grazie per averci risposto"
    : "Ultimi dettagli";

  guestFields.querySelectorAll("input, select, textarea").forEach(field => {
    field.disabled = no;
  });
}

document.querySelectorAll(".next-step").forEach(button => {
  button.addEventListener("click", () => {
    const active = steps[currentStep];
    const requiredFields = [
      ...active.querySelectorAll(
        "input[required], select[required], textarea[required]"
      )
    ];

    const valid = requiredFields.every(field => field.reportValidity());
    if (!valid) return;
    if (currentStep === 1 && !selectedAttendance()) return;

    if (currentStep === 1) prepareFinalStep();
    showStep(currentStep + 1);
  });
});

document.querySelectorAll(".previous-step").forEach(button => {
  button.addEventListener("click", () => showStep(currentStep - 1));
});

function loadGuestById(id) {
  return new Promise((resolve, reject) => {
    const callbackName =
      "__guestCallback_" + Date.now() + "_" + Math.floor(Math.random() * 10000);

    const script = document.createElement("script");
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Tempo di risposta scaduto."));
    }, 12000);

    function cleanup() {
      clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = data => {
      cleanup();
      if (data && data.ok) resolve(data.guest);
      else reject(new Error(data?.error || "Invito non trovato."));
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("Impossibile collegarsi al servizio invitati."));
    };

    script.src =
      RSVP_ENDPOINT +
      "?action=guest&id=" +
      encodeURIComponent(id) +
      "&callback=" +
      encodeURIComponent(callbackName) +
      "&t=" +
      Date.now();

    document.head.appendChild(script);
  });
}

function categoryMessage(category, plural) {
  if (category === "Parenti") {
    return plural
      ? "Siamo felici di condividere con voi un momento così importante per la nostra famiglia."
      : "Siamo felici di condividere con te un momento così importante per la nostra famiglia.";
  }

  if (category === "Amici") {
    return plural
      ? "Non vediamo l'ora di vivere e festeggiare questa giornata insieme a voi."
      : "Non vediamo l'ora di vivere e festeggiare questa giornata insieme a te.";
  }

  if (category === "Colleghi") {
    return plural
      ? "Ci farebbe davvero piacere condividere con voi questo giorno speciale."
      : "Ci farebbe davvero piacere condividere con te questo giorno speciale.";
  }

  return plural
    ? "Siamo felici di invitarvi a condividere con noi questo giorno speciale."
    : "Siamo felici di invitarti a condividere con noi questo giorno speciale.";
}

function applyGuestProfile(guest) {
  guestProfile = guest;
  const plural = Number(guest.personeAttese) > 1;
  const name = guest.nome || "Ospite";

  document.getElementById("guestWelcome").hidden = false;
  document.getElementById("guestWelcomeEyebrow").textContent =
    plural ? "Il nostro invito per voi" : "Il nostro invito per te";
  document.getElementById("guestWelcomeTitle").textContent =
    "Ciao " + name + "!";
  document.getElementById("guestWelcomeText").textContent =
    guest.messaggioPersonalizzato ||
    categoryMessage(guest.categoria, plural);

  if (guest.stato && guest.stato !== "In attesa") {
    const status = document.getElementById("guestCurrentStatus");
    status.hidden = false;

    const labels = {
      "Confermato":
        plural
          ? "Avete già confermato la partecipazione. Potete aggiornare la risposta in qualsiasi momento."
          : "Hai già confermato la partecipazione. Puoi aggiornare la risposta in qualsiasi momento.",
      "Non partecipa":
        plural
          ? "Ci avete comunicato che non potrete partecipare. Potete modificare la risposta se cambiano i programmi."
          : "Ci hai comunicato che non potrai partecipare. Puoi modificare la risposta se cambiano i programmi.",
      "Disdetta":
        plural
          ? "La precedente conferma è stata annullata. Potete aggiornare nuovamente la risposta."
          : "La precedente conferma è stata annullata. Puoi aggiornare nuovamente la risposta."
    };

    status.textContent = labels[guest.stato] || "";
  }

  const guestName = document.getElementById("guestName");
  guestName.value = name;
  guestName.readOnly = true;

  document.getElementById("rsvpHeading").textContent =
    plural
      ? "Confermate la vostra presenza"
      : "Conferma la tua presenza";

  document.getElementById("rsvpIntro").textContent =
    plural
      ? "Fateci sapere se sarete dei nostri e segnalateci eventuali intolleranze o esigenze particolari."
      : "Facci sapere se sarai dei nostri e segnalaci eventuali intolleranze o esigenze particolari.";

  document.getElementById("attendanceTitle").textContent =
    plural ? "Sarete con noi?" : "Sarai con noi?";

  document.getElementById("yesDescription").textContent =
    plural
      ? "Non vediamo l'ora di festeggiare con voi"
      : "Non vediamo l'ora di festeggiare con te";

  document.getElementById("noLabel").textContent =
    plural
      ? "Purtroppo non potremo esserci"
      : "Purtroppo non potrò esserci";

  document.getElementById("noDescription").textContent =
    plural
      ? "Vi saremo vicini con il pensiero"
      : "Vi sarò vicino con il pensiero";

  document.querySelector('input[name="persone"]').value =
    Math.max(Number(guest.personeAttese) || 1, 1);

  // L'identità è già nota: si parte direttamente dalla presenza.
  showStep(1);

  applyGiftMode(guest.sezioneRegalo, plural);
}

function applyGiftMode(mode, plural) {
  const giftSection = document.getElementById("regalo");
  const giftLink = document.querySelector('.menu a[href="#regalo"]');
  const giftHeading = document.getElementById("giftHeading");
  const giftCopy = document.getElementById("giftCopy");
  const ibanBox = document.getElementById("ibanBox");

  giftHeading.textContent = plural
    ? "La vostra presenza sarà il regalo più bello"
    : "La tua presenza sarà il regalo più bello";

  if (mode === "Nascosto") {
    giftSection.hidden = true;
    if (giftLink) giftLink.hidden = true;
    return;
  }

  giftSection.hidden = false;
  if (giftLink) giftLink.hidden = false;

  if (mode === "Solo messaggio") {
    giftCopy.hidden = true;
    ibanBox.hidden = true;
  } else {
    giftCopy.hidden = false;
    ibanBox.hidden = false;
    giftCopy.textContent = plural
      ? "Se desiderate contribuire ai nostri progetti futuri, potete fare riferimento a questo IBAN."
      : "Se desideri contribuire ai nostri progetti futuri, puoi fare riferimento a questo IBAN.";
  }
}

async function initialisePersonalInvite() {
  const params = new URLSearchParams(window.location.search);
  const id = (params.get("id") || "").trim();

  if (!id) {
    const legacyGuest = params.get("guest");
    if (legacyGuest) {
      document.getElementById("guestName").value = legacyGuest;
    }
    return;
  }

  document.body.classList.add("guest-loading");

  try {
    const guest = await loadGuestById(id);
    applyGuestProfile(guest);
  } catch (error) {
    console.error(error);
    rsvpStatus.textContent =
      "Non siamo riusciti a riconoscere l'invito personale. Puoi comunque compilare il modulo.";
    rsvpStatus.className = "rsvp-status error";
  } finally {
    document.body.classList.remove("guest-loading");
  }
}

rsvpForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!rsvpForm.reportValidity()) return;

  submitRsvp.disabled = true;
  submitRsvp.textContent = "Invio in corso…";
  rsvpStatus.textContent = "";

  const formData = new FormData(rsvpForm);
  const payload = Object.fromEntries(formData.entries());

  payload.id = guestProfile?.id || "";
  payload.timestampClient = new Date().toISOString();
  payload.pagina = window.location.href;

  if (payload.presenza === "No") {
    payload.persone = "0";
    payload.bambini = "0";
    payload.alimentazione = "";
    payload.note = "";
  }

  try {
    await fetch(RSVP_ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    rsvpForm.hidden = true;
    rsvpSuccess.hidden = false;

    const plural = guestProfile
      ? Number(guestProfile.personeAttese) > 1
      : Number(payload.persone) > 1;

    const displayName =
      guestProfile?.nome || (payload.nome || "").trim().split(" ")[0];

    if (payload.presenza === "Sì") {
      successTitle.textContent =
        "Grazie" + (displayName ? ", " + displayName : "") + "!";
      successText.textContent = plural
        ? "La vostra conferma è stata registrata. Non vediamo l'ora di festeggiare insieme."
        : "La tua conferma è stata registrata. Non vediamo l'ora di festeggiare insieme.";
    } else {
      successTitle.textContent =
        "Grazie" +
        (displayName ? ", " + displayName : "") +
        " per averci risposto.";
      successText.textContent = plural
        ? "Ci dispiace che non possiate esserci. Vi penseremo durante questa giornata speciale."
        : "Ci dispiace che tu non possa esserci. Ti penseremo durante questa giornata speciale.";
    }

    newResponse.textContent = "Modifica nuovamente la risposta";
  } catch (error) {
    console.error(error);
    rsvpStatus.textContent =
      "Non siamo riusciti a inviare la risposta. Riprova tra poco.";
    rsvpStatus.className = "rsvp-status error";
  } finally {
    submitRsvp.disabled = false;
    submitRsvp.textContent = "Invia risposta";
  }
});

newResponse.addEventListener("click", () => {
  rsvpForm.reset();
  guestFields.hidden = false;
  declineMessage.hidden = true;
  rsvpSuccess.hidden = true;
  rsvpForm.hidden = false;

  if (guestProfile) {
    document.getElementById("guestName").value = guestProfile.nome;
    document.getElementById("guestName").readOnly = true;
    document.querySelector('input[name="persone"]').value =
      Math.max(Number(guestProfile.personeAttese) || 1, 1);
    showStep(1);
  } else {
    showStep(0);
  }
});

initialisePersonalInvite();
