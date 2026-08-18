import type { CSSProperties } from "react";

/**
 * WEDDING CUSTOMIZATION CENTER
 *
 * Untuk mengganti identitas, acara, media, rekening, warna, atau font,
 * cukup edit nilai di dalam `weddingConfig`. Komponen UI dan file kalender
 * membaca data dari sini secara otomatis.
 *
 * Simpan foto/video yang sudah dioptimasi di folder `public/media`, lalu isi
 * path seperti `/media/hero.webp`. Biarkan string kosong untuk menampilkan
 * placeholder bawaan.
 */
export const weddingConfig = {
  couple: {
    partnerOne: "Wendra",
    partnerTwo: "Licia",
  },

  opening: {
    /** Ubah ke `false` jika ingin langsung menampilkan halaman utama. */
    enabled: true,
    eyebrow: "We are getting married",
    title: "Save the Date",
    revealLabel: "Tap to reveal our photo strip",
    enterLabel: "Open our invitation",
    photoBoothPhotos: [
      {
        src: "" as string,
        alt: "Foto photobooth Wendra dan Licia pertama",
        position: "center",
      },
      {
        src: "" as string,
        alt: "Foto photobooth Wendra dan Licia kedua",
        position: "center",
      },
      {
        src: "" as string,
        alt: "Foto photobooth Wendra dan Licia ketiga",
        position: "center",
      },
    ],
  },

  invitation: {
    defaultGuestName: "Tamu Kehormatan",
    partySize: 2,
  },

  event: {
    /** Format wajib: YYYY-MM-DD */
    date: "2027-07-11",
    city: "Surabaya",
    timezone: "Asia/Jakarta",
    venue: {
      name: "Estate 89",
      address:
        "Jl. Raya Jelidro II No. 32, Sambikerep, Kec. Sambikerep, Surabaya, Jawa Timur 60185",
      mapsUrl:
        "https://www.google.com/maps/place/Estate%2B89/%40-7.2711916%2C112.6582631%2C17z/data%3D%213m1%214b1%214m6%213m5%211s0x2dd7ff001f660b75%3A0xdbd4d491e58353aa%218m2%213d-7.2711916%214d112.660838%2116s%2Fg%2F11wnn3bp08?entry=ttu&g_ep=EgoyMDI1MDMxMi4wIKXMDSoASAFQAw%3D%3D",
      websiteUrl: "https://estate89.com/",
      coordinates: {
        latitude: -7.2711916,
        longitude: 112.660838,
      },
    },
    blessing: {
      label: "Pemberkatan",
      time: "Waktu akan diperbarui",
    },
    reception: {
      label: "Resepsi",
      time: "Waktu akan diperbarui",
    },
    calendarPath: "/wedding.ics",
  },

  media: {
    heroPhoto: "" as string,
    portraitPhoto: "" as string,
    detailPhoto: "" as string,
    filmPoster: "" as string,
    filmVideo: "" as string,
    filmDurationLabel: "00:45",
  },

  bankAccounts: [
    {
      bank: "BCA",
      holder: "Wendra",
      number: "1234 5678 90",
      isDummy: true,
    },
    {
      bank: "OCBC",
      holder: "Wendra",
      number: "9876 5432 10",
      isDummy: true,
    },
  ],

  giftIdeas: [
    {
      name: "A quiet coffee ritual",
      detail: "Coffee corner · product link to follow",
      url: "" as string,
    },
    {
      name: "Dinner for two",
      detail: "Tableware · product link to follow",
      url: "" as string,
    },
    {
      name: "A weekend memory",
      detail: "Honeymoon fund · registry link to follow",
      url: "" as string,
    },
  ],

  copy: {
    invitationQuote: ["In every season,", "I would still choose you."],
    invitationBody:
      "Bersama keluarga kami, kami mengundang Anda untuk hadir dan menjadi bagian dari hari yang paling berarti bagi kami.",
    storyCaption:
      "A soft glance, a familiar hand, and the beginning of everything after.",
  },

  theme: {
    colors: {
      porcelain: "#f5f5f2",
      paper: "#faf9f6",
      lavender: "#dad7e4",
      lavenderDeep: "#c8c3d2",
      powderBlue: "#dce6ea",
      silver: "#b7bec3",
      slate: "#71818b",
      ink: "#25282c",
      inkSoft: "#555b60",
      line: "rgba(37, 40, 44, 0.18)",
      photoAccent: "#aebbc1",
      filmAccent: "#8799a2",
      giftBackground: "#e8e5ed",
      placeholderText: "#92979a",
      openingBackground: "#e8edef",
      openingEnvelope: "#92a3ae",
      openingEnvelopeDeep: "#5d6f7b",
      openingPaper: "#f8f3e9",
    },
    fonts: {
      /** Font Bodoni Moda dan Manrope sudah tersedia secara lokal di project. */
      display: '"Bodoni Moda", "Didot", "Bodoni 72", Georgia, serif',
      body: '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
  },
} as const;

const parseIsoDate = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

const formatDate = (
  locale: string,
  options: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  }).format(parseIsoDate(weddingConfig.event.date));

const ordinalWords = [
  "",
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
  "Eleventh",
  "Twelfth",
  "Thirteenth",
  "Fourteenth",
  "Fifteenth",
  "Sixteenth",
  "Seventeenth",
  "Eighteenth",
  "Nineteenth",
  "Twentieth",
  "Twenty-first",
  "Twenty-second",
  "Twenty-third",
  "Twenty-fourth",
  "Twenty-fifth",
  "Twenty-sixth",
  "Twenty-seventh",
  "Twenty-eighth",
  "Twenty-ninth",
  "Thirtieth",
  "Thirty-first",
] as const;

const eventDate = parseIsoDate(weddingConfig.event.date);
const eventDay = eventDate.getUTCDate();
const eventMonthLong = formatDate("en-US", { month: "long" });
const eventYear = String(eventDate.getUTCFullYear());

export const weddingDerived = {
  coupleName: `${weddingConfig.couple.partnerOne} & ${weddingConfig.couple.partnerTwo}`,
  monogram: `${weddingConfig.couple.partnerOne.charAt(0)}&${weddingConfig.couple.partnerTwo.charAt(0)}`,
  date: {
    compact: weddingConfig.event.date.replaceAll("-", ""),
    day: String(eventDay).padStart(2, "0"),
    monthShort: formatDate("en-US", { month: "short" }).toUpperCase(),
    monthLong: eventMonthLong,
    year: eventYear,
    weekdayEnglish: formatDate("en-US", { weekday: "long" }),
    dayOrdinalEnglish: ordinalWords[eventDay] ?? String(eventDay),
    fullIndonesian: formatDate("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    hero: `${String(eventDay).padStart(2, "0")} ${eventMonthLong.toUpperCase()} ${eventYear}`,
  },
} as const;

export const weddingThemeStyle = {
  "--porcelain": weddingConfig.theme.colors.porcelain,
  "--paper": weddingConfig.theme.colors.paper,
  "--lavender": weddingConfig.theme.colors.lavender,
  "--lavender-deep": weddingConfig.theme.colors.lavenderDeep,
  "--powder-blue": weddingConfig.theme.colors.powderBlue,
  "--silver": weddingConfig.theme.colors.silver,
  "--slate": weddingConfig.theme.colors.slate,
  "--ink": weddingConfig.theme.colors.ink,
  "--ink-soft": weddingConfig.theme.colors.inkSoft,
  "--line": weddingConfig.theme.colors.line,
  "--photo-accent": weddingConfig.theme.colors.photoAccent,
  "--film-accent": weddingConfig.theme.colors.filmAccent,
  "--gift-background": weddingConfig.theme.colors.giftBackground,
  "--placeholder-text": weddingConfig.theme.colors.placeholderText,
  "--opening-background": weddingConfig.theme.colors.openingBackground,
  "--opening-envelope": weddingConfig.theme.colors.openingEnvelope,
  "--opening-envelope-deep": weddingConfig.theme.colors.openingEnvelopeDeep,
  "--opening-paper": weddingConfig.theme.colors.openingPaper,
  "--display": weddingConfig.theme.fonts.display,
  "--sans": weddingConfig.theme.fonts.body,
} as CSSProperties;
