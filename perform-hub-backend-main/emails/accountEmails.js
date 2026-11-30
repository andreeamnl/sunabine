// Emails about someone's account, in Romanian. Each returns { subject, html, text }.
import { b, email } from "./layout.js"

// The link to choose a new password
export function passwordResetEmail({ name, url, minutes }) {
  return email("Resetează-ți parola pe SunăBine", {
    heading: "Ai cerut o parolă nouă",
    paragraphs: [
      `Bună, ${b(name)}! Apasă butonul de mai jos ca să-ți alegi o parolă nouă.`,
      `Linkul funcționează o singură dată, în următoarele ${minutes} de minute.`,
    ],
    button: { label: "Alege o parolă nouă", url },
    footnote: "Dacă nu ai cerut tu asta, ignoră emailul: parola ta rămâne aceeași.",
  })
}

// Sent after the password was changed, so the owner notices if it wasn't them
export function passwordChangedEmail({ name, loginUrl, resetUrl }) {
  return email("Parola ta SunăBine a fost schimbată", {
    heading: "Parola ta a fost schimbată",
    paragraphs: [
      `Bună, ${b(name)}. Parola contului tău tocmai a fost schimbată, iar toate dispozitivele pe care erai conectat au fost deconectate.`,
      `Dacă n-ai fost tu, alege imediat o parolă nouă: <a href="${resetUrl}">resetează parola</a>.`,
    ],
    button: { label: "Intră în cont", url: loginUrl },
  })
}
