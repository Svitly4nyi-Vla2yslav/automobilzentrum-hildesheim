// Local, editable quick-entry suggestions. Not a verified model/trim specification database.
export const modelsByMake:Record<string,string[]>={
 Audi:['A1','A3','A4','A4 Avant','A5','A6','A6 Avant','A7','A8','Q2','Q3','Q5','Q7','Q8','e-tron','TT'],
 BMW:['1er','2er','3er','320i','320d','3er Touring','4er','5er','520d','5er Touring','7er','X1','X2','X3','X4','X5','X6','i3','i4','iX'],
 'Mercedes-Benz':['A-Klasse','B-Klasse','C-Klasse','C 200','C 220 d','E-Klasse','E 220 d','S-Klasse','CLA','CLS','GLA','GLB','GLC','GLE','GLS','V-Klasse','Sprinter'],
 Volkswagen:['Polo','Golf','Golf Variant','Passat','T-Cross','T-Roc','Tiguan','Tiguan Allspace','Touareg','Touran','Sharan','Caddy','Multivan','ID.3','ID.4','ID.5'],
 'Škoda':['Fabia','Scala','Octavia','Octavia Combi','Superb','Karoq','Kodiaq','Kamiq','Enyaq'],
 SEAT:['Ibiza','Leon','Leon ST','Arona','Ateca','Tarraco','Alhambra'],Ford:['Fiesta','Focus','Mondeo','Puma','Kuga','EcoSport','Galaxy','S-Max','Transit','Ranger'],
 Opel:['Corsa','Astra','Insignia','Mokka','Crossland','Grandland','Zafira','Combo','Vivaro'],Toyota:['Aygo','Yaris','Yaris Cross','Corolla','Auris','C-HR','RAV4','Prius','Land Cruiser','Proace'],
 Hyundai:['i10','i20','i30','Bayon','Kona','Tucson','Santa Fe','Ioniq','Ioniq 5'],Kia:['Picanto','Rio','Ceed','XCeed','Stonic','Niro','Sportage','Sorento','EV6'],Volvo:['V40','V60','V90','S60','S90','XC40','XC60','XC90','EX30'],
 Porsche:['911','Cayenne','Macan','Panamera','Taycan','718'],Renault:['Twingo','Clio','Mégane','Captur','Kadjar','Austral','Scénic','Koleos','Zoe','Trafic'],
 Peugeot:['108','208','308','508','2008','3008','5008','Partner','Expert'],Fiat:['500','500X','Panda','Tipo','Punto','Ducato'],Mazda:['2','3','6','CX-3','CX-30','CX-5','CX-60','MX-5'],Nissan:['Micra','Juke','Qashqai','X-Trail','Leaf','Navara'],
};
const trimsByMake:Record<string,string[]>={Audi:['Basis','Advanced','Sport','S line','Design','Business','Black Edition'],BMW:['Advantage','Sport Line','Luxury Line','M Sport','Business'], 'Mercedes-Benz':['Classic','Elegance','Avantgarde','AMG Line','Progressive','Premium'], Volkswagen:['Trendline','Comfortline','Highline','Life','Style','R-Line','GTI','Business'], 'Škoda':['Active','Ambition','Style','Sportline','Laurin & Klement','RS'],SEAT:['Reference','Style','Xcellence','FR'],Toyota:['Basis','Comfort','Team','Style','GR Sport','Lounge']};
export const trimOptions=(make:string)=>trimsByMake[make]||['Basis','Comfort','Style','Sport','Premium','Business'];
export const equipmentGroups:Record<string,string[]>={
 'Sicherheit & Assistenz':['ABS','ESP / ESC','Airbags vorne','Seitenairbags','ISOFIX','Reifendruckkontrolle','Notbremsassistent','Spurhalteassistent','Totwinkelassistent','Verkehrszeichenerkennung','Tempomat','Adaptiver Tempomat (ACC)','Müdigkeitserkennung','Einparkhilfe vorne','Einparkhilfe hinten','Rückfahrkamera','360°-Kamera'],
 'Komfort & Innenraum':['Klimaanlage','Klimaautomatik','2-Zonen-Klimaautomatik','3-Zonen-Klimaautomatik','Sitzheizung vorne','Sitzheizung hinten','Lenkradheizung','Elektrische Sitzverstellung','Memory-Sitze','Lederausstattung','Sportsitze','Multifunktionslenkrad','Keyless Go','Elektrische Fensterheber','Elektrische Heckklappe','Panoramadach','Ambientebeleuchtung','Mittelarmlehne'],
 'Licht & Infotainment':['LED-Scheinwerfer','Matrix-LED-Scheinwerfer','LED-Tagfahrlicht','Fernlichtassistent','Licht- und Regensensor','Navigationssystem','Bluetooth','Apple CarPlay','Android Auto','Digitalradio DAB','Digitales Cockpit','USB-Anschluss','Soundsystem','Induktives Laden'],
 'Exterieur & Technik':['Leichtmetallfelgen','Metallic-Lackierung','Anhängerkupplung','Dachreling','Allradantrieb','Start-Stopp-System','Sportfahrwerk','Adaptives Fahrwerk','Winterpaket','Sommerreifen','Winterreifen','Scheckheftgepflegt']
};
const basic=['ABS','ESP / ESC','Airbags vorne','Elektrische Fensterheber','Reifendruckkontrolle'];
export function suggestedEquipment(make:string,model:string,year:number,trim:string){
 if(!make||!model||!trim)return [];
 const s=[...basic];
 if(year>=2015)s.push('ISOFIX','Bluetooth','Multifunktionslenkrad','Klimaanlage');
 if(year>=2018)s.push('Digitalradio DAB','LED-Tagfahrlicht','Einparkhilfe hinten');
 if(/style|premium|highline|luxury|xcellence|business|avantgarde|progressive/i.test(trim))s.push('Klimaautomatik','Sitzheizung vorne','Navigationssystem','Licht- und Regensensor','Leichtmetallfelgen');
 if(/sport|s line|amg|r-line|\bfr\b|\brs\b|gti/i.test(trim))s.push('Sportsitze','Leichtmetallfelgen','Multifunktionslenkrad');
 return Array.from(new Set(s));
}
export const colors=['Schwarz','Weiß','Grau','Silber','Blau','Rot','Grün','Braun','Beige','Gelb','Orange','Sonstige'];
export const emissionClasses=['Euro 3','Euro 4','Euro 5','Euro 6','Euro 6d-TEMP','Euro 6d','Euro 6e','Euro 7','Emissionsfrei','Nicht angegeben'];
