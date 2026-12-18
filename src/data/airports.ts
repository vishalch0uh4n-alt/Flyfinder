import { AirlineInfo, Airport } from '../types/flight';

export const AIRPORTS: Airport[] = [
  // India
  { iata: 'DEL', city: 'New Delhi', name: 'Indira Gandhi International Airport', country: 'India', region: 'South Asia' },
  { iata: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj International Airport', country: 'India', region: 'South Asia' },
  { iata: 'BLR', city: 'Bengaluru', name: 'Kempegowda International Airport', country: 'India', region: 'South Asia' },
  { iata: 'MAA', city: 'Chennai', name: 'Chennai International Airport', country: 'India', region: 'South Asia' },
  { iata: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi International Airport', country: 'India', region: 'South Asia' },
  { iata: 'CCU', city: 'Kolkata', name: 'Netaji Subhas Chandra Bose International Airport', country: 'India', region: 'South Asia' },
  { iata: 'COK', city: 'Kochi', name: 'Cochin International Airport', country: 'India', region: 'South Asia' },
  { iata: 'GOI', city: 'Goa (Dabolim)', name: 'Goa International Airport', country: 'India', region: 'South Asia' },
  { iata: 'GOX', city: 'Goa (Mopa)', name: 'Manohar International Airport', country: 'India', region: 'South Asia' },
  { iata: 'AMD', city: 'Ahmedabad', name: 'Sardar Vallabhbhai Patel International Airport', country: 'India', region: 'South Asia' },
  { iata: 'PNQ', city: 'Pune', name: 'Pune Airport', country: 'India', region: 'South Asia' },
  { iata: 'JAI', city: 'Jaipur', name: 'Jaipur International Airport', country: 'India', region: 'South Asia' },
  { iata: 'LKO', city: 'Lucknow', name: 'Chaudhary Charan Singh International Airport', country: 'India', region: 'South Asia' },
  { iata: 'ATQ', city: 'Amritsar', name: 'Sri Guru Ram Dass Jee International Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXC', city: 'Chandigarh', name: 'Shaheed Bhagat Singh International Airport', country: 'India', region: 'South Asia' },
  { iata: 'TRV', city: 'Thiruvananthapuram', name: 'Trivandrum International Airport', country: 'India', region: 'South Asia' },
  { iata: 'SXR', city: 'Srinagar', name: 'Sheikh ul-Alam International Airport', country: 'India', region: 'South Asia' },
  { iata: 'DED', city: 'Dehradun', name: 'Jolly Grant Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXL', city: 'Leh', name: 'Kushok Bakula Rimpochee Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXJ', city: 'Jammu', name: 'Jammu Airport', country: 'India', region: 'South Asia' },
  { iata: 'VNS', city: 'Varanasi', name: 'Lal Bahadur Shastri International Airport', country: 'India', region: 'South Asia' },
  { iata: 'PAT', city: 'Patna', name: 'Jay Prakash Narayan Airport', country: 'India', region: 'South Asia' },
  { iata: 'BBI', city: 'Bhubaneswar', name: 'Biju Patnaik International Airport', country: 'India', region: 'South Asia' },
  { iata: 'GAU', city: 'Guwahati', name: 'Lokpriya Gopinath Bordoloi International Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXB', city: 'Bagdogra', name: 'Bagdogra International Airport', country: 'India', region: 'South Asia' },
  { iata: 'IDR', city: 'Indore', name: 'Devi Ahilya Bai Holkar Airport', country: 'India', region: 'South Asia' },
  { iata: 'BHO', city: 'Bhopal', name: 'Raja Bhoj Airport', country: 'India', region: 'South Asia' },
  { iata: 'NAG', city: 'Nagpur', name: 'Dr. Babasaheb Ambedkar International Airport', country: 'India', region: 'South Asia' },
  { iata: 'UDR', city: 'Udaipur', name: 'Maharana Pratap Airport', country: 'India', region: 'South Asia' },
  { iata: 'JDH', city: 'Jodhpur', name: 'Jodhpur Airport', country: 'India', region: 'South Asia' },
  { iata: 'STV', city: 'Surat', name: 'Surat Airport', country: 'India', region: 'South Asia' },
  { iata: 'BDQ', city: 'Vadodara', name: 'Vadodara Airport', country: 'India', region: 'South Asia' },
  { iata: 'CJB', city: 'Coimbatore', name: 'Coimbatore International Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXM', city: 'Madurai', name: 'Madurai Airport', country: 'India', region: 'South Asia' },
  { iata: 'VTZ', city: 'Visakhapatnam', name: 'Visakhapatnam International Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXE', city: 'Mangalore', name: 'Mangalore International Airport', country: 'India', region: 'South Asia' },
  { iata: 'CNN', city: 'Kannur', name: 'Kannur International Airport', country: 'India', region: 'South Asia' },
  { iata: 'CCJ', city: 'Kozhikode', name: 'Calicut International Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXR', city: 'Ranchi', name: 'Birsa Munda Airport', country: 'India', region: 'South Asia' },
  { iata: 'RPR', city: 'Raipur', name: 'Swami Vivekananda Airport', country: 'India', region: 'South Asia' },
  { iata: 'IXZ', city: 'Port Blair', name: 'Veer Savarkar International Airport', country: 'India', region: 'South Asia' },

  // Middle East
  { iata: 'DXB', city: 'Dubai', name: 'Dubai International Airport', country: 'United Arab Emirates', region: 'Middle East' },
  { iata: 'AUH', city: 'Abu Dhabi', name: 'Zayed International Airport', country: 'United Arab Emirates', region: 'Middle East' },
  { iata: 'DOH', city: 'Doha', name: 'Hamad International Airport', country: 'Qatar', region: 'Middle East' },
  { iata: 'RUH', city: 'Riyadh', name: 'King Khalid International Airport', country: 'Saudi Arabia', region: 'Middle East' },
  { iata: 'JED', city: 'Jeddah', name: 'King Abdulaziz International Airport', country: 'Saudi Arabia', region: 'Middle East' },
  { iata: 'MCT', city: 'Muscat', name: 'Muscat International Airport', country: 'Oman', region: 'Middle East' },

  // Europe
  { iata: 'LHR', city: 'London', name: 'Heathrow Airport', country: 'United Kingdom', region: 'Europe' },
  { iata: 'LGW', city: 'London', name: 'Gatwick Airport', country: 'United Kingdom', region: 'Europe' },
  { iata: 'MAN', city: 'Manchester', name: 'Manchester Airport', country: 'United Kingdom', region: 'Europe' },
  { iata: 'CDG', city: 'Paris', name: 'Charles de Gaulle Airport', country: 'France', region: 'Europe' },
  { iata: 'ORY', city: 'Paris', name: 'Orly Airport', country: 'France', region: 'Europe' },
  { iata: 'FRA', city: 'Frankfurt', name: 'Frankfurt Airport', country: 'Germany', region: 'Europe' },
  { iata: 'MUC', city: 'Munich', name: 'Munich Airport', country: 'Germany', region: 'Europe' },
  { iata: 'BER', city: 'Berlin', name: 'Berlin Brandenburg Airport', country: 'Germany', region: 'Europe' },
  { iata: 'AMS', city: 'Amsterdam', name: 'Schiphol Airport', country: 'Netherlands', region: 'Europe' },
  { iata: 'ZRH', city: 'Zurich', name: 'Zurich Airport', country: 'Switzerland', region: 'Europe' },
  { iata: 'GVA', city: 'Geneva', name: 'Geneva Airport', country: 'Switzerland', region: 'Europe' },
  { iata: 'FCO', city: 'Rome', name: 'Leonardo da Vinci–Fiumicino Airport', country: 'Italy', region: 'Europe' },
  { iata: 'MXP', city: 'Milan', name: 'Milan Malpensa Airport', country: 'Italy', region: 'Europe' },
  { iata: 'MAD', city: 'Madrid', name: 'Adolfo Suárez Madrid–Barajas Airport', country: 'Spain', region: 'Europe' },
  { iata: 'BCN', city: 'Barcelona', name: 'Josep Tarradellas Barcelona–El Prat Airport', country: 'Spain', region: 'Europe' },
  { iata: 'LIS', city: 'Lisbon', name: 'Humberto Delgado Airport', country: 'Portugal', region: 'Europe' },
  { iata: 'IST', city: 'Istanbul', name: 'Istanbul Airport', country: 'Turkey', region: 'Europe' },
  { iata: 'VIE', city: 'Vienna', name: 'Vienna International Airport', country: 'Austria', region: 'Europe' },
  { iata: 'CPH', city: 'Copenhagen', name: 'Copenhagen Airport', country: 'Denmark', region: 'Europe' },
  { iata: 'DUB', city: 'Dublin', name: 'Dublin Airport', country: 'Ireland', region: 'Europe' },
  { iata: 'ATH', city: 'Athens', name: 'Athens International Airport', country: 'Greece', region: 'Europe' },

  // Asia-Pacific
  { iata: 'SIN', city: 'Singapore', name: 'Singapore Changi Airport', country: 'Singapore', region: 'Southeast Asia' },
  { iata: 'BKK', city: 'Bangkok', name: 'Suvarnabhumi Airport', country: 'Thailand', region: 'Southeast Asia' },
  { iata: 'HKT', city: 'Phuket', name: 'Phuket International Airport', country: 'Thailand', region: 'Southeast Asia' },
  { iata: 'KUL', city: 'Kuala Lumpur', name: 'Kuala Lumpur International Airport', country: 'Malaysia', region: 'Southeast Asia' },
  { iata: 'CGK', city: 'Jakarta', name: 'Soekarno–Hatta International Airport', country: 'Indonesia', region: 'Southeast Asia' },
  { iata: 'DPS', city: 'Bali (Denpasar)', name: 'Ngurah Rai International Airport', country: 'Indonesia', region: 'Southeast Asia' },
  { iata: 'HAN', city: 'Hanoi', name: 'Noi Bai International Airport', country: 'Vietnam', region: 'Southeast Asia' },
  { iata: 'SGN', city: 'Ho Chi Minh City', name: 'Tan Son Nhat International Airport', country: 'Vietnam', region: 'Southeast Asia' },
  { iata: 'HKG', city: 'Hong Kong', name: 'Hong Kong International Airport', country: 'Hong Kong', region: 'East Asia' },
  { iata: 'NRT', city: 'Tokyo', name: 'Narita International Airport', country: 'Japan', region: 'East Asia' },
  { iata: 'HND', city: 'Tokyo', name: 'Haneda Airport', country: 'Japan', region: 'East Asia' },
  { iata: 'KIX', city: 'Osaka', name: 'Kansai International Airport', country: 'Japan', region: 'East Asia' },
  { iata: 'ICN', city: 'Seoul', name: 'Incheon International Airport', country: 'South Korea', region: 'East Asia' },
  { iata: 'PEK', city: 'Beijing', name: 'Beijing Capital International Airport', country: 'China', region: 'East Asia' },
  { iata: 'PVG', city: 'Shanghai', name: 'Shanghai Pudong International Airport', country: 'China', region: 'East Asia' },
  { iata: 'TPE', city: 'Taipei', name: 'Taoyuan International Airport', country: 'Taiwan', region: 'East Asia' },
  { iata: 'CMB', city: 'Colombo', name: 'Bandaranaike International Airport', country: 'Sri Lanka', region: 'South Asia' },
  { iata: 'KTM', city: 'Kathmandu', name: 'Tribhuvan International Airport', country: 'Nepal', region: 'South Asia' },
  { iata: 'MLE', city: 'Malé', name: 'Velana International Airport', country: 'Maldives', region: 'South Asia' },
  { iata: 'SYD', city: 'Sydney', name: 'Sydney Kingsford Smith Airport', country: 'Australia', region: 'Oceania' },
  { iata: 'MEL', city: 'Melbourne', name: 'Melbourne Airport', country: 'Australia', region: 'Oceania' },
  { iata: 'BNE', city: 'Brisbane', name: 'Brisbane Airport', country: 'Australia', region: 'Oceania' },
  { iata: 'AKL', city: 'Auckland', name: 'Auckland Airport', country: 'New Zealand', region: 'Oceania' },

  // North America
  { iata: 'JFK', city: 'New York', name: 'John F. Kennedy International Airport', country: 'United States', region: 'North America' },
  { iata: 'EWR', city: 'Newark / New York', name: 'Newark Liberty International Airport', country: 'United States', region: 'North America' },
  { iata: 'LAX', city: 'Los Angeles', name: 'Los Angeles International Airport', country: 'United States', region: 'North America' },
  { iata: 'SFO', city: 'San Francisco', name: 'San Francisco International Airport', country: 'United States', region: 'North America' },
  { iata: 'ORD', city: 'Chicago', name: "O'Hare International Airport", country: 'United States', region: 'North America' },
  { iata: 'ATL', city: 'Atlanta', name: 'Hartsfield–Jackson Atlanta International Airport', country: 'United States', region: 'North America' },
  { iata: 'DFW', city: 'Dallas', name: 'Dallas Fort Worth International Airport', country: 'United States', region: 'North America' },
  { iata: 'MIA', city: 'Miami', name: 'Miami International Airport', country: 'United States', region: 'North America' },
  { iata: 'BOS', city: 'Boston', name: 'Logan International Airport', country: 'United States', region: 'North America' },
  { iata: 'SEA', city: 'Seattle', name: 'Seattle–Tacoma International Airport', country: 'United States', region: 'North America' },
  { iata: 'IAD', city: 'Washington, D.C.', name: 'Washington Dulles International Airport', country: 'United States', region: 'North America' },
  { iata: 'YYZ', city: 'Toronto', name: 'Toronto Pearson International Airport', country: 'Canada', region: 'North America' },
  { iata: 'YVR', city: 'Vancouver', name: 'Vancouver International Airport', country: 'Canada', region: 'North America' },
  { iata: 'MEX', city: 'Mexico City', name: 'Benito Juárez International Airport', country: 'Mexico', region: 'North America' },

  // Africa & South America
  { iata: 'JNB', city: 'Johannesburg', name: 'O. R. Tambo International Airport', country: 'South Africa', region: 'Africa' },
  { iata: 'CPT', city: 'Cape Town', name: 'Cape Town International Airport', country: 'South Africa', region: 'Africa' },
  { iata: 'CAI', city: 'Cairo', name: 'Cairo International Airport', country: 'Egypt', region: 'Africa' },
  { iata: 'NBO', city: 'Nairobi', name: 'Jomo Kenyatta International Airport', country: 'Kenya', region: 'Africa' },
  { iata: 'GRU', city: 'São Paulo', name: 'São Paulo/Guarulhos International Airport', country: 'Brazil', region: 'South America' },
  { iata: 'EZE', city: 'Buenos Aires', name: 'Ministro Pistarini International Airport', country: 'Argentina', region: 'South America' },
];

export const AIRLINES: AirlineInfo[] = [
  { code: '6E', name: 'IndiGo', country: 'India', website: 'https://www.goindigo.in/' },
  { code: 'AI', name: 'Air India', country: 'India', website: 'https://www.airindia.com/' },
  { code: 'IX', name: 'Air India Express', country: 'India', website: 'https://www.airindiaexpress.com/' },
  { code: 'QP', name: 'Akasa Air', country: 'India', website: 'https://www.akasaair.com/' },
  { code: 'SG', name: 'SpiceJet', country: 'India', website: 'https://www.spicejet.com/' },
  { code: 'EK', name: 'Emirates', country: 'UAE', website: 'https://www.emirates.com/' },
  { code: 'QR', name: 'Qatar Airways', country: 'Qatar', website: 'https://www.qatarairways.com/' },
  { code: 'EY', name: 'Etihad Airways', country: 'UAE', website: 'https://www.etihad.com/' },
  { code: 'BA', name: 'British Airways', country: 'UK', website: 'https://www.britishairways.com/' },
  { code: 'LH', name: 'Lufthansa', country: 'Germany', website: 'https://www.lufthansa.com/' },
  { code: 'AF', name: 'Air France', country: 'France', website: 'https://www.airfrance.com/' },
  { code: 'KL', name: 'KLM', country: 'Netherlands', website: 'https://www.klm.com/' },
  { code: 'SQ', name: 'Singapore Airlines', country: 'Singapore', website: 'https://www.singaporeair.com/' },
  { code: 'TK', name: 'Turkish Airlines', country: 'Turkey', website: 'https://www.turkishairlines.com/' },
  { code: 'VS', name: 'Virgin Atlantic', country: 'UK', website: 'https://www.virginatlantic.com/' },
  { code: 'UA', name: 'United Airlines', country: 'USA', website: 'https://www.united.com/' },
  { code: 'DL', name: 'Delta Air Lines', country: 'USA', website: 'https://www.delta.com/' },
  { code: 'AA', name: 'American Airlines', country: 'USA', website: 'https://www.aa.com/' },
  { code: 'AC', name: 'Air Canada', country: 'Canada', website: 'https://www.aircanada.com/' },
  { code: 'NH', name: 'ANA', country: 'Japan', website: 'https://www.ana.co.jp/' },
  { code: 'JL', name: 'Japan Airlines', country: 'Japan', website: 'https://www.jal.co.jp/' },
  { code: 'CX', name: 'Cathay Pacific', country: 'Hong Kong', website: 'https://www.cathaypacific.com/' },
  { code: 'QF', name: 'Qantas', country: 'Australia', website: 'https://www.qantas.com/' },
];

export function searchAirports(query: string, limit = 8): Airport[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return AIRPORTS.slice(0, limit);
  }
  const exactIata = AIRPORTS.filter((a) => a.iata.toLowerCase() === q);
  const startsWith = AIRPORTS.filter(
    (a) =>
      a.iata.toLowerCase() !== q &&
      (a.iata.toLowerCase().startsWith(q) || a.city.toLowerCase().startsWith(q))
  );
  const includes = AIRPORTS.filter(
    (a) =>
      a.iata.toLowerCase() !== q &&
      !a.iata.toLowerCase().startsWith(q) &&
      !a.city.toLowerCase().startsWith(q) &&
      (a.name.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q))
  );
  return [...exactIata, ...startsWith, ...includes].slice(0, limit);
}

export function findAirlineByName(name: string): AirlineInfo | undefined {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return undefined;
  return AIRLINES.find(
    (a) =>
      a.name.toLowerCase() === normalized ||
      a.code.toLowerCase() === normalized ||
      normalized.includes(a.name.toLowerCase())
  );
}
