const weddingDate = new Date("2026-10-10T12:00:00+02:00").getTime();

function updateCountdown() {
  const now = Date.now();
  const distance = weddingDate - now;

  if (distance <= 0) {
    document.querySelector(".countdown").innerHTML = "<p>Oggi è il grande giorno.</p>";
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



// RSVP collegato a Google Sheets
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycby8Q8-87OCHyimg-kfykko4R9OXED5xXzMI2ksKwJY5EP_HpUXKGRubqka1ydU20XI_ow/exec";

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
let currentStep = 0;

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
  detailsTitle.textContent = no ? "Grazie per averci risposto" : "Ultimi dettagli";

  guestFields.querySelectorAll("input, select, textarea").forEach(field => {
    field.disabled = no;
  });
}

document.querySelectorAll(".next-step").forEach(button => {
  button.addEventListener("click", () => {
    const active = steps[currentStep];
    const requiredFields = [...active.querySelectorAll("input[required], select[required], textarea[required]")];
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

// Link personalizzato: ?guest=Mario%20Rossi
const guestParam = new URLSearchParams(window.location.search).get("guest");
if (guestParam) {
  const guestName = document.getElementById("guestName");
  guestName.value = guestParam;
}

rsvpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!rsvpForm.reportValidity()) return;

  submitRsvp.disabled = true;
  submitRsvp.textContent = "Invio in corso…";
  rsvpStatus.textContent = "";

  const formData = new FormData(rsvpForm);
  const payload = Object.fromEntries(formData.entries());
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
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    rsvpForm.hidden = true;
    rsvpSuccess.hidden = false;

    const firstName = (payload.nome || "").trim().split(" ")[0];
    if (payload.presenza === "Sì") {
      successTitle.textContent = `Grazie${firstName ? ", " + firstName : ""}!`;
      successText.textContent = "La tua conferma è stata registrata. Non vediamo l'ora di festeggiare insieme.";
    } else {
      successTitle.textContent = `Grazie${firstName ? ", " + firstName : ""} per averci risposto.`;
      successText.textContent = "Ci dispiace che tu non possa esserci. Ti penseremo durante questa giornata speciale.";
    }
  } catch (error) {
    console.error(error);
    rsvpStatus.textContent = "Non siamo riusciti a inviare la risposta. Riprova tra poco.";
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
  showStep(0);
  const guestName = document.getElementById("guestName");
  if (guestParam) guestName.value = guestParam;
});
