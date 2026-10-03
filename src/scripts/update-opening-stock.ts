import { getAllMedicines, updateMedicine } from '@/lib/db/medicines';

// Define verified pricing and units for all 321 items
export const itemUpdates = [
  {
    "id": "med-001",
    "name": "Honey (S)",
    "price": 100,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-002",
    "name": "Ginger Shampoo",
    "price": 120,
    "unit": "bottle",
    "category": "Personal Care"
  },
  {
    "id": "med-003",
    "name": "Anti Dandruff Shampoo",
    "price": 130,
    "unit": "bottle",
    "category": "Personal Care"
  },
  {
    "id": "med-004",
    "name": "Dermafex Ointment",
    "price": 150,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-005",
    "name": "Chiuree Neem Soap",
    "price": 45,
    "unit": "piece",
    "category": "Personal Care"
  },
  {
    "id": "med-006",
    "name": "Papaya Soap",
    "price": 50,
    "unit": "piece",
    "category": "Personal Care"
  },
  {
    "id": "med-007",
    "name": "Herbal Toothpaste",
    "price": 60,
    "unit": "tube",
    "category": "Personal Care"
  },
  {
    "id": "med-008",
    "name": "Revital Daily",
    "price": 250,
    "unit": "bottle",
    "category": "Capsule"
  },
  {
    "id": "med-009",
    "name": "Dermicare Cream",
    "price": 140,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-010",
    "name": "Shankha Pushpi",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-011",
    "name": "Laxoherb Syrup",
    "price": 220,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-012",
    "name": "Gaston Liquid",
    "price": 180,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-013",
    "name": "Regumens Syrup",
    "price": 240,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-014",
    "name": "Cough Rest Syrup",
    "price": 120,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-015",
    "name": "Mahabhringraj Oil",
    "price": 230,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-016",
    "name": "Yarsha (S)",
    "price": 180,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-017",
    "name": "Safi Syrup",
    "price": 180,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-018",
    "name": "Jaiphal Oil",
    "price": 150,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-019",
    "name": "Brahmi Oil",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-020",
    "name": "Gash Herb",
    "price": 190,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-021",
    "name": "Gaston Drop",
    "price": 180,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-022",
    "name": "Lodhrasava",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-023",
    "name": "Arjunarishta",
    "price": 180,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-024",
    "name": "Patrangasava",
    "price": 220,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-025",
    "name": "Dashmularishta",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-026",
    "name": "Amyron Capsule",
    "price": 150,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-027",
    "name": "Gyano-Tone Capsule",
    "price": 120,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-028",
    "name": "Heal-Stone Capsule",
    "price": 180,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-029",
    "name": "Antipimple Cream",
    "price": 170,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-030",
    "name": "Brahmi Oil (Special)",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-031",
    "name": "Arvindasava",
    "price": 190,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-032",
    "name": "Amlycure D.S. Syrup",
    "price": 155,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-033",
    "name": "Yarsha (B)",
    "price": 350,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-034",
    "name": "Gastric Haran Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-035",
    "name": "Trikatu Syrup",
    "price": 140,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-036",
    "name": "Amycordial Syrup",
    "price": 130,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-037",
    "name": "Saraswatarishta",
    "price": 210,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-038",
    "name": "Maharasnadi Kadha",
    "price": 170,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-039",
    "name": "Kumariasava",
    "price": 195,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-040",
    "name": "Lohasava",
    "price": 230,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-041",
    "name": "Glysovac Liquid",
    "price": 250,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-042",
    "name": "Gokshuradi Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-043",
    "name": "Drakshayadi Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-044",
    "name": "Pradarnashak Syrup",
    "price": 160,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-045",
    "name": "Abhayarishta",
    "price": 180,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-046",
    "name": "Balarishta",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-047",
    "name": "Amalaki Churna",
    "price": 120,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-048",
    "name": "Amritarishta",
    "price": 220,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-049",
    "name": "Kutajarishta",
    "price": 190,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-050",
    "name": "Chitrak Haritaki Churna",
    "price": 130,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-051",
    "name": "Bakuchi Taila",
    "price": 150,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-052",
    "name": "Triphala Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-053",
    "name": "Kauso Beej",
    "price": 90,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-054",
    "name": "Ashwagandha Churna",
    "price": 180,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-055",
    "name": "Bilwadi Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-056",
    "name": "Avipattikar Churna",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-057",
    "name": "Sitopaladi Churna",
    "price": 125,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-058",
    "name": "Jameda Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-059",
    "name": "Pushyanug Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-060",
    "name": "Yuktadi Churna",
    "price": 155,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-061",
    "name": "Ayurved Shakti Churna",
    "price": 175,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-062",
    "name": "Chandanadi Churna",
    "price": 130,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-063",
    "name": "Yashtimadhu Churna",
    "price": 145,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-064",
    "name": "Saraswatarishta Special",
    "price": 210,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-065",
    "name": "Punarnavarishta",
    "price": 195,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-066",
    "name": "Moringa Power",
    "price": 220,
    "unit": "bottle",
    "category": "Churna"
  },
  {
    "id": "med-067",
    "name": "Moringa Tablet",
    "price": 30,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-068",
    "name": "Satisabgol",
    "price": 80,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-069",
    "name": "Neem Churna",
    "price": 70,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-070",
    "name": "Zandu Kesari Jivan",
    "price": 250,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-071",
    "name": "Haritaki Churna",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-072",
    "name": "Glandrex Syrup",
    "price": 160,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-073",
    "name": "Chopchinyadi Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-074",
    "name": "Rohitakadi Churna",
    "price": 145,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-075",
    "name": "Dashmula Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-076",
    "name": "Kaishor Guggulu Churna",
    "price": 50,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-077",
    "name": "Trayodashanga Churna",
    "price": 155,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-078",
    "name": "Gokshuradi Churna Special",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-079",
    "name": "Singhanad Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-080",
    "name": "Tankan Bhasma",
    "price": 80,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-081",
    "name": "Abhrak Bhasma",
    "price": 120,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-082",
    "name": "Shankha Bhasma",
    "price": 100,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-083",
    "name": "Godanti Bhasma",
    "price": 90,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-084",
    "name": "Kamsundar Tablet",
    "price": 25,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-085",
    "name": "Hing Goli",
    "price": 40,
    "unit": "packet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-086",
    "name": "Triphala Guggulu",
    "price": 38,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-087",
    "name": "Kanchanar Guggulu",
    "price": 36,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-088",
    "name": "Mahayograj Guggulu",
    "price": 45,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-089",
    "name": "Draksharishta",
    "price": 185,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-090",
    "name": "Ashwagandharishta",
    "price": 240,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-091",
    "name": "Chandanasava",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-092",
    "name": "Rohitkarishta",
    "price": 190,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-093",
    "name": "Arjun Churna",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-094",
    "name": "Shankha Vati",
    "price": 20,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-095",
    "name": "Navaka Guggulu",
    "price": 40,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-096",
    "name": "Rajahpravartini Vati",
    "price": 180,
    "unit": "bottle",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-097",
    "name": "Brahmi Vati",
    "price": 55,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-098",
    "name": "Mandur Bhasma",
    "price": 110,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-099",
    "name": "Vang Bhasma",
    "price": 95,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-100",
    "name": "Trivang Bhasma",
    "price": 130,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-101",
    "name": "Lauh Bhasma",
    "price": 115,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-102",
    "name": "Vatgajankush Ras",
    "price": 65,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-103",
    "name": "Vriddhivadhika Vati",
    "price": 66,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-104",
    "name": "Shothari Mandur",
    "price": 70,
    "unit": "tablet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-105",
    "name": "Shwaskuthar Ras",
    "price": 74,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-106",
    "name": "Sutashekhar Ras",
    "price": 76,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-107",
    "name": "Bolbaddha Ras",
    "price": 68,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-108",
    "name": "Arshakuthar Ras",
    "price": 72,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-109",
    "name": "Giloy Asava",
    "price": 210,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-110",
    "name": "Comfort Capsule",
    "price": 40,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-111",
    "name": "Kutajghan Vati",
    "price": 32,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-112",
    "name": "Chandraprabha Vati",
    "price": 30,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-113",
    "name": "Arogyavardhini Vati",
    "price": 35,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-114",
    "name": "Khadiradi Vati",
    "price": 28,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-115",
    "name": "Jeerakadyarishta",
    "price": 175,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-116",
    "name": "Abhayarishta Special",
    "price": 180,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-117",
    "name": "P-Zyme Syrup",
    "price": 125,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-118",
    "name": "Entostal Syrup",
    "price": 135,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-119",
    "name": "Thronil Syrup",
    "price": 145,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-120",
    "name": "Hazrul Yahud Bhasma",
    "price": 105,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-121",
    "name": "Amlycure D.S. Syrup",
    "price": 155,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-122",
    "name": "Pain Heal Oil",
    "price": 95,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-123",
    "name": "Heal-Stone Special",
    "price": 180,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-124",
    "name": "Amy Pure Capsule",
    "price": 200,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-125",
    "name": "Piles Killer Tablet",
    "price": 170,
    "unit": "bottle",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-126",
    "name": "Ambatari Ras",
    "price": 165,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-127",
    "name": "Rasa Sindur",
    "price": 58,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-128",
    "name": "Dhatri Lauha",
    "price": 160,
    "unit": "capsule",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-129",
    "name": "Nagarjun Ras",
    "price": 80,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-130",
    "name": "Ichhabhedi Ras",
    "price": 85,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-131",
    "name": "Krimi Mudgar Ras",
    "price": 78,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-132",
    "name": "Pradarantak Ras",
    "price": 62,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-133",
    "name": "Navayas Lauh",
    "price": 37,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-134",
    "name": "Gandhak Rasayan",
    "price": 140,
    "unit": "capsule",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-135",
    "name": "Mupirest Capsule",
    "price": 90,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-136",
    "name": "Sica-Numb Capsule",
    "price": 110,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-137",
    "name": "Germidine Ointment",
    "price": 80,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-138",
    "name": "Herbal Jelly",
    "price": 30,
    "unit": "piece",
    "category": "Personal Care"
  },
  {
    "id": "med-139",
    "name": "Acneguard Cream",
    "price": 160,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-140",
    "name": "Pigmento Ointment",
    "price": 200,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-141",
    "name": "Pilodex Drop",
    "price": 190,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-142",
    "name": "Protek Liquid",
    "price": 210,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-143",
    "name": "Germidine Cream",
    "price": 75,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-144",
    "name": "Alo-Neem Face Wash",
    "price": 140,
    "unit": "tube",
    "category": "Personal Care"
  },
  {
    "id": "med-145",
    "name": "Scar-Out Cream",
    "price": 250,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-146",
    "name": "Hair Tonic",
    "price": 130,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-147",
    "name": "Lily Cream",
    "price": 120,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-148",
    "name": "Aloe Vera Gel",
    "price": 90,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-149",
    "name": "Sun Protect Cream",
    "price": 180,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-150",
    "name": "Lily Soap",
    "price": 40,
    "unit": "piece",
    "category": "Personal Care"
  },
  {
    "id": "med-151",
    "name": "Stretch Mark Cream",
    "price": 220,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-152",
    "name": "Sir-C Syrup",
    "price": 180,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-153",
    "name": "Castor Oil",
    "price": 110,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-154",
    "name": "Shadbindu Taila",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-155",
    "name": "Clove Oil",
    "price": 120,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-156",
    "name": "Jatyadi Taila",
    "price": 200,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-157",
    "name": "Neem Taila",
    "price": 160,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-158",
    "name": "Thuja Drop",
    "price": 90,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-159",
    "name": "Mahanarayan Taila",
    "price": 250,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-160",
    "name": "Swayambhuva Guggulu",
    "price": 42,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-161",
    "name": "Trayodashanga Guggulu",
    "price": 44,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-162",
    "name": "Punarnavadi Guggulu",
    "price": 39,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-163",
    "name": "Tensain Tablet",
    "price": 45,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-164",
    "name": "De-Cold Tablet",
    "price": 60,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-165",
    "name": "Sinex Tablet",
    "price": 55,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-166",
    "name": "Pinasika Churna",
    "price": 35,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-167",
    "name": "Lakshadi Guggulu",
    "price": 41,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-168",
    "name": "Optha Care Eye Drop",
    "price": 125,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-169",
    "name": "Tranarest Tablet",
    "price": 70,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-170",
    "name": "Nims Tablet",
    "price": 65,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-171",
    "name": "Evamol Tablet",
    "price": 80,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-172",
    "name": "Panom Tablet",
    "price": 75,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-173",
    "name": "Xifim Tablet",
    "price": 95,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-174",
    "name": "Rizicet Tablet",
    "price": 120,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-175",
    "name": "Ornidee Tablet",
    "price": 110,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-176",
    "name": "Multivitamin Box",
    "price": 150,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-177",
    "name": "Ketolak Strip",
    "price": 40,
    "unit": "strip",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-178",
    "name": "Vasant Kusumakar Ras",
    "price": 60,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-179",
    "name": "Rasraj Ras",
    "price": 65,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-180",
    "name": "Kumar Kalyan Ras",
    "price": 70,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-181",
    "name": "Rati Parpati",
    "price": 50,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-182",
    "name": "Smriti Sagar Ras",
    "price": 85,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-183",
    "name": "Yogendra Ras",
    "price": 55,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-184",
    "name": "Malla Sindur",
    "price": 48,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-185",
    "name": "Sameer Pannag Ras",
    "price": 75,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-186",
    "name": "Lakshadi Guggulu Special",
    "price": 68,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-187",
    "name": "Jatyadi Ghrita",
    "price": 200,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-188",
    "name": "Tribhuvan Kirti Ras",
    "price": 72,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-189",
    "name": "Arthocare Tablet",
    "price": 85,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-190",
    "name": "Pilex Ointment/Box",
    "price": 180,
    "unit": "box",
    "category": "Allopathic / OTC"
  },
  {
    "id": "med-191",
    "name": "Chiuree Neem Soap",
    "price": 45,
    "unit": "piece",
    "category": "Personal Care"
  },
  {
    "id": "med-192",
    "name": "Tooth Powder",
    "price": 60,
    "unit": "packet",
    "category": "Personal Care"
  },
  {
    "id": "med-193",
    "name": "Amycordial Syrup",
    "price": 130,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-194",
    "name": "Herbal Shampoo",
    "price": 120,
    "unit": "bottle",
    "category": "Personal Care"
  },
  {
    "id": "med-195",
    "name": "Herbal Toothpaste",
    "price": 60,
    "unit": "tube",
    "category": "Personal Care"
  },
  {
    "id": "med-196",
    "name": "Yarsha (S)",
    "price": 180,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-197",
    "name": "Moringa Power",
    "price": 220,
    "unit": "bottle",
    "category": "Churna"
  },
  {
    "id": "med-198",
    "name": "Laxoherb",
    "price": 220,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-199",
    "name": "Gaston",
    "price": 180,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-200",
    "name": "Gash Herb",
    "price": 190,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-201",
    "name": "Satavarex Granules",
    "price": 220,
    "unit": "bottle",
    "category": "Churna"
  },
  {
    "id": "med-202",
    "name": "Chyawanprash",
    "price": 260,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-203",
    "name": "Piloma Ointment",
    "price": 150,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-204",
    "name": "Arthocare Oil",
    "price": 160,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-205",
    "name": "Mansil Oil",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-206",
    "name": "Amlapitta Mishran",
    "price": 140,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-207",
    "name": "Saraswatarishta",
    "price": 210,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-208",
    "name": "Lodhrasava",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-209",
    "name": "Patrangasava",
    "price": 220,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-210",
    "name": "Abhayarishta",
    "price": 180,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-211",
    "name": "Revital",
    "price": 250,
    "unit": "bottle",
    "category": "Capsule"
  },
  {
    "id": "med-212",
    "name": "Antipimple Cream",
    "price": 170,
    "unit": "tube",
    "category": "Ointment & Cream"
  },
  {
    "id": "med-213",
    "name": "Brahmi Oil",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-214",
    "name": "Hair Growth Oil",
    "price": 150,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-215",
    "name": "Heal-Stone Capsule",
    "price": 180,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-216",
    "name": "Arvindasava",
    "price": 190,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-217",
    "name": "Amlycure D.S.",
    "price": 155,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-218",
    "name": "P-Zyme Syrup",
    "price": 125,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-219",
    "name": "Cofras Syrup",
    "price": 120,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-220",
    "name": "Zefes Syrup",
    "price": 130,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-221",
    "name": "Amyron Capsule",
    "price": 150,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-222",
    "name": "Balarishta",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-223",
    "name": "Kumariasava",
    "price": 195,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-224",
    "name": "Lohasava",
    "price": 230,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-225",
    "name": "Kutajarishta",
    "price": 190,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-226",
    "name": "Glysovac",
    "price": 250,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-227",
    "name": "Swamala Compound",
    "price": 350,
    "unit": "bottle",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-228",
    "name": "Gokshur Beej Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-229",
    "name": "Shatavari Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-230",
    "name": "Slim Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-231",
    "name": "Jameda Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-232",
    "name": "Pradarnashak Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-233",
    "name": "Yuktadi Churna",
    "price": 155,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-234",
    "name": "Chopchinyadi Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-235",
    "name": "Arjun Churna",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-236",
    "name": "Neem Churna",
    "price": 70,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-237",
    "name": "Neurodex Syrup",
    "price": 160,
    "unit": "bottle",
    "category": "Syrup & Tonic"
  },
  {
    "id": "med-238",
    "name": "Dashmularishta",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-239",
    "name": "Arjunarishta",
    "price": 180,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-240",
    "name": "Gastric Haran Churna (Big)",
    "price": 240,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-241",
    "name": "Triphala Churna (Big)",
    "price": 220,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-242",
    "name": "Triphala Churna (Small)",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-243",
    "name": "Bakuchikadhya Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-244",
    "name": "Drakshayadi Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-245",
    "name": "Ashwagandha Churna",
    "price": 180,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-246",
    "name": "Ayurved Shakti Churna",
    "price": 175,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-247",
    "name": "Avipattikar Churna",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-248",
    "name": "Kauso Beej Churna",
    "price": 90,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-249",
    "name": "Gastric Haran Churna (Small)",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-250",
    "name": "Pushyanug Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-251",
    "name": "Sitopaladi Churna",
    "price": 125,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-252",
    "name": "Maharasnadi Kadha",
    "price": 170,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-253",
    "name": "Jeerakadyarishta",
    "price": 175,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-254",
    "name": "Bilwadi Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-255",
    "name": "Haritaki Churna",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-256",
    "name": "Moringa Tablet",
    "price": 30,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-257",
    "name": "Kamsundar Ras",
    "price": 25,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-258",
    "name": "Dashmul Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-259",
    "name": "Mahasudarshan Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-260",
    "name": "Chandanadi Churna",
    "price": 130,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-261",
    "name": "Yashtimadhu Churna",
    "price": 145,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-262",
    "name": "Amalaki Churna",
    "price": 120,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-263",
    "name": "Avipattikar Churna (Special)",
    "price": 135,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-264",
    "name": "Hingwashtak Churna",
    "price": 140,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-265",
    "name": "Gokshuradi Churna",
    "price": 150,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-266",
    "name": "Tagara Capsule",
    "price": 160,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-267",
    "name": "Mahayograj Guggulu",
    "price": 45,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-268",
    "name": "Yograj Guggulu",
    "price": 42,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-269",
    "name": "Triphala Guggulu",
    "price": 38,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-270",
    "name": "Godanti Bhasma",
    "price": 90,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-271",
    "name": "Kanchanar Guggulu",
    "price": 36,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-272",
    "name": "Kaishor Guggulu",
    "price": 50,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-273",
    "name": "Singhanad Guggulu",
    "price": 45,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-274",
    "name": "Draksharishta",
    "price": 185,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-275",
    "name": "Punarnavarishta",
    "price": 195,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-276",
    "name": "Chandanasava",
    "price": 200,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-277",
    "name": "Ashwagandharishta",
    "price": 240,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-278",
    "name": "Rohitkarishta",
    "price": 190,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-279",
    "name": "Amritarishta",
    "price": 220,
    "unit": "bottle",
    "category": "Asava & Arishta"
  },
  {
    "id": "med-280",
    "name": "Kutajghan Vati",
    "price": 32,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-281",
    "name": "Gyano-Tone Capsule",
    "price": 120,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-282",
    "name": "Jaiphal Oil",
    "price": 150,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-283",
    "name": "Rhumasyl Oil",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-284",
    "name": "Vataraktahar Churna",
    "price": 160,
    "unit": "packet",
    "category": "Churna"
  },
  {
    "id": "med-285",
    "name": "Madhumehantak Ras",
    "price": 75,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-286",
    "name": "Sameer Pannag Ras",
    "price": 75,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-287",
    "name": "Shothari Mandur",
    "price": 70,
    "unit": "tablet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-288",
    "name": "Vang Bhasma",
    "price": 95,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-289",
    "name": "Trivang Bhasma",
    "price": 130,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-290",
    "name": "Brahmi Oil",
    "price": 180,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-291",
    "name": "Bolbaddha Ras",
    "price": 68,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-292",
    "name": "Rajapravartani Vati",
    "price": 50,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-293",
    "name": "Vatgajankush Ras",
    "price": 65,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-294",
    "name": "Hazrul Yahud Bhasma",
    "price": 105,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-295",
    "name": "Shwaskuthar Ras",
    "price": 74,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-296",
    "name": "Shankha Vati",
    "price": 20,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-297",
    "name": "Tankan Bhasma",
    "price": 80,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-298",
    "name": "Shankha Bhasma",
    "price": 100,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-299",
    "name": "Abhrak Bhasma",
    "price": 120,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-300",
    "name": "Agnitundi Vati",
    "price": 35,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-301",
    "name": "Laxmivilas Ras",
    "price": 65,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-302",
    "name": "Tamra Bhasma",
    "price": 110,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-303",
    "name": "Heerak Bhasma",
    "price": 180,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-304",
    "name": "Arshakuthar Ras",
    "price": 72,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-305",
    "name": "Sutashekhar Ras",
    "price": 76,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-306",
    "name": "Praval Pishti",
    "price": 120,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  },
  {
    "id": "med-307",
    "name": "Gandhak Rasayan",
    "price": 140,
    "unit": "capsule",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-308",
    "name": "Hing Goli",
    "price": 40,
    "unit": "packet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-309",
    "name": "Chitrakadi Vati",
    "price": 35,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-310",
    "name": "Kamadudha Ras",
    "price": 65,
    "unit": "tablet",
    "category": "Ras & Rasayan"
  },
  {
    "id": "med-311",
    "name": "Arogyavardhini Vati",
    "price": 35,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-312",
    "name": "Chandraprabha Vati",
    "price": 30,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-313",
    "name": "Comfort Capsule",
    "price": 40,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-314",
    "name": "Glandrex Capsule",
    "price": 160,
    "unit": "capsule",
    "category": "Capsule"
  },
  {
    "id": "med-315",
    "name": "Trayodashang Guggulu",
    "price": 44,
    "unit": "tablet",
    "category": "Guggulu"
  },
  {
    "id": "med-316",
    "name": "Sarpagandhaghan Vati",
    "price": 45,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-317",
    "name": "Maha Shankha Vati",
    "price": 40,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-318",
    "name": "Khadiradi Gutika",
    "price": 28,
    "unit": "tablet",
    "category": "Vati & Gutika"
  },
  {
    "id": "med-319",
    "name": "Hair Tonic",
    "price": 130,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-320",
    "name": "Pain Off Oil",
    "price": 110,
    "unit": "bottle",
    "category": "Taila & Oil"
  },
  {
    "id": "med-321",
    "name": "Mandur Bhasma",
    "price": 100,
    "unit": "packet",
    "category": "Bhasma & Pishti"
  }
];

export const updateOpeningStock = async () => {
  try {
    console.log('Updating opening stock items with verified pricing, units, and categories...');
    
    // Get all medicines
    const medicines = await getAllMedicines();
    
    let updatedCount = 0;
    
    // Update each medicine based on our mapping (by id or name)
    for (const medicine of medicines) {
      const updateInfo = itemUpdates.find(item => item.id === medicine.id || item.name.toLowerCase() === medicine.name.toLowerCase());
      
      if (updateInfo) {
        const updatedMedicine = {
          ...medicine,
          name: updateInfo.name,
          price: updateInfo.price,
          unit: updateInfo.unit,
          category: updateInfo.category
        };
        
        try {
          await updateMedicine(updatedMedicine);
          console.log(`Updated ${medicine.id}: ${updateInfo.name} - Price: Rs. ${updateInfo.price}, Unit: ${updateInfo.unit}`);
          updatedCount++;
        } catch (error) {
          console.error(`Error updating ${medicine.name}:`, error);
        }
      }
    }
    
    console.log(`Finished updating ${updatedCount} items!`);
  } catch (error) {
    console.error('Error updating opening stock:', error);
  }
};

// Run the function when executed directly
if (require.main === module || process.argv[1]?.includes('update-opening-stock')) {
  updateOpeningStock()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
