export const iloiloRouteGuide = "https://ilonggoengineer.com/iloilocity-lptrp/";
export const iloiloRoutePlan = "https://naro.law.upd.edu.ph/issuances/1644";
export const routeAliasGuide = "https://shemaegomez.com/iloilo-city-jeepneys-names/";

export type JeepneyEntry = {
  number: number;
  name: string;
  image: string;
  imageAlt: string;
  landmarks: string[];
  olderNames?: string[];
};

export function jeepneyNumber(number: number) {
  return String(number).padStart(2, "0");
}

export function jeepneySource(number: number) {
  return number === 25
    ? "https://ilonggoengineer.com/wp-content/uploads/2025/04/mc-2023-036.pdf#page=2"
    : `https://ilonggoengineer.com/iloiloroutes-${jeepneyNumber(number)}/`;
}

// Route names and landmark facts are based on the Ilonggo Engineer guide and LTFRB MC 2023-036.
export const jeepneyDirectory: JeepneyEntry[] = [
  {
    number: 1, name: "Barrio Obrero, Lapuz to City Proper Loop",
      image: "/ILOILO/Provincial Capitol.jfif", imageAlt: "Iloilo Provincial Capitol",
    landmarks: ["Barrio Obrero Gym", "Lapuz Norte and Sur", "Drilon Bridge", "Iloilo Provincial Capitol", "Iloilo Central Market", "SM Delgado"],
    olderNames: ["Bo. Obrero Iloilo City", "Lapuz Iloilo City"],
  },
  {
    number: 2, name: "Villa Plaza to City Proper via Calumpang",
      image: "/ILOILO/Arevalo Plaza.jpg", imageAlt: "Arevalo Plaza",
    landmarks: ["Arevalo Plaza", "Calumpang", "Tanza Parish Church", "Iloilo Terminal Market", "Robinsons Place Iloilo", "Plaza Libertad"],
    olderNames: ["Calaparan Calumpang Villa Beach"],
  },
  {
    number: 3, name: "Ungka to City Proper via CPU",
      image: "/ILOILO/ungka terminal.jfif", imageAlt: "Ungka Terminal",
    landmarks: ["Ungka Terminal (ITGSI)", "Central Philippine University (CPU)", "Jaro Plaza", "Robinsons Place Jaro", "Iloilo Provincial Capitol", "Plaza Libertad", "Parola Wharf"],
    olderNames: ["Ungka ITGSI via Jaro CPU", "Jaro CPU Iloilo City"],
  },
  {
    number: 4, name: "Ungka to City Proper via Aquino Avenue and Festive Walk",
      image: "/ILOILO/Festive_Walk_Transport_Hub.jpg", imageAlt: "Festive Walk Transport Hub",
    landmarks: ["Ungka Terminal (ITGSI)", "Festive Walk Transport Hub", "SM City Iloilo", "UP Visayas", "Iloilo Doctors’ Hospital", "Iloilo Fish Port Complex", "Robinsons Place Iloilo"],
    olderNames: ["Ungka ITGSI Diversion"],
  },
  {
    number: 5, name: "Festive Walk Transport Hub to City Proper via SM City",
      image: "/ILOILO/SM_City_Iloilo.jpg", imageAlt: "SM City Iloilo",
    landmarks: ["Festive Walk Transport Hub", "SM City Iloilo", "University of San Agustin", "The Atrium", "Calle Real", "Plaza Libertad", "Iloilo Central Market"],
    olderNames: ["SM City Proper Plaza Libertad"],
  },
  {
    number: 6, name: "Lanit to Infante via SM City",
      image: "/ILOILO/Jaro_Plaza_(Jaro,_Iloilo_City;_04-04-2024).jpg", imageAlt: "Jaro Plaza",
    landmarks: ["Lanit turnaround", "Quintin Salas", "Jaro Plaza", "SM City Iloilo", "UP Visayas", "Iloilo Doctors’ Hospital", "Iloilo Fish Port Complex"],
    olderNames: ["SM Lanit Jaro"],
  },
  {
    number: 7, name: "Compania to City Proper Loop",
      image: "/ILOILO/Molo_Church,_Molo_Plaza_Bandstand_(Molo,_Iloilo_City;_01-26-2023).jpg", imageAlt: "Molo Plaza bandstand",
    landmarks: ["Compania Street", "Asilo de Molo", "Timawa Avenue", "Iloilo Doctors’ College", "Iloilo Terminal Market", "Calle Real", "SM Delgado"],
    olderNames: ["Molo Timawa Compania Fundidor"],
  },
  {
    number: 8, name: "Parola to SM City via Infante Loop",
      image: "/ILOILO/parola wharf.jfif", imageAlt: "Parola Wharf",
    landmarks: ["Parola Wharf", "Iloilo Central Market", "Robinsons Place Iloilo", "Iloilo Terminal Market", "Tanza Parish Church", "Iloilo Doctors’ Hospital", "SM City Iloilo"],
    olderNames: ["Parola Robinson Super"],
  },
  {
    number: 9, name: "Mohon to City Proper",
      image: "/ILOILO/iloilo-mohon-terminal.avif", imageAlt: "Mohon Terminal",
    landmarks: ["Mohon Terminal", "Arevalo Plaza", "Molo Plaza", "UP Visayas", "The Atrium", "Plaza Libertad", "Robinsons Place Iloilo"],
    olderNames: ["Villa Mohon"],
  },
  {
    number: 10, name: "Buntatala / Tagbak to City Proper",
      image: "/ILOILO/2024-01-Iloilo-Ceres-Tagbak-Terminal.webp", imageAlt: "Tagbak Terminal",
    landmarks: ["Buntatala turnaround", "Tagbak Terminal", "Jaro Plaza", "West Visayas State University (WVSU)", "Iloilo Provincial Capitol", "The Atrium", "Robinsons Place Iloilo"],
    olderNames: ["Jaro Liko Tagbak Terminal", "Jaro Liko NFA"],
  },
  {
    number: 11, name: "Ticud, La Paz to City Proper",
      image: "/ILOILO/Lapaz PLaza.JPG", imageAlt: "La Paz Plaza",
    landmarks: ["Baldoza Terminal", "La Paz Plaza", "ISAT U", "La Paz Public Market", "Iloilo Provincial Capitol", "Robinsons Place Iloilo", "Plaza Libertad"],
    olderNames: ["La Paz La Granja", "La Paz Ticud Baldoza"],
  },
  {
    number: 12, name: "Mandurriao to City Proper via Festive Walk and Aquino Avenue",
      image: "/ILOILO/western-visayas-medical-center-120220211.webp", imageAlt: "Western Visayas Medical Center",
    landmarks: ["Mandurriao Plaza", "Western Visayas Medical Center", "Festive Walk Transport Hub", "SM City Iloilo", "Atria Park District", "UP Visayas", "Ganzon Rotonda"],
    olderNames: ["Mandurriao SM City"],
  },
  {
    number: 13, name: "Hibao-an to City Proper via Tabucan",
      image: "/ILOILO/hibao an terminal.jfif", imageAlt: "Hibao-an Terminal",
    landmarks: ["Hibao-an Terminal", "Mandurriao Plaza", "Festive Walk Transport Hub", "Atria Park District", "Tabucan", "Molo Plaza", "Plaza Libertad"],
    olderNames: ["Molo Mandurriao Tabucan", "Mandurriao Hibao-an", "Mandurriao Savannah"],
  },
  {
    number: 14, name: "Hibao-an to Jaro via Festive Walk and Aquino Avenue",
      image: "/ILOILO/robinson Jaro.jpg", imageAlt: "Robinsons Place Jaro",
    landmarks: ["Hibao-an Terminal", "Western Visayas Medical Center", "Festive Walk Transport Hub", "Aquino Avenue", "Jaro Public Market", "Jaro Plaza"],
    olderNames: ["Jaro Plaza Mandurriao"],
  },
  {
    number: 15, name: "Molo to City Proper via Baluarte Loop",
      image: "/ILOILO/Molo_Church,_Molo_Plaza_Bandstand_(Molo,_Iloilo_City;_01-26-2023).jpg", imageAlt: "Molo Plaza bandstand",
    landmarks: ["Molo Plaza", "Baluarte Elementary School", "Iloilo Fish Port Complex", "Robinsons Place Iloilo", "Iloilo Central Market", "Plaza Libertad"],
    olderNames: ["Molo Baluarte Liko"],
  },
  {
    number: 16, name: "Bito-on to Jaro via Balabago Loop",
      image: "/ILOILO/Jaro_Plaza_(Jaro,_Iloilo_City;_04-04-2024).jpg", imageAlt: "Jaro Plaza",
    landmarks: ["Bito-on", "Philippine Science High School", "Balabago Elementary School", "Cubay Road", "Angelicum School", "Jaro Plaza"],
    olderNames: ["Jaro Balabago Bito-on"],
  },
  {
    number: 17, name: "Villa Baybay to City Proper",
      image: "/ILOILO/Arevalo Plaza.jpg", imageAlt: "Arevalo Plaza",
    landmarks: ["Villa Baybay", "Tatoy’s", "Bonifacio Street, Arevalo", "Molo Plaza", "UP Visayas", "University of San Agustin", "Plaza Libertad"],
    olderNames: ["Villa Arevalo Sta. Cruz Baybay"],
  },
  {
    number: 18, name: "Buntatala / Tagbak to City Proper via Lapuz",
      image: "/ILOILO/2024-01-Iloilo-Ceres-Tagbak-Terminal.webp", imageAlt: "Tagbak Terminal",
    landmarks: ["Buntatala turnaround", "Tagbak Terminal", "Coastal Road", "Lapuz", "Guimaras RoRo Terminal", "Muelle Loney", "Iloilo Central Market"],
  },
  {
    number: 19, name: "Bito-on to City Proper via La Paz",
      image: "/ILOILO/La_Paz_Market.jfif", imageAlt: "La Paz Public Market",
    landmarks: ["Bito-on turnaround", "Baldoza Street", "La Paz Plaza", "Gaisano City", "Iloilo Provincial Capitol", "Robinsons Place Iloilo", "SM Delgado"],
  },
  {
    number: 20, name: "Mohon to ISAT U via So-oc and Festive Walk",
      image: "/ILOILO/iloilo-mohon-terminal.avif", imageAlt: "Mohon Terminal",
    landmarks: ["Mohon Terminal", "Arevalo Plaza", "So-oc", "Mandurriao Plaza", "Festive Walk Transport Hub", "Jaro Plaza", "ISAT U"],
  },
  {
    number: 21, name: "Buntatala / Tagbak to Festive Walk via SM City and Atria",
      image: "/ILOILO/2024-01-Iloilo-Ceres-Tagbak-Terminal.webp", imageAlt: "Tagbak Terminal",
    landmarks: ["Buntatala turnaround", "Tagbak Terminal", "Jaro Plaza", "SM City Iloilo", "Infante", "Atria Park District", "Festive Walk Transport Hub"],
  },
  {
    number: 22, name: "Ungka to La Paz via CPU and ISAT U Loop",
      image: "/ILOILO/central philippines university.jpg", imageAlt: "Central Philippine University",
    landmarks: ["Ungka Terminal (ITGSI)", "Central Philippine University (CPU)", "Jaro Plaza", "SM Hypermarket Jaro", "ISAT U", "La Paz Plaza", "La Paz Public Market"],
  },
  {
    number: 23, name: "Mohon to Mandurriao Business District",
      image: "/ILOILO/atria park.webp", imageAlt: "Atria Park District",
    landmarks: ["Mohon Terminal", "Arevalo Plaza", "Molo Plaza", "GT Plaza Mall Molo", "Festive Walk Transport Hub", "SM City Iloilo", "Atria Park District"],
  },
  {
    number: 24, name: "La Paz to Festive Walk via Nabitasan Loop",
      image: "/ILOILO/Festive_Walk_Transport_Hub.jpg", imageAlt: "Festive Walk Transport Hub",
    landmarks: ["La Paz Plaza", "Nabitasan", "Iloilo River Boulevard", "SM City Iloilo", "Atria Park District", "Festive Walk Transport Hub", "La Paz Public Market"],
  },
  {
    number: 25, name: "Molo to City Proper via General Luna",
      image: "/ILOILO/Molo_Church,_Molo_Plaza_Bandstand_(Molo,_Iloilo_City;_01-26-2023).jpg", imageAlt: "Molo Plaza bandstand",
    landmarks: ["Molo Plaza", "GT Plaza Mall Molo", "UP Visayas", "University of San Agustin", "The Atrium", "Plaza Libertad", "Iloilo Fish Port Complex"],
    olderNames: ["Molo Baluarte Derecho"],
  },
];

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\bisat u\b/g, "isatu");
}

export function findJeepneys(query: string) {
  const normalized = normalize(query);
  if (!normalized) return jeepneyDirectory;
  const numberedQuery = normalized.match(/^(?:(?:route|no|r)\s*)?0*(\d{1,2})(?:\s+|$)/);
  const terms = (numberedQuery ? normalized.slice(numberedQuery[0].length) : normalized).split(" ").filter(Boolean);
  return jeepneyDirectory.filter((entry) => {
    if (numberedQuery && entry.number !== Number(numberedQuery[1])) return false;
    const text = normalize([entry.name, ...entry.landmarks, ...(entry.olderNames ?? [])].join(" "));
    return terms.every((term) => text.includes(term));
  });
}
