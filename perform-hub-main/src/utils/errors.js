// Turns an API error into a Romanian message for the user. The API answers in
// English with stable codes (see the README's "Input rules" and "Booking
// rules"); translating here keeps every screen consistent, and is the one
// place to extend when Russian is added.

const BY_CODE = {
  SLOT_TAKEN: "Intervalul acesta tocmai a fost rezervat de altcineva. Alege altă oră.",
  CANCELLATION_WINDOW_CLOSED:
    "Rezervările pot fi anulate cu cel puțin 48 de ore înainte de eveniment. Pentru o anulare mai târzie, contactează artistul.",
  INVALID_TRANSITION: "Această rezervare nu mai poate fi modificată.",
  INVALID_STATUS: "Această acțiune nu este permisă.",
  NOT_CANCELABLE: "Această rezervare este deja anulată sau refuzată.",
  REJECT_INSTEAD: "Refuză cererea în loc să o anulezi.",
  REASON_REQUIRED: "Scrie motivul anulării.",
  EMAIL_TAKEN: "Există deja un cont cu acest email.",
  INVALID_JSON: "Datele trimise nu sunt valide. Reîncarcă pagina și încearcă din nou.",
  PAYLOAD_TOO_LARGE: "Datele trimise sunt prea mari.",
  TOO_MANY_REQUESTS: "Prea multe încercări. Așteaptă câteva minute și încearcă din nou.",
  RESET_LINK_INVALID: "Linkul pentru parolă nouă nu mai este valabil. Cere unul nou.",
  PASSWORD_INCORRECT: "Parola nu este corectă.",
  ACTIVE_BOOKINGS:
    "Ai rezervări confirmate care urmează. Anulează-le din Rezervări sau așteaptă să treacă evenimentele, apoi poți șterge contul.",
}

const BY_MESSAGE = {
  "Invalid credentials": "Email sau parolă greșită.",
  "Authentication required": "Autentifică-te pentru a continua.",
  "Invalid or expired token": "Sesiunea a expirat. Autentifică-te din nou.",
  "User already exists with this email": BY_CODE.EMAIL_TAKEN,
  "Performer not found": "Artistul nu a fost găsit.",
  "Booking not found": "Rezervarea nu a fost găsită.",
  "Not authorized to cancel this booking": "Nu poți anula această rezervare.",
  "Not authorized to update this booking": "Nu poți modifica această rezervare.",
  "Selected date is not available": "Data aleasă nu mai este disponibilă.",
  "Selected time slot is not available": "Ora aleasă nu mai este disponibilă.",
  "This time slot is already booked": BY_CODE.SLOT_TAKEN,
  "You can't book yourself": "Nu îți poți trimite o cerere ție.",
  "Only performers can do this": "Doar artiștii pot face asta.",
  "Server error": "A apărut o eroare. Încearcă din nou.",
  "Something went wrong!": "A apărut o eroare. Încearcă din nou.",
  // Input rules
  "Please enter a valid email address": "Introdu o adresă de email validă.",
  "Password must be at least 8 characters": "Parola trebuie să aibă cel puțin 8 caractere.",
  "Password must be at most 128 characters": "Parola poate avea cel mult 128 de caractere.",
  "Please enter a valid phone number": "Introdu un număr de telefon valid.",
  "Please enter a valid link": "Introdu un link valid.",
  "Links must start with https://": "Linkurile trebuie să înceapă cu https://.",
  "Dates must look like YYYY-MM-DD": "Data nu este validă.",
  "That date doesn't exist": "Data aleasă nu există.",
  "Dates can't be in the past": "Datele nu pot fi în trecut.",
  "Times must look like HH:MM": "Ora nu este validă.",
  "A time slot must end after it starts": "Ora de sfârșit trebuie să fie după ora de început.",
  "Each date can only appear once": "Fiecare dată poate apărea o singură dată.",
  "Invalid ID": "Linkul nu este valid.",
  "Role must be client or performer": "Alege dacă ești client sau artist.",
  "This reset link is invalid or has expired": "Linkul pentru parolă nouă nu mai este valabil. Cere unul nou.",
  "Password is required": "Scrie parola.",
  "You can add at most 50 photos and videos": "Poți avea cel mult 50 de fotografii și videoclipuri.",
  "Media type must be image or video": "Poți adăuga doar fotografii și videoclipuri.",
}

// Field labels used in "<Label> is required" / "<Label> must be at most N characters"
const FIELDS = {
  Name: ["Numele", "m"],
  Bio: ["Descrierea", "f"],
  Genre: ["Genul", "m"],
  Location: ["Locația", "f"],
  "Event type": ["Tipul evenimentului", "m"],
  "Event location": ["Locația evenimentului", "f"],
  "Event details": ["Detaliile evenimentului", "n"],
  Message: ["Mesajul", "m"],
  Reason: ["Motivul", "m"],
}

function translateMessage(message) {
  if (!message) return null
  if (BY_MESSAGE[message]) return BY_MESSAGE[message]

  const required = message.match(/^(.+) is required$/)
  if (required && FIELDS[required[1]]) {
    const [label, gender] = FIELDS[required[1]]
    return `${label} ${gender === "f" ? "este obligatorie" : gender === "n" ? "sunt obligatorii" : "este obligatoriu"}.`
  }

  const tooLong = message.match(/^(.+) must be at most (\d+) characters$/)
  if (tooLong && FIELDS[tooLong[1]]) {
    const [label, gender] = FIELDS[tooLong[1]]
    return `${label} ${gender === "n" ? "pot" : "poate"} avea cel mult ${tooLong[2]} de caractere.`
  }

  return null
}

// fallback: what to say if the error isn't one we know (already in Romanian)
export function apiErrorMessage(error, fallback = "A apărut o eroare. Încearcă din nou.") {
  if (error?.response === undefined && error?.request) {
    return "Nu ne-am putut conecta la server. Verifică internetul și încearcă din nou."
  }
  const data = error?.response?.data
  return BY_CODE[data?.code] || translateMessage(data?.message) || fallback
}
