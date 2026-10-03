import { pool } from '@/lib/db';

// Opening stock data with 321 verified and generalized Ayurvedic medicines
export const openingStockData = [
  {
    "id": "med-001",
    "name": "Honey (S)",
    "nepaliName": "शहद (सानो)",
    "price": 100,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-002",
    "name": "Ginger Shampoo",
    "nepaliName": "अदुवा स्याम्पु",
    "price": 120,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "bottle"
  },
  {
    "id": "med-003",
    "name": "Anti Dandruff Shampoo",
    "nepaliName": "एन्टी ड्यान्ड्रफ स्याम्पु",
    "price": 130,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "bottle"
  },
  {
    "id": "med-004",
    "name": "Dermafex Ointment",
    "nepaliName": "डर्माफेक्स मलम",
    "price": 150,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-005",
    "name": "Chiuree Neem Soap",
    "nepaliName": "चिउरी नीम साबुन",
    "price": 45,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "piece"
  },
  {
    "id": "med-006",
    "name": "Papaya Soap",
    "nepaliName": "पपैया साबुन",
    "price": 50,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "piece"
  },
  {
    "id": "med-007",
    "name": "Herbal Toothpaste",
    "nepaliName": "हर्बल टुथपेस्ट",
    "price": 60,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "tube"
  },
  {
    "id": "med-008",
    "name": "Revital Daily",
    "nepaliName": "रिभाइटल डेली",
    "price": 250,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "bottle"
  },
  {
    "id": "med-009",
    "name": "Dermicare Cream",
    "nepaliName": "डर्मिकेयर क्रीम",
    "price": 140,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-010",
    "name": "Shankha Pushpi",
    "nepaliName": "शङ्खपुष्पी",
    "price": 160,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-011",
    "name": "Laxoherb Syrup",
    "nepaliName": "ल्याक्सोहर्ब सिरप",
    "price": 220,
    "stock": 26,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-012",
    "name": "Gaston Liquid",
    "nepaliName": "ग्यास्टन सिरप",
    "price": 180,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-013",
    "name": "Regumens Syrup",
    "nepaliName": "रेगुमेन्स सिरप",
    "price": 240,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-014",
    "name": "Cough Rest Syrup",
    "nepaliName": "कफ रेस्ट सिरप",
    "price": 120,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-015",
    "name": "Mahabhringraj Oil",
    "nepaliName": "महाभृङ्गराज तेल",
    "price": 230,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-016",
    "name": "Yarsha (S)",
    "nepaliName": "यार्सा (सानो)",
    "price": 180,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-017",
    "name": "Safi Syrup",
    "nepaliName": "साफी सिरप",
    "price": 180,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-018",
    "name": "Jaiphal Oil",
    "nepaliName": "जाइफल तेल",
    "price": 150,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-019",
    "name": "Brahmi Oil",
    "nepaliName": "ब्राह्मी तेल",
    "price": 180,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-020",
    "name": "Gash Herb",
    "nepaliName": "ग्यास हर्ब",
    "price": 190,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-021",
    "name": "Gaston Drop",
    "nepaliName": "ग्यास्टन ड्रप",
    "price": 180,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-022",
    "name": "Lodhrasava",
    "nepaliName": "लोध्रासव",
    "price": 200,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-023",
    "name": "Arjunarishta",
    "nepaliName": "अर्जुनादिष्ट",
    "price": 180,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-024",
    "name": "Patrangasava",
    "nepaliName": "पत्राङ्गासव",
    "price": 220,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-025",
    "name": "Dashmularishta",
    "nepaliName": "दशमूलारिष्ट",
    "price": 200,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-026",
    "name": "Amyron Capsule",
    "nepaliName": "एमिरन क्याप्सुल",
    "price": 150,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-027",
    "name": "Gyano-Tone Capsule",
    "nepaliName": "ग्यानो-टोन क्याप्सुल",
    "price": 120,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-028",
    "name": "Heal-Stone Capsule",
    "nepaliName": "हिल-स्टोन क्याप्सुल",
    "price": 180,
    "stock": 38,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-029",
    "name": "Antipimple Cream",
    "nepaliName": "एन्टीपिम्पल क्रीम",
    "price": 170,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-030",
    "name": "Brahmi Oil (Special)",
    "nepaliName": "ब्राह्मी तेल (विशेष)",
    "price": 180,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-031",
    "name": "Arvindasava",
    "nepaliName": "अरविन्दासव",
    "price": 190,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-032",
    "name": "Amlycure D.S. Syrup",
    "nepaliName": "एम्लिक्योर डि.एस. सिरप",
    "price": 155,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-033",
    "name": "Yarsha (B)",
    "nepaliName": "यार्सा (ठूलो)",
    "price": 350,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-034",
    "name": "Gastric Haran Churna",
    "nepaliName": "ग्यास्ट्रिक हरण चूर्ण",
    "price": 140,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-035",
    "name": "Trikatu Syrup",
    "nepaliName": "त्रिकटु सिरप",
    "price": 140,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-036",
    "name": "Amycordial Syrup",
    "nepaliName": "एमिकोर्डियल सिरप",
    "price": 130,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-037",
    "name": "Saraswatarishta",
    "nepaliName": "सारस्वतारिष्ट",
    "price": 210,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-038",
    "name": "Maharasnadi Kadha",
    "nepaliName": "महारास्नादि काढा",
    "price": 170,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-039",
    "name": "Kumariasava",
    "nepaliName": "कुमार्यासव",
    "price": 195,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-040",
    "name": "Lohasava",
    "nepaliName": "लोहासव",
    "price": 230,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-041",
    "name": "Glysovac Liquid",
    "nepaliName": "ग्लाइसोभ्याक",
    "price": 250,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-042",
    "name": "Gokshuradi Churna",
    "nepaliName": "गोक्षुरादि चूर्ण",
    "price": 150,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-043",
    "name": "Drakshayadi Churna",
    "nepaliName": "द्राक्षादि चूर्ण",
    "price": 160,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-044",
    "name": "Pradarnashak Syrup",
    "nepaliName": "प्रदरनाशक सिरप",
    "price": 160,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-045",
    "name": "Abhayarishta",
    "nepaliName": "अभयारिष्ट",
    "price": 180,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-046",
    "name": "Balarishta",
    "nepaliName": "बलारिष्ट",
    "price": 200,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-047",
    "name": "Amalaki Churna",
    "nepaliName": "आमलकी चूर्ण",
    "price": 120,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-048",
    "name": "Amritarishta",
    "nepaliName": "अमृतारिष्ट",
    "price": 220,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-049",
    "name": "Kutajarishta",
    "nepaliName": "कुटजारिष्ट",
    "price": 190,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-050",
    "name": "Chitrak Haritaki Churna",
    "nepaliName": "चित्रक हरीतकी चूर्ण",
    "price": 130,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-051",
    "name": "Bakuchi Taila",
    "nepaliName": "बाकुची तेल/क्वाथ",
    "price": 150,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-052",
    "name": "Triphala Churna",
    "nepaliName": "त्रिफला चूर्ण",
    "price": 140,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-053",
    "name": "Kauso Beej",
    "nepaliName": "काउसो बीज",
    "price": 90,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-054",
    "name": "Ashwagandha Churna",
    "nepaliName": "अश्वगन्धा चूर्ण",
    "price": 180,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-055",
    "name": "Bilwadi Churna",
    "nepaliName": "बिल्वादि चूर्ण",
    "price": 150,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-056",
    "name": "Avipattikar Churna",
    "nepaliName": "अविपत्तिकर चूर्ण",
    "price": 135,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-057",
    "name": "Sitopaladi Churna",
    "nepaliName": "सितोपलादि चूर्ण",
    "price": 125,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-058",
    "name": "Jameda Churna",
    "nepaliName": "जामेडा चूर्ण",
    "price": 140,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-059",
    "name": "Pushyanug Churna",
    "nepaliName": "पुष्यानुग चूर्ण",
    "price": 160,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-060",
    "name": "Yuktadi Churna",
    "nepaliName": "युक्तादि चूर्ण",
    "price": 155,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-061",
    "name": "Ayurved Shakti Churna",
    "nepaliName": "आयुर्वेद शक्ति चूर्ण",
    "price": 175,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-062",
    "name": "Chandanadi Churna",
    "nepaliName": "चन्दनादि चूर्ण",
    "price": 130,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-063",
    "name": "Yashtimadhu Churna",
    "nepaliName": "यष्टिमधु चूर्ण",
    "price": 145,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-064",
    "name": "Saraswatarishta Special",
    "nepaliName": "सारस्वतारिष्ट स्पेशल",
    "price": 210,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-065",
    "name": "Punarnavarishta",
    "nepaliName": "पुनर्नवारिष्ट",
    "price": 195,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-066",
    "name": "Moringa Power",
    "nepaliName": "मोरिङ्गा पाउडर",
    "price": 220,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "bottle"
  },
  {
    "id": "med-067",
    "name": "Moringa Tablet",
    "nepaliName": "मोरिङ्गा ट्याब्लेट",
    "price": 30,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-068",
    "name": "Satisabgol",
    "nepaliName": "सति इसबगोल",
    "price": 80,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-069",
    "name": "Neem Churna",
    "nepaliName": "नीम चूर्ण",
    "price": 70,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-070",
    "name": "Zandu Kesari Jivan",
    "nepaliName": "झण्डु केशरी जीवन",
    "price": 250,
    "stock": 0,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-071",
    "name": "Haritaki Churna",
    "nepaliName": "हरीतकी चूर्ण",
    "price": 135,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-072",
    "name": "Glandrex Syrup",
    "nepaliName": "ग्ल्यान्ड्रेक्स सिरप",
    "price": 160,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-073",
    "name": "Chopchinyadi Churna",
    "nepaliName": "चोपचिन्यादि चूर्ण",
    "price": 150,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-074",
    "name": "Rohitakadi Churna",
    "nepaliName": "रोहीतकादि चूर्ण",
    "price": 145,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-075",
    "name": "Dashmula Churna",
    "nepaliName": "दशमूल चूर्ण",
    "price": 160,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-076",
    "name": "Kaishor Guggulu Churna",
    "nepaliName": "कैशोर गुग्गुलु चूर्ण",
    "price": 50,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-077",
    "name": "Trayodashanga Churna",
    "nepaliName": "त्रयोदशाङ्ग चूर्ण",
    "price": 155,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-078",
    "name": "Gokshuradi Churna Special",
    "nepaliName": "गोक्षुरादि चूर्ण स्पेशल",
    "price": 150,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-079",
    "name": "Singhanad Churna",
    "nepaliName": "सिंहनाद चूर्ण",
    "price": 140,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-080",
    "name": "Tankan Bhasma",
    "nepaliName": "टङ्कण भस्म",
    "price": 80,
    "stock": 23,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-081",
    "name": "Abhrak Bhasma",
    "nepaliName": "अभ्रक भस्म",
    "price": 120,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-082",
    "name": "Shankha Bhasma",
    "nepaliName": "शङ्ख भस्म",
    "price": 100,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-083",
    "name": "Godanti Bhasma",
    "nepaliName": "गोदन्ती भस्म",
    "price": 90,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-084",
    "name": "Kamsundar Tablet",
    "nepaliName": "कामसुन्दर ट्याब्लेट",
    "price": 25,
    "stock": 32,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-085",
    "name": "Hing Goli",
    "nepaliName": "हिङ्ग गोली",
    "price": 40,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "packet"
  },
  {
    "id": "med-086",
    "name": "Triphala Guggulu",
    "nepaliName": "त्रिफला गुग्गुलु",
    "price": 38,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-087",
    "name": "Kanchanar Guggulu",
    "nepaliName": "काञ्चनार गुग्गुलु",
    "price": 36,
    "stock": 23,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-088",
    "name": "Mahayograj Guggulu",
    "nepaliName": "महायोगराज गुग्गुलु",
    "price": 45,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-089",
    "name": "Draksharishta",
    "nepaliName": "द्राक्षारिष्ट",
    "price": 185,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-090",
    "name": "Ashwagandharishta",
    "nepaliName": "अश्वगन्धारिष्ट",
    "price": 240,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-091",
    "name": "Chandanasava",
    "nepaliName": "चन्दनासव",
    "price": 200,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-092",
    "name": "Rohitkarishta",
    "nepaliName": "रोहीतकारिष्ट",
    "price": 190,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-093",
    "name": "Arjun Churna",
    "nepaliName": "अर्जुन चूर्ण",
    "price": 135,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-094",
    "name": "Shankha Vati",
    "nepaliName": "शङ्ख वटी",
    "price": 20,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-095",
    "name": "Navaka Guggulu",
    "nepaliName": "नवक गुग्गुलु",
    "price": 40,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-096",
    "name": "Rajahpravartini Vati",
    "nepaliName": "रजःप्रवर्तनी वटी",
    "price": 180,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "bottle"
  },
  {
    "id": "med-097",
    "name": "Brahmi Vati",
    "nepaliName": "ब्राह्मी वटी",
    "price": 55,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-098",
    "name": "Mandur Bhasma",
    "nepaliName": "मण्डूर भस्म",
    "price": 110,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-099",
    "name": "Vang Bhasma",
    "nepaliName": "वङ्ग भस्म",
    "price": 95,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-100",
    "name": "Trivang Bhasma",
    "nepaliName": "त्रिवङ्ग भस्म",
    "price": 130,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-101",
    "name": "Lauh Bhasma",
    "nepaliName": "लौह भस्म",
    "price": 115,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-102",
    "name": "Vatgajankush Ras",
    "nepaliName": "वातगजाङ्कुश रस",
    "price": 65,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-103",
    "name": "Vriddhivadhika Vati",
    "nepaliName": "वृद्धिका वटी",
    "price": 66,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-104",
    "name": "Shothari Mandur",
    "nepaliName": "शोथारी मण्डूर",
    "price": 70,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "tablet"
  },
  {
    "id": "med-105",
    "name": "Shwaskuthar Ras",
    "nepaliName": "श्वासकुठार रस",
    "price": 74,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-106",
    "name": "Sutashekhar Ras",
    "nepaliName": "सूतशेखर रस",
    "price": 76,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-107",
    "name": "Bolbaddha Ras",
    "nepaliName": "बोलबद्ध रस",
    "price": 68,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-108",
    "name": "Arshakuthar Ras",
    "nepaliName": "अर्शकुठार रस",
    "price": 72,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-109",
    "name": "Giloy Asava",
    "nepaliName": "गिलोय आसव",
    "price": 210,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-110",
    "name": "Comfort Capsule",
    "nepaliName": "कम्फर्ट क्याप्सुल",
    "price": 40,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-111",
    "name": "Kutajghan Vati",
    "nepaliName": "कुटजघन वटी",
    "price": 32,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-112",
    "name": "Chandraprabha Vati",
    "nepaliName": "चन्द्रप्रभा वटी",
    "price": 30,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-113",
    "name": "Arogyavardhini Vati",
    "nepaliName": "आरोग्यवर्धिनी वटी",
    "price": 35,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-114",
    "name": "Khadiradi Vati",
    "nepaliName": "खदिरादि वटी",
    "price": 28,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-115",
    "name": "Jeerakadyarishta",
    "nepaliName": "जीरकाद्यारिष्ट",
    "price": 175,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-116",
    "name": "Abhayarishta Special",
    "nepaliName": "अभयारिष्ट स्पेशल",
    "price": 180,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-117",
    "name": "P-Zyme Syrup",
    "nepaliName": "पि-जाइम सिरप",
    "price": 125,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-118",
    "name": "Entostal Syrup",
    "nepaliName": "एन्टोस्टल सिरप",
    "price": 135,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-119",
    "name": "Thronil Syrup",
    "nepaliName": "थ्रोनिल सिरप",
    "price": 145,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-120",
    "name": "Hazrul Yahud Bhasma",
    "nepaliName": "हजरुल यहूद भस्म",
    "price": 105,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-121",
    "name": "Amlycure D.S. Syrup",
    "nepaliName": "एम्लिक्योर डि.एस. सिरप",
    "price": 155,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-122",
    "name": "Pain Heal Oil",
    "nepaliName": "पेन हिल तेल",
    "price": 95,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-123",
    "name": "Heal-Stone Special",
    "nepaliName": "हिल-स्टोन स्पेशल",
    "price": 180,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-124",
    "name": "Amy Pure Capsule",
    "nepaliName": "एमि प्योर क्याप्सुल",
    "price": 200,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-125",
    "name": "Piles Killer Tablet",
    "nepaliName": "पाइल्स किलर ट्याब्लेट",
    "price": 170,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "bottle"
  },
  {
    "id": "med-126",
    "name": "Ambatari Ras",
    "nepaliName": "आमावतारी रस",
    "price": 165,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-127",
    "name": "Rasa Sindur",
    "nepaliName": "रस सिन्दूर",
    "price": 58,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-128",
    "name": "Dhatri Lauha",
    "nepaliName": "धात्री लौह",
    "price": 160,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "capsule"
  },
  {
    "id": "med-129",
    "name": "Nagarjun Ras",
    "nepaliName": "नागार्जुन रस",
    "price": 80,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-130",
    "name": "Ichhabhedi Ras",
    "nepaliName": "इच्छाभेदी रस",
    "price": 85,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-131",
    "name": "Krimi Mudgar Ras",
    "nepaliName": "कृमि मुद्गर रस",
    "price": 78,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-132",
    "name": "Pradarantak Ras",
    "nepaliName": "प्रदरान्तक रस",
    "price": 62,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-133",
    "name": "Navayas Lauh",
    "nepaliName": "नवायस लौह",
    "price": 37,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-134",
    "name": "Gandhak Rasayan",
    "nepaliName": "गन्धक रसायन",
    "price": 140,
    "stock": 13,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "capsule"
  },
  {
    "id": "med-135",
    "name": "Mupirest Capsule",
    "nepaliName": "म्युपिरेस्ट क्याप्सुल",
    "price": 90,
    "stock": 34,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-136",
    "name": "Sica-Numb Capsule",
    "nepaliName": "सिका-नम्ब क्याप्सुल",
    "price": 110,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-137",
    "name": "Germidine Ointment",
    "nepaliName": "जर्मिडिन मलम",
    "price": 80,
    "stock": 24,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-138",
    "name": "Herbal Jelly",
    "nepaliName": "हर्बल जेली",
    "price": 30,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "piece"
  },
  {
    "id": "med-139",
    "name": "Acneguard Cream",
    "nepaliName": "एक्नेगार्ड क्रीम",
    "price": 160,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-140",
    "name": "Pigmento Ointment",
    "nepaliName": "पिग्मेन्टो मलम",
    "price": 200,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-141",
    "name": "Pilodex Drop",
    "nepaliName": "पिलोडेक्स ड्रप",
    "price": 190,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-142",
    "name": "Protek Liquid",
    "nepaliName": "प्रोटेक लिक्विड",
    "price": 210,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-143",
    "name": "Germidine Cream",
    "nepaliName": "जर्मिडिन क्रीम",
    "price": 75,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-144",
    "name": "Alo-Neem Face Wash",
    "nepaliName": "एलो-नीम फेस वाश",
    "price": 140,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "tube"
  },
  {
    "id": "med-145",
    "name": "Scar-Out Cream",
    "nepaliName": "स्कार-आउट क्रीम",
    "price": 250,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-146",
    "name": "Hair Tonic",
    "nepaliName": "केश टनिक",
    "price": 130,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-147",
    "name": "Lily Cream",
    "nepaliName": "लिली क्रीम",
    "price": 120,
    "stock": 14,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-148",
    "name": "Aloe Vera Gel",
    "nepaliName": "घ्युकुमारी जेल",
    "price": 90,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-149",
    "name": "Sun Protect Cream",
    "nepaliName": "सन प्रोटेक्ट क्रीम",
    "price": 180,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-150",
    "name": "Lily Soap",
    "nepaliName": "लिली साबुन",
    "price": 40,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "piece"
  },
  {
    "id": "med-151",
    "name": "Stretch Mark Cream",
    "nepaliName": "स्ट्रेच मार्क क्रीम",
    "price": 220,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-152",
    "name": "Sir-C Syrup",
    "nepaliName": "सर-सी सिरप",
    "price": 180,
    "stock": 0,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-153",
    "name": "Castor Oil",
    "nepaliName": "अरेन्डको तेल (क्यास्टर आयल)",
    "price": 110,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-154",
    "name": "Shadbindu Taila",
    "nepaliName": "षड्बिन्दु तेल",
    "price": 180,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-155",
    "name": "Clove Oil",
    "nepaliName": "ल्वाङको तेल",
    "price": 120,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-156",
    "name": "Jatyadi Taila",
    "nepaliName": "जात्यादि तेल",
    "price": 200,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-157",
    "name": "Neem Taila",
    "nepaliName": "नीम तेल",
    "price": 160,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-158",
    "name": "Thuja Drop",
    "nepaliName": "थुजा ड्रप",
    "price": 90,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-159",
    "name": "Mahanarayan Taila",
    "nepaliName": "महानारायण तेल",
    "price": 250,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-160",
    "name": "Swayambhuva Guggulu",
    "nepaliName": "स्वयम्भुव गुग्गुलु",
    "price": 42,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-161",
    "name": "Trayodashanga Guggulu",
    "nepaliName": "त्रयोदशाङ्ग गुग्गुलु",
    "price": 44,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-162",
    "name": "Punarnavadi Guggulu",
    "nepaliName": "पुनर्नवादि गुग्गुलु",
    "price": 39,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-163",
    "name": "Tensain Tablet",
    "nepaliName": "टेन्सेन ट्याब्लेट",
    "price": 45,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-164",
    "name": "De-Cold Tablet",
    "nepaliName": "डि-कोल्ड ट्याब्लेट",
    "price": 60,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-165",
    "name": "Sinex Tablet",
    "nepaliName": "साइनिक्स ट्याब्लेट",
    "price": 55,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-166",
    "name": "Pinasika Churna",
    "nepaliName": "पिनासिका चूर्ण",
    "price": 35,
    "stock": 48,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-167",
    "name": "Lakshadi Guggulu",
    "nepaliName": "लाक्षादि गुग्गुलु",
    "price": 41,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-168",
    "name": "Optha Care Eye Drop",
    "nepaliName": "ओप्था केयर ड्रप",
    "price": 125,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-169",
    "name": "Tranarest Tablet",
    "nepaliName": "ट्रानारेस्ट ट्याब्लेट",
    "price": 70,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-170",
    "name": "Nims Tablet",
    "nepaliName": "निम्स ट्याब्लेट",
    "price": 65,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-171",
    "name": "Evamol Tablet",
    "nepaliName": "इभामोल ट्याब्लेट",
    "price": 80,
    "stock": 0,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-172",
    "name": "Panom Tablet",
    "nepaliName": "पानोम ट्याब्लेट",
    "price": 75,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-173",
    "name": "Xifim Tablet",
    "nepaliName": "जिफिम ट्याब्लेट",
    "price": 95,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-174",
    "name": "Rizicet Tablet",
    "nepaliName": "रिजिसेट ट्याब्लेट",
    "price": 120,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-175",
    "name": "Ornidee Tablet",
    "nepaliName": "ओर्निडी ट्याब्लेट",
    "price": 110,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-176",
    "name": "Multivitamin Box",
    "nepaliName": "मल्टिभिटामिन बक्स",
    "price": 150,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-177",
    "name": "Ketolak Strip",
    "nepaliName": "केटोलाइक स्ट्रिप",
    "price": 40,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "strip"
  },
  {
    "id": "med-178",
    "name": "Vasant Kusumakar Ras",
    "nepaliName": "वसन्त कुसुमाकर रस",
    "price": 60,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-179",
    "name": "Rasraj Ras",
    "nepaliName": "रसराज रस",
    "price": 65,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-180",
    "name": "Kumar Kalyan Ras",
    "nepaliName": "कुमार कल्याण रस",
    "price": 70,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-181",
    "name": "Rati Parpati",
    "nepaliName": "रति पर्पटी",
    "price": 50,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-182",
    "name": "Smriti Sagar Ras",
    "nepaliName": "स्मृति सागर रस",
    "price": 85,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-183",
    "name": "Yogendra Ras",
    "nepaliName": "योगेन्द्र रस",
    "price": 55,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-184",
    "name": "Malla Sindur",
    "nepaliName": "मल्ल सिन्दूर",
    "price": 48,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-185",
    "name": "Sameer Pannag Ras",
    "nepaliName": "समीर पन्नग रस",
    "price": 75,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-186",
    "name": "Lakshadi Guggulu Special",
    "nepaliName": "लाक्षादि गुग्गुलु स्पेशल",
    "price": 68,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-187",
    "name": "Jatyadi Ghrita",
    "nepaliName": "जात्यादि घृत",
    "price": 200,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-188",
    "name": "Tribhuvan Kirti Ras",
    "nepaliName": "त्रिभुवन कीर्ति रस",
    "price": 72,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-189",
    "name": "Arthocare Tablet",
    "nepaliName": "अर्थोकेयर ट्याब्लेट",
    "price": 85,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-190",
    "name": "Pilex Ointment/Box",
    "nepaliName": "पाइलेक्स",
    "price": 180,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Allopathic / OTC",
    "unit": "box"
  },
  {
    "id": "med-191",
    "name": "Chiuree Neem Soap",
    "nepaliName": "चिउरी नीम साबुन",
    "price": 45,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "piece"
  },
  {
    "id": "med-192",
    "name": "Tooth Powder",
    "nepaliName": "दन्त मन्जन",
    "price": 60,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "packet"
  },
  {
    "id": "med-193",
    "name": "Amycordial Syrup",
    "nepaliName": "एमिकोर्डियल सिरप",
    "price": 130,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-194",
    "name": "Herbal Shampoo",
    "nepaliName": "हर्बल स्याम्पु",
    "price": 120,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "bottle"
  },
  {
    "id": "med-195",
    "name": "Herbal Toothpaste",
    "nepaliName": "हर्बल टुथपेस्ट",
    "price": 60,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Personal Care",
    "unit": "tube"
  },
  {
    "id": "med-196",
    "name": "Yarsha (S)",
    "nepaliName": "यार्सा (सानो)",
    "price": 180,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-197",
    "name": "Moringa Power",
    "nepaliName": "मोरिङ्गा पाउडर",
    "price": 220,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "bottle"
  },
  {
    "id": "med-198",
    "name": "Laxoherb",
    "nepaliName": "ल्याक्सोहर्ब",
    "price": 220,
    "stock": 44,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-199",
    "name": "Gaston",
    "nepaliName": "ग्यास्टन",
    "price": 180,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-200",
    "name": "Gash Herb",
    "nepaliName": "ग्यास हर्ब",
    "price": 190,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-201",
    "name": "Satavarex Granules",
    "nepaliName": "शतावरी ग्रेन्युल्स",
    "price": 220,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "bottle"
  },
  {
    "id": "med-202",
    "name": "Chyawanprash",
    "nepaliName": "च्यावनप्राश",
    "price": 260,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-203",
    "name": "Piloma Ointment",
    "nepaliName": "पिलोमा मलम",
    "price": 150,
    "stock": 26,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-204",
    "name": "Arthocare Oil",
    "nepaliName": "अर्थोकेयर तेल",
    "price": 160,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-205",
    "name": "Mansil Oil",
    "nepaliName": "मान्सिल तेल",
    "price": 180,
    "stock": 18,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-206",
    "name": "Amlapitta Mishran",
    "nepaliName": "अम्लपित्त मिश्रण",
    "price": 140,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-207",
    "name": "Saraswatarishta",
    "nepaliName": "सारस्वतारिष्ट",
    "price": 210,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-208",
    "name": "Lodhrasava",
    "nepaliName": "लोध्रासव",
    "price": 200,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-209",
    "name": "Patrangasava",
    "nepaliName": "पत्राङ्गासव",
    "price": 220,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-210",
    "name": "Abhayarishta",
    "nepaliName": "अभयारिष्ट",
    "price": 180,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-211",
    "name": "Revital",
    "nepaliName": "रिभाइटल",
    "price": 250,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "bottle"
  },
  {
    "id": "med-212",
    "name": "Antipimple Cream",
    "nepaliName": "एन्टीपिम्पल क्रीम",
    "price": 170,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ointment & Cream",
    "unit": "tube"
  },
  {
    "id": "med-213",
    "name": "Brahmi Oil",
    "nepaliName": "ब्राह्मी तेल",
    "price": 180,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-214",
    "name": "Hair Growth Oil",
    "nepaliName": "केश वृद्धि तेल",
    "price": 150,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-215",
    "name": "Heal-Stone Capsule",
    "nepaliName": "हिल-स्टोन क्याप्सुल",
    "price": 180,
    "stock": 22,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-216",
    "name": "Arvindasava",
    "nepaliName": "अरविन्दासव",
    "price": 190,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-217",
    "name": "Amlycure D.S.",
    "nepaliName": "एम्लिक्योर डि.एस.",
    "price": 155,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-218",
    "name": "P-Zyme Syrup",
    "nepaliName": "पि-जाइम सिरप",
    "price": 125,
    "stock": 21,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-219",
    "name": "Cofras Syrup",
    "nepaliName": "कोफ्रास सिरप",
    "price": 120,
    "stock": 27,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-220",
    "name": "Zefes Syrup",
    "nepaliName": "जेफिस सिरप",
    "price": 130,
    "stock": 0,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-221",
    "name": "Amyron Capsule",
    "nepaliName": "एमिरन क्याप्सुल",
    "price": 150,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-222",
    "name": "Balarishta",
    "nepaliName": "बलारिष्ट",
    "price": 200,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-223",
    "name": "Kumariasava",
    "nepaliName": "कुमार्यासव",
    "price": 195,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-224",
    "name": "Lohasava",
    "nepaliName": "लोहासव",
    "price": 230,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-225",
    "name": "Kutajarishta",
    "nepaliName": "कुटजारिष्ट",
    "price": 190,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-226",
    "name": "Glysovac",
    "nepaliName": "ग्लाइसोभ्याक",
    "price": 250,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-227",
    "name": "Swamala Compound",
    "nepaliName": "स्वामला कम्पाउन्ड",
    "price": 350,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "bottle"
  },
  {
    "id": "med-228",
    "name": "Gokshur Beej Churna",
    "nepaliName": "गोक्षुर बीज चूर्ण",
    "price": 150,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-229",
    "name": "Shatavari Churna",
    "nepaliName": "शतावरी चूर्ण",
    "price": 150,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-230",
    "name": "Slim Churna",
    "nepaliName": "स्लिम चूर्ण",
    "price": 140,
    "stock": 93,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-231",
    "name": "Jameda Churna",
    "nepaliName": "जामेडा चूर्ण",
    "price": 140,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-232",
    "name": "Pradarnashak Churna",
    "nepaliName": "प्रदरनाशक चूर्ण",
    "price": 160,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-233",
    "name": "Yuktadi Churna",
    "nepaliName": "युक्तादि चूर्ण",
    "price": 155,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-234",
    "name": "Chopchinyadi Churna",
    "nepaliName": "चोपचिन्यादि चूर्ण",
    "price": 150,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-235",
    "name": "Arjun Churna",
    "nepaliName": "अर्जुन चूर्ण",
    "price": 135,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-236",
    "name": "Neem Churna",
    "nepaliName": "नीम चूर्ण",
    "price": 70,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-237",
    "name": "Neurodex Syrup",
    "nepaliName": "न्युरोडेक्स सिरप",
    "price": 160,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Syrup & Tonic",
    "unit": "bottle"
  },
  {
    "id": "med-238",
    "name": "Dashmularishta",
    "nepaliName": "दशमूलारिष्ट",
    "price": 200,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-239",
    "name": "Arjunarishta",
    "nepaliName": "र्जुनादिष्ट",
    "price": 180,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-240",
    "name": "Gastric Haran Churna (Big)",
    "nepaliName": "ग्यास्ट्रिक हरण चूर्ण (ठूलो)",
    "price": 240,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-241",
    "name": "Triphala Churna (Big)",
    "nepaliName": "त्रिफला चूर्ण (ठूलो)",
    "price": 220,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-242",
    "name": "Triphala Churna (Small)",
    "nepaliName": "त्रिफला चूर्ण (सानो)",
    "price": 140,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-243",
    "name": "Bakuchikadhya Churna",
    "nepaliName": "बाकुचीकाद्य चूर्ण",
    "price": 150,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-244",
    "name": "Drakshayadi Churna",
    "nepaliName": "द्राक्षादि चूर्ण",
    "price": 160,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-245",
    "name": "Ashwagandha Churna",
    "nepaliName": "अश्वगन्धा चूर्ण",
    "price": 180,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-246",
    "name": "Ayurved Shakti Churna",
    "nepaliName": "आयुर्वेद शक्ति चूर्ण",
    "price": 175,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-247",
    "name": "Avipattikar Churna",
    "nepaliName": "अविपत्तिकर चूर्ण",
    "price": 135,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-248",
    "name": "Kauso Beej Churna",
    "nepaliName": "काउसो बीज चूर्ण",
    "price": 90,
    "stock": 17,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-249",
    "name": "Gastric Haran Churna (Small)",
    "nepaliName": "ग्यास्ट्रिक हरण चूर्ण (सानो)",
    "price": 140,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-250",
    "name": "Pushyanug Churna",
    "nepaliName": "पुष्यानुग चूर्ण",
    "price": 160,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-251",
    "name": "Sitopaladi Churna",
    "nepaliName": "सितोपलादि चूर्ण",
    "price": 125,
    "stock": 17,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-252",
    "name": "Maharasnadi Kadha",
    "nepaliName": "महारास्नादि काढा",
    "price": 170,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-253",
    "name": "Jeerakadyarishta",
    "nepaliName": "जीरकाद्यारिष्ट",
    "price": 175,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-254",
    "name": "Bilwadi Churna",
    "nepaliName": "बिल्वादि चूर्ण",
    "price": 150,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-255",
    "name": "Haritaki Churna",
    "nepaliName": "हरीतकी चूर्ण",
    "price": 135,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-256",
    "name": "Moringa Tablet",
    "nepaliName": "मोरिङ्गा ट्याब्लेट",
    "price": 30,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-257",
    "name": "Kamsundar Ras",
    "nepaliName": "कामसुन्दर रस",
    "price": 25,
    "stock": 24,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-258",
    "name": "Dashmul Churna",
    "nepaliName": "दशमूल चूर्ण",
    "price": 160,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-259",
    "name": "Mahasudarshan Churna",
    "nepaliName": "महासुदर्शन चूर्ण",
    "price": 150,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-260",
    "name": "Chandanadi Churna",
    "nepaliName": "चन्दनादि चूर्ण",
    "price": 130,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-261",
    "name": "Yashtimadhu Churna",
    "nepaliName": "यष्टिमधु चूर्ण",
    "price": 145,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-262",
    "name": "Amalaki Churna",
    "nepaliName": "आमलकी चूर्ण",
    "price": 120,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-263",
    "name": "Avipattikar Churna (Special)",
    "nepaliName": "अविपत्तिकर चूर्ण (विशेष)",
    "price": 135,
    "stock": 0,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-264",
    "name": "Hingwashtak Churna",
    "nepaliName": "हिङ्ग्वाष्टक चूर्ण",
    "price": 140,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-265",
    "name": "Gokshuradi Churna",
    "nepaliName": "गोक्षुरादि चूर्ण",
    "price": 150,
    "stock": 18,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-266",
    "name": "Tagara Capsule",
    "nepaliName": "तगर क्याप्सुल",
    "price": 160,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-267",
    "name": "Mahayograj Guggulu",
    "nepaliName": "महायोगराज गुग्गुलु",
    "price": 45,
    "stock": 15,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-268",
    "name": "Yograj Guggulu",
    "nepaliName": "योगराज गुग्गुलु",
    "price": 42,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-269",
    "name": "Triphala Guggulu",
    "nepaliName": "त्रिफला गुग्गुलु",
    "price": 38,
    "stock": 13,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-270",
    "name": "Godanti Bhasma",
    "nepaliName": "गोदन्ती भस्म",
    "price": 90,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-271",
    "name": "Kanchanar Guggulu",
    "nepaliName": "काञ्चनार गुग्गुलु",
    "price": 36,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-272",
    "name": "Kaishor Guggulu",
    "nepaliName": "कैशोर गुग्गुलु",
    "price": 50,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-273",
    "name": "Singhanad Guggulu",
    "nepaliName": "सिंहनाद गुग्गुलु",
    "price": 45,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-274",
    "name": "Draksharishta",
    "nepaliName": "द्राक्षारिष्ट",
    "price": 185,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-275",
    "name": "Punarnavarishta",
    "nepaliName": "पुनर्नवारिष्ट",
    "price": 195,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-276",
    "name": "Chandanasava",
    "nepaliName": "चन्दनासव",
    "price": 200,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-277",
    "name": "Ashwagandharishta",
    "nepaliName": "अश्वगन्धारिष्ट",
    "price": 240,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-278",
    "name": "Rohitkarishta",
    "nepaliName": "रोहीतकारिष्ट",
    "price": 190,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-279",
    "name": "Amritarishta",
    "nepaliName": "अमृतारिष्ट",
    "price": 220,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Asava & Arishta",
    "unit": "bottle"
  },
  {
    "id": "med-280",
    "name": "Kutajghan Vati",
    "nepaliName": "कुटजघन वटी",
    "price": 32,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-281",
    "name": "Gyano-Tone Capsule",
    "nepaliName": "ग्यानो-टोन क्याप्सुल",
    "price": 120,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-282",
    "name": "Jaiphal Oil",
    "nepaliName": "जाइफल तेल",
    "price": 150,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-283",
    "name": "Rhumasyl Oil",
    "nepaliName": "रुमासिल तेल",
    "price": 180,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-284",
    "name": "Vataraktahar Churna",
    "nepaliName": "वातरक्तहर चूर्ण",
    "price": 160,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Churna",
    "unit": "packet"
  },
  {
    "id": "med-285",
    "name": "Madhumehantak Ras",
    "nepaliName": "मधुमेहान्तक रस",
    "price": 75,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-286",
    "name": "Sameer Pannag Ras",
    "nepaliName": "समीर पन्नग रस",
    "price": 75,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-287",
    "name": "Shothari Mandur",
    "nepaliName": "शोथारी मण्डूर",
    "price": 70,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "tablet"
  },
  {
    "id": "med-288",
    "name": "Vang Bhasma",
    "nepaliName": "वङ्ग भस्म",
    "price": 95,
    "stock": 10,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-289",
    "name": "Trivang Bhasma",
    "nepaliName": "त्रिवङ्ग भस्म",
    "price": 130,
    "stock": 1,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-290",
    "name": "Brahmi Oil",
    "nepaliName": "ब्राह्मी तेल",
    "price": 180,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-291",
    "name": "Bolbaddha Ras",
    "nepaliName": "बोलबद्ध रस",
    "price": 68,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-292",
    "name": "Rajapravartani Vati",
    "nepaliName": "रजःप्रवर्तनी वटी",
    "price": 50,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-293",
    "name": "Vatgajankush Ras",
    "nepaliName": "वातगजाङ्कुश रस",
    "price": 65,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-294",
    "name": "Hazrul Yahud Bhasma",
    "nepaliName": "हजरुल यहूद भस्म",
    "price": 105,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-295",
    "name": "Shwaskuthar Ras",
    "nepaliName": "श्वासकुठार रस",
    "price": 74,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-296",
    "name": "Shankha Vati",
    "nepaliName": "शङ्ख वटी",
    "price": 20,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-297",
    "name": "Tankan Bhasma",
    "nepaliName": "टङ्कण भस्म",
    "price": 80,
    "stock": 18,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-298",
    "name": "Shankha Bhasma",
    "nepaliName": "शङ्ख भस्म",
    "price": 100,
    "stock": 8,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-299",
    "name": "Abhrak Bhasma",
    "nepaliName": "अभ्रक भस्म",
    "price": 120,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-300",
    "name": "Agnitundi Vati",
    "nepaliName": "अग्नितुन्डी वटी",
    "price": 35,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-301",
    "name": "Laxmivilas Ras",
    "nepaliName": "लक्ष्मीविलास रस",
    "price": 65,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-302",
    "name": "Tamra Bhasma",
    "nepaliName": "ताम्र भस्म",
    "price": 110,
    "stock": 4,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-303",
    "name": "Heerak Bhasma",
    "nepaliName": "हीरक भस्म",
    "price": 180,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-304",
    "name": "Arshakuthar Ras",
    "nepaliName": "अर्शकुठार रस",
    "price": 72,
    "stock": 24,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-305",
    "name": "Sutashekhar Ras",
    "nepaliName": "सूतशेखर रस",
    "price": 76,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-306",
    "name": "Praval Pishti",
    "nepaliName": "प्रवाल पिष्टी",
    "price": 120,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  },
  {
    "id": "med-307",
    "name": "Gandhak Rasayan",
    "nepaliName": "गन्धक रसायन",
    "price": 140,
    "stock": 11,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "capsule"
  },
  {
    "id": "med-308",
    "name": "Hing Goli",
    "nepaliName": "हिङ्ग गोली",
    "price": 40,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "packet"
  },
  {
    "id": "med-309",
    "name": "Chitrakadi Vati",
    "nepaliName": "चित्रकादि वटी",
    "price": 35,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-310",
    "name": "Kamadudha Ras",
    "nepaliName": "कामदुधा रस",
    "price": 65,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Ras & Rasayan",
    "unit": "tablet"
  },
  {
    "id": "med-311",
    "name": "Arogyavardhini Vati",
    "nepaliName": "आरोग्यवर्धिनी वटी",
    "price": 35,
    "stock": 13,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-312",
    "name": "Chandraprabha Vati",
    "nepaliName": "चन्द्रप्रभा वटी",
    "price": 30,
    "stock": 2,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-313",
    "name": "Comfort Capsule",
    "nepaliName": "कम्फर्ट क्याप्सुल",
    "price": 40,
    "stock": 7,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-314",
    "name": "Glandrex Capsule",
    "nepaliName": "ग्ल्यान्ड्रेक्स क्याप्सुल",
    "price": 160,
    "stock": 3,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Capsule",
    "unit": "capsule"
  },
  {
    "id": "med-315",
    "name": "Trayodashang Guggulu",
    "nepaliName": "त्रयोदशाङ्ग गुग्गुलु",
    "price": 44,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Guggulu",
    "unit": "tablet"
  },
  {
    "id": "med-316",
    "name": "Sarpagandhaghan Vati",
    "nepaliName": "सर्पगन्धाघन वटी",
    "price": 45,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-317",
    "name": "Maha Shankha Vati",
    "nepaliName": "महा शङ्ख वटी",
    "price": 40,
    "stock": 12,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-318",
    "name": "Khadiradi Gutika",
    "nepaliName": "खदिरादि गुटिका",
    "price": 28,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Vati & Gutika",
    "unit": "tablet"
  },
  {
    "id": "med-319",
    "name": "Hair Tonic",
    "nepaliName": "केश टनिक",
    "price": 130,
    "stock": 9,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-320",
    "name": "Pain Off Oil",
    "nepaliName": "पेन अफ तेल",
    "price": 110,
    "stock": 6,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Taila & Oil",
    "unit": "bottle"
  },
  {
    "id": "med-321",
    "name": "Mandur Bhasma",
    "nepaliName": "मण्डूर भस्म",
    "price": 100,
    "stock": 5,
    "manufacturer": "Ayurvedic Pharmacy",
    "category": "Bhasma & Pishti",
    "unit": "packet"
  }
];

export const resetAndImportStock = async () => {
  const client = await pool.connect();
  try {
    console.log('Starting full database reset and stock import...');
    await client.query('BEGIN');
    
    // Clear dependent tables in proper order
    console.log('Clearing dependent tables...');
    await client.query('DELETE FROM sale_items');
    await client.query('DELETE FROM sales');
    await client.query('DELETE FROM grn_items');
    await client.query('DELETE FROM grns');
    await client.query('DELETE FROM quotation_items');
    await client.query('DELETE FROM quotations');
    await client.query('DELETE FROM purchase_requisition_items');
    await client.query('DELETE FROM purchase_requisitions');
    await client.query('DELETE FROM purchase_order_items');
    await client.query('DELETE FROM purchase_orders');
    await client.query('DELETE FROM stock_movements');
    await client.query('DELETE FROM serial_numbers');
    await client.query('DELETE FROM batch_inventory');
    await client.query('DELETE FROM medicines');
    await client.query('DELETE FROM company_info');
    await client.query('DELETE FROM counters');
    
    // Reset the counters table
    await client.query(`
      INSERT INTO counters (id, value)
      VALUES ('sales', 1)
      ON CONFLICT (id) DO UPDATE SET value = 1
    `);
    
    // Initialize default company info
    await client.query(`
      INSERT INTO company_info (name, logo, pan, address)
      VALUES ('Ayurvedic Pharmacy', '', '123456789', 'Kathmandu, Nepal')
    `);
    
    console.log(`Importing ${openingStockData.length} opening stock items with sequential IDs...`);
    
    // Add each item with proper sequential IDs
    for (let i = 0; i < openingStockData.length; i++) {
      const item = openingStockData[i];
      
      await client.query(
        `INSERT INTO medicines (id, name, nepali_name, price, stock, manufacturer, category, unit)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          item.id,
          item.name,
          item.nepaliName,
          item.price,
          item.stock,
          item.manufacturer || 'Ayurvedic Pharmacy',
          item.category,
          item.unit
        ]
      );
    }
    
    await client.query('COMMIT');
    console.log(`Database reset and stock import completed successfully! Total items imported: ${openingStockData.length}`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error resetting and importing stock:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Run the function when executed directly
if (require.main === module || process.argv[1]?.includes('reset-and-import-stock')) {
  resetAndImportStock()
    .then(() => {
      console.log('Stock reset process finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Stock reset failed:', err);
      process.exit(1);
    });
}
