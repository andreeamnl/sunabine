import { Link } from "react-router-dom"
import LegalPage, { OperatorDetail } from "../components/LegalPage"

// The rules for using SunăBine. The booking rules here match the ones the
// server enforces (README, "Booking rules"); keep them in step.
const sections = [
  {
    id: "despre",
    title: "Ce este SunăBine",
    content: (
      <>
        <p>
          SunăBine este o platformă online care ajută clienții să găsească artiști (muzicieni, trupe, DJ) pentru
          evenimente în Republica Moldova și să le trimită cereri de rezervare. Platforma este administrată de{" "}
          <OperatorDetail field="name" label="numele operatorului" />.
        </p>
        <p>
          SunăBine pune în legătură clienții și artiștii, dar nu este parte a înțelegerii dintre ei. În prezent, plățile
          nu se fac prin platformă.
        </p>
      </>
    ),
  },
  {
    id: "acceptare",
    title: "Acceptarea termenilor",
    content: (
      <p>
        Folosind site-ul sau creându-ți un cont, accepți acești termeni și{" "}
        <Link to="/privacy">Politica de confidențialitate</Link>. Dacă nu ești de acord cu ei, te rugăm să nu folosești
        SunăBine.
      </p>
    ),
  },
  {
    id: "cont",
    title: "Contul tău",
    content: (
      <ul>
        <li>Trebuie să ai cel puțin 18 ani ca să-ți faci cont.</li>
        <li>Datele din cont trebuie să fie adevărate și actualizate.</li>
        <li>Parola este doar a ta; răspunzi pentru tot ce se face din contul tău.</li>
        <li>Un cont de artist poate reprezenta o persoană sau o formație.</li>
        <li>
          Dacă bănuiești că altcineva îți folosește contul, schimbă-ți parola (te deconectăm de pe toate dispozitivele)
          și anunță-ne.
        </li>
      </ul>
    ),
  },
  {
    id: "rezervari",
    title: "Cum funcționează rezervările",
    content: (
      <>
        <ul>
          <li>Clientul trimite o cerere pentru o zi și o oră în care artistul este liber.</li>
          <li>Artistul confirmă sau refuză cererea. Ambele părți primesc un email.</li>
          <li>
            Rezervarea este stabilită doar după confirmarea artistului. Abia atunci clientul vede telefonul și emailul
            artistului.
          </li>
          <li>
            Prețul, plata, avansul, durata programului și detaliile tehnice se stabilesc direct între client și artist.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "anulari",
    title: "Anulări",
    content: (
      <ul>
        <li>
          Clientul poate anula o rezervare din panoul său până cu 48 de ore înainte de eveniment (ora Moldovei). După
          aceea, anularea se discută direct cu artistul.
        </li>
        <li>Artistul poate anula o rezervare confirmată, dar trebuie să spună motivul.</li>
        <li>Cealaltă parte este anunțată prin email despre orice anulare.</li>
        <li>
          Eventualele avansuri sau penalități pentru anulare sunt cele stabilite între client și artist; SunăBine nu le
          încasează și nu le returnează.
        </li>
      </ul>
    ),
  },
  {
    id: "artisti",
    title: "Ce așteptăm de la artiști",
    content: (
      <ul>
        <li>informații adevărate despre ei, repertoriu și componență;</li>
        <li>zilele libere ținute la zi;</li>
        <li>răspuns la cereri cât mai repede, prin confirmare sau refuz;</li>
        <li>respectarea rezervărilor confirmate.</li>
      </ul>
    ),
  },
  {
    id: "continut",
    title: "Fotografiile, videoclipurile și textele publicate",
    content: (
      <>
        <p>
          Ce publici (fotografii, videoclipuri, descrieri) rămâne al tău. Ne dai dreptul, gratuit și neexclusiv, să le
          afișăm pe SunăBine cât timp sunt pe profilul tău.
        </p>
        <p>
          Publici doar conținut pentru care ai drepturile necesare, inclusiv acordul persoanelor care apar în el. Nu
          este permis conținut ilegal, jignitor, discriminatoriu sau care încalcă drepturile de autor ale altcuiva.
          Putem șterge un astfel de conținut.
        </p>
      </>
    ),
  },
  {
    id: "interzis",
    title: "Ce nu este permis",
    content: (
      <ul>
        <li>conturi sau cereri de rezervare false;</li>
        <li>mesaje nesolicitate (spam) sau hărțuirea altor utilizatori;</li>
        <li>folosirea datelor de contact primite prin SunăBine în alt scop decât rezervarea respectivă;</li>
        <li>încercări de a ocoli măsurile de securitate sau de a accesa conturile altora;</li>
        <li>copierea automată a datelor de pe site (scraping).</li>
      </ul>
    ),
  },
  {
    id: "suspendare",
    title: "Suspendarea și închiderea contului",
    content: (
      <p>
        Putem suspenda sau închide un cont care încalcă acești termeni, după ce, de regulă, îl avertizăm. Îți poți
        șterge contul oricând din panou (Profil → Șterge contul), după ce anulezi rezervările confirmate care urmează,
        sau scriindu-ne la <OperatorDetail field="email" label="adresa de email de contact" />.
      </p>
    ),
  },
  {
    id: "raspundere",
    title: "Răspunderea noastră",
    content: (
      <>
        <p>
          Facem tot posibilul ca SunăBine să funcționeze bine și sigur, dar nu putem garanta că site-ul va fi disponibil
          fără întrerupere.
        </p>
        <p>
          Nu răspundem pentru prestația artiștilor, pentru calitatea evenimentelor sau pentru înțelegerile dintre
          clienți și artiști. Aceste limite se aplică doar în măsura permisă de lege și nu îți restrâng drepturile de
          consumator.
        </p>
      </>
    ),
  },
  {
    id: "modificari",
    title: "Modificări ale termenilor",
    content: (
      <p>
        Putem actualiza acești termeni. Despre schimbările importante te anunțăm pe site sau prin email cu cel puțin 15
        zile înainte să se aplice. Dacă nu ești de acord cu ele, îți poți închide contul.
      </p>
    ),
  },
  {
    id: "lege",
    title: "Legea aplicabilă și dispute",
    content: (
      <p>
        Acești termeni sunt guvernați de legea Republicii Moldova. Încercăm să rezolvăm orice neînțelegere pe cale
        amiabilă; dacă nu reușim, disputa se soluționează de instanțele competente din Republica Moldova.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <p>
        Ne poți scrie la <OperatorDetail field="email" label="adresa de email de contact" />. Adresa poștală:{" "}
        <OperatorDetail field="address" label="adresa" />.
      </p>
    ),
  },
]

const Terms = () => (
  <LegalPage
    title="Termeni și condiții"
    description="Regulile SunăBine pentru clienți și artiști: conturi, cereri de rezervare, anulări cu 48 de ore înainte și conținutul publicat."
    path="/terms"
    intro={
      <p>
        Acestea sunt regulile de folosire a SunăBine, pentru clienți și pentru artiști. Le-am scris cât mai clar; dacă
        ceva nu e limpede, scrie-ne.
      </p>
    }
    sections={sections}
  />
)

export default Terms
