import { Star, Clock, MapPin, Search, ShoppingCart, ChevronRight, Utensils, TrendingUp, Filter, X, Plus, Minus } from 'lucide-react';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
}

export interface Restaurant {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  cuisine: string;
  distance: number; // in km
  basePrepTime: number; // in minutes
  image: string;
  menu: MenuItem[];
}

export interface CartItem extends MenuItem {
  restaurantName: string;
  eta: number;
  quantity: number;
}

const generateMenuItems = (restaurantName: string, category: string, basePrice: number): MenuItem[] => {
  const items: MenuItem[] = [];
  
  // Mapping categories to specific high-quality Unsplash food image IDs
  const categoryImages: Record<string, string[]> = {
    'Healthy': [
      '1512621776951-a57141f2eefd', // Salad bowl
      '1546069901-ba9599a7e63c', // Quinoa bowl
      '1540189549336-e6e99c3679fe', // Veggie plate
      '1511690656952-34342bb7c2f2', // Healthy mix
      '1490645935967-10de6ba17061'  // Green salad
    ],
    'Burgers': [
      '1568901346375-23c9450c58cd', // Classic burger
      '1571091718767-18b5b1457add', // Double burger
      '1550547660-d9450f859349', // Gourmet burger
      '1594212699903-ec8a3eca50f5', // Slider
      '1551782450-a2132b4ba21d'  // Cheeseburger
    ],
    'Indian': [
      '1603894584373-5ac82b2ae398', // Butter chicken
      '1585937421612-70a0f2955037', // Curry
      '1626777552726-4a6b54937ed6', // Biryani
      '1601050690597-df056fb04791', // Naan
      '1517248135467-4c7edcad34c4'  // Indian spread
    ],
    'Italian': [
      '1473093226795-af9932fe5856', // Pasta
      '1645112481338-3560e998e5f0', // Fettuccine
      '1551183053-bf91a1d81141', // Lasagna
      '1563379091339-03b21ef4a4f8', // Spaghetti
      '1556761223-4c4282c73f77'  // Bruschetta
    ],
    'Japanese': [
      '1579871494447-9811cf80d66c', // Sushi
      '1553621042-f6e147245754', // Sashimi
      '1569718212165-3a8278d5f624', // Ramen
      '1582450871972-ab5ca641643d', // Tempura
      '1617196034796-73dfa7b1fd56'  // Miso soup
    ],
    'Mexican': [
      '1565299585323-38d6b0865b47', // Taco
      '1562059390-a761a084768e', // Burrito
      '1513456852971-30c0b8199d4d', // Nachos
      '1599974579688-8dbdd335c7b8', // Quesadilla
      '1615876234886-fd9a39fa9c5a'  // Guacamole
    ],
    'Chinese': [
      '1525755662778-989d0524087e', // Noodles
      '1490644659052-7a29cadca495', // Dumplings
      '1563245394-878462d21742', // Dim sum
      '1512058560374-140d719f542c', // Stir fry
      '1603133872878-684f208fb84b'  // Fried rice
    ],
    'Steaks': [
      '1546241072-48010ad28c2c', // Ribeye
      '1594041680534-e8c8441849ad', // Grilled steak
      '1603360946335-14a20cdba09d', // T-bone
      '1558030006-450675393462', // BBQ steak
      '1544025162-3b65fe54430e'  // Steak frites
    ],
    'Pizza': [
      '1513104890138-7c749659a591', // Pepperoni
      '1574123818613-4a24275a5882', // Margherita
      '1593560708920-61dd66c46a4e', // Veggie pizza
      '1541745537411-b8046dc6d66c', // Cheese pizza
      '1566843972102-3c13d335330a'  // Calzone
    ],
    'Thai': [
      '1559311648-d46f4d8593d8', // Pad Thai
      '1455619452474-d2ba29bc06da', // Green curry
      '1562607624-4b97613bbdb4', // Tom Yum
      '1539755530861-92233f5d1645', // Spring rolls
      '1625938140636-0800319d7744'  // Thai salad
    ],
    'French': [
      '1550966842-2849a220276c', // Gourmet plate
      '1555507036-319351095ed1', // Croissant
      '1519915028121-7d3463d20b13', // Escargot
      '1565958011703-44f9829ba187', // Ratatouille
      '1504674900247-0877df9cc836'  // French spread
    ],
    'Barbecue': [
      '1529193591184-b1d58069ecdd', // Ribs
      '1544124499-58912cbddaad', // BBQ platter
      '1555939594-58d2c275d86e', // Brisket
      '1599321955413-2f0209513f2f', // Pulled pork
      '1524307671393-d79943722f0a'  // Smoked meat
    ],
    'Seafood': [
      '1551248429-40975aa4de74', // Fish
      '1599084993091-1c52673b978b', // Shrimp
      '1533682805518-48d1f5a8cb1a', // Lobster
      '1559742811-f45455203819', // Crab
      '1544551763-f19b7e7c9412'  // Oysters
    ],
    'Dessert': [
      '1551024601-bec78aea704b', // Cake
      '1565958011703-44f9829ba187', // Pastry
      '1563729784-4d1733353447', // Ice cream
      '1511911063327-235019b439a3', // Chocolate
      '1506084868271-4e705136ef23'  // Brownie
    ],
    'Drinks': [
      '1509042239860-f550ce710b93', // Coffee
      '1613478202109-d3d055f49e24', // Juice
      '1556506182-040255a7c7c7', // Smoothie
      '1514362545827-94d67379b75e', // Cocktail
      '1594631252845-29fc44862826'  // Tea
    ],
    'Breakfast': [
      '1533089860892-a7c6f0a88666', // Breakfast spread
      '1525351484163-7529414344d8', // Avocado toast
      '1504753793650-d4a2b783c15e', // Pancakes
      '1482049016688-2d3e1b311543', // Eggs
      '1493770348161-322b63b50f5c'  // Waffles
    ],
    'Main': [
      '1546069901-ba9599a7e63c', // Bowl
      '1504674900247-0877df9cc836', // Spread
      '1476224203410-9f30379674ad', // Gourmet
      '1484723088339-fe28233e562e', // Plate
      '1467003909585-2f8a72700288'  // Salmon
    ]
  };

  const dishNames = [
    "Signature Dish", "Chef's Special", "Classic Choice", "Premium Selection",
    "House Favorite", "Traditional Plate", "Modern Twist", "Gourmet Delight",
    "Hearty Serving", "Light Option", "Spicy Kick", "Savory Treat",
    "Sweet Ending", "Refreshing Side", "Daily Special"
  ];
  
  const images = categoryImages[category] || categoryImages['Main'];
  const drinkImages = categoryImages['Drinks'];
  const sideImages = [
    '1573080496219-bb080dd4f877', // Fries
    '1546793665-c74683c3f43d', // Salad
    '1509440159596-0249088772ff', // Bread
    '1547592166-23ac45744acd', // Soup
    '1541529086124-14ca49c53395'  // Appetizer
  ];

  for (let i = 1; i <= 15; i++) {
    let itemCategory = category;
    let imageId = images[(i - 1) % images.length];
    
    if (i > 12) {
      itemCategory = 'Drinks';
      imageId = drinkImages[(i - 13) % drinkImages.length];
    } else if (i > 10) {
      itemCategory = 'Sides';
      imageId = sideImages[(i - 11) % sideImages.length];
    }

    items.push({
      id: `${restaurantName.replace(/\s+/g, '').toLowerCase()}-m${i}`,
      name: `${restaurantName} ${dishNames[i-1]}`,
      price: basePrice + (i * 20),
      category: itemCategory,
      image: `https://images.unsplash.com/photo-${imageId}?auto=format&fit=crop&q=80&w=400&h=300`,
      description: `A delicious ${dishNames[i-1].toLowerCase()} prepared with fresh ingredients at ${restaurantName}.`
    });
  }
  return items;
};

export const TOY_DATA: Restaurant[] = [
  {
    id: 'r1',
    name: 'The Green Kitchen',
    rating: 4.8,
    reviews: 1250,
    cuisine: 'Healthy, Salads',
    distance: 2.4,
    basePrepTime: 15,
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('The Green Kitchen', 'Healthy', 150)
  },
  {
    id: 'r2',
    name: 'Burger Haven',
    rating: 4.5,
    reviews: 890,
    cuisine: 'American, Burgers',
    distance: 4.1,
    basePrepTime: 20,
    image: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Burger Haven', 'Burgers', 200)
  },
  {
    id: 'r3',
    name: 'Spice Route',
    rating: 4.7,
    reviews: 2100,
    cuisine: 'Indian, Curry',
    distance: 1.2,
    basePrepTime: 25,
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Spice Route', 'Indian', 180)
  },
  {
    id: 'r4',
    name: 'Pasta Palace',
    rating: 4.6,
    reviews: 1540,
    cuisine: 'Italian, Pasta',
    distance: 3.5,
    basePrepTime: 18,
    image: 'https://images.unsplash.com/photo-1473093226795-af9932fe5856?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Pasta Palace', 'Italian', 220)
  },
  {
    id: 'r5',
    name: 'Sushi Zen',
    rating: 4.9,
    reviews: 3200,
    cuisine: 'Japanese, Sushi',
    distance: 0.8,
    basePrepTime: 30,
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Sushi Zen', 'Japanese', 300)
  },
  {
    id: 'r6',
    name: 'Taco Fiesta',
    rating: 4.4,
    reviews: 750,
    cuisine: 'Mexican, Tacos',
    distance: 5.2,
    basePrepTime: 12,
    image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Taco Fiesta', 'Mexican', 120)
  },
  {
    id: 'r7',
    name: 'Wok & Roll',
    rating: 4.3,
    reviews: 1100,
    cuisine: 'Chinese, Noodles',
    distance: 2.9,
    basePrepTime: 15,
    image: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Wok & Roll', 'Chinese', 160)
  },
  {
    id: 'r8',
    name: 'Mediterranean Grill',
    rating: 4.7,
    reviews: 1800,
    cuisine: 'Greek, Middle Eastern',
    distance: 1.5,
    basePrepTime: 22,
    image: 'https://images.unsplash.com/photo-1544124499-58912cbddaad?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Mediterranean Grill', 'Main', 250)
  },
  {
    id: 'r9',
    name: 'Steakhouse Prime',
    rating: 4.8,
    reviews: 2500,
    cuisine: 'Steaks, Grill',
    distance: 6.5,
    basePrepTime: 35,
    image: 'https://images.unsplash.com/photo-1546241072-48010ad28c2c?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Steakhouse Prime', 'Main', 600)
  },
  {
    id: 'r10',
    name: 'Pizza Perfection',
    rating: 4.5,
    reviews: 1950,
    cuisine: 'Pizza, Italian',
    distance: 2.1,
    basePrepTime: 20,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Pizza Perfection', 'Pizza', 280)
  },
  {
    id: 'r11',
    name: 'Thai Terrace',
    rating: 4.6,
    reviews: 1300,
    cuisine: 'Thai, Asian',
    distance: 3.8,
    basePrepTime: 25,
    image: 'https://images.unsplash.com/photo-1559311648-d46f4d8593d8?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Thai Terrace', 'Thai', 210)
  },
  {
    id: 'r12',
    name: 'French Bistro',
    rating: 4.7,
    reviews: 980,
    cuisine: 'French, Gourmet',
    distance: 4.5,
    basePrepTime: 40,
    image: 'https://images.unsplash.com/photo-1550966842-2849a220276c?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('French Bistro', 'French', 450)
  },
  {
    id: 'r13',
    name: 'BBQ Barn',
    rating: 4.4,
    reviews: 1600,
    cuisine: 'Barbecue, Smoked',
    distance: 7.2,
    basePrepTime: 45,
    image: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('BBQ Barn', 'Barbecue', 350)
  },
  {
    id: 'r14',
    name: 'Seafood Shack',
    rating: 4.5,
    reviews: 1450,
    cuisine: 'Seafood, Fresh',
    distance: 8.1,
    basePrepTime: 25,
    image: 'https://images.unsplash.com/photo-1551248429-40975aa4de74?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Seafood Shack', 'Main', 400)
  },
  {
    id: 'r15',
    name: 'Dessert Dreams',
    rating: 4.9,
    reviews: 2800,
    cuisine: 'Bakery, Desserts',
    distance: 1.1,
    basePrepTime: 10,
    image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Dessert Dreams', 'Dessert', 150)
  },
  {
    id: 'r16',
    name: 'Coffee Corner',
    rating: 4.6,
    reviews: 3500,
    cuisine: 'Cafe, Coffee',
    distance: 0.5,
    basePrepTime: 5,
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Coffee Corner', 'Drinks', 80)
  },
  {
    id: 'r17',
    name: 'Vegan Vibes',
    rating: 4.7,
    reviews: 1150,
    cuisine: 'Vegan, Plant-based',
    distance: 3.2,
    basePrepTime: 20,
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Vegan Vibes', 'Healthy', 240)
  },
  {
    id: 'r18',
    name: 'Deli Delight',
    rating: 4.3,
    reviews: 820,
    cuisine: 'Sandwiches, Deli',
    distance: 2.7,
    basePrepTime: 12,
    image: 'https://images.unsplash.com/photo-1509722747041-619f382b83bc?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Deli Delight', 'Main', 190)
  },
  {
    id: 'r19',
    name: 'Breakfast Club',
    rating: 4.5,
    reviews: 1750,
    cuisine: 'Breakfast, Brunch',
    distance: 1.9,
    basePrepTime: 15,
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Breakfast Club', 'Breakfast', 220)
  },
  {
    id: 'r20',
    name: 'Fusion Flavors',
    rating: 4.6,
    reviews: 1200,
    cuisine: 'Fusion, Modern',
    distance: 4.2,
    basePrepTime: 28,
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=800',
    menu: generateMenuItems('Fusion Flavors', 'Main', 320)
  }
];

export const MOCK_COORDINATES = [
  { name: 'MG Road', lat: 12.9756, lng: 77.6067 },
  { name: 'Indiranagar', lat: 12.9719, lng: 77.6412 },
  { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  { name: 'Whitefield', lat: 12.9698, lng: 77.7500 },
  { name: 'Jayanagar', lat: 12.9250, lng: 77.5938 }
];

export const calculateAdjustedTime = (baseTime: number, weatherCondition: string) => {
  let adjustedTime = baseTime;
  if (weatherCondition === 'rainy') {
    adjustedTime = baseTime * 1.2;
  }
  return Math.round(adjustedTime);
};

export const predictETA = (distance: number, prepTime: number, trafficLevel: 'low' | 'medium' | 'high' = 'medium', weather: string = 'sunny') => {
  const speed = 20; // km/h average
  let travelTime = (distance / speed) * 60;
  const trafficMultiplier = trafficLevel === 'low' ? 1 : trafficLevel === 'medium' ? 1.3 : 1.8;
  
  travelTime *= trafficMultiplier;
  
  // Weather Multiplier: If the weather is rainy, increase the travel time by 20%
  if (weather === 'rainy') {
    travelTime *= 1.2;
  }
  
  const totalETA = prepTime + travelTime;
  return Math.round(totalETA);
};
