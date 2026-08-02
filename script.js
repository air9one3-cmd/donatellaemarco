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


// INCOLLA QUI L'URL DELLA WEB APP DI GOOGLE APPS SCRIPT
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycby8Q8-87OCHyimg-kfykko4R9OXED5xXzMI2ksKwJY5EP_HpUXKGRubqka1ydU20XI_ow/exec";

const rsvpForm = document.getElementById("rsvpForm");
const rsvpStatus = document.getElementById("rsvpStatus");
const submitRsvp = document.getElementById("submitRsvp");
const presenzaField = document.getElementById("presenza");
const guestFields = document.getElementById("guestFields");

function updateGuestFields() {
  const notComing = presenzaField.value === "No";
  guestFields.hidden = notComing;

  guestFields.querySelectorAll("input, select, textarea").forEach(field => {
    field.disabled = notComing;
  });
}

presenzaField.addEventListener("change", updateGuestFields);
updateGuestFields();

rsvpForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!rsvpForm.reportValidity()) return;

  if (!RSVP_ENDPOINT.startsWith("https://script.google.com/")) {
    rsvpStatus.textContent = "Il modulo non è ancora collegato. Completa prima la configurazione Google.";
    rsvpStatus.className = "rsvp-status error";
    return;
  }

  submitRsvp.disabled = true;
  submitRsvp.textContent = "Invio in corso…";
  rsvpStatus.textContent = "";

  const formData = new FormData(rsvpForm);
  const payload = Object.fromEntries(formData.entries());
  payload.timestampClient = new Date().toISOString();
  payload.pagina = window.location.href;

  try {
    const response = await fetch(RSVP_ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    rsvpStatus.textContent = "Grazie! La tua risposta è stata registrata.";
    rsvpStatus.className = "rsvp-status success";
    rsvpForm.reset();
    updateGuestFields();
  } catch (error) {
    console.error(error);
    rsvpStatus.textContent = "Non siamo riusciti a inviare la risposta. Riprova tra poco.";
    rsvpStatus.className = "rsvp-status error";
  } finally {
    submitRsvp.disabled = false;
    submitRsvp.textContent = "Conferma presenza";
  }
});
