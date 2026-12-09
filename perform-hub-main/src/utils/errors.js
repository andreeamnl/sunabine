// Turns an API error into a message for the user, in the visitor's language.
// The API answers in English with stable codes (see the README's "Input
// rules" and "Booking rules"); translating here keeps every screen
// consistent. The texts below are Romanian; Russian is in i18n/ru.js.
import i18n, { tKey } from "../i18n"

const BY_CODE = {
  SLOT_TAKEN: tKey("Intervalul acesta tocmai a fost rezervat de altcineva. Alege altă oră."),
  CANCELLATION_WINDOW_CLOSED: tKey(
    "Rezervările pot fi anulate cu cel puțin 48 de ore înainte de eveniment. Pentru o anulare mai târzie, contactează artistul.",
  ),
  INVALID_TRANSITION: tKey("Această rezervare nu mai poate fi modificată."),
  INVALID_STATUS: tKey("Această acțiune nu este permisă."),
  NOT_CANCELABLE: tKey("Această rezervare este deja anulată sau refuzată."),
  REJECT_INSTEAD: tKey("Refuză cererea în loc să o anulezi."),
  REASON_REQUIRED: tKey("Scrie motivul anulării."),
  EMAIL_TAKEN: tKey("Există deja un cont cu acest email."),
  INVALID_JSON: tKey("Datele trimise nu sunt valide. Reîncarcă pagina și încearcă din nou."),
  PAYLOAD_TOO_LARGE: tKey("Datele trimise sunt prea mari."),
  TOO_MANY_REQUESTS: tKey("Prea multe încercări. Așteaptă câteva minute și încearcă din nou."),
  RESET_LINK_INVALID: tKey("Linkul pentru parolă nouă nu mai este valabil. Cere unul nou."),
  PASSWORD_INCORRECT: tKey("Parola nu este corectă."),
  ACTIVE_BOOKINGS: tKey(
    "Ai rezervări confirmate care urmează. Anulează-le din Rezervări sau așteaptă să treacă evenimentele, apoi poți șterge contul.",
  ),
}

const BY_MESSAGE = {
  "Invalid credentials": tKey("Email sau parolă greșită."),
  "Authentication required": tKey("Autentifică-te pentru a continua."),
  "Invalid or expired token": tKey("Sesiunea a expirat. Autentifică-te din nou."),
  "User already exists with this email": BY_CODE.EMAIL_TAKEN,
  "Performer not found": tKey("Artistul nu a fost găsit."),
  "Booking not found": tKey("Rezervarea nu a fost găsită."),
  "Not authorized to cancel this booking": tKey("Nu poți anula această rezervare."),
  "Not authorized to update this booking": tKey("Nu poți modifica această rezervare."),
  "Selected date is not available": tKey("Data aleasă nu mai este disponibilă."),
  "Selected time slot is not available": tKey("Ora aleasă nu mai este disponibilă."),
  "This time slot is already booked": BY_CODE.SLOT_TAKEN,
  "You can't book yourself": tKey("Nu îți poți trimite o cerere ție."),
  "Only performers can do this": tKey("Doar artiștii pot face asta."),
  "Server error": tKey("A apărut o eroare. Încearcă din nou."),
  "Something went wrong!": tKey("A apărut o eroare. Încearcă din nou."),
  // Input rules
  "Please enter a valid email address": tKey("Introdu o adresă de email validă."),
  "Password must be at least 8 characters": tKey("Parola trebuie să aibă cel puțin 8 caractere."),
  "Password must be at most 128 characters": tKey("Parola poate avea cel mult 128 de caractere."),
  "Please enter a valid phone number": tKey("Introdu un număr de telefon valid."),
  "Please enter a valid link": tKey("Introdu un link valid."),
  "Links must start with https://": tKey("Linkurile trebuie să înceapă cu https://."),
  "Dates must look like YYYY-MM-DD": tKey("Data nu este validă."),
  "That date doesn't exist": tKey("Data aleasă nu există."),
  "Dates can't be in the past": tKey("Datele nu pot fi în trecut."),
  "Times must look like HH:MM": tKey("Ora nu este validă."),
  "A time slot must end after it starts": tKey("Ora de sfârșit trebuie să fie după ora de început."),
  "Each date can only appear once": tKey("Fiecare dată poate apărea o singură dată."),
  "Invalid ID": tKey("Linkul nu este valid."),
  "Role must be client or performer": tKey("Alege dacă ești client sau artist."),
  "This reset link is invalid or has expired": tKey("Linkul pentru parolă nouă nu mai este valabil. Cere unul nou."),
  "Password is required": tKey("Scrie parola."),
  "You can add at most 50 photos and videos": tKey("Poți avea cel mult 50 de fotografii și videoclipuri."),
  "Media type must be image or video": tKey("Poți adăuga doar fotografii și videoclipuri."),
}

// "<Label> is required" / "<Label> must be at most N characters", per field
// (whole sentences, since the grammar differs from field to field)
const FIELDS = {
  Name: {
    required: tKey("Numele este obligatoriu."),
    tooLong: tKey("Numele poate avea cel mult {{max}} de caractere."),
  },
  Bio: {
    required: tKey("Descrierea este obligatorie."),
    tooLong: tKey("Descrierea poate avea cel mult {{max}} de caractere."),
  },
  Genre: {
    required: tKey("Genul este obligatoriu."),
    tooLong: tKey("Genul poate avea cel mult {{max}} de caractere."),
  },
  Location: {
    required: tKey("Locația este obligatorie."),
    tooLong: tKey("Locația poate avea cel mult {{max}} de caractere."),
  },
  "Event type": {
    required: tKey("Tipul evenimentului este obligatoriu."),
    tooLong: tKey("Tipul evenimentului poate avea cel mult {{max}} de caractere."),
  },
  "Event location": {
    required: tKey("Locația evenimentului este obligatorie."),
    tooLong: tKey("Locația evenimentului poate avea cel mult {{max}} de caractere."),
  },
  "Event details": {
    required: tKey("Detaliile evenimentului sunt obligatorii."),
    tooLong: tKey("Detaliile evenimentului pot avea cel mult {{max}} de caractere."),
  },
  Message: {
    required: tKey("Mesajul este obligatoriu."),
    tooLong: tKey("Mesajul poate avea cel mult {{max}} de caractere."),
  },
  Reason: {
    required: tKey("Motivul este obligatoriu."),
    tooLong: tKey("Motivul poate avea cel mult {{max}} de caractere."),
  },
}

function translateMessage(message) {
  if (!message) return null
  if (BY_MESSAGE[message]) return i18n.t(BY_MESSAGE[message])

  const required = message.match(/^(.+) is required$/)
  if (required && FIELDS[required[1]]) return i18n.t(FIELDS[required[1]].required)

  const tooLong = message.match(/^(.+) must be at most (\d+) characters$/)
  if (tooLong && FIELDS[tooLong[1]]) return i18n.t(FIELDS[tooLong[1]].tooLong, { max: tooLong[2] })

  return null
}

// fallback: what to say if the error isn't one we know (already translated)
export function apiErrorMessage(error, fallback = i18n.t("A apărut o eroare. Încearcă din nou.")) {
  if (error?.response === undefined && error?.request) {
    return i18n.t("Nu ne-am putut conecta la server. Verifică internetul și încearcă din nou.")
  }
  const data = error?.response?.data
  const byCode = BY_CODE[data?.code]
  return (byCode && i18n.t(byCode)) || translateMessage(data?.message) || fallback
}
