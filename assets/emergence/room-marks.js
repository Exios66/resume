// The visitor's stamp: one small mark for each room of the museum that was walked into, in the order of the rooms.
const marks = {
  orbits:["Twin orbits",'<circle cx="8" cy="14" r="2.2"/><circle cx="16" cy="10" r="2.2"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-27 12 12)"/>'],
  flight:["Flight deck",'<path d="M12 2.5c1 0 1.6 1.2 1.6 3v3.7l7.4 4.6v2l-7.4-2.3v4.3l2.2 1.7v1.6L12 20l-3.8 1.1v-1.6l2.2-1.7v-4.3L3 15.8v-2l7.4-4.6V5.5c0-1.8.6-3 1.6-3z"/>'],
  grove:["Axon grove",'<circle cx="8" cy="9" r="2.7"/><path d="M6 7 3 3.5M8 6.300V2.500M5.3 9H2M6.3 11l-3 3M10.2 10.700c4 2.5 3.5 6 8 7.300M18.2 18l3-2M18.2 18l3 .7M18.2 18l1.3 3.3"/>'],
  tide:["Tide hall",'<path d="M2 13c4 0 5-7.5 10.5-7.5 4 0 6 3 4.8 5.3-1 1.8-3.8 1.2-3.5-.8M2 18.500c2.5-2 4.5-2 7 0s4.5 2 7 0 4-1.7 6-.4"/>'],
  spiral:["Spiral pavilion",'<path d="M12 12.500c.5-1.6 2.9-1.2 3 .8.2 2.7-3 4-5.3 2.700C6.5 14 7 9.5 10.3 7.900c4.4-2 9 1 9.3 5.7.3 5-4.3 8.2-9 7.6"/>'],
  lattice:["The lattice",'<path d="M12 5.500a2 2 0 1 0 .01 0M12 9.700a1.9 1.9 0 1 0 .01 0M12 13.600c-1.7 0-2.6 1.7-2.6 3.700s1 3.7 2.6 3.7 2.6-1.7 2.6-3.7-.9-3.7-2.6-3.700M10.7 5.9 8.5 2.500M13.3 5.900l2.2-3.400M10.2 11 5.5 8.500M13.8 11l4.7-2.500M10.1 12.3 5 13.500M13.9 12.300l5.1 1.200M9.7 15.500l-4 4M14.3 15.500l4 4"/>'],
  aquarium:["Grand aquarium",'<path d="M4.5 11.500C4.5 6.5 7.8 3 12 3s7.5 3.5 7.5 8.500c-1.3 1.3-2.5 1.3-3.7 0-1.3 1.3-2.5 1.3-3.8 0-1.3 1.3-2.5 1.3-3.8 0-1.2 1.3-2.4 1.3-3.7 0zM7.5 14c1.5 2.3-1 3.7.3 6.500M12 14c1.5 2.5-1.3 4.5 0 7.500M16.5 14c1.5 2.3-1 3.7.3 6.5"/>'],
  garden:["Glass garden",'<path d="M3 12c2.5-4.5 9-5.5 13-1.3 1.5-1.7 3.2-2.7 5-2.7-1 2.7-1 5.3 0 8-1.8 0-3.5-1-5-2.700C12 17.5 5.5 16.5 3 12zM9.5 7.800C10 6 11.5 4.7 13.5 4.500c-.3 1.5-.2 2.7.4 4M9 9.500c1.2 1.6 1.2 3.4 0 5M6.3 11.300h.01"/>'],
  sorting:["Sorting hall",'<path d="M3 6h18v12.500H3zM3.5 6.5 12 13.500l8.5-7M3.5 18 9.5 11.500M20.5 18l-6-6.5"/>'],
  waves:["Wave room",'<path d="M5 14.500V11a7 7 0 0 1 14 0v3.500M9 14.500V11a3 3 0 0 1 6 0v3.500M2 18c2-1.700 4-1.700 6 0s4 1.700 6 0 4-1.700 8 0M4 21.500c2-1.400 4-1.400 6 0s4 1.400 6 0 2.500-1.200 4-.6"/>'],
  gallery:["The gallery",'<path d="M3 9.500h18M3 18.500h18M4.500 9.500v9M19.500 9.500v9M8.200 9.500c-1.600 2-1.600 3 0 4.500s1.600 2.500 0 4.500M12 9.500c-1.600 2-1.600 3 0 4.500s1.600 2.500 0 4.500M15.800 9.500c-1.600 2-1.600 3 0 4.500s1.600 2.500 0 4.500M9 6.200 12 3l3 3.200"/>'],
  planetarium:["Planetarium",'<path d="M2.500 18.500a9.500 9.500 0 0 1 19 0zM9 14.500l2.500-3 3 1.500 2.500-1.500M12 5.500v-3M10.500 4h3"/><circle cx="9" cy="14.500" r=".9"/><circle cx="17" cy="11.500" r=".9"/>'],
  mirrors:["Hall of mirrors",'<path d="M2.500 21V9a4.200 4.200 0 0 1 8.400 0v12zM13.100 21V9a4.200 4.200 0 0 1 8.400 0v12zM6.700 13.200v4.300M17.300 13.200v4.300"/><circle cx="6.700" cy="10.800" r="1.300"/><circle cx="17.300" cy="10.800" r="1.300"/>'],
  lower:["The lower level",'<path d="M3 21V11a9 9 0 0 1 18 0v10M6.500 21v-9.500a5.500 5.500 0 0 1 11 0V21M12 2v4M4.400 6.500l3.300 2.200M19.600 6.500l-3.300 2.200M3 12.500h3.500M17.500 12.500H21M4.500 17h15"/>']
};

// The marks as one picture with one description. The drawings are fixed text from this file, never a visitor's words.
export function stamp(rooms) {
  const seen = rooms.filter(room => marks[room]), row = document.createElement("span");
  row.className = "book-marks";
  row.setAttribute("role","img");
  row.setAttribute("aria-label","Visited: "+seen.map(room => marks[room][0]).join(", "));
  row.innerHTML = seen.map(room => `<svg viewBox="0 0 24 24" aria-hidden="true">${marks[room][1]}</svg>`).join("");
  return row;
}
