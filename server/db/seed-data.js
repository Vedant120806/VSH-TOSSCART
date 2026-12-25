const { slugify } = require('../utils/security');

const CATEGORIES = [
  {
    name: 'Electronics',
    slug: 'electronics',
    icon: 'cpu',
    is_featured: 1,
    description: 'Precision-engineered everyday electronics, power solutions, cameras, and connected essentials built for modern India.',
    image_url: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
    brands: ['NovaCore', 'VoltEdge', 'ApexCircuit', 'KinetikLab', 'HelixTech'],
    images: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'GaN 100W Quad-Port Fast Charger', '20000mAh Magnetic Power Bank PD 65W', '4K Ultra-HD Action Camera Pro',
      'Mirrorless Vlog Camera 24MP', 'Thunderbolt 4 12-in-1 Aluminum Dock', 'Portable SSD 2TB NVMe Gen4',
      'Laser Distance Measure Pro 80m', 'Smart Digital Soldering Station', 'Dual-Channel Dash Power Inverter',
      'Wireless HDMI Transmitter Kit 4K', 'USB-C Studio Card Reader UHS-II', 'Precision Electric Screwdriver Set',
      'Solar Folding Travel Charger 60W', 'Braided USB4 240W Cable 2m', 'OLED Pocket Multimeter',
      '3-Axis Smartphone Gimbal Stabilizer', 'Portable Mini Projector Full HD',
    ],
    priceRange: [1299, 64999],
    specs: [['Warranty', '1 Year VSH Care'], ['Build', 'Anodized Aluminum & Matte PC'], ['Certification', 'BIS Certified']],
  },
  {
    name: 'Smartphones',
    slug: 'smartphones',
    icon: 'smartphone',
    is_featured: 1,
    description: 'Flagship 5G smartphones, pro camera phones, and high-efficiency everyday handsets with AMOLED displays.',
    image_url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
    brands: ['AetherMobile', 'Veloce', 'StrataOne', 'KairoTech', 'LumenX'],
    images: [
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'X9 Pro 5G (12GB/256GB Titanium)', 'Pulse 14 Ultra AMOLED (16GB/512GB)', 'Air 5G Slim Edition (8GB/256GB)',
      'Nordic S7 Camera Phone (12GB/256GB)', 'Core Max 6000mAh 5G (8GB/128GB)', 'Fold Horizon Dual Display 5G',
      'Lite Neo 120Hz (6GB/128GB)', 'Prism 15 Pro Max (16GB/1TB)', 'Edge V4 Curved OLED (12GB/256GB)',
      'Titan Rugged IP69 5G (8GB/256GB)', 'Studio Shot 200MP 5G (12GB/512GB)', 'Velocity Gaming Phone 165Hz',
      'Compact Mini 6.1" OLED 5G', 'Prime 5G Dual SIM (8GB/128GB)', 'Nova Z5 Matte Glass (12GB/256GB)',
      'Spark C3 Everyday 5G (6GB/128GB)', 'Monolith Carbon Edition (16GB/512GB)',
    ],
    priceRange: [12999, 129999],
    specs: [['Network', 'Dual 5G SA/NSA'], ['Display', 'LTPO AMOLED 120Hz'], ['OS', 'Android 15 (4 Years Updates)']],
  },
  {
    name: 'Laptops',
    slug: 'laptops',
    icon: 'laptop',
    is_featured: 1,
    description: 'Ultralight productivity notebooks, creator workstations, and high-refresh gaming laptops engineered for speed.',
    image_url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
    brands: ['VertexBook', 'Stratos', 'AetherMobile', 'OrbitCompute', 'KinetikLab'],
    images: [
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'AirSlim 14 OLED (16GB/512GB)', 'ProStudio 16 Creator Edition (32GB/1TB)', 'Carbon X1 Ultrabook (16GB/1TB)',
      'ApexBlade 15 RTX Gaming (16GB/1TB)', 'Campus Lite 15.6 FHD (16GB/512GB)', 'Flex 360 Touch Convertible (16GB/512GB)',
      'NeuralBook AI 14 NPU (32GB/1TB)', 'WorkMate 14 Business Pro (16GB/512GB)', 'ZeroEdge 13 Featherweight (16GB/512GB)',
      'RenderMax 16 Mini-LED (64GB/2TB)', 'SwiftNote 15 Ryzen 7 (16GB/512GB)', 'Chronicle 14 Long-Battery 20Hr',
      'Vortex G16 240Hz Gaming (32GB/1TB)', 'CloudDesk 14 Essential (8GB/512GB)', 'Zenith Duo Dual-Screen Laptop',
      'SlateBook 14 Matte Silver (16GB/1TB)', 'Horizon 17 Developer Rig (32GB/2TB)',
    ],
    priceRange: [34999, 189999],
    specs: [['Warranty', '2 Years Onsite'], ['Charging', 'USB-C PD Fast Charge'], ['Webcam', '1080p IR Privacy Shutter']],
  },
  {
    name: 'Computers and Accessories',
    slug: 'computers-and-accessories',
    icon: 'monitor',
    is_featured: 1,
    description: 'Mechanical keyboards, ultra-wide monitors, ergonomic mice, webcams, and desktop upgrade components.',
    image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    brands: ['KeyCraft', 'PixelPeak', 'NovaCore', 'OrbitCompute', 'ApexCircuit'],
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      '75% Gasket Mechanical Keyboard', '34" Curved WQHD 165Hz Monitor', 'Vertical Ergonomic Wireless Mouse',
      '27" 4K IPS Color-Accurate Display', 'Low-Profile Silent Wireless Keyboard', '8K Optical Sensor Gaming Mouse',
      '4K Autofocus Studio Webcam', 'Dual Gas-Spring Monitor Arm', 'Felt & Leather XL Desk Mat',
      'Wi-Fi 7 Tri-Band Mesh Router', 'PCIe Gen4 2TB NVMe SSD', 'DDR5 32GB (2x16) 6000MHz Kit',
      'Aluminum Laptop Riser Stand', 'USB Studio Condenser Microphone', 'RGB Light Bar Monitor Lamp',
      '65% Compact Travel Keyboard', '10Gbps Ethernet USB-C Adapter',
    ],
    priceRange: [999, 58999],
    specs: [['Compatibility', 'Windows, macOS & Linux'], ['Connectivity', 'Plug & Play / Multi-Device'], ['Warranty', '2 Years']],
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    icon: 'sparkles',
    is_featured: 1,
    description: 'Architectural unisex wardrobe staples, elevated outerwear, travel bags, and timeless accessories.',
    image_url: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
    brands: ['VSH Atelier', 'AeroKnit', 'Monochrome', 'Solstice', 'LoomStudio'],
    images: [
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Heavyweight Organic Cotton Hoodie', 'Structured Travel Tote Canvas', 'Polarized Titanium Aviator Sunglasses',
      'Water-Repellent Commuter Backpack 26L', 'Merino Wool Minimalist Scarf', 'Oversized Drop-Shoulder Graphic Tee',
      'RFID Full-Grain Leather Cardholder', 'Relaxed Linen Co-ord Set', 'Brushed Steel Belt Reversible',
      'Packable Down Puffer Vest', 'Raw Selvedge Tote Bag', 'Structured Cotton Bucket Hat',
      'Ribbed Knit Beanie Charcoal', 'Satin Silk Pocket Square Set', 'Crossbody Sling Utility Bag',
      'Heavy French Terry Sweatshirt', 'Geometric Acetate Eyewear Frame',
    ],
    priceRange: [699, 8999],
    specs: [['Care', 'Cold Gentle Wash'], ['Fabric', 'Ethically Sourced Natural Blends'], ['Fit', 'Modern Relaxed']],
  },
  {
    name: "Men's Fashion",
    slug: 'mens-fashion',
    icon: 'shirt',
    is_featured: 1,
    description: 'Tailored shirts, selvedge denim, architectural jackets, and everyday essentials designed for crisp silhouettes.',
    image_url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80',
    brands: ['VSH Atelier', 'NordLine', 'AeroKnit', 'KansoWear', 'SartoriaIN'],
    images: [
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Tailored Wool Blend Overcoat', 'Oxford Supima Cotton Dress Shirt', 'Slim Tapered Raw Denim Jeans',
      'Suede Minimalist Bomber Jacket', 'Wrinkle-Free Stretch Chinos', 'Pique Mercerized Polo Shirt',
      'Band-Collar Pure Linen Kurta', 'Double-Breasted Navy Blazer', 'Technical Ripstop Field Jacket',
      'Fine-Gauge Merino Crewneck Sweater', 'Relaxed Pleated Formal Trousers', 'Seersucker Resort Camp Shirt',
      'Indigo Block-Print Cotton Shirt', 'Athletic Stretch Jogger Pants', 'Waffle-Knit Long Sleeve Henley',
      'Quilted Utility Overshirt', 'Tailored Nehru Jacket Charcoal',
    ],
    priceRange: [899, 12999],
    specs: [['Sizes', 'S, M, L, XL, XXL'], ['Stitching', 'Reinforced Flat-Felled Seams'], ['Exchange', '15-Day Easy Exchange']],
  },
  {
    name: "Women's Fashion",
    slug: 'womens-fashion',
    icon: 'gem',
    is_featured: 1,
    description: 'Fluid silhouettes, modern ethnic weaves, tailored blazers, and breathable everyday dresses.',
    image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
    brands: ['VSH Atelier', 'AureliaFlow', 'LoomStudio', 'Solstice', 'SereneCo'],
    images: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Pleated Satin Midi Skirt', 'Tailored Double-Breasted Linen Blazer', 'Handloom Chanderi Kurta Set',
      'Belted Trench Coat Sand Beige', 'Sculptural Wrap Midi Dress', 'Ribbed Modal Knit Cardigan',
      'Wide-Leg High-Waist Trousers', 'Embroidered Organza Dupatta', 'Minimalist Silk-Blend Blouse',
      'Structured Vegan Leather Tote', 'Pure Cotton Block-Print Saree', 'Cropped Utility Denim Jacket',
      'Tiered Bohemian Maxi Dress', 'Asymmetric One-Shoulder Top', 'Cashmere-Feel Drape Shawl',
      'Athleisure Seamless Lounge Set', 'A-Line Poplin Shirt Dress',
    ],
    priceRange: [999, 11999],
    specs: [['Sizes', 'XS, S, M, L, XL'], ['Fabric', 'Breathable Luxury Weaves'], ['Return', '15-Day Hassle-Free']],
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    icon: 'footprints',
    is_featured: 1,
    description: 'Cushioned running sneakers, handcrafted leather loafers, everyday trainers, and trail-ready boots.',
    image_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    brands: ['StrideLab', 'AeroKnit', 'VSH Atelier', 'TerraStep', 'VelocityRun'],
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Carbon-Plate Marathon Running Shoe', 'Sculptural Cream Leather Sneaker', 'Full-Grain Chelsea Boot Espresso',
      'Knit Upper Cloud Walk Trainer', 'Handstitched Penny Loafer Tan', 'Waterproof Trail Grip Hiker',
      'Retro Court Low-Top White', 'Minimalist Suede Desert Boot', 'Cushioned Recovery Slide Sandal',
      'Breathable Slip-On Mesh Loafer', 'High-Top Street Canvas Sneaker', 'Formal Oxford Cap-Toe Black',
      'Arch-Support Walking Shoe', 'Lightweight Badminton Court Shoe', 'Cork-Footbed Cross Strap Sandal',
      'Chunky Monolith Sole Trainer', 'All-Weather Commuter Boot',
    ],
    priceRange: [1199, 14999],
    specs: [['Insole', 'Ortholite Memory Foam'], ['Outsole', 'High-Traction Rubber'], ['Sizes', 'UK 6 to UK 11']],
  },
  {
    name: 'Home and Kitchen',
    slug: 'home-and-kitchen',
    icon: 'home',
    is_featured: 1,
    description: 'Precision coffee gear, modern cookware, ceramic tableware, air purifiers, and minimalist home essentials.',
    image_url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
    brands: ['LuminaHome', 'Terracotta Studio', 'HearthCraft', 'BrewLogic', 'PureAir'],
    images: [
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'HEPA-13 Quiet Air Purifier 450 sq ft', 'Digital Stainless Air Fryer 6.5L', 'Barista Espresso Machine 15-Bar',
      'Tri-Ply Induction Cookware Set (5 pc)', 'Matte Stoneware Dinner Set (16 pc)', 'Cast Iron Enameled Dutch Oven',
      'Precision Gooseneck Pour-Over Kettle', 'High-Speed Smoothie Blender 1200W', 'Insulated Thermal Flask 1L',
      'Sculpted Ceramic Table Lamp', 'Organic Percale Cotton Bedsheet King', 'Robotic Wet & Dry Vacuum Cleaner',
      'Damascus Steel Chef Knife 8"', 'Conical Burr Electric Coffee Grinder', 'Double-Wall Borosilicate Glass Set',
      'Aroma Diffuser Ultrasonic Mist', 'Bamboo Drawer Organizer Set',
    ],
    priceRange: [699, 32999],
    specs: [['Material', 'Food-Grade / BPA-Free'], ['Warranty', '1–2 Years Brand Care'], ['Power', '230V Indian Standard']],
  },
  {
    name: 'Furniture',
    slug: 'furniture',
    icon: 'armchair',
    is_featured: 0,
    description: 'Ergonomic study desks, sculptural lounge chairs, modular shelving, and warm solid-wood living pieces.',
    image_url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
    brands: ['OakForm', 'NordHaus', 'LuminaHome', 'ErgoCraft', 'ModuSpace'],
    images: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Dual-Motor Electric Standing Desk', 'Mesh Ergonomic Task Chair Pro', 'Mid-Century 3-Seater Velvet Sofa',
      'Solid Sheesham Coffee Table', 'Minimalist Floating Wall Bookshelf', 'Accent Boucle Lounge Chair',
      'Compact 2-Door Credenza Walnut', 'Adjustable Reading Floor Lamp', 'Orthopedic Memory Foam Mattress Queen',
      'Scandinavian 4-Seater Dining Table', 'Nested Round Side Tables (Set of 2)', 'Open Wardrobe Rack Matte Steel',
      'Padded Bench Entryway Storage', 'Reclining Zero-Gravity Lounge Chair', 'Bedside Nightstand with USB-C',
      'Modular Acoustic Room Divider', 'Solid Oak Study Writing Table',
    ],
    priceRange: [2999, 64999],
    specs: [['Assembly', 'Easy DIY / Free Setup'], ['Finish', 'Low-VOC Matte Polish'], ['Warranty', '3 Years Structural']],
  },
  {
    name: 'Beauty and Personal Care',
    slug: 'beauty-and-personal-care',
    icon: 'droplets',
    is_featured: 1,
    description: 'Dermatologist-tested serums, botanical haircare, precision grooming tools, and clean skincare rituals.',
    image_url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
    brands: ['BotanicaLab', 'DermaPure', 'VelaGlow', 'KansoGroom', 'AuraRitual'],
    images: [
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Vitamin C 15% Glow Serum 30ml', 'SPF 50+ Invisible Fluid Sunscreen', 'Niacinamide 10% + Zinc Clarifying Serum',
      'Ceramide Barrier Repair Moisturizer', 'Ionic High-Speed Hair Dryer', 'Sonic Electric Toothbrush UV Case',
      'All-in-One Titanium Beard Trimmer', 'Peptide Overnight Lip Mask', 'Botanical Oud Eau de Parfum 100ml',
      'Hyaluronic Acid Hydrating Gel', 'Keratin Repair Hair Mask 250g', 'Retinol 0.3% Night Renewal Cream',
      'LED Facial Red-Light Wand', 'Gentle Amino Acid Foaming Cleanser', 'Cold-Pressed Argan Hair Elixir',
      'Mineral Rosewater Mist Toner', 'Ceramic Floating-Plate Hair Straightener',
    ],
    priceRange: [349, 11999],
    specs: [['Formulation', 'Cruelty-Free & Paraben-Free'], ['Skin Type', 'All Skin Types'], ['Shelf Life', '24 Months']],
  },
  {
    name: 'Sports and Fitness',
    slug: 'sports-and-fitness',
    icon: 'dumbbell',
    is_featured: 0,
    description: 'Home strength gear, high-density yoga mats, recovery tools, cycling tech, and performance apparel.',
    image_url: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
    brands: ['IronPulse', 'StrideLab', 'ZenFlow', 'ApexFit', 'VelocityRun'],
    images: [
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Adjustable Cast Iron Dumbbell 24kg', 'Natural Cork Alignment Yoga Mat 6mm', 'Deep-Tissue Percussion Massage Gun',
      'Foldable Smart Walking Pad Treadmill', 'Cast Iron Kettlebell 16kg', 'Heavy Resistance Band Loop Kit',
      'Carbon Fiber Badminton Racket', 'Insulated Sports Water Jug 2.2L', 'Doorway Pull-Up Bar Pro Grip',
      'Weighted Speed Jump Rope', 'High-Density Foam Recovery Roller', 'Adjustable FID Weight Bench',
      'Gym Duffle Bag Ventilated Shoe Pocket', 'Compression Knee Sleeves (Pair)', 'GPS Bike Computer Wireless',
      'Balance Stability Half Ball Trainer', 'Cork Yoga Blocks (Set of 2)',
    ],
    priceRange: [499, 28999],
    specs: [['Durability', 'Commercial-Grade Tested'], ['Grip', 'Anti-Slip Textured Surface'], ['Warranty', '1 Year']],
  },
  {
    name: 'Books',
    slug: 'books',
    icon: 'book-open',
    is_featured: 0,
    description: 'Bestselling engineering, AI, design thinking, finance, philosophy, and contemporary fiction titles.',
    image_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
    brands: ['VSH Press', 'Meridian Books', 'NorthStar Publishing', 'CraftHouse', 'VertexEd'],
    images: [
      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Architecting Distributed Systems in 2026', 'Designing Neural Interfaces (Hardcover)', 'The Quiet Compounder: Indian Equity Guide',
      'Modern Full-Stack Engineering Handbook', 'Calm Focus in a Hyperconnected World', 'Applied Cryptography Field Manual',
      'Minimalist Product Design Principles', 'Zero-Waste Kitchen Stories', 'Essays on Future Cities',
      'Mastering Clean TypeScript & Node', 'Stoic Notes for Daily Clarity', 'Visual History of Industrial Design',
      'AI Strategy for Founders', 'Cloud-Native Patterns Explained', 'The Art of Thoughtful Negotiation',
      'Contemporary Short Fiction Anthology', 'Data Visualization with Intent',
    ],
    priceRange: [299, 2499],
    specs: [['Format', 'Paperback / Hardcover Edition'], ['Language', 'English'], ['Paper', 'Acid-Free 90 GSM']],
  },
  {
    name: 'Toys and Games',
    slug: 'toys-and-games',
    icon: 'gamepad-2',
    is_featured: 0,
    description: 'STEM robotics kits, architectural building sets, strategy board games, and tactile wooden toys.',
    image_url: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80',
    brands: ['PlayForge', 'CircuitKids', 'TimberTale', 'HexaBoard', 'AeroPlay'],
    images: [
      'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558060370-d644479cb6f7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Programmable STEM Robot Kit 6-in-1', '1200-Piece Architectural Skyline Set', 'Weighted Walnut Chess Set',
      'Magnetic Tiles 3D Builder (100 pc)', 'Strategy Board Game: Trade Horizons', 'Foldable Mini Camera Drone',
      'Wooden Montessori Balance Board', 'Solar Powered Mars Rover Model', 'Speed Cube 3x3 Magnetic Pro',
      '1000-Piece Botanical Art Jigsaw', 'Hydraulic Robotic Arm DIY Kit', 'RC All-Terrain Off-Road Buggy',
      'Digital Electronic Drawing Pad 12"', 'Cooperative Space Escape Card Game', 'Microscope Starter Science Lab',
      'Precision Metal Marble Run Coaster', 'Tactile Wooden Alphabet Blocks',
    ],
    priceRange: [449, 9999],
    specs: [['Safety', 'BIS IS-9873 Certified'], ['Age Group', '6+ to Adult Collectors'], ['Material', 'Non-Toxic ABS / Beechwood']],
  },
  {
    name: 'Automotive Accessories',
    slug: 'automotive-accessories',
    icon: 'car',
    is_featured: 0,
    description: '4K dash cameras, smart tyre inflators, detailing kits, wireless CarPlay adapters, and cabin comfort gear.',
    image_url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=800&q=80',
    brands: ['DriveCore', 'VoltEdge', 'ApexMoto', 'CleanRide', 'RoadSense'],
    images: [
      'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Dual 4K + 1080p GPS Dash Camera', 'Cordless Digital Tyre Inflator 150PSI', 'Handheld Car Vacuum Brushless 16kPa',
      'MagSafe Vent Wireless Car Charger', 'Ceramic Spray Coating Detailing Kit', 'Wireless CarPlay / Android Auto Dongle',
      'Memory Foam Neck & Lumbar Cushion', 'Jump Starter Power Pack 2000A', 'Microfiber Plush Drying Towels (4 pc)',
      'Blind-Spot Convex Mirror Pair', 'HEPA Car Cabin Air Purifier', 'Foldable Trunk Cargo Organizer',
      'Waterproof Full-Face Helmet Bluetooth', 'All-Weather 3D Boot Mat Universal', 'LED Emergency Road Flare Beacon',
      'Dashboard Anti-Slip Matte Pad', 'UV-Shield Reflective Windshield Shade',
    ],
    priceRange: [399, 14999],
    specs: [['Compatibility', 'Universal 12V Vehicles'], ['Warranty', '1 Year Replacement'], ['Build', 'Heat-Resistant Automotive Grade']],
  },
  {
    name: 'Grocery and Essentials',
    slug: 'grocery-and-essentials',
    icon: 'shopping-basket',
    is_featured: 0,
    description: 'Single-estate coffees, cold-pressed oils, organic grains, artisanal snacks, and daily pantry staples.',
    image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
    brands: ['TerraHarvest', 'EstateRoast', 'PureRoot', 'VSH Pantry', 'WildHoney'],
    images: [
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1506617564039-2f3b650b7010?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1514995669114-6081e934b693?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Chikmagalur Single-Estate Coffee Beans 500g', 'Cold-Pressed Extra Virgin Olive Oil 1L', 'Raw Himalayan Multiflora Honey 500g',
      'Assam First Flush Loose Leaf Tea 250g', 'Organic Rolled Oats Gluten-Free 1kg', 'California Whole Almonds Jumbo 500g',
      'Ceremonial Matcha Green Tea Tin 50g', 'Dark Chocolate 75% Idukki Cacao', 'A2 Bilona Cow Ghee Glass Jar 500ml',
      'Cold-Pressed Wood-Churned Coconut Oil', 'Kashmiri Mongra Saffron Strands 2g', 'Roasted Peanut Butter Unsweetened 1kg',
      'Whole Spices Gourmet Gift Box', 'Organic Quinoa Tri-Color 1kg', 'Steel-Cut Artisan Chai Masala',
      'Sun-Dried Medjool Dates 500g', 'Apple Cider Vinegar with Mother 500ml',
    ],
    priceRange: [199, 2899],
    specs: [['FSSAI', 'Certified Quality Batch'], ['Packaging', 'Resealable Food-Grade'], ['Origin', 'Responsibly Sourced']],
  },
  {
    name: 'Smart Home',
    slug: 'smart-home',
    icon: 'wifi',
    is_featured: 1,
    description: 'Matter-ready smart bulbs, security cameras, video doorbells, sensors, and intelligent climate hubs.',
    image_url: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80',
    brands: ['NovaCore', 'LuminaHome', 'NestSense', 'HelixTech', 'GuardIQ'],
    images: [
      'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1589492477829-5e65395b66cc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1557324232-b8917d3c3dcb?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      '2K Pan-Tilt Indoor Security Camera', 'Matter Smart Wi-Fi Plug (Pack of 4)', 'Fingerprint Smart Door Lock Titanium',
      'Ambient RGBIC Smart Light Strip 5m', 'Smart Video Doorbell with Chime', 'Voice Smart Speaker Gen 4',
      'Tunable White Smart Bulb E27 (2 pc)', 'Automated Curtain Motor Track', 'Smart Water Leak & Freeze Sensor',
      'Wi-Fi Energy Monitor Smart Switch', 'Zigbee/Matter Central Automation Hub', 'Motion-Activated LED Stair Lights',
      'Smart Air Quality & CO2 Monitor', 'Outdoor Solar Floodlight Camera 2K', 'IR Universal Smart AC Remote',
      'Contact Door/Window Sensor (3 pc)', 'Bedside Smart Sunrise Alarm Lamp',
    ],
    priceRange: [799, 24999],
    specs: [['Ecosystem', 'Matter, Alexa & Google Home'], ['Connectivity', 'Wi-Fi / Thread / BLE'], ['Encryption', 'AES-256 Local + Cloud']],
  },
  {
    name: 'Watches',
    slug: 'watches',
    icon: 'watch',
    is_featured: 1,
    description: 'Precision mechanical automatics, sapphire-glass chronographs, and AMOLED health smartwatches.',
    image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    brands: ['ChronosX', 'NordTime', 'VSH Atelier', 'PulseWatch', 'MeridianHorology'],
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'Apex AMOLED GPS Smartwatch 45mm', 'Sapphire Minimalist Field Watch 38mm', 'Automatic Diver 200m Ceramic Bezel',
      'Titanium Calling Smartwatch Ultra', 'Chronograph Panda Dial Leather Strap', 'Slim Rose-Gold Mesh Dress Watch',
      'Solar Hybrid Analog-Digital Watch', 'Heritage Mechanical Skeleton Watch', 'Ultra-Light Runner GPS Watch 34g',
      'Square Steel Vintage Quartz Watch', 'Health Ring & Band Smart Tracker', 'Bauhaus White Dial Automatic 40mm',
      'Deep Blue Sunray GMT Watch', 'Rugged Altimeter Expedition Watch', 'Milanese Strap Smart Watch SE',
      'Carbon Fiber Racing Chronograph', 'Dual-Time Traveler Quartz Watch',
    ],
    priceRange: [1999, 44999],
    specs: [['Water Resistance', '5 ATM / 50m Rated'], ['Crystal', 'Sapphire / Gorilla Glass'], ['Warranty', '2 Years Movement']],
  },
  {
    name: 'Audio Devices',
    slug: 'audio-devices',
    icon: 'headphones',
    is_featured: 1,
    description: 'Active noise-cancelling headphones, lossless TWS earbuds, portable speakers, and studio monitors.',
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    brands: ['SonicPulse', 'AcoustiX', 'NovaCore', 'VeloAudio', 'AetherSound'],
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80',
    ],
    items: [
      'ANC Titanium Over-Ear Headphones', 'Lossless Spatial TWS Earbuds Pro', 'Waterproof 360° Bluetooth Speaker',
      'Open-Back Planar Studio Headphones', 'Ultra-Compact Clip-On Speaker IP67', 'Dolby Atmos Soundbar 320W + Sub',
      'USB-C DAC Headphone Amplifier', 'Active Bookshelf Studio Monitors (Pair)', 'Bone Conduction Sport Headphones',
      'Low-Latency Wireless Gaming Headset', 'Hi-Res Wired IEM Earphones Dual Driver', 'Retro Wood-Cabinet Desktop Speaker',
      'Dual-Mic Wireless Lavalier System', 'ANC Neckband 60Hr Playtime', 'Portable Party Speaker LED Halo',
      'Noise-Isolating Travel Earbuds', 'Audio Mixer Podcast Interface USB',
    ],
    priceRange: [1199, 34999],
    specs: [['Codec', 'LDAC / AAC / SBC'], ['Battery', 'Up to 45–60 Hours Combined'], ['Warranty', '1 Year VSH Audio Care']],
  },
];

// Deterministic PRNG so re-seeds produce consistent, crisp catalog data
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ADJ = ['Precision', 'Studio', 'Architectural', 'Next-Gen', 'Refined', 'Signature', 'Minimalist', 'Essential'];
const REVIEW_NAMES = [
  'Aarav Mehta', 'Diya Sharma', 'Rohan Kulkarni', 'Ananya Nair', 'Kabir Verma',
  'Ishita Sen', 'Vikramaditya Rao', 'Meera Joshi', 'Siddharth Patel', 'Neha Kapoor',
  'Arjun Deshmukh', 'Priya Iyer', 'Dev Malhotra', 'Kavya Reddy', 'Aditya Singh',
];
const REVIEW_TITLES = [
  'Build quality exceeded expectations', 'Clean design and fast delivery',
  'Worth every rupee', 'Thoughtful packaging & premium feel', 'Reliable daily driver',
  'Impressive finish at this price', 'Genuine upgrade from my old one', 'Spot-on performance',
];
const REVIEW_COMMENTS = [
  'Ordered via VSH and it arrived well-packed within two days. The fit, finish, and overall usability feel genuinely premium.',
  'Minimalist aesthetic matches my setup perfectly. Everything works out of the box with zero fuss.',
  'I compared several options before picking this one—the material quality and attention to detail easily stand out.',
  'Great value during the VSH sale. Customer updates were clear at every step from confirmation to delivery.',
  'Using it daily for three weeks now and performance remains rock solid. Highly recommend.',
];

function generateProducts() {
  const rand = mulberry32(20261225);
  const products = [];
  let seq = 1;

  for (const cat of CATEGORIES) {
    const [minP, maxP] = cat.priceRange;
    for (let i = 0; i < cat.items.length; i++) {
      const baseTitle = cat.items[i];
      const brand = cat.brands[i % cat.brands.length];
      const name = `${brand} ${baseTitle}`;
      const slug = `${slugify(name)}-${String(seq).padStart(3, '0')}`;
      const sku = `VSH-${cat.slug.slice(0, 3).toUpperCase()}-${String(seq).padStart(4, '0')}`;

      const t = (i / Math.max(1, cat.items.length - 1)) * 0.65 + rand() * 0.35;
      const rawPrice = Math.round((minP + (maxP - minP) * Math.min(1, t)) / 10) * 10 - 1;
      const selling_price = Math.max(minP, rawPrice);
      const discountChoices = [10, 12, 15, 18, 20, 22, 25, 28, 30, 35, 40, 45];
      const discount_percentage = discountChoices[Math.floor(rand() * discountChoices.length)];
      const original_price = Math.round(selling_price / (1 - discount_percentage / 100) / 10) * 10 - 1;

      // Realistic inventory (some low stock so admin low-stock widget is populated!)
      const stockRoll = rand();
      const stock_quantity = stockRoll < 0.08
        ? Math.floor(rand() * 5) + 1
        : stockRoll < 0.12
          ? 0
          : Math.floor(rand() * 85) + 12;

      const rating_avg = Number((3.9 + rand() * 1.1).toFixed(1));
      const rating_count = Math.floor(18 + rand() * 420);
      const sales_count = Math.floor(25 + rand() * 980);
      const is_featured = i < 2 ? 1 : 0;
      const is_bestseller = (i === 0 || i === 3 || rand() < 0.18) ? 1 : 0;
      const is_new_arrival = (i === 1 || i === 4 || rand() < 0.22) ? 1 : 0;
      const is_flash_sale = (i === 2 || (discount_percentage >= 35 && rand() < 0.45)) ? 1 : 0;

      const adj = ADJ[i % ADJ.length];
      const short_description = `${adj} ${baseTitle.toLowerCase()} by ${brand} — crafted for dependable performance, clean aesthetics, and everyday convenience.`;
      const description = `${name} brings together ${brand}'s signature engineering and minimalist design language for the ${cat.name} collection.\n\nThoughtfully built with durable materials and inspected for consistency, it balances refined ergonomics with reliable daily utility. Whether you are upgrading your workspace, wardrobe, or living space, this edition delivers lasting value backed by VSH quality assurance, transparent INR pricing, and swift nationwide dispatch.\n\nInside the box: ${name}, quick-start care guide, and official warranty card.`;

      const primaryIdx = i % cat.images.length;
      const secondaryIdx = (i + 1) % cat.images.length;
      const images = [
        { url: cat.images[primaryIdx], alt: `${name} — primary view`, is_primary: 1 },
        { url: cat.images[secondaryIdx], alt: `${name} — studio angle`, is_primary: 0 },
      ];

      const specs = [
        { spec_key: 'Brand', spec_value: brand },
        { spec_key: 'Category', spec_value: cat.name },
        { spec_key: 'SKU', spec_value: sku },
        ...cat.specs.map(([k, v]) => ({ spec_key: k, spec_value: v })),
        { spec_key: 'Country of Origin', spec_value: i % 3 === 0 ? 'India' : 'Imported / Assembled in India' },
      ];

      // 2-3 reviews per featured/bestseller product, 1 for others
      const reviewCount = is_featured || is_bestseller ? 2 : 1;
      const reviews = [];
      for (let r = 0; r < reviewCount; r++) {
        reviews.push({
          reviewer_name: REVIEW_NAMES[(seq + r * 3) % REVIEW_NAMES.length],
          rating: r === 0 ? 5 : (rand() > 0.3 ? 4 : 5),
          title: REVIEW_TITLES[(seq + r) % REVIEW_TITLES.length],
          comment: REVIEW_COMMENTS[(seq + r * 2) % REVIEW_COMMENTS.length],
          is_verified_purchase: 1,
        });
      }

      products.push({
        category_slug: cat.slug,
        name,
        slug,
        brand,
        short_description,
        description,
        original_price,
        selling_price,
        discount_percentage,
        stock_quantity,
        sku,
        rating_avg,
        rating_count,
        is_featured,
        is_bestseller,
        is_new_arrival,
        is_flash_sale,
        sales_count,
        seo_title: `${name} — Buy Online at ₹${selling_price.toLocaleString('en-IN')} | VSH`,
        seo_description: `${short_description} Shop genuine ${brand} products in India with fast delivery and easy returns on VSH.`,
        images,
        specs,
        reviews,
      });

      seq++;
    }
  }

  return products;
}

const BLOG_CATEGORIES = [
  { name: 'AI & Commerce', slug: 'ai-and-commerce', description: 'How artificial intelligence shapes discovery, pricing, and personalization.' },
  { name: 'Cybersecurity', slug: 'cybersecurity', description: 'Modern practices for protecting digital identity, privacy, and online payments.' },
  { name: 'Future Tech', slug: 'future-tech', description: 'Emerging platforms, spatial retail, and smart connected ecosystems.' },
];

const BLOGS = [
  {
    title: 'How Artificial Intelligence Is Transforming Online Shopping',
    slug: 'how-artificial-intelligence-is-transforming-online-shopping',
    category_slug: 'ai-and-commerce',
    featured_image: '/images/blog-ai-shopping.jpg',
    author_name: 'Vikramaditya Rao',
    author_role: 'Head of Commerce Architecture',
    reading_time_min: 7,
    tags: 'AI,Personalization,E-Commerce,Search,Machine Learning',
    excerpt: 'From semantic search that understands shopper intent to dynamic demand forecasting and real-time fraud protection, AI is quietly rebuilding every layer of digital retail.',
    seo_title: 'How AI Is Transforming Online Shopping in 2026 | VSH Journal',
    seo_description: 'Explore how artificial intelligence powers semantic search, hyper-personalization, inventory forecasting, and safer checkouts across modern e-commerce.',
    toc_json: JSON.stringify([
      { id: 'intent-search', label: 'From Keywords to Intent-Driven Discovery' },
      { id: 'hyper-personalization', label: 'Responsible Real-Time Personalization' },
      { id: 'supply-intelligence', label: 'Smarter Inventory & Fulfillment Logistics' },
      { id: 'trust-and-fraud', label: 'Continuous Trust & Payment Protection' },
      { id: 'whats-next', label: 'Designing Human-First AI Marketplaces' },
    ]),
    content_html: `
<p>A decade ago, shopping online felt like querying a rigid filing cabinet: if you typed the exact SKU or brand name, you found what you needed; if you described a problem—<em>“minimal desk setup for a small apartment”</em>—search engines struggled. In 2026, artificial intelligence has shifted digital commerce from static catalogs to responsive, context-aware marketplaces.</p>

<h2 id="intent-search">From Keywords to Intent-Driven Discovery</h2>
<p>Modern search pipelines pair fast lexical matching with dense vector embeddings. Instead of merely scanning product titles, retrieval engines understand relationships between materials, use cases, compatibility, and price sensitivity. Searching for a <strong>creator laptop</strong> surfaces machines with color-accurate OLED displays, strong thermal headroom, and Thunderbolt docks—even when the word “creator” never appears in the SKU.</p>
<p>Explore this in action inside the <a href="/category/laptops">VSH Laptops collection</a> or filter directly across specs using our unified <a href="/products">catalogue search</a>.</p>

<h2 id="hyper-personalization">Responsible Real-Time Personalization</h2>
<p>The best personalization feels quiet and helpful rather than intrusive. Lightweight session models rank recently viewed items, complementary accessories, and seasonal collections without relying on invasive cross-site tracking. When you browse <a href="/category/audio-devices">lossless audio gear</a>, surfacing compatible USB-C DACs or travel cases saves genuine time.</p>
<blockquote>“True personalization reduces decision fatigue. It edits a 10,000-product marketplace down to the twelve choices that actually respect your taste and budget.”</blockquote>

<h2 id="supply-intelligence">Smarter Inventory & Fulfillment Logistics</h2>
<p>Behind the storefront, machine learning models forecast regional demand spikes, optimize warehouse placement across Indian metro hubs, and flag low-stock SKUs before they sell out. Fewer stockouts translate directly into faster delivery promises and dramatically lower carbon footprints from unnecessary long-haul shipping.</p>

<h2 id="trust-and-fraud">Continuous Trust & Payment Protection</h2>
<p>AI also strengthens the invisible security layer:</p>
<ul>
  <li><strong>Anomaly detection:</strong> Identifies credential stuffing, suspicious checkout velocity, and account takeovers before orders dispatch.</li>
  <li><strong>Review integrity:</strong> Detects synthetic or duplicated reviews so genuine verified-purchase ratings carry more weight.</li>
  <li><strong>Return prevention:</strong> Flags sizing or compatibility mismatches directly on product pages, reducing avoidable returns.</li>
</ul>

<h2 id="whats-next">Designing Human-First AI Marketplaces</h2>
<p>Technology should never overshadow clarity. Transparent INR pricing, crisp photography, clean typography, and honest specifications remain the foundation of shopper trust. At VSH, our editorial and engineering teams treat AI as a precision instrument that makes browsing calmer, faster, and measurably more reliable.</p>
`,
  },
  {
    title: 'Cybersecurity in 2026: Protecting Your Digital Identity',
    slug: 'cybersecurity-in-2026-protecting-your-digital-identity',
    category_slug: 'cybersecurity',
    featured_image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
    author_name: 'Ananya Nair',
    author_role: 'Principal Security Engineer',
    reading_time_min: 8,
    tags: 'Cybersecurity,Passkeys,Privacy,Encryption,Digital Identity',
    excerpt: 'Password reuse, AI-assisted phishing, and session hijacking have raised the stakes for everyday consumers. Here is a practical blueprint for securing your digital life in 2026.',
    seo_title: 'Cybersecurity in 2026: Protecting Your Digital Identity | VSH Journal',
    seo_description: 'A practical 2026 cybersecurity guide covering password hygiene, bcrypt hashing, HTTP-only sessions, phishing resistance, and safer online shopping.',
    toc_json: JSON.stringify([
      { id: 'threat-landscape', label: 'The Modern Threat Landscape' },
      { id: 'authentication', label: 'Why Password Storage & Hashing Matter' },
      { id: 'sessions-cookies', label: 'Session Security Under the Hood' },
      { id: 'consumer-checklist', label: 'Five Habits Every Shopper Should Adopt' },
      { id: 'vsh-architecture', label: 'How VSH Approaches Defense in Depth' },
    ]),
    content_html: `
<p>Every online purchase, cloud backup, and smart-home device ties back to a single asset: your digital identity. As attackers automate phishing campaigns and credential-stuffing bots, relying on basic habits from five years ago is no longer enough.</p>

<h2 id="threat-landscape">The Modern Threat Landscape</h2>
<p>Most consumer breaches do not start with Hollywood-style zero-day exploits. They begin with two mundane failures: weak or reused passwords leaked from unrelated services, and overly convincing social engineering messages mimicking delivery alerts or bank confirmations.</p>

<h2 id="authentication">Why Password Storage & Hashing Matter</h2>
<p>When evaluating any digital service, the cryptography protecting your account matters. Legacy algorithms such as MD5 and SHA-1 are mathematically broken for password storage because modern GPUs can test billions of guesses per second. Responsible platforms exclusively use intentionally slow, salted adaptive hashes such as <strong>bcrypt</strong> or <strong>Argon2id</strong>—ensuring that even a worst-case database exposure resists brute-force cracking.</p>

<h2 id="sessions-cookies">Session Security Under the Hood</h2>
<p>Modern browsers and web apps protect logged-in accounts with layered defenses:</p>
<ul>
  <li><strong>HttpOnly & SameSite cookies:</strong> Prevent client-side JavaScript from reading session identifiers and block classic cross-site request forgery (CSRF).</li>
  <li><strong>Role-based access control (RBAC):</strong> Strictly isolates administrative dashboards from customer portals so elevated endpoints reject unauthorized tokens server-side.</li>
  <li><strong>Strict Content Security Policy & output escaping:</strong> Neutralizes cross-site scripting (XSS) before malicious payloads can ever execute.</li>
  <li><strong>Zero card storage:</strong> Checkout architectures delegate sensitive payment processing to PCI-compliant gateways rather than storing card numbers locally.</li>
</ul>

<h2 id="consumer-checklist">Five Habits Every Shopper Should Adopt</h2>
<ol>
  <li>Use a dedicated password manager so every marketplace and banking account has a unique 16+ character password.</li>
  <li>Verify sender domains carefully before clicking order-tracking links in SMS or email messages.</li>
  <li>Keep your phone, laptop, and <a href="/category/smart-home">smart home devices</a> updated with the latest security patches.</li>
  <li>Review active order notifications directly inside your <a href="/orders">My Orders dashboard</a> rather than unverified third-party links.</li>
  <li>Enable encrypted home Wi-Fi (WPA3 where supported) and avoid making sensitive purchases on open public networks.</li>
</ol>

<h2 id="vsh-architecture">How VSH Approaches Defense in Depth</h2>
<p>Security is built into every request lifecycle on VSH: parameterized SQL prevents injection, rate limiting slows abusive traffic, salted bcrypt protects every credential, and mandatory password rotation safeguards administrative accounts after initial setup. Peace of mind shouldn’t be an optional add-on—it should be the default.</p>
`,
  },
  {
    title: 'The Future of E-Commerce: AI, Personalization and Smart Technology',
    slug: 'the-future-of-e-commerce-ai-personalization-and-smart-technology',
    category_slug: 'future-tech',
    featured_image: 'https://images.unsplash.com/photo-1639322537228-f710d846310a?auto=format&fit=crop&w=1200&q=80',
    author_name: 'Meera Joshi',
    author_role: 'Design & Technology Editor',
    reading_time_min: 6,
    tags: 'Future of Retail,Smart Home,Design Systems,Performance,Mobile Commerce',
    excerpt: 'Speed, calm editorial interfaces, connected hardware, and edge-distributed architectures are converging to define what premium online shopping feels like over the next decade.',
    seo_title: 'The Future of E-Commerce: AI, Personalization & Smart Tech | VSH',
    seo_description: 'Discover how edge performance, calm minimalist interfaces, connected ecosystems, and intelligent logistics are shaping the next era of global e-commerce.',
    toc_json: JSON.stringify([
      { id: 'calm-commerce', label: 'The Rise of Calm, Editorial Commerce' },
      { id: 'edge-speed', label: 'Sub-Second Speed as a Luxury Feature' },
      { id: 'connected-living', label: 'Hardware Meets Intelligent Ecosystems' },
      { id: 'sustainable-craft', label: 'Transparency, Longevity & Conscious Discovery' },
    ]),
    content_html: `
<p>Early e-commerce competed purely on shelf count: pack as many flashing banners, pop-ups, and competing tiles onto a single viewport as possible. Today’s most respected digital brands have realized the opposite truth—clarity converts, and elegance endures.</p>

<h2 id="calm-commerce">The Rise of Calm, Editorial Commerce</h2>
<p>Shoppers increasingly gravitate toward interfaces that blend marketplace breadth with magazine-grade visual breathing room. Generous whitespace, warm alabaster light themes, finely calibrated dark modes, and crisp aspect-ratio product photography let the object itself tell the story. Compare that experience when browsing our <a href="/category/watches">Watches</a> or <a href="/category/home-and-kitchen">Home & Kitchen</a> curations.</p>

<h2 id="edge-speed">Sub-Second Speed as a Luxury Feature</h2>
<p>Every hundred milliseconds of delay erodes confidence. Serverless APIs, persistent distributed SQL databases such as libSQL/Turso, lazy-loaded optimized images, and lightweight client architectures keep browsing instantaneous—even on entry-level mobile phones over variable 4G networks.</p>

<h2 id="connected-living">Hardware Meets Intelligent Ecosystems</h2>
<p>The line between buying a product and configuring an ecosystem is dissolving. Shoppers purchasing a <a href="/category/smartphones">flagship smartphone</a> expect seamless pairing with wearables, <a href="/category/audio-devices">spatial earbuds</a>, and Matter-compatible <a href="/category/smart-home">smart home controllers</a>. Unified spec comparisons and curated recommendations help customers build cohesive setups instead of mismatched gadgets.</p>
<blockquote>“The future marketplace won’t feel like a warehouse you scroll through. It will feel like a well-lit studio curated around how you actually live and work.”</blockquote>

<h2 id="sustainable-craft">Transparency, Longevity & Conscious Discovery</h2>
<p>Detailed specifications, clear warranty commitments, honest original-versus-selling price comparisons, and accessible return policies empower people to buy fewer, better things. That shift—from impulse clutter to informed discovery—is the philosophy powering VSH.</p>
`,
  },
];

const BANNERS = [
  {
    title: 'Discover More. Experience Better.',
    subtitle: 'Explore a world of exceptional products, unbeatable discoveries, and smarter shopping across 19 curated categories.',
    badge_text: 'NEURAL FUTURE COMMERCE · 2026',
    cta_label: 'Shop Now',
    cta_link: '/products',
    secondary_cta_label: 'Explore Categories',
    secondary_cta_link: '/categories',
    image_url: '/images/hero-tech.jpg',
    theme: 'light',
    sort_order: 1,
    is_active: 1,
  },
  {
    title: 'Architectural Wardrobe. Crafted for Motion.',
    subtitle: 'Tailored wool layers, sculptural leather sneakers, and minimalist everyday essentials with complimentary shipping.',
    badge_text: 'SEASONAL EDITORIAL DROP',
    cta_label: 'Shop Fashion',
    cta_link: '/category/fashion',
    secondary_cta_label: 'View Footwear',
    secondary_cta_link: '/category/footwear',
    image_url: '/images/hero-fashion.jpg',
    theme: 'light',
    sort_order: 2,
    is_active: 1,
  },
  {
    title: 'Smart Spaces. Serene Living.',
    subtitle: 'Upgrade your desk and home with anodized laptops, warm sculptural lighting, and Matter-ready automation.',
    badge_text: 'HOME & WORKSPACE STUDIO',
    cta_label: 'Explore Smart Home',
    cta_link: '/category/smart-home',
    secondary_cta_label: 'Shop Laptops',
    secondary_cta_link: '/category/laptops',
    image_url: '/images/hero-home.jpg',
    theme: 'light',
    sort_order: 3,
    is_active: 1,
  },
];

const COUPONS = [
  { code: 'VSHWELCOME', description: 'Welcome offer: 10% off your first order (up to ₹2,000).', discount_type: 'percentage', discount_value: 10, min_order_value: 999, max_discount: 2000, usage_limit: 500 },
  { code: 'FLASH20', description: 'Flash Festival: Flat 20% off orders above ₹4,999.', discount_type: 'percentage', discount_value: 20, min_order_value: 4999, max_discount: 4500, usage_limit: 200 },
  { code: 'TECH1500', description: 'Flat ₹1,500 off electronics & laptops above ₹19,999.', discount_type: 'fixed', discount_value: 1500, min_order_value: 19999, max_discount: 1500, usage_limit: 300 },
  { code: 'STYLE15', description: '15% off fashion, footwear & watches above ₹2,499.', discount_type: 'percentage', discount_value: 15, min_order_value: 2499, max_discount: 2500, usage_limit: 400 },
  { code: 'SAVE500', description: 'Flat ₹500 off orders above ₹2,999.', discount_type: 'fixed', discount_value: 500, min_order_value: 2999, max_discount: 500, usage_limit: 1000 },
];

const DISCOUNTS = [
  { title: 'Year-End Flagship Tech Drop', description: 'Automatic savings up to 35% on curated smartphones, laptops, and audio gear.', discount_type: 'percentage', discount_value: 15, min_purchase: 5000, max_discount: 6000, category_slug: 'electronics' },
  { title: 'Minimalist Wardrobe Event', description: 'Flat ₹750 seasonal benefit on tailored essentials and footwear.', discount_type: 'fixed', discount_value: 750, min_purchase: 3999, max_discount: 750, category_slug: 'fashion' },
  { title: 'Smart Home Studio Week', description: 'Extra 12% savings on Matter bulbs, hubs, and ambient cameras.', discount_type: 'percentage', discount_value: 12, min_purchase: 2000, max_discount: 3000, category_slug: 'smart-home' },
  { title: 'Wellness & Clean Skincare Edit', description: 'Save 18% on dermatologist-tested serums and grooming kits.', discount_type: 'percentage', discount_value: 18, min_purchase: 1200, max_discount: 1200, category_slug: 'beauty-and-personal-care' },
];

const DEFAULT_SETTINGS = [
  { key: 'site_name', value: 'VSH', group: 'general' },
  { key: 'site_tagline', value: 'Discover More. Experience Better.', group: 'general' },
  { key: 'support_email', value: 'concierge@vshcommerce.in', group: 'contact' },
  { key: 'support_phone', value: '+91 80 4567 8900', group: 'contact' },
  { key: 'office_address', value: 'VSH Tower, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038, India', group: 'contact' },
  { key: 'free_shipping_threshold', value: '999', group: 'commerce' },
  { key: 'default_shipping_charge', value: '79', group: 'commerce' },
  { key: 'currency_symbol', value: '₹', group: 'commerce' },
  { key: 'social_twitter', value: 'https://twitter.com/vshcommerce', group: 'social' },
  { key: 'social_instagram', value: 'https://instagram.com/vshcommerce', group: 'social' },
  { key: 'social_linkedin', value: 'https://linkedin.com/company/vshcommerce', group: 'social' },
  { key: 'social_youtube', value: 'https://youtube.com/@vshcommerce', group: 'social' },
  { key: 'seo_default_title', value: 'VSH — Discover More. Experience Better. | Futuristic E-Commerce Marketplace', group: 'seo' },
  { key: 'seo_default_description', value: 'Shop 300+ curated electronics, smartphones, laptops, fashion, footwear, smart home, watches, audio gear, and essentials at transparent INR prices on VSH.', group: 'seo' },
  { key: 'seo_default_keywords', value: 'VSH marketplace, online shopping India, electronics, smartphones, laptops, fashion, smart home, watches, audio devices, futuristic ecommerce', group: 'seo' },
  { key: 'seo_canonical_base', value: 'http://localhost:3000', group: 'seo' },
  { key: 'promo_bar_text', value: 'Complimentary Express Shipping on orders above ₹999 · Use code VSHWELCOME for 10% off', group: 'promo' },
  { key: 'flash_sale_title', value: 'Neural Flash Drop', group: 'promo' },
  { key: 'flash_sale_ends_at', value: new Date(Date.now() + 48 * 3600 * 1000).toISOString(), group: 'promo' },
];

module.exports = {
  CATEGORIES,
  BLOG_CATEGORIES,
  BLOGS,
  BANNERS,
  COUPONS,
  DISCOUNTS,
  DEFAULT_SETTINGS,
  generateProducts,
};
