import type {Vehicle} from './types';

// Illustrative fixtures only; neither prices nor cars are actual offers.
export const demoVehicles:Vehicle[]=[
  {_id:'demo-audi-a4',make:'Audi',model:'A4 Avant 40 TDI',year:2021,mileage:78500,fuel:'Diesel',transmission:'Automatik',price:24990,power:204,color:'Daytonagrau',body:'Kombi',description:'Beispieldatensatz für die Katalogvorschau. Ausstattung und Preis sind frei erfunden.',status:'available',photos:[],demo:true},
  {_id:'demo-bmw-320',make:'BMW',model:'320i Touring',year:2022,mileage:61200,fuel:'Benzin',transmission:'Automatik',price:28990,power:184,color:'Schwarz',body:'Kombi',description:'Beispieldatensatz für die Katalogvorschau. Ausstattung und Preis sind frei erfunden.',status:'available',photos:[],demo:true},
  {_id:'demo-vw-tiguan',make:'Volkswagen',model:'Tiguan 2.0 TDI',year:2020,mileage:94300,fuel:'Diesel',transmission:'Automatik',price:23990,power:150,color:'Silber',body:'SUV',description:'Beispieldatensatz für die Katalogvorschau. Ausstattung und Preis sind frei erfunden.',status:'available',photos:[],demo:true},
  {_id:'demo-mercedes-c',make:'Mercedes-Benz',model:'C 200',year:2022,mileage:48700,fuel:'Benzin',transmission:'Automatik',price:31990,power:204,color:'Grau',body:'Limousine',description:'Beispieldatensatz für die Katalogvorschau. Ausstattung und Preis sind frei erfunden.',status:'available',photos:[],demo:true},
  {_id:'demo-skoda-octavia',make:'Škoda',model:'Octavia Combi 1.5 TSI',year:2021,mileage:70400,fuel:'Benzin',transmission:'Schaltgetriebe',price:18990,power:150,color:'Weiß',body:'Kombi',description:'Beispieldatensatz für die Katalogvorschau. Ausstattung und Preis sind frei erfunden.',status:'available',photos:[],demo:true},
  {_id:'demo-toyota-yaris',make:'Toyota',model:'Yaris Hybrid',year:2023,mileage:32100,fuel:'Hybrid',transmission:'Automatik',price:17990,power:116,color:'Blau',body:'Kleinwagen',description:'Beispieldatensatz für die Katalogvorschau. Ausstattung und Preis sind frei erfunden.',status:'available',photos:[],demo:true},
];
export function placeholderFor(body:string){return '/media/vehicle-placeholder-'+(['SUV','Van','Transporter'].includes(body)?'suv':body==='Kleinwagen'?'compact':'sedan')+'.webp'}
