import { BookingLang } from './bookingTranslations';

// Інформація про обробку персональних даних для клієнтів салону (ст. 13 GDPR):
// публічна сторінка /book/:salonSlug/privacy, посилання на неї — у формі
// запису й у плашці SMS. {{salon}} — назва салону.
// Список постачальників і регіонів має відповідати реальній інфраструктурі
// Hirnix: MongoDB Atlas (AWS eu-north-1), API на Render (us-west1),
// фронт на Vercel, Brevo, BulkGate, TurboSMS, Telegram.

export interface PrivacySection {
  title: string;
  body?: string[];
  list?: string[];
}

export interface PrivacyDict {
  title: string;
  intro: string;
  sections: PrivacySection[];
  contactTitle: string;
  updated: string;
  back: string;
  loading: string;
  error: string;
}

const UPDATED = '07.12.2026';

export const privacyTranslations: Record<BookingLang, PrivacyDict> = {
  uk: {
    title: 'Обробка персональних даних',
    intro: 'Тут пояснено, як {{salon}} обробляє ваші дані, коли ви записуєтеся онлайн.',
    sections: [
      {
        title: 'Хто відповідає за ваші дані',
        body: [
          'За ваші дані відповідає {{salon}} (контакти внизу сторінки). Онлайн-запис працює на платформі Hirnix, яка обробляє дані лише за дорученням салону.',
        ],
      },
      {
        title: 'Які дані ми обробляємо',
        list: [
          'ім\'я, телефон і email;',
          'дату народження, Instagram і коментар до запису — якщо салон їх запитує;',
          'дані запису (послуги, майстер, дата й час) та історію відвідувань;',
          'ваш вибір щодо SMS-сповіщень.',
        ],
      },
      {
        title: 'Навіщо і на якій підставі',
        list: [
          'Запис, підтвердження, нагадування, повідомлення про перенесення чи скасування (email, SMS, Telegram) — щоб надати послугу, на яку ви записалися (ст. 6(1)(b) GDPR). SMS надсилаються, лише якщо ви обрали «Так».',
          'Картка клієнта та історія візитів — законний інтерес салону (ст. 6(1)(f) GDPR) і облікові обов\'язки за законом (ст. 6(1)(c) GDPR).',
          'Привітання з днем народження, персональні знижки й прохання залишити відгук — законний інтерес салону щодо власних клієнтів (ст. 6(1)(f) GDPR). Від них можна відмовитися будь-коли, написавши салону.',
        ],
      },
      {
        title: 'Хто ще отримує дані',
        body: ['Платформа Hirnix та її постачальники — лише в обсязі, потрібному для роботи сервісу:'],
        list: [
          'MongoDB Atlas — зберігання даних (ЄС, Швеція);',
          'Render — сервер застосунку (США);',
          'Vercel — розміщення вебсторінки (США);',
          'Brevo — надсилання email (ЄС, Франція);',
          'BulkGate — SMS (ЄС, Чехія); TurboSMS — SMS на українські номери (Україна);',
          'Telegram — лише якщо ви самі підключите бота салону.',
        ],
      },
      {
        title: 'Передача за межі ЄС',
        body: [
          'Частина постачальників працює за межами ЄС (США, Україна, Telegram). Передача відбувається з гарантіями, які передбачає глава V GDPR, зокрема на підставі стандартних договірних положень ЄС, або тому, що вона потрібна для послуги, яку ви самі обрали.',
        ],
      },
      {
        title: 'Як довго зберігаються дані',
        body: [
          'Поки ви є клієнтом салону. Ви можете будь-коли попросити видалити свої дані. Записи, які салон мусить зберігати за законом (наприклад, для обліку), зберігаються протягом встановленого законом строку.',
        ],
      },
      {
        title: 'Ваші права',
        body: [
          'Ви маєте право на доступ до своїх даних, їх виправлення, видалення, обмеження обробки, перенесення та заперечення проти обробки. Щоб скористатися ними, напишіть салону. Ви також можете подати скаргу до органу захисту персональних даних (у Чехії — ÚOOÚ, в Україні — Уповноважений Верховної Ради України з прав людини).',
        ],
      },
      {
        title: 'Чи обов\'язково надавати дані',
        body: [
          'Ім\'я, телефон і email потрібні, щоб записатися онлайн. Інші поля необов\'язкові, якщо салон не позначив їх як обов\'язкові. Рішень, які ґрунтуються лише на автоматизованій обробці й мають для вас юридичні наслідки, не ухвалюється.',
        ],
      },
    ],
    contactTitle: 'Контакти салону',
    updated: `Оновлено: ${UPDATED}`,
    back: 'Повернутися до запису',
    loading: 'Завантаження…',
    error: 'Не вдалося завантажити сторінку. Спробуйте пізніше.',
  },
  en: {
    title: 'Personal data processing',
    intro: 'This page explains how {{salon}} processes your data when you book online.',
    sections: [
      {
        title: 'Who is responsible for your data',
        body: [
          '{{salon}} is responsible for your data (contact details at the bottom of the page). Online booking runs on the Hirnix platform, which processes data only on the salon\'s behalf.',
        ],
      },
      {
        title: 'What data we process',
        list: [
          'name, phone and email;',
          'date of birth, Instagram and a booking comment, if the salon asks for them;',
          'booking details (services, specialist, date and time) and visit history;',
          'your choice about SMS notifications.',
        ],
      },
      {
        title: 'Why and on what legal basis',
        list: [
          'Booking, confirmation, reminders and notices about rescheduling or cancellation (email, SMS, Telegram): to provide the service you booked (Art. 6(1)(b) GDPR). SMS are sent only if you chose “Yes”.',
          'Client record and visit history: the salon\'s legitimate interest (Art. 6(1)(f) GDPR) and legal accounting obligations (Art. 6(1)(c) GDPR).',
          'Birthday greetings, personal discounts and review requests: the salon\'s legitimate interest in its own clients (Art. 6(1)(f) GDPR). You can opt out at any time by writing to the salon.',
        ],
      },
      {
        title: 'Who else receives the data',
        body: ['The Hirnix platform and its providers, only as far as needed to run the service:'],
        list: [
          'MongoDB Atlas: data storage (EU, Sweden);',
          'Render: application server (USA);',
          'Vercel: website hosting (USA);',
          'Brevo: sending email (EU, France);',
          'BulkGate: SMS (EU, Czech Republic); TurboSMS: SMS to Ukrainian numbers (Ukraine);',
          'Telegram: only if you connect the salon\'s bot yourself.',
        ],
      },
      {
        title: 'Transfers outside the EU',
        body: [
          'Some providers operate outside the EU (USA, Ukraine, Telegram). Transfers take place with the safeguards set out in Chapter V GDPR, in particular EU standard contractual clauses, or because they are needed for a service you chose yourself.',
        ],
      },
      {
        title: 'How long we keep data',
        body: [
          'For as long as you are a client of the salon. You can ask for your data to be deleted at any time. Records the salon must keep by law (for example, for accounting) are kept for the period the law requires.',
        ],
      },
      {
        title: 'Your rights',
        body: [
          'You have the right to access, rectify and erase your data, to restrict processing, to data portability and to object to processing. To use these rights, write to the salon. You can also lodge a complaint with a data protection authority (in the Czech Republic: ÚOOÚ; in Ukraine: the Ukrainian Parliament Commissioner for Human Rights).',
        ],
      },
      {
        title: 'Do you have to provide the data',
        body: [
          'Name, phone and email are needed to book online. Other fields are optional unless the salon has made them required. No decisions with legal effects for you are made solely by automated processing.',
        ],
      },
    ],
    contactTitle: 'Salon contacts',
    updated: `Updated: ${UPDATED}`,
    back: 'Back to booking',
    loading: 'Loading…',
    error: 'Could not load the page. Please try again later.',
  },
  cs: {
    title: 'Zpracování osobních údajů',
    intro: 'Na této stránce vysvětlujeme, jak {{salon}} zpracovává vaše údaje při online rezervaci.',
    sections: [
      {
        title: 'Kdo odpovídá za vaše údaje',
        body: [
          'Správcem vašich údajů je {{salon}} (kontakty najdete dole na stránce). Online rezervace běží na platformě Hirnix, která údaje zpracovává pouze na pokyn salonu.',
        ],
      },
      {
        title: 'Jaké údaje zpracováváme',
        list: [
          'jméno, telefon a e-mail;',
          'datum narození, Instagram a komentář k rezervaci, pokud o ně salon žádá;',
          'údaje o rezervaci (služby, specialista, datum a čas) a historii návštěv;',
          'vaši volbu ohledně SMS oznámení.',
        ],
      },
      {
        title: 'Proč a na jakém právním základě',
        list: [
          'Rezervace, potvrzení, připomínky a oznámení o přesunutí či zrušení (e-mail, SMS, Telegram): abychom vám poskytli rezervovanou službu (čl. 6 odst. 1 písm. b) GDPR). SMS posíláme jen tehdy, pokud jste zvolili „Ano“.',
          'Karta klienta a historie návštěv: oprávněný zájem salonu (čl. 6 odst. 1 písm. f) GDPR) a zákonné účetní povinnosti (čl. 6 odst. 1 písm. c) GDPR).',
          'Přání k narozeninám, osobní slevy a žádosti o recenzi: oprávněný zájem salonu vůči vlastním klientům (čl. 6 odst. 1 písm. f) GDPR). Kdykoli je můžete odmítnout zprávou salonu.',
        ],
      },
      {
        title: 'Kdo další údaje dostává',
        body: ['Platforma Hirnix a její dodavatelé, jen v rozsahu nutném pro provoz služby:'],
        list: [
          'MongoDB Atlas: ukládání dat (EU, Švédsko);',
          'Render: aplikační server (USA);',
          'Vercel: hosting webové stránky (USA);',
          'Brevo: odesílání e-mailů (EU, Francie);',
          'BulkGate: SMS (EU, Česko); TurboSMS: SMS na ukrajinská čísla (Ukrajina);',
          'Telegram: jen pokud si bota salonu sami připojíte.',
        ],
      },
      {
        title: 'Předávání mimo EU',
        body: [
          'Někteří dodavatelé působí mimo EU (USA, Ukrajina, Telegram). Předání probíhá se zárukami podle kapitoly V GDPR, zejména na základě standardních smluvních doložek EU, nebo proto, že je nutné pro službu, kterou jste si sami zvolili.',
        ],
      },
      {
        title: 'Jak dlouho údaje uchováváme',
        body: [
          'Po dobu, kdy jste klientem salonu. O výmaz svých údajů můžete kdykoli požádat. Záznamy, které salon musí uchovávat ze zákona (např. pro účetnictví), uchováváme po dobu stanovenou zákonem.',
        ],
      },
      {
        title: 'Vaše práva',
        body: [
          'Máte právo na přístup ke svým údajům, jejich opravu a výmaz, omezení zpracování, přenositelnost a právo vznést námitku proti zpracování. Chcete-li je uplatnit, napište salonu. Můžete také podat stížnost u Úřadu pro ochranu osobních údajů (ÚOOÚ).',
        ],
      },
      {
        title: 'Musíte údaje poskytnout?',
        body: [
          'Jméno, telefon a e-mail jsou nutné pro online rezervaci. Ostatní pole jsou nepovinná, pokud je salon neoznačil jako povinná. Nedochází k rozhodování založenému výhradně na automatizovaném zpracování s právními účinky pro vás.',
        ],
      },
    ],
    contactTitle: 'Kontakty salonu',
    updated: `Aktualizováno: ${UPDATED}`,
    back: 'Zpět k rezervaci',
    loading: 'Načítání…',
    error: 'Stránku se nepodařilo načíst. Zkuste to prosím později.',
  },
  pl: {
    title: 'Przetwarzanie danych osobowych',
    intro: 'Na tej stronie wyjaśniamy, jak {{salon}} przetwarza Twoje dane podczas rezerwacji online.',
    sections: [
      {
        title: 'Kto odpowiada za Twoje dane',
        body: [
          'Administratorem Twoich danych jest {{salon}} (kontakt na dole strony). Rezerwacja online działa na platformie Hirnix, która przetwarza dane wyłącznie w imieniu salonu.',
        ],
      },
      {
        title: 'Jakie dane przetwarzamy',
        list: [
          'imię, telefon i e-mail;',
          'datę urodzenia, Instagram i komentarz do rezerwacji, jeśli salon o nie prosi;',
          'dane rezerwacji (usługi, specjalista, data i godzina) oraz historię wizyt;',
          'Twój wybór dotyczący powiadomień SMS.',
        ],
      },
      {
        title: 'W jakim celu i na jakiej podstawie',
        list: [
          'Rezerwacja, potwierdzenie, przypomnienia i powiadomienia o przełożeniu lub odwołaniu (e-mail, SMS, Telegram): aby wykonać usługę, na którą się zapisałeś (art. 6 ust. 1 lit. b RODO). SMS wysyłamy tylko wtedy, gdy wybrałeś „Tak”.',
          'Karta klienta i historia wizyt: prawnie uzasadniony interes salonu (art. 6 ust. 1 lit. f RODO) oraz obowiązki księgowe wynikające z przepisów (art. 6 ust. 1 lit. c RODO).',
          'Życzenia urodzinowe, rabaty osobiste i prośby o opinię: prawnie uzasadniony interes salonu wobec własnych klientów (art. 6 ust. 1 lit. f RODO). Możesz z nich zrezygnować w każdej chwili, pisząc do salonu.',
        ],
      },
      {
        title: 'Kto jeszcze otrzymuje dane',
        body: ['Platforma Hirnix i jej dostawcy, tylko w zakresie potrzebnym do działania usługi:'],
        list: [
          'MongoDB Atlas: przechowywanie danych (UE, Szwecja);',
          'Render: serwer aplikacji (USA);',
          'Vercel: hosting strony internetowej (USA);',
          'Brevo: wysyłka e-maili (UE, Francja);',
          'BulkGate: SMS (UE, Czechy); TurboSMS: SMS na ukraińskie numery (Ukraina);',
          'Telegram: tylko jeśli sam podłączysz bota salonu.',
        ],
      },
      {
        title: 'Przekazywanie poza UE',
        body: [
          'Część dostawców działa poza UE (USA, Ukraina, Telegram). Przekazanie odbywa się z zabezpieczeniami przewidzianymi w rozdziale V RODO, w szczególności na podstawie standardowych klauzul umownych UE, lub dlatego, że jest potrzebne do usługi, którą sam wybrałeś.',
        ],
      },
      {
        title: 'Jak długo przechowujemy dane',
        body: [
          'Dopóki jesteś klientem salonu. W każdej chwili możesz poprosić o usunięcie swoich danych. Dokumenty, które salon musi przechowywać zgodnie z prawem (np. księgowe), przechowujemy przez okres wymagany przepisami.',
        ],
      },
      {
        title: 'Twoje prawa',
        body: [
          'Masz prawo dostępu do swoich danych, ich sprostowania i usunięcia, ograniczenia przetwarzania, przenoszenia danych oraz wniesienia sprzeciwu wobec przetwarzania. Aby z nich skorzystać, napisz do salonu. Możesz też złożyć skargę do organu ochrony danych osobowych (w Polsce: Prezes UODO, w Czechach: ÚOOÚ).',
        ],
      },
      {
        title: 'Czy podanie danych jest obowiązkowe',
        body: [
          'Imię, telefon i e-mail są potrzebne do rezerwacji online. Pozostałe pola są opcjonalne, chyba że salon oznaczył je jako wymagane. Nie podejmujemy decyzji opartych wyłącznie na zautomatyzowanym przetwarzaniu, które wywołują wobec Ciebie skutki prawne.',
        ],
      },
    ],
    contactTitle: 'Kontakt z salonem',
    updated: `Aktualizacja: ${UPDATED}`,
    back: 'Wróć do rezerwacji',
    loading: 'Ładowanie…',
    error: 'Nie udało się załadować strony. Spróbuj ponownie później.',
  },
  de: {
    title: 'Verarbeitung personenbezogener Daten',
    intro: 'Hier erklären wir, wie {{salon}} Ihre Daten verarbeitet, wenn Sie online buchen.',
    sections: [
      {
        title: 'Wer für Ihre Daten verantwortlich ist',
        body: [
          'Verantwortlich für Ihre Daten ist {{salon}} (Kontaktdaten unten auf der Seite). Die Online-Buchung läuft auf der Plattform Hirnix, die Daten nur im Auftrag des Salons verarbeitet.',
        ],
      },
      {
        title: 'Welche Daten wir verarbeiten',
        list: [
          'Name, Telefonnummer und E-Mail;',
          'Geburtsdatum, Instagram und Kommentar zur Buchung, falls der Salon danach fragt;',
          'Buchungsdaten (Leistungen, Mitarbeiter, Datum und Uhrzeit) und Besuchshistorie;',
          'Ihre Wahl zu SMS-Benachrichtigungen.',
        ],
      },
      {
        title: 'Zweck und Rechtsgrundlage',
        list: [
          'Buchung, Bestätigung, Erinnerungen und Mitteilungen über Verschiebung oder Absage (E-Mail, SMS, Telegram): zur Erbringung der gebuchten Leistung (Art. 6 Abs. 1 lit. b DSGVO). SMS werden nur gesendet, wenn Sie „Ja“ gewählt haben.',
          'Kundenkartei und Besuchshistorie: berechtigtes Interesse des Salons (Art. 6 Abs. 1 lit. f DSGVO) und gesetzliche Aufbewahrungspflichten (Art. 6 Abs. 1 lit. c DSGVO).',
          'Geburtstagsgrüße, persönliche Rabatte und Bitten um Bewertung: berechtigtes Interesse des Salons gegenüber eigenen Kunden (Art. 6 Abs. 1 lit. f DSGVO). Sie können jederzeit widersprechen, indem Sie dem Salon schreiben.',
        ],
      },
      {
        title: 'Wer die Daten noch erhält',
        body: ['Die Plattform Hirnix und ihre Dienstleister, nur soweit für den Betrieb nötig:'],
        list: [
          'MongoDB Atlas: Datenspeicherung (EU, Schweden);',
          'Render: Anwendungsserver (USA);',
          'Vercel: Hosting der Webseite (USA);',
          'Brevo: E-Mail-Versand (EU, Frankreich);',
          'BulkGate: SMS (EU, Tschechien); TurboSMS: SMS an ukrainische Nummern (Ukraine);',
          'Telegram: nur wenn Sie den Bot des Salons selbst verbinden.',
        ],
      },
      {
        title: 'Übermittlung außerhalb der EU',
        body: [
          'Einige Dienstleister arbeiten außerhalb der EU (USA, Ukraine, Telegram). Die Übermittlung erfolgt mit den Garantien nach Kapitel V DSGVO, insbesondere auf Grundlage der EU-Standardvertragsklauseln, oder weil sie für eine von Ihnen selbst gewählte Leistung erforderlich ist.',
        ],
      },
      {
        title: 'Wie lange wir Daten speichern',
        body: [
          'Solange Sie Kunde des Salons sind. Sie können jederzeit die Löschung Ihrer Daten verlangen. Unterlagen, die der Salon gesetzlich aufbewahren muss (z. B. für die Buchhaltung), werden für die gesetzliche Frist gespeichert.',
        ],
      },
      {
        title: 'Ihre Rechte',
        body: [
          'Sie haben das Recht auf Auskunft, Berichtigung und Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch gegen die Verarbeitung. Schreiben Sie dazu dem Salon. Sie können sich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren (in Tschechien: ÚOOÚ).',
        ],
      },
      {
        title: 'Müssen Sie die Daten angeben?',
        body: [
          'Name, Telefonnummer und E-Mail sind für die Online-Buchung erforderlich. Andere Felder sind freiwillig, sofern der Salon sie nicht als Pflichtfelder festgelegt hat. Es gibt keine ausschließlich automatisierten Entscheidungen mit rechtlicher Wirkung für Sie.',
        ],
      },
    ],
    contactTitle: 'Kontakt zum Salon',
    updated: `Aktualisiert: ${UPDATED}`,
    back: 'Zurück zur Buchung',
    loading: 'Wird geladen…',
    error: 'Die Seite konnte nicht geladen werden. Bitte versuchen Sie es später erneut.',
  },
};

export const fillSalon = (text: string, salon: string) => text.replace(/{{salon}}/g, salon);
