/**
 * Rainbow Six Siege Operator Roster (32 Iconic Operators)
 * Includes a built-in tactical SVG badge generator so cards always render crisply
 * on GitHub Pages without broken external links, while supporting custom `imageUrl`.
 */

const CTU_COLORS = {
  "FBI SWAT": "#d97706",
  "SAS": "#be123c",
  "GSG 9": "#eab308",
  "GIGN": "#2563eb",
  "Spetsnaz": "#dc2626",
  "JTF2": "#0284c7",
  "Navy SEALs": "#ca8a04",
  "BOPE": "#16a34a",
  "SAT": "#991b1b",
  "GEO": "#4f46e5",
  "SDU": "#ea580c",
  "GROM": "#0d9488",
  "707th SMB": "#475569"
};

/**
 * Generates a crisp tactical SVG emblem for each operator as a reliable Data URI.
 * If you add local portraits to `./assets/ash.png`, simply set `imageUrl: "./assets/ash.png"`
 * on the operator object and it will override the SVG automatically.
 */
function createTacticalBadgeSVG(op) {
  const ctuColor = CTU_COLORS[op.ctu] || "#f3af19";
  const sideColor = op.side === "Attacker" ? "#2b7de9" : "#e05a2b";
  const initials = op.name.slice(0, 2).toUpperCase();

  // Simple tactical silhouette icon variation by headgear
  let headgearSVG = `<circle cx="50" cy="36" r="13" fill="#edf2f7"/>`;
  if (op.headgear === "Helmet") {
    headgearSVG = `
      <path d="M35 37 C35 23, 65 23, 65 37 Z" fill="#edf2f7"/>
      <rect x="37" y="36" width="26" height="6" rx="2" fill="${ctuColor}"/>
    `;
  } else if (op.headgear === "Mask/Balaclava") {
    headgearSVG = `
      <circle cx="50" cy="36" r="13" fill="#334155" stroke="#edf2f7" stroke-width="2"/>
      <rect x="40" y="32" width="20" height="5" rx="2" fill="#edf2f7"/>
    `;
  } else if (op.headgear === "Hat/Cap") {
    headgearSVG = `
      <path d="M37 34 C37 24, 63 24, 63 34 Z" fill="${ctuColor}"/>
      <rect x="37" y="33" width="31" height="3.5" rx="1.5" fill="#edf2f7"/>
      <circle cx="50" cy="39" r="10" fill="#edf2f7"/>
    `;
  } else if (op.headgear === "Glasses/Goggles") {
    headgearSVG = `
      <circle cx="50" cy="36" r="13" fill="#edf2f7"/>
      <rect x="38" y="32" width="10" height="6" rx="1.5" fill="#0f1923"/>
      <rect x="52" y="32" width="10" height="6" rx="1.5" fill="#0f1923"/>
      <line x1="48" y1="35" x2="52" y2="35" stroke="#0f1923" stroke-width="2"/>
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <polygon points="50,4 92,27 92,73 50,96 8,73 8,27" fill="#0f1923" stroke="${ctuColor}" stroke-width="4"/>
      <polygon points="50,10 86,30 86,70 50,90 14,70 14,30" fill="${ctuColor}" fill-opacity="0.18"/>
      ${headgearSVG}
      <path d="M28 74 C28 56, 72 56, 72 74 Z" fill="#cbd5e1"/>
      <rect x="24" y="72" width="52" height="16" rx="3" fill="${sideColor}"/>
      <text x="50" y="83" font-family="Arial, sans-serif" font-size="11" font-weight="900" fill="#ffffff" text-anchor="middle">${initials} • ${op.speed}S</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const OPERATORS = [
  // ATTACKERS (16)
  {
    id: "ash",
    name: "Ash",
    side: "Attacker",
    speed: 3,
    armor: 1,
    gender: "Female",
    headgear: "Hat/Cap",
    origin: "Israel / USA",
    region: "North America",
    ctu: "FBI SWAT",
    gadgetType: "Breach",
    gadgetName: "Breaching Rounds",
    imageUrl: ""
  },
  {
    id: "thermite",
    name: "Thermite",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "USA",
    region: "North America",
    ctu: "FBI SWAT",
    gadgetType: "Breach",
    gadgetName: "Exothermic Charge",
    imageUrl: ""
  },
  {
    id: "sledge",
    name: "Sledge",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Mask/Balaclava",
    origin: "UK",
    region: "Europe",
    ctu: "SAS",
    gadgetType: "Breach",
    gadgetName: "Tactical Breaching Hammer",
    imageUrl: ""
  },
  {
    id: "thatcher",
    name: "Thatcher",
    side: "Attacker",
    speed: 1,
    armor: 3,
    gender: "Male",
    headgear: "Mask/Balaclava",
    origin: "UK",
    region: "Europe",
    ctu: "SAS",
    gadgetType: "Anti-Gadget",
    gadgetName: "EMP Grenades",
    imageUrl: ""
  },
  {
    id: "twitch",
    name: "Twitch",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Female",
    headgear: "Mask/Balaclava",
    origin: "France",
    region: "Europe",
    ctu: "GIGN",
    gadgetType: "Anti-Gadget",
    gadgetName: "Shock Drones",
    imageUrl: ""
  },
  {
    id: "montagne",
    name: "Montagne",
    side: "Attacker",
    speed: 1,
    armor: 3,
    gender: "Male",
    headgear: "Helmet",
    origin: "France",
    region: "Europe",
    ctu: "GIGN",
    gadgetType: "Shield",
    gadgetName: "Le Roc Extendable Shield",
    imageUrl: ""
  },
  {
    id: "blitz",
    name: "Blitz",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "Germany",
    region: "Europe",
    ctu: "GSG 9",
    gadgetType: "Shield",
    gadgetName: "G52-Tactical Flash Shield",
    imageUrl: ""
  },
  {
    id: "iq",
    name: "IQ",
    side: "Attacker",
    speed: 3,
    armor: 1,
    gender: "Female",
    headgear: "Helmet",
    origin: "Germany",
    region: "Europe",
    ctu: "GSG 9",
    gadgetType: "Intel/Trap",
    gadgetName: "Electronics Detector",
    imageUrl: ""
  },
  {
    id: "fuze",
    name: "Fuze",
    side: "Attacker",
    speed: 1,
    armor: 3,
    gender: "Male",
    headgear: "Helmet",
    origin: "Russia",
    region: "Europe",
    ctu: "Spetsnaz",
    gadgetType: "Breach",
    gadgetName: "Cluster Charge",
    imageUrl: ""
  },
  {
    id: "glaz",
    name: "Glaz",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Hat/Cap",
    origin: "Russia",
    region: "Europe",
    ctu: "Spetsnaz",
    gadgetType: "Intel/Trap",
    gadgetName: "Flip Sight Thermal Scope",
    imageUrl: ""
  },
  {
    id: "buck",
    name: "Buck",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Hat/Cap",
    origin: "Canada",
    region: "North America",
    ctu: "JTF2",
    gadgetType: "Breach",
    gadgetName: "Skeleton Key Underbarrel",
    imageUrl: ""
  },
  {
    id: "blackbeard",
    name: "Blackbeard",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "USA",
    region: "North America",
    ctu: "Navy SEALs",
    gadgetType: "Shield",
    gadgetName: "Rifle-Shield",
    imageUrl: ""
  },
  {
    id: "capitao",
    name: "Capitão",
    side: "Attacker",
    speed: 3,
    armor: 1,
    gender: "Male",
    headgear: "Bare Head",
    origin: "Brazil",
    region: "South America",
    ctu: "BOPE",
    gadgetType: "Support/Heal",
    gadgetName: "Tactical Crossbow",
    imageUrl: ""
  },
  {
    id: "hibana",
    name: "Hibana",
    side: "Attacker",
    speed: 3,
    armor: 1,
    gender: "Female",
    headgear: "Bare Head",
    origin: "Japan",
    region: "Asia",
    ctu: "SAT",
    gadgetType: "Breach",
    gadgetName: "X-KAIROS Launcher",
    imageUrl: ""
  },
  {
    id: "jackal",
    name: "Jackal",
    side: "Attacker",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "Spain",
    region: "Europe",
    ctu: "GEO",
    gadgetType: "Intel/Trap",
    gadgetName: "Eyenox Model III Tracker",
    imageUrl: ""
  },
  {
    id: "dokkaebi",
    name: "Dokkaebi",
    side: "Attacker",
    speed: 3,
    armor: 1,
    gender: "Female",
    headgear: "Glasses/Goggles",
    origin: "South Korea",
    region: "Asia",
    ctu: "707th SMB",
    gadgetType: "Intel/Trap",
    gadgetName: "Logic Bomb",
    imageUrl: ""
  },

  // DEFENDERS (16)
  {
    id: "pulse",
    name: "Pulse",
    side: "Defender",
    speed: 3,
    armor: 1,
    gender: "Male",
    headgear: "Glasses/Goggles",
    origin: "USA",
    region: "North America",
    ctu: "FBI SWAT",
    gadgetType: "Intel/Trap",
    gadgetName: "Cardiac Sensor",
    imageUrl: ""
  },
  {
    id: "castle",
    name: "Castle",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "USA",
    region: "North America",
    ctu: "FBI SWAT",
    gadgetType: "Support/Heal",
    gadgetName: "Armor Panels",
    imageUrl: ""
  },
  {
    id: "smoke",
    name: "Smoke",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Mask/Balaclava",
    origin: "UK",
    region: "Europe",
    ctu: "SAS",
    gadgetType: "Intel/Trap",
    gadgetName: "Remote Gas Grenades",
    imageUrl: ""
  },
  {
    id: "mute",
    name: "Mute",
    side: "Defender",
    speed: 1,
    armor: 3,
    gender: "Male",
    headgear: "Mask/Balaclava",
    origin: "UK",
    region: "Europe",
    ctu: "SAS",
    gadgetType: "Anti-Gadget",
    gadgetName: "Signal Disruptors",
    imageUrl: ""
  },
  {
    id: "doc",
    name: "Doc",
    side: "Defender",
    speed: 1,
    armor: 3,
    gender: "Male",
    headgear: "Helmet",
    origin: "France",
    region: "Europe",
    ctu: "GIGN",
    gadgetType: "Support/Heal",
    gadgetName: "Stim Pistol",
    imageUrl: ""
  },
  {
    id: "jager",
    name: "Jäger",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "Germany",
    region: "Europe",
    ctu: "GSG 9",
    gadgetType: "Anti-Gadget",
    gadgetName: "Active Defense System (ADS)",
    imageUrl: ""
  },
  {
    id: "bandit",
    name: "Bandit",
    side: "Defender",
    speed: 3,
    armor: 1,
    gender: "Male",
    headgear: "Helmet",
    origin: "Germany",
    region: "Europe",
    ctu: "GSG 9",
    gadgetType: "Anti-Gadget",
    gadgetName: "Shock Wire",
    imageUrl: ""
  },
  {
    id: "kapkan",
    name: "Kapkan",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Mask/Balaclava",
    origin: "Russia",
    region: "Europe",
    ctu: "Spetsnaz",
    gadgetType: "Intel/Trap",
    gadgetName: "Entry Denial Device",
    imageUrl: ""
  },
  {
    id: "tachanka",
    name: "Tachanka",
    side: "Defender",
    speed: 1,
    armor: 3,
    gender: "Male",
    headgear: "Helmet",
    origin: "Russia",
    region: "Europe",
    ctu: "Spetsnaz",
    gadgetType: "Support/Heal",
    gadgetName: "Shumikha Launcher",
    imageUrl: ""
  },
  {
    id: "frost",
    name: "Frost",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Female",
    headgear: "Mask/Balaclava",
    origin: "Canada",
    region: "North America",
    ctu: "JTF2",
    gadgetType: "Intel/Trap",
    gadgetName: "Welcome Mat",
    imageUrl: ""
  },
  {
    id: "valkyrie",
    name: "Valkyrie",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Female",
    headgear: "Hat/Cap",
    origin: "USA",
    region: "North America",
    ctu: "Navy SEALs",
    gadgetType: "Intel/Trap",
    gadgetName: "Black Eye Cameras",
    imageUrl: ""
  },
  {
    id: "caveira",
    name: "Caveira",
    side: "Defender",
    speed: 3,
    armor: 1,
    gender: "Female",
    headgear: "Bare Head",
    origin: "Brazil",
    region: "South America",
    ctu: "BOPE",
    gadgetType: "Intel/Trap",
    gadgetName: "Silent Step / Interrogation",
    imageUrl: ""
  },
  {
    id: "mira",
    name: "Mira",
    side: "Defender",
    speed: 1,
    armor: 3,
    gender: "Female",
    headgear: "Helmet",
    origin: "Spain",
    region: "Europe",
    ctu: "GEO",
    gadgetType: "Intel/Trap",
    gadgetName: "Black Mirror",
    imageUrl: ""
  },
  {
    id: "lesion",
    name: "Lesion",
    side: "Defender",
    speed: 2,
    armor: 2,
    gender: "Male",
    headgear: "Helmet",
    origin: "Hong Kong",
    region: "Asia",
    ctu: "SDU",
    gadgetType: "Intel/Trap",
    gadgetName: "Gu Mines",
    imageUrl: ""
  },
  {
    id: "ela",
    name: "Ela",
    side: "Defender",
    speed: 3,
    armor: 1,
    gender: "Female",
    headgear: "Hat/Cap",
    origin: "Poland",
    region: "Europe",
    ctu: "GROM",
    gadgetType: "Intel/Trap",
    gadgetName: "Grzmot Mines",
    imageUrl: ""
  },
  {
    id: "vigil",
    name: "Vigil",
    side: "Defender",
    speed: 3,
    armor: 1,
    gender: "Male",
    headgear: "Mask/Balaclava",
    origin: "South Korea",
    region: "Asia",
    ctu: "707th SMB",
    gadgetType: "Intel/Trap",
    gadgetName: "ERC-7 Video Disruptor",
    imageUrl: ""
  }
];

// Attach resolved image source (uses custom imageUrl if provided, otherwise SVG fallback)
OPERATORS.forEach((op) => {
  op.resolvedImage = op.imageUrl || createTacticalBadgeSVG(op);
});