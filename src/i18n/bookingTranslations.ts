// Self-contained translations for the public booking page (`/book/:salonSlug`).
// Kept separate from `translations.ts` (the admin CRM's own uk/en interface language)
// because the booking page's language set is per-salon and configurable in Settings,
// independent of the language the salon owner uses to manage the CRM.
// Structured to mirror the relevant slice of the main dictionary (`common`, `roles`,
// `booking`) so existing `t('booking.x')` / `t('common.x')` / `t(\`roles.${role}\`)`
// call sites on the booking page keep working unchanged.

export const BOOKING_LANGS = ['uk', 'en', 'cs', 'pl', 'de'] as const;
export type BookingLang = typeof BOOKING_LANGS[number];

export const BOOKING_LANG_LABELS: Record<BookingLang, string> = {
  uk: 'UA',
  en: 'EN',
  cs: 'CZ',
  pl: 'PL',
  de: 'DE',
};

interface BookingDict {
  roles: { Barber: string; Receptionist: string; Manager: string };
  days: {
    monday: string; tuesday: string; wednesday: string; thursday: string;
    friday: string; saturday: string; sunday: string;
  };
  gift: {
    banner: string;
    bannerNoName: string;
    // Персональна знижка з картки клієнта (не до дня народження).
    personalBanner: string;
    personalBannerNoName: string;
    used: string;
    outOfRange: string;
    withoutDiscount: string;
    errors: { PROMO_NOT_FOUND: string; PROMO_DATE_OUT_OF_RANGE: string; PROMO_PHONE_MISMATCH: string; PROMO_ALREADY_USED: string };
  };
  booking: {
    copyAddress: string;
    at: string;
    onlineBooking: string;
    noSalonTitle: string;
    noSalonSubtitle: string;
    menuMaster: string;
    menuDateTime: string;
    menuServices: string;
    menuAbout: string;
    chooseMasterFirst: string;
    notForServices: string;
    busyAt: string;
    timeNoLongerAvailable: string;
    chooseMasterToFinish: string;
    addToService: string;
    bookNow: string;
    confirmSelection: string;
    aboutTitle: string;
    workingHoursTitle: string;
    locationTitle: string;
    noCoordinates: string;
    chooseService: string;
    chooseMaster: string;
    chooseDateTime: string;
    contactsTitle: string;
    confirmTitle: string;
    selectedCount: string;
    readMore: string;
    showLess: string;
    dateLabel: string;
    availableTimeLabel: string;
    closedMessage: string;
    masterOffMessage: string;
    nobodyWorksMessage: string;
    notOpenYetMessage: string;
    openUntilHint: string;
    noSlots: string;
    leadTimeHint: string;
    tooSoonError: string;
    unitHours: string;
    unitMinutes: string;
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    smsBannerText: string;
    smsBannerAccept: string;
    smsBannerDecline: string;
    privacyLink: string;
    confirmPrivacyBefore: string;
    confirmPrivacyLink: string;
    confirmPrivacyAfter: string;
    emailLabel: string;
    next: string;
    back: string;
    confirmBtn: string;
    booking: string;
    confirmed: string;
    masterLabel: string;
    servicesLabel: string;
    dateTimeLabel: string;
    durationLabel: string;
    sumLabel: string;
    bookAgain: string;
    telegramCta: string;
    telegramHint: string;
    telegramLinked: string;
    invalidEmail: string;
    birthdayLabel: string;
    instagramLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    optionalSuffix: string;
    fillAll: string;
    bookingError: string;
    minutes: string;
    hours: string;
    loading: string;
    loadError: string;
    retry: string;
    slotsLoadError: string;
  };
}

const uk: BookingDict = {
  roles: { Barber: 'Майстер', Receptionist: 'Рецепціоніст', Manager: 'Менеджер' },
  days: { monday: 'Пн', tuesday: 'Вт', wednesday: 'Ср', thursday: 'Чт', friday: 'Пт', saturday: 'Сб', sunday: 'Нд' },
  gift: {
    banner: '{{name}}, ваш подарунок до дня народження: −{{pct}}% на візит до {{date}}',
    bannerNoName: 'Ваш подарунок до дня народження: −{{pct}}% на візит до {{date}}',
    personalBanner: '{{name}}, ваша персональна знижка −{{pct}}% на візит до {{date}}',
    personalBannerNoName: 'Ваша персональна знижка −{{pct}}% на візит до {{date}}',
    used: 'Знижку за цим посиланням уже використано — ціни показано звичайні.',
    outOfRange: 'Знижка −{{pct}}% діє на візити до {{date}}. Оберіть ранішу дату, щоб її отримати.',
    withoutDiscount: 'Записатися без знижки',
    errors: {
      PROMO_NOT_FOUND: 'Знижку за цим посиланням не знайдено.',
      PROMO_DATE_OUT_OF_RANGE: 'Знижка діє лише на візити в межах свого терміну.',
      PROMO_PHONE_MISMATCH: 'Знижка діє лише для номера телефону, на який її надіслано.',
      PROMO_ALREADY_USED: 'Цю знижку вже використано.',
    },
  },
  booking: {
    copyAddress: 'Скопіювати',
    at: 'о',
    onlineBooking: 'Онлайн-запис',
    noSalonTitle: 'Заклад не вказано',
    noSalonSubtitle: 'Це посилання не веде на жоден конкретний салон. Перевірте, чи скопійоване посилання правильне — воно має містити назву закладу (наприклад, /book/barbershop).',
    menuMaster: 'Виберіть спеціаліста',
    menuDateTime: 'Виберіть дату та час',
    menuServices: 'Вибір послуг',
    menuAbout: 'Про заклад',
    chooseMasterFirst: 'Спочатку оберіть майстра',
    notForServices: 'Не виконує обрані послуги',
    busyAt: 'Зайнятий о {{time}}',
    timeNoLongerAvailable: 'Обраний час недоступний — оберіть інший',
    chooseMasterToFinish: 'Оберіть спеціаліста, щоб завершити запис',
    addToService: 'Додати до послуги',
    bookNow: 'Записатися',
    confirmSelection: 'Готово',
    aboutTitle: 'Про заклад',
    workingHoursTitle: 'Години роботи',
    locationTitle: 'Місцезнаходження',
    noCoordinates: 'Адміністратор ще не вказав координати на карті',
    chooseService: 'Оберіть послугу',
    chooseMaster: 'Оберіть майстра',
    chooseDateTime: 'Оберіть дату та час',
    contactsTitle: 'Ваші контакти',
    confirmTitle: 'Підтвердження запису',
    selectedCount: 'Обрано: {{count}} послуг • {{duration}}',
    readMore: 'Читати далі',
    showLess: 'Згорнути',
    dateLabel: 'Дата',
    availableTimeLabel: 'Вільний час',
    closedMessage: '🚫 Заклад не працює в цей день',
    masterOffMessage: '🗓 {{name}} не працює в цей день. Оберіть іншого майстра або інший день',
    nobodyWorksMessage: '🗓 У цей день ніхто з майстрів не працює. Оберіть інший день',
    notOpenYetMessage: '🗓 Запис на цю дату ще не відкрито. Онлайн-запис доступний до {{date}}',
    openUntilHint: 'Онлайн-запис відкрито до {{date}}',
    noSlots: 'Немає вільних слотів на цю дату',
    leadTimeHint: 'Онлайн-запис — щонайменше за {{time}} до візиту',
    tooSoonError: 'Цей час уже недоступний: онлайн-запис — щонайменше за {{time}} до візиту. Оберіть інший час.',
    unitHours: 'год',
    unitMinutes: 'хв',
    nameLabel: "Ім'я *",
    namePlaceholder: 'Іван Петренко',
    phoneLabel: 'Телефон *',
    smsBannerText: 'Надсилати вам SMS з підтвердженням і нагадуванням про запис?',
    smsBannerAccept: 'Так',
    smsBannerDecline: 'Ні',
    privacyLink: 'Як обробляються дані',
    confirmPrivacyBefore: 'Натискаючи «{{button}}», ви підтверджуєте, що ознайомилися з',
    confirmPrivacyLink: 'інформацією про обробку персональних даних',
    confirmPrivacyAfter: '.',
    emailLabel: 'Email *',
    next: 'Далі',
    back: 'Назад',
    confirmBtn: 'Підтвердити запис',
    booking: 'Бронюємо...',
    confirmed: 'Запис підтверджено!',
    masterLabel: 'Майстер',
    servicesLabel: 'Послуги',
    dateTimeLabel: 'Дата і час',
    durationLabel: 'Тривалість',
    sumLabel: 'Сума',
    bookAgain: 'Записатись ще раз',
    telegramCta: 'Отримувати сповіщення в Telegram',
    telegramHint: 'Підтвердження, нагадування за 24 год і за 2 год, зміни запису',
    telegramLinked: 'Нагадування надійдуть у Telegram',
    invalidEmail: 'Введіть коректний email (наприклад: ivan@gmail.com)',
    birthdayLabel: 'Дата народження',
    instagramLabel: 'Instagram',
    commentLabel: 'Коментар до запису',
    commentPlaceholder: 'Побажання майстру, наприклад «як минулого разу»',
    optionalSuffix: 'необов\'язково',
    fillAll: 'Заповніть всі поля',
    bookingError: 'Помилка при бронюванні',
    minutes: 'хв',
    hours: 'год',
    loading: 'Завантаження...',
    loadError: 'Не вдалося завантажити дані сторінки. Перевірте з’єднання і спробуйте ще раз.',
    retry: 'Спробувати ще раз',
    slotsLoadError: 'Не вдалося завантажити вільний час. Спробуйте ще раз.',
  },
};

const en: BookingDict = {
  roles: { Barber: 'Barber', Receptionist: 'Receptionist', Manager: 'Manager' },
  days: { monday: 'Mo', tuesday: 'Tu', wednesday: 'We', thursday: 'Th', friday: 'Fr', saturday: 'Sa', sunday: 'Su' },
  gift: {
    banner: '{{name}}, your birthday gift: −{{pct}}% on a visit until {{date}}',
    bannerNoName: 'Your birthday gift: −{{pct}}% on a visit until {{date}}',
    personalBanner: '{{name}}, your personal discount: −{{pct}}% on a visit until {{date}}',
    personalBannerNoName: 'Your personal discount: −{{pct}}% on a visit until {{date}}',
    used: 'The discount from this link has already been used — regular prices are shown.',
    outOfRange: 'The −{{pct}}% discount applies to visits until {{date}}. Pick an earlier date to get it.',
    withoutDiscount: 'Book without the discount',
    errors: {
      PROMO_NOT_FOUND: 'The discount from this link was not found.',
      PROMO_DATE_OUT_OF_RANGE: 'The discount only applies to visits within its term.',
      PROMO_PHONE_MISMATCH: 'The discount only applies to the phone number it was sent to.',
      PROMO_ALREADY_USED: 'This discount has already been used.',
    },
  },
  booking: {
    copyAddress: 'Copy',
    at: 'at',
    onlineBooking: 'Online booking',
    noSalonTitle: 'No salon specified',
    noSalonSubtitle: 'This link doesn’t point to a specific salon. Check that you copied the full link — it should include the salon’s name (e.g. /book/barbershop).',
    menuMaster: 'Choose a specialist',
    menuDateTime: 'Choose date & time',
    menuServices: 'Choose services',
    menuAbout: 'About this place',
    chooseMasterFirst: 'Choose a master first',
    notForServices: "Doesn't do the chosen services",
    busyAt: 'Busy at {{time}}',
    timeNoLongerAvailable: 'The chosen time is no longer available — pick another',
    chooseMasterToFinish: 'Choose a specialist to finish booking',
    addToService: 'Add to this service',
    bookNow: 'Book now',
    confirmSelection: 'Done',
    aboutTitle: 'About this place',
    workingHoursTitle: 'Working hours',
    locationTitle: 'Location',
    noCoordinates: 'The admin hasn’t set map coordinates yet',
    chooseService: 'Choose a service',
    chooseMaster: 'Choose a master',
    chooseDateTime: 'Choose date and time',
    contactsTitle: 'Your contacts',
    confirmTitle: 'Booking confirmation',
    selectedCount: '{{count}} services selected • {{duration}}',
    readMore: 'Read more',
    showLess: 'Show less',
    dateLabel: 'Date',
    availableTimeLabel: 'Available time',
    closedMessage: '🚫 The shop is closed this day',
    masterOffMessage: "🗓 {{name}} doesn't work on this day. Choose another specialist or another day",
    nobodyWorksMessage: '🗓 None of our specialists work on this day. Please choose another day',
    notOpenYetMessage: '🗓 Booking for this date is not open yet. Online booking is available until {{date}}',
    openUntilHint: 'Online booking is open until {{date}}',
    noSlots: 'No available slots for this date',
    leadTimeHint: 'Online booking at least {{time}} in advance',
    tooSoonError: 'This time is no longer available: online booking is possible at least {{time}} in advance. Please choose another time.',
    unitHours: 'h',
    unitMinutes: 'min',
    nameLabel: 'Name *',
    namePlaceholder: 'John Smith',
    phoneLabel: 'Phone *',
    smsBannerText: 'Send you an SMS with a confirmation and a reminder about your booking?',
    smsBannerAccept: 'Yes',
    smsBannerDecline: 'No',
    privacyLink: 'How your data is processed',
    confirmPrivacyBefore: 'By clicking “{{button}}”, you confirm that you have read the',
    confirmPrivacyLink: 'information on personal data processing',
    confirmPrivacyAfter: '.',
    emailLabel: 'Email *',
    next: 'Next',
    back: 'Back',
    confirmBtn: 'Confirm Booking',
    booking: 'Booking...',
    confirmed: 'Booking confirmed!',
    masterLabel: 'Master',
    servicesLabel: 'Services',
    dateTimeLabel: 'Date & Time',
    durationLabel: 'Duration',
    sumLabel: 'Total',
    bookAgain: 'Book again',
    telegramCta: 'Get notifications in Telegram',
    telegramHint: 'Confirmation, reminders 24 h and 2 h before, booking changes',
    telegramLinked: 'Reminders will arrive in Telegram',
    invalidEmail: 'Enter a valid email (e.g. john@gmail.com)',
    birthdayLabel: 'Date of birth',
    instagramLabel: 'Instagram',
    commentLabel: 'Comment',
    commentPlaceholder: 'Wishes for the master, e.g. «same as last time»',
    optionalSuffix: 'optional',
    fillAll: 'Please fill in all fields',
    bookingError: 'Error while booking',
    minutes: 'min',
    hours: 'hr',
    loading: 'Loading...',
    loadError: 'Couldn’t load the page data. Check your connection and try again.',
    retry: 'Try again',
    slotsLoadError: 'Couldn’t load available times. Please try again.',
  },
};

const cs: BookingDict = {
  roles: { Barber: 'Holič', Receptionist: 'Recepční', Manager: 'Manažer' },
  days: { monday: 'Po', tuesday: 'Út', wednesday: 'St', thursday: 'Čt', friday: 'Pá', saturday: 'So', sunday: 'Ne' },
  gift: {
    banner: '{{name}}, váš narozeninový dárek: −{{pct}} % na návštěvu do {{date}}',
    bannerNoName: 'Váš narozeninový dárek: −{{pct}} % na návštěvu do {{date}}',
    personalBanner: '{{name}}, vaše osobní sleva −{{pct}} % na návštěvu do {{date}}',
    personalBannerNoName: 'Vaše osobní sleva −{{pct}} % na návštěvu do {{date}}',
    used: 'Sleva z tohoto odkazu už byla využita — zobrazují se běžné ceny.',
    outOfRange: 'Sleva −{{pct}} % platí na návštěvy do {{date}}. Vyberte dřívější datum.',
    withoutDiscount: 'Rezervovat bez slevy',
    errors: {
      PROMO_NOT_FOUND: 'Sleva z tohoto odkazu nebyla nalezena.',
      PROMO_DATE_OUT_OF_RANGE: 'Sleva platí jen na návštěvy v době její platnosti.',
      PROMO_PHONE_MISMATCH: 'Sleva platí jen pro telefonní číslo, na které byla zaslána.',
      PROMO_ALREADY_USED: 'Tato sleva už byla využita.',
    },
  },
  booking: {
    copyAddress: 'Kopírovat',
    at: 'v',
    onlineBooking: 'Online rezervace',
    noSalonTitle: 'Salon nebyl zadán',
    noSalonSubtitle: 'Tento odkaz neodkazuje na konkrétní salon. Zkontrolujte, zda jste zkopírovali celý odkaz — měl by obsahovat název salonu (např. /book/barbershop).',
    menuMaster: 'Vybrat specialistu',
    menuDateTime: 'Vybrat datum a čas',
    menuServices: 'Výběr služeb',
    menuAbout: 'O salonu',
    chooseMasterFirst: 'Nejprve vyberte mistra',
    notForServices: 'Neprovádí vybrané služby',
    busyAt: 'V {{time}} obsazeno',
    timeNoLongerAvailable: 'Vybraný čas už není volný — vyberte jiný',
    chooseMasterToFinish: 'Vyberte specialistu pro dokončení rezervace',
    addToService: 'Přidat ke službě',
    bookNow: 'Rezervovat',
    confirmSelection: 'Hotovo',
    aboutTitle: 'O salonu',
    workingHoursTitle: 'Otevírací doba',
    locationTitle: 'Poloha',
    noCoordinates: 'Administrátor zatím nenastavil souřadnice na mapě',
    chooseService: 'Vyberte službu',
    chooseMaster: 'Vyberte mistra',
    chooseDateTime: 'Vyberte datum a čas',
    contactsTitle: 'Vaše kontaktní údaje',
    confirmTitle: 'Potvrzení rezervace',
    selectedCount: 'Vybráno: {{count}} služeb • {{duration}}',
    readMore: 'Číst dále',
    showLess: 'Skrýt',
    dateLabel: 'Datum',
    availableTimeLabel: 'Volný čas',
    closedMessage: '🚫 Salon je tento den zavřený',
    masterOffMessage: '🗓 {{name}} v tento den nepracuje. Vyberte jiného specialistu nebo jiný den',
    nobodyWorksMessage: '🗓 V tento den nepracuje žádný z našich specialistů. Vyberte prosím jiný den',
    notOpenYetMessage: '🗓 Rezervace na toto datum zatím není otevřená. Online rezervace je možná do {{date}}',
    openUntilHint: 'Online rezervace je otevřená do {{date}}',
    noSlots: 'Na tento den nejsou volné termíny',
    leadTimeHint: 'Online rezervace nejméně {{time}} předem',
    tooSoonError: 'Tento čas už není dostupný: online rezervace je možná nejméně {{time}} předem. Vyberte prosím jiný čas.',
    unitHours: 'h',
    unitMinutes: 'min',
    nameLabel: 'Jméno *',
    namePlaceholder: 'Jan Novák',
    phoneLabel: 'Telefon *',
    smsBannerText: 'Poslat vám SMS s potvrzením a připomínkou rezervace?',
    smsBannerAccept: 'Ano',
    smsBannerDecline: 'Ne',
    privacyLink: 'Jak zpracováváme údaje',
    confirmPrivacyBefore: 'Kliknutím na „{{button}}“ potvrzujete, že jste se seznámili s',
    confirmPrivacyLink: 'informacemi o zpracování osobních údajů',
    confirmPrivacyAfter: '.',
    emailLabel: 'Email *',
    next: 'Další',
    back: 'Zpět',
    confirmBtn: 'Potvrdit rezervaci',
    booking: 'Rezervujeme...',
    confirmed: 'Rezervace potvrzena!',
    masterLabel: 'Mistr',
    servicesLabel: 'Služby',
    dateTimeLabel: 'Datum a čas',
    durationLabel: 'Doba trvání',
    sumLabel: 'Celkem',
    bookAgain: 'Rezervovat znovu',
    telegramCta: 'Dostávat oznámení v Telegramu',
    telegramHint: 'Potvrzení, připomínky 24 h a 2 h předem, změny rezervace',
    telegramLinked: 'Připomínky přijdou do Telegramu',
    invalidEmail: 'Zadejte platný email (např. jan@gmail.com)',
    birthdayLabel: 'Datum narození',
    instagramLabel: 'Instagram',
    commentLabel: 'Poznámka k rezervaci',
    commentPlaceholder: 'Přání pro mistra, např. «jako minule»',
    optionalSuffix: 'nepovinné',
    fillAll: 'Vyplňte prosím všechna pole',
    bookingError: 'Chyba při rezervaci',
    minutes: 'min',
    hours: 'hod',
    loading: 'Načítání...',
    loadError: 'Nepodařilo se načíst data stránky. Zkontrolujte připojení a zkuste to znovu.',
    retry: 'Zkusit znovu',
    slotsLoadError: 'Nepodařilo se načíst volné termíny. Zkuste to prosím znovu.',
  },
};

const pl: BookingDict = {
  roles: { Barber: 'Fryzjer', Receptionist: 'Recepcjonistka', Manager: 'Kierownik' },
  days: { monday: 'Pn', tuesday: 'Wt', wednesday: 'Śr', thursday: 'Cz', friday: 'Pt', saturday: 'So', sunday: 'Nd' },
  gift: {
    banner: '{{name}}, Twój prezent urodzinowy: −{{pct}}% na wizytę do {{date}}',
    bannerNoName: 'Twój prezent urodzinowy: −{{pct}}% na wizytę do {{date}}',
    personalBanner: '{{name}}, Twoja osobista zniżka −{{pct}}% na wizytę do {{date}}',
    personalBannerNoName: 'Twoja osobista zniżka −{{pct}}% na wizytę do {{date}}',
    used: 'Zniżka z tego linku została już wykorzystana — pokazujemy zwykłe ceny.',
    outOfRange: 'Zniżka −{{pct}}% obowiązuje na wizyty do {{date}}. Wybierz wcześniejszą datę.',
    withoutDiscount: 'Zarezerwuj bez zniżki',
    errors: {
      PROMO_NOT_FOUND: 'Nie znaleziono zniżki z tego linku.',
      PROMO_DATE_OUT_OF_RANGE: 'Zniżka obowiązuje tylko na wizyty w okresie jej ważności.',
      PROMO_PHONE_MISMATCH: 'Zniżka obowiązuje tylko dla numeru telefonu, na który ją wysłano.',
      PROMO_ALREADY_USED: 'Ta zniżka została już wykorzystana.',
    },
  },
  booking: {
    copyAddress: 'Kopiuj',
    at: 'o',
    onlineBooking: 'Rezerwacja online',
    noSalonTitle: 'Nie podano salonu',
    noSalonSubtitle: 'Ten link nie prowadzi do konkretnego salonu. Sprawdź, czy skopiowałeś pełny link — powinien zawierać nazwę salonu (np. /book/barbershop).',
    menuMaster: 'Wybierz specjalistę',
    menuDateTime: 'Wybierz datę i godzinę',
    menuServices: 'Wybór usług',
    menuAbout: 'O salonie',
    chooseMasterFirst: 'Najpierw wybierz mistrza',
    notForServices: 'Nie wykonuje wybranych usług',
    busyAt: 'Zajęty o {{time}}',
    timeNoLongerAvailable: 'Wybrany termin jest już niedostępny — wybierz inny',
    chooseMasterToFinish: 'Wybierz specjalistę, aby dokończyć rezerwację',
    addToService: 'Dodaj do usługi',
    bookNow: 'Zarezerwuj',
    confirmSelection: 'Gotowe',
    aboutTitle: 'O salonie',
    workingHoursTitle: 'Godziny otwarcia',
    locationTitle: 'Lokalizacja',
    noCoordinates: 'Administrator nie ustawił jeszcze współrzędnych na mapie',
    chooseService: 'Wybierz usługę',
    chooseMaster: 'Wybierz mistrza',
    chooseDateTime: 'Wybierz datę i godzinę',
    contactsTitle: 'Twoje dane kontaktowe',
    confirmTitle: 'Potwierdzenie rezerwacji',
    selectedCount: 'Wybrano: {{count}} usług • {{duration}}',
    readMore: 'Czytaj więcej',
    showLess: 'Zwiń',
    dateLabel: 'Data',
    availableTimeLabel: 'Wolne godziny',
    closedMessage: '🚫 Salon jest zamknięty tego dnia',
    masterOffMessage: '🗓 {{name}} nie pracuje tego dnia. Wybierz innego specjalistę lub inny dzień',
    nobodyWorksMessage: '🗓 Tego dnia nie pracuje żaden z naszych specjalistów. Wybierz inny dzień',
    notOpenYetMessage: '🗓 Zapisy na ten dzień nie są jeszcze otwarte. Rezerwacja online jest dostępna do {{date}}',
    openUntilHint: 'Rezerwacja online jest otwarta do {{date}}',
    noSlots: 'Brak wolnych terminów na ten dzień',
    leadTimeHint: 'Rezerwacja online co najmniej {{time}} wcześniej',
    tooSoonError: 'Ta godzina jest już niedostępna: rezerwacja online jest możliwa co najmniej {{time}} wcześniej. Wybierz inną godzinę.',
    unitHours: 'godz.',
    unitMinutes: 'min',
    nameLabel: 'Imię i nazwisko *',
    namePlaceholder: 'Jan Kowalski',
    phoneLabel: 'Telefon *',
    smsBannerText: 'Wysłać Ci SMS z potwierdzeniem i przypomnieniem o wizycie?',
    smsBannerAccept: 'Tak',
    smsBannerDecline: 'Nie',
    privacyLink: 'Jak przetwarzamy dane',
    confirmPrivacyBefore: 'Klikając „{{button}}”, potwierdzasz, że zapoznałeś się z',
    confirmPrivacyLink: 'informacjami o przetwarzaniu danych osobowych',
    confirmPrivacyAfter: '.',
    emailLabel: 'Email *',
    next: 'Dalej',
    back: 'Wstecz',
    confirmBtn: 'Potwierdź rezerwację',
    booking: 'Rezerwujemy...',
    confirmed: 'Rezerwacja potwierdzona!',
    masterLabel: 'Mistrz',
    servicesLabel: 'Usługi',
    dateTimeLabel: 'Data i godzina',
    durationLabel: 'Czas trwania',
    sumLabel: 'Razem',
    bookAgain: 'Zarezerwuj ponownie',
    telegramCta: 'Otrzymuj powiadomienia w Telegramie',
    telegramHint: 'Potwierdzenie, przypomnienia 24 h i 2 h przed wizytą, zmiany rezerwacji',
    telegramLinked: 'Przypomnienia przyjdą na Telegram',
    invalidEmail: 'Podaj poprawny email (np. jan@gmail.com)',
    birthdayLabel: 'Data urodzenia',
    instagramLabel: 'Instagram',
    commentLabel: 'Komentarz do wizyty',
    commentPlaceholder: 'Życzenia dla mistrza, np. «jak ostatnio»',
    optionalSuffix: 'opcjonalnie',
    fillAll: 'Wypełnij wszystkie pola',
    bookingError: 'Błąd podczas rezerwacji',
    minutes: 'min',
    hours: 'godz',
    loading: 'Ładowanie...',
    loadError: 'Nie udało się załadować danych strony. Sprawdź połączenie i spróbuj ponownie.',
    retry: 'Spróbuj ponownie',
    slotsLoadError: 'Nie udało się załadować wolnych terminów. Spróbuj ponownie.',
  },
};

const de: BookingDict = {
  roles: { Barber: 'Friseur', Receptionist: 'Rezeption', Manager: 'Manager' },
  days: { monday: 'Mo', tuesday: 'Di', wednesday: 'Mi', thursday: 'Do', friday: 'Fr', saturday: 'Sa', sunday: 'So' },
  gift: {
    banner: '{{name}}, Ihr Geburtstagsgeschenk: −{{pct}} % auf einen Termin bis {{date}}',
    bannerNoName: 'Ihr Geburtstagsgeschenk: −{{pct}} % auf einen Termin bis {{date}}',
    personalBanner: '{{name}}, Ihr persönlicher Rabatt: −{{pct}} % auf einen Termin bis {{date}}',
    personalBannerNoName: 'Ihr persönlicher Rabatt: −{{pct}} % auf einen Termin bis {{date}}',
    used: 'Der Rabatt aus diesem Link wurde bereits eingelöst — wir zeigen die regulären Preise.',
    outOfRange: 'Der Rabatt von −{{pct}} % gilt für Termine bis {{date}}. Bitte wählen Sie ein früheres Datum.',
    withoutDiscount: 'Ohne Rabatt buchen',
    errors: {
      PROMO_NOT_FOUND: 'Der Rabatt aus diesem Link wurde nicht gefunden.',
      PROMO_DATE_OUT_OF_RANGE: 'Der Rabatt gilt nur für Termine innerhalb seiner Gültigkeitsdauer.',
      PROMO_PHONE_MISMATCH: 'Der Rabatt gilt nur für die Telefonnummer, an die er gesendet wurde.',
      PROMO_ALREADY_USED: 'Dieser Rabatt wurde bereits eingelöst.',
    },
  },
  booking: {
    copyAddress: 'Kopieren',
    at: 'um',
    onlineBooking: 'Online-Buchung',
    noSalonTitle: 'Kein Salon angegeben',
    noSalonSubtitle: 'Dieser Link führt zu keinem bestimmten Salon. Prüfen Sie, ob Sie den vollständigen Link kopiert haben — er sollte den Namen des Salons enthalten (z. B. /book/barbershop).',
    menuMaster: 'Spezialist wählen',
    menuDateTime: 'Datum und Uhrzeit wählen',
    menuServices: 'Leistungen wählen',
    menuAbout: 'Über den Salon',
    chooseMasterFirst: 'Wählen Sie zuerst einen Spezialisten',
    notForServices: 'Bietet die gewählten Leistungen nicht an',
    busyAt: 'Um {{time}} belegt',
    timeNoLongerAvailable: 'Die gewählte Uhrzeit ist nicht mehr verfügbar — bitte wählen Sie eine andere',
    chooseMasterToFinish: 'Wählen Sie einen Spezialisten, um die Buchung abzuschließen',
    addToService: 'Zur Leistung hinzufügen',
    bookNow: 'Buchen',
    confirmSelection: 'Fertig',
    aboutTitle: 'Über den Salon',
    workingHoursTitle: 'Öffnungszeiten',
    locationTitle: 'Standort',
    noCoordinates: 'Der Administrator hat noch keine Kartenkoordinaten festgelegt',
    chooseService: 'Leistung wählen',
    chooseMaster: 'Spezialist wählen',
    chooseDateTime: 'Datum und Uhrzeit wählen',
    contactsTitle: 'Ihre Kontaktdaten',
    confirmTitle: 'Buchungsbestätigung',
    selectedCount: 'Ausgewählt: {{count}} Leistungen • {{duration}}',
    readMore: 'Weiterlesen',
    showLess: 'Weniger anzeigen',
    dateLabel: 'Datum',
    availableTimeLabel: 'Freie Zeiten',
    closedMessage: '🚫 Der Salon ist an diesem Tag geschlossen',
    masterOffMessage: '🗓 {{name}} arbeitet an diesem Tag nicht. Wählen Sie eine andere Fachkraft oder einen anderen Tag',
    nobodyWorksMessage: '🗓 An diesem Tag arbeitet keine unserer Fachkräfte. Bitte wählen Sie einen anderen Tag',
    notOpenYetMessage: '🗓 Für diesen Tag ist die Buchung noch nicht geöffnet. Online-Buchung ist bis {{date}} möglich',
    openUntilHint: 'Online-Buchung ist bis {{date}} geöffnet',
    noSlots: 'An diesem Tag sind keine Termine frei',
    leadTimeHint: 'Online-Buchung mindestens {{time}} im Voraus',
    tooSoonError: 'Diese Uhrzeit ist nicht mehr verfügbar: Online-Buchung ist mindestens {{time}} im Voraus möglich. Bitte wählen Sie eine andere Uhrzeit.',
    unitHours: 'Std.',
    unitMinutes: 'Min.',
    nameLabel: 'Vor- und Nachname *',
    namePlaceholder: 'Max Mustermann',
    phoneLabel: 'Telefon *',
    smsBannerText: 'Möchten Sie eine SMS mit Bestätigung und Erinnerung an Ihren Termin erhalten?',
    smsBannerAccept: 'Ja',
    smsBannerDecline: 'Nein',
    privacyLink: 'Wie wir Daten verarbeiten',
    confirmPrivacyBefore: 'Mit Klick auf „{{button}}“ bestätigen Sie, dass Sie die',
    confirmPrivacyLink: 'Informationen zur Verarbeitung personenbezogener Daten',
    confirmPrivacyAfter: 'gelesen haben.',
    emailLabel: 'E-Mail *',
    next: 'Weiter',
    back: 'Zurück',
    confirmBtn: 'Buchung bestätigen',
    booking: 'Wird gebucht...',
    confirmed: 'Buchung bestätigt!',
    masterLabel: 'Spezialist',
    servicesLabel: 'Leistungen',
    dateTimeLabel: 'Datum und Uhrzeit',
    durationLabel: 'Dauer',
    sumLabel: 'Gesamt',
    bookAgain: 'Erneut buchen',
    telegramCta: 'Benachrichtigungen in Telegram erhalten',
    telegramHint: 'Bestätigung, Erinnerungen 24 h und 2 h vor dem Termin, Änderungen der Buchung',
    telegramLinked: 'Erinnerungen kommen per Telegram',
    invalidEmail: 'Bitte geben Sie eine gültige E-Mail ein (z. B. max@gmail.com)',
    birthdayLabel: 'Geburtsdatum',
    instagramLabel: 'Instagram',
    commentLabel: 'Kommentar zur Buchung',
    commentPlaceholder: 'Wünsche an den Meister, z. B. «wie beim letzten Mal»',
    optionalSuffix: 'optional',
    fillAll: 'Bitte füllen Sie alle Felder aus',
    bookingError: 'Fehler bei der Buchung',
    minutes: 'Min.',
    hours: 'Std.',
    loading: 'Wird geladen...',
    loadError: 'Die Seitendaten konnten nicht geladen werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    retry: 'Erneut versuchen',
    slotsLoadError: 'Freie Termine konnten nicht geladen werden. Bitte versuchen Sie es erneut.',
  },
};

export const bookingTranslations: Record<BookingLang, BookingDict> = { uk, en, cs, pl, de };

const getPath = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);

export const tBooking = (lang: BookingLang, path: string, vars?: Record<string, string | number>): string => {
  const raw = getPath(bookingTranslations[lang], path) ?? getPath(bookingTranslations.uk, path);
  let value = typeof raw === 'string' ? raw : path;
  if (vars) {
    Object.entries(vars).forEach(([key, v]) => {
      value = value.replace(new RegExp(`{{${key}}}`, 'g'), String(v));
    });
  }
  return value;
};
