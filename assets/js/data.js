/* ==========================================================================
   Reference data (sample). Places are real AFIT Kaduna facilities, taken from
   afit.edu.ng and the Student Portal hostel list. People, items, report codes
   and phone numbers are fictional. A real deployment would load these from
   the portal API.
   ========================================================================== */
window.CC = window.CC || {};

CC.data = {
  SECURITY_PHONE: "0806 177 1734",
  SECURITY_TEL: "08061771734",

  USER: { name: "Edet Destiny", first: "Destiny", initials: "ED", email: "destiny.edet@student.afit.edu.ng", programme: "B.Sc. Computer Science", level: "300 Level", session: "2026/2027" },

  LOCATIONS: [
    "Faculty of Computing", "Institute Library", "Love Garden", "Ibrahim Alfa Hall",
    "Faculty of Air Engineering", "Faculty of Ground & Communication Engineering",
    "Faculty of Sciences", "Faculty of Social & Management Science", "AFIT Headquarters",
    "AFIT Gate", "Bush Canteen", "Sports Complex", "Medical Centre",
    "AVM Udeagulu Block (hostel)", "Princess Gimbiya Hostel", "NAFIL Male Hostel",
    "36 By One Hostel", "Bungalow Hostel"
  ],
  RECENT_LOCATIONS: ["Faculty of Computing", "Institute Library", "Love Garden"],

  /* Item categories: icon, example placeholder and the smart prompt shown to owners */
  ITEM_CATEGORIES: {
    "Phone":           { icon: "smartphone", placeholder: "e.g. Black Tecno phone in a green case. Cracked top corner, lock screen shows a football team.", hint: "If your phone is on, try ringing it or using Find My Device before you continue." },
    "ID card":         { icon: "id-card",    placeholder: "e.g. Student ID card", hint: "Lost AFIT ID cards are usually handed to the Air Police post at the AFIT Gate within a day." },
    "Keys":            { icon: "key-round",  placeholder: "e.g. 3 keys on a red lanyard", hint: "Describe the key ring or tag. Never write your room number or address here." },
    "Wallet or purse": { icon: "wallet",     placeholder: "e.g. Brown leather wallet", hint: "Do not type full card or account numbers. A colour and brand is enough." },
    "Bag":             { icon: "backpack",   placeholder: "e.g. Grey backpack with a laptop sleeve. Red keychain on the zip, notebooks inside.", hint: "Mention one thing inside the bag that only you would know." },
    "Laptop or tablet":{ icon: "laptop",     placeholder: "e.g. Silver HP laptop with a sticker on the lid. Black charger with a taped cable.", hint: "Stickers, scratches and charger brand help staff tell similar laptops apart." },
    "Books or notes":  { icon: "book-open",  placeholder: "e.g. CSC441 lecture notebook", hint: "Course codes written on the cover help a lot." },
    "Clothing":        { icon: "shirt",      placeholder: "e.g. Navy blue hoodie, size M", hint: "" },
    "Other":           { icon: "package",    placeholder: "Describe the item in a few words", hint: "" }
  },

  /* Issue categories: icon, smart prompt and the team the report is routed to */
  ISSUE_CATEGORIES: {
    "Lighting":                      { icon: "lightbulb", hint: "Say which light: corridor, stairwell, outdoor walkway or room.", team: "Electrical Maintenance" },
    "Door or lock":                  { icon: "door-open", hint: "Say if the door will not lock, will not open, or the handle is broken.", team: "Hostel Admin" },
    "Spill or slippery floor":       { icon: "droplets",  hint: "If you can, warn people near the spill until it is cleaned.", team: "Cleaning Services" },
    "Water leak":                    { icon: "droplet",   hint: "Say where the water is coming from: pipe, roof, tap or toilet.", team: "Plumbing" },
    "Exposed wire or socket":        { icon: "plug-zap",  hint: "Do not touch it. Keep others away if it is safe to do so.", team: "Electrical Maintenance", warn: true },
    "Broken furniture or equipment": { icon: "armchair",  hint: "Say what it is and whether someone could get hurt using it.", team: "Hostel Admin" },
    "Other":                         { icon: "wrench",    hint: "", team: "Facilities Help Desk" }
  },

  STATUS: ["Submitted", "Assigned", "In progress", "Resolved"],

  FLOWS: {
    lost:   { label: "Lost item",                icon: "search",     page: "lost.html",   prefix: "LST", steps: ["Item", "Where", "Details", "Review"] },
    found:  { label: "Found item",               icon: "hand-heart", page: "found.html",  prefix: "FND", steps: ["Item", "Where", "Handover", "Review"] },
    safety: { label: "Safety or facility issue", icon: "wrench",     page: "safety.html", prefix: "SAF", steps: ["Issue", "Location", "Details", "Review"] }
  },

  /* What the user is told to expect after submitting */
  NEXT_STEP: {
    lost: "The Lost & Found desk checks new hand-ins every day at noon and 4pm. We will message you if something matches.",
    found: "The owner can now find this item. If you still have it, please drop it at the Air Police post within 24 hours.",
    safety: "{team} usually assigns a technician within 4 working hours."
  },

  /* Notes a staff member would add at each status change (simulated) */
  STAFF_NOTES: {
    lost:   ["", "Assigned to Lost & Found desk (Air Police post).", "Possible match found. Visit the Air Police post with your ID to check it.", "Item collected by owner. Report closed."],
    found:  ["", "Lost & Found desk confirmed the item is in their custody.", "Possible owner identified. Waiting for collection.", "Owner collected the item. Thank you for handing it in."],
    safety: ["", "Assigned to {team}.", "Technician on site. Work started.", "Fixed. Please tell us if the problem comes back."]
  },

  /* Items already handed in, used for matches and Browse */
  HANDED_IN: [
    { id: "FND-1032", cat: "Phone",          name: "Black phone with white earphones",  loc: "Institute Library",    when: "Yesterday, afternoon", desk: "Air Police post, AFIT Gate",
      photo: "assets/img/item-black-phone.webp", note: "Left on a reading table on the first floor, still plugged into the earphones." },
    { id: "FND-1035", cat: "Phone",          name: "White Samsung phone, no case",       loc: "Faculty of Computing", when: "Today, morning",       desk: "Faculty reception",
      photo: "assets/img/item-white-phone.webp", note: "Found beside a laptop in Lab 2 after the 8am class. Screen is locked." },
    { id: "FND-1029", cat: "ID card",        name: "AFIT student ID card",               loc: "Bush Canteen",         when: "2 days ago",           desk: "Air Police post, AFIT Gate",
      photo: "assets/img/item-id-card.webp", note: "Photographed face down so the name and number stay private. Owner must give the matric number." },
    { id: "FND-1031", cat: "Keys",           name: "Bunch of 6 keys on a steel ring",    loc: "Love Garden",          when: "Yesterday, morning",   desk: "Air Police post, AFIT Gate",
      photo: "assets/img/item-keys.webp", note: "Found on a bench near the fountain. One key has a padlock brand name on it." },
    { id: "FND-1030", cat: "Bag",            name: "Green backpack with brown straps",   loc: "Sports Complex",       when: "3 days ago",           desk: "Air Police post, AFIT Gate",
      photo: "assets/img/item-backpack.webp", note: "Contains a water bottle and a jersey. No ID inside." },
    { id: "FND-1034", cat: "Books or notes", name: "Lined notebook, CSC course notes",   loc: "Ibrahim Alfa Hall",    when: "Today, afternoon",     desk: "Library front desk",
      photo: "assets/img/item-notebook.webp", note: "Handwritten notes for CSC 441. A pencil and sharpener were with it." }
  ]
};

/* Team that handles a report, for display */
CC.data.teamFor = function (report) {
  if (report.type !== "safety") return "Lost & Found desk";
  var c = CC.data.ISSUE_CATEGORIES[report.cat];
  return c ? c.team : "Facilities";
};
