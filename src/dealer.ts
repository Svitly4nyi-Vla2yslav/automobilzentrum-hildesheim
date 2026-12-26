// Public dealer data, verified 2026-12-25 against the dealer's Autaxo listing and Google profile.
export const dealer = {
  address: 'Max-Planck-Straße 1',
  city: '31135 Hildesheim',
  phone: '05121 6969611',
  tel: 'tel:+4951216969611',
  mobile: '0170 2260866',
  whatsapp: 'https://wa.me/491702260866',
  email: 'info@amz-hi.de',
  instagram: 'https://www.instagram.com/amz.hildesheim/',
  maps: 'https://www.google.com/maps/search/?api=1&query=Automobilzentrum%20Hildesheim&query_place_id=ChIJJ0RK4K-vukcRr94NNEYl1v8',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Max-Planck-Stra%C3%9Fe%201%2C%2031135%20Hildesheim',
  rating: 4.9,
  reviewCount: 42,
  reviewDate: '25.12.2026',
  reviews: 'https://www.mobile.de/bewertungen/AutomobilzentrumHildesheim',
};
export const openingHours = [
  ['Montag – Samstag', '10:00 – 18:00 Uhr'],
  ['Sonntag', 'Schautag 10:00 – 18:00 Uhr laut Inserat; bitte anfragen'],
] as const;
export const brandLogos = [
  ['Mercedes-Benz','mercedesbenz'],['Volkswagen','volkswagen'],['BMW','bmw'],['Audi','audi'],
  ['Porsche','porsche'],['Škoda','skoda'],['Toyota','toyota'],['Ford','ford'],
  ['Volvo','volvo'],['Hyundai','hyundai'],['Kia','kia'],['Opel','opel'],
  ['SEAT','seat'],['Renault','renault'],['Peugeot','peugeot'],['Fiat','fiat'],
  ['Mazda','mazda'],['Nissan','nissan'],
] as const;
