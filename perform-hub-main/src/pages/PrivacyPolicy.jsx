import { Link } from "react-router-dom"
import LegalPage, { OperatorDetail } from "../components/LegalPage"

// Describes what the site actually does with personal data (see the README
// and the backend). Keep it in step with the code when features change.
const sections = [
  {
    id: "operator",
    title: "Cine suntem",
    content: (
      <>
        <p>
          Operatorul datelor tale este <OperatorDetail field="name" label="numele operatorului" />,{" "}
          <OperatorDetail field="idno" label="IDNO, dacă este o companie" />, cu adresa{" "}
          <OperatorDetail field="address" label="adresa" />.
        </p>
        <p>
          Pentru orice întrebare sau cerere despre datele tale ne poți scrie la{" "}
          <OperatorDetail field="email" label="adresa de email pentru confidențialitate" />.
        </p>
      </>
    ),
  },
  {
    id: "ce-date",
    title: "Ce date colectăm",
    content: (
      <>
        <h3>Când îți faci cont</h3>
        <ul>
          <li>numele și adresa de email;</li>
          <li>parola, pe care o păstrăm doar criptată (sub formă de hash): nici noi nu o putem citi;</li>
          <li>tipul contului (client sau artist) și, dacă vrei, telefonul și localitatea.</li>
        </ul>
        <h3>Dacă ești artist</h3>
        <ul>
          <li>genul muzical, descrierea, poza de profil și bannerul;</li>
          <li>fotografiile și videoclipurile pe care le publici;</li>
          <li>zilele și orele în care ești liber.</li>
        </ul>
        <h3>Când trimiți o cerere de rezervare</h3>
        <ul>
          <li>numele, emailul și telefonul de contact pe care le scrii în cerere;</li>
          <li>data și ora, tipul și locul evenimentului și mesajul tău;</li>
          <li>ce se întâmplă cu cererea: confirmare, refuz sau anulare și, la anulare, motivul dat.</li>
        </ul>
        <h3>Date tehnice</h3>
        <ul>
          <li>
            adresa IP și momentul cererilor, folosite pentru siguranță (de exemplu ca să oprim încercările repetate de
            ghicire a parolelor) și în jurnalele tehnice ale serverului.
          </li>
        </ul>
        <p>Nu afișăm reclame, nu folosim instrumente de urmărire a vizitatorilor și nu vindem datele nimănui.</p>
      </>
    ),
  },
  {
    id: "de-ce",
    title: "De ce folosim datele și pe ce temei",
    content: (
      <ul>
        <li>
          <strong>Ca să funcționeze contul și rezervările:</strong> să te poți conecta, să-ți afișăm profilul, să
          trimiți și să primești cereri. Temeiul este contractul dintre noi, adică{" "}
          <Link to="/terms">Termenii și condițiile</Link>.
        </li>
        <li>
          <strong>Ca să-ți trimitem emailuri despre rezervări și cont:</strong> cereri noi, confirmări, refuzuri,
          anulări, resetarea și schimbarea parolei. Temeiul este tot contractul.
        </li>
        <li>
          <strong>Pentru siguranță:</strong> limitarea încercărilor repetate, prevenirea abuzurilor și jurnalele
          tehnice. Temeiul este interesul nostru legitim de a proteja site-ul și utilizatorii.
        </li>
        <li>
          <strong>Pentru statistici despre cum merge SunăBine</strong> (de exemplu câte cereri de rezervare au fost într-o
          săptămână): doar cifre totale, fără să urmărim persoane anume. Temeiul este interesul nostru legitim de a ne
          dezvolta serviciul.
        </li>
        <li>
          <strong>Ca să respectăm legea,</strong> atunci când o autoritate ne cere date în mod legal.
        </li>
      </ul>
    ),
  },
  {
    id: "cine-vede",
    title: "Cine vede datele tale",
    content: (
      <>
        <ul>
          <li>
            <strong>Profilul de artist este public:</strong> oricine vede numele, genul, localitatea, descrierea,
            fotografiile, videoclipurile și zilele libere ale artistului.
          </li>
          <li>
            <strong>Când trimiți o cerere,</strong> artistul vede numele, emailul și telefonul pe care le-ai scris și
            detaliile evenimentului.
          </li>
          <li>
            <strong>Telefonul și emailul artistului</strong> le vede clientul doar după ce artistul confirmă rezervarea.
          </li>
        </ul>
        <p>Pentru ca site-ul să funcționeze, folosim câțiva furnizori, care primesc doar datele de care au nevoie:</p>
        <ul>
          <li>
            <strong>Render</strong>: găzduiește site-ul; serverul nostru se află în Frankfurt (Uniunea Europeană);
          </li>
          <li>
            <strong>MongoDB Atlas</strong>: baza de date, tot în Frankfurt (Uniunea Europeană);
          </li>
          <li>
            <strong>Cloudinary</strong>: păstrează și afișează fotografiile și videoclipurile (Statele Unite);
          </li>
          <li>
            <strong>Resend</strong>: trimite emailurile site-ului (Statele Unite);
          </li>
          <li>
            <strong>Cloudflare</strong>: protejează site-ul și îl livrează rapid (rețea globală).
          </li>
        </ul>
        <p>Datele pot fi transmise autorităților doar atunci când legea ne obligă.</p>
      </>
    ),
  },
  {
    id: "transferuri",
    title: "Transferuri în afara Republicii Moldova",
    content: (
      <p>
        Unii dintre furnizorii de mai sus prelucrează date în Uniunea Europeană sau în Statele Unite. Facem aceste
        transferuri doar cu garanțiile cerute de lege, de exemplu clauze contractuale standard de protecție a datelor
        incluse în contractele cu furnizorii.
      </p>
    ),
  },
  {
    id: "cat-timp",
    title: "Cât timp păstrăm datele",
    content: (
      <ul>
        <li>
          <strong>Contul și profilul:</strong> cât timp ai cont. Îți poți șterge contul oricând din panou (Profil →
          Șterge contul), iar datele personale se șterg pe loc. Dacă ne scrii în schimb, îl ștergem în cel mult 30 de
          zile.
        </li>
        <li>
          <strong>Rezervările:</strong> cât timp există conturile implicate. După ștergerea unui cont, păstrăm din
          rezervări doar ce ne obligă legea sau ce e necesar într-o dispută, apoi le ștergem.
        </li>
        <li>
          <strong>Datele tehnice:</strong> contoarele de încercări se șterg singure după cel mult o oră; jurnalele
          serverului se păstrează pentru scurt timp, de regulă câteva zile.
        </li>
        <li>
          <strong>Notificările din site</strong> (clopoțelul din meniu) se șterg singure după 90 de zile.
        </li>
        <li>
          <strong>Linkurile pentru parolă nouă</strong> expiră după 60 de minute.
        </li>
      </ul>
    ),
  },
  {
    id: "cookie",
    title: "Cookie-uri și stocare în browser",
    content: (
      <>
        <p>
          Folosim un singur cookie, numit <code>token</code>, care te ține conectat la cont timp de 7 zile. Aceeași
          informație este păstrată și în stocarea locală a browserului. Sunt strict necesare ca să poți folosi contul.
        </p>
        <p>
          Nu folosim cookie-uri de analiză, de reclamă sau de la terți, de aceea nu îți cerem acordul pentru cookie-uri.
        </p>
      </>
    ),
  },
  {
    id: "drepturi",
    title: "Drepturile tale",
    content: (
      <>
        <p>Ai dreptul:</p>
        <ul>
          <li>să afli ce date avem despre tine și să primești o copie a lor;</li>
          <li>să le corectezi (pe cele din profil le poți schimba oricând din panoul tău);</li>
          <li>să ceri ștergerea lor (contul ți-l poți șterge și singur, din panou: Profil → Șterge contul);</li>
          <li>să ceri restricționarea prelucrării sau să te opui prelucrării bazate pe interesul nostru legitim;</li>
          <li>să primești datele într-un format pe care îl poți folosi în altă parte (portabilitate).</li>
        </ul>
        <p>
          Pentru oricare dintre acestea scrie-ne la{" "}
          <OperatorDetail field="email" label="adresa de email pentru confidențialitate" />. Îți răspundem în cel mult o
          lună.
        </p>
        <p>
          Dacă ești nemulțumit, poți depune o plângere la Centrul Național pentru Protecția Datelor cu Caracter Personal
          al Republicii Moldova (
          <a href="https://datepersonale.md" target="_blank" rel="noreferrer">
            datepersonale.md
          </a>
          ).
        </p>
      </>
    ),
  },
  {
    id: "siguranta",
    title: "Cum protejăm datele",
    content: (
      <ul>
        <li>toate paginile și datele circulă prin conexiuni criptate (HTTPS);</li>
        <li>parolele sunt păstrate doar criptat, iar încercările repetate de ghicire sunt blocate;</li>
        <li>după schimbarea parolei, contul este deconectat de pe toate dispozitivele;</li>
        <li>datele de contact ale artiștilor apar doar după confirmarea unei rezervări.</li>
      </ul>
    ),
  },
  {
    id: "varsta",
    title: "Vârsta minimă",
    content: <p>SunăBine este pentru persoane de cel puțin 18 ani. Nu colectăm cu bună știință date despre minori.</p>,
  },
  {
    id: "modificari",
    title: "Modificări ale acestei politici",
    content: (
      <p>
        Dacă schimbăm această politică, actualizăm data de sus. Despre schimbările importante te anunțăm pe site sau
        prin email înainte să se aplice.
      </p>
    ),
  },
]

const PrivacyPolicy = () => (
  <LegalPage
    title="Politica de confidențialitate"
    description="Ce date personale colectează SunăBine, cine le vede, cât timp le păstrăm și ce drepturi ai, pe scurt și pe înțeles."
    path="/privacy"
    intro={
      <p>
        Pe scurt: colectăm doar datele de care e nevoie ca să găsești și să rezervi artiști, nu le vindem și nu te
        urmărim. Mai jos afli ce date sunt, cine le vede, cât le păstrăm și ce drepturi ai. Prelucrarea datelor respectă
        Legea nr. 195/2024 privind protecția datelor cu caracter personal a Republicii Moldova.
      </p>
    }
    sections={sections}
  />
)

export default PrivacyPolicy
