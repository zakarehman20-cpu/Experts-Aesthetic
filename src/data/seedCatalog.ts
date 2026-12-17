import type { Banner, Brand, Category, Coupon, Product, WebsiteSetting } from '../types/marketplace';

export const GENERATED_IMAGES = {
  hero: '/src/assets/images/hero_skincare_showcase_1797341392925.jpg',
  serums: '/src/assets/images/product_serum_collection_1797341394731.jpg',
  cosmetics: '/src/assets/images/product_cosmetics_palette_1797341393397.jpg',
  creams: '/src/assets/images/product_creams_sunscreen_1797341393636.jpg',
  hair: '/src/assets/images/product_hair_elixir_1797341394262.jpg',
  laser: '/src/assets/images/product_aesthetic_laser_1797341396156.jpg',
} as const;

export const SEED_CATEGORIES: Array<Omit<Category, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'cat_cosmetics',
    name: 'GLUTATHIONE - WHITENING DRIPS AND SUPPLIES',
    slug: 'cosmetics',
    description: 'Authentic glutathione whitening drips, Vitamin C boosters, and clinical aesthetic infusion supplies.',
    imageUrl: GENERATED_IMAGES.cosmetics,
    sortOrder: 1,
    active: true,
    seoTitle: 'GLUTATHIONE - WHITENING DRIPS AND SUPPLIES | Experts Aesthetic and Services',
    seoDescription: 'Shop authentic glutathione whitening drips and clinical aesthetic supplies in Pakistan with nationwide PKR delivery.',
  },
  {
    id: 'cat_skincare',
    name: 'EXOSOMES & SKIN BOOSTERS',
    slug: 'skincare',
    description: 'Clinical exosomes, polynucleotide skin boosters, and targeted regenerative dermatology formulations.',
    imageUrl: GENERATED_IMAGES.creams,
    sortOrder: 2,
    active: true,
    seoTitle: 'EXOSOMES & SKIN BOOSTERS | Experts Aesthetic and Services',
    seoDescription: 'Authentic clinical exosomes and skin boosters delivered across Pakistan.',
  },
  {
    id: 'cat_facial_care',
    name: 'LIPOLYTIC & SLIMMING INJECTIONS AND SUPPLIES',
    slug: 'facial-care',
    description: 'Clinical lipolytic solutions, mesotherapy slimming ampoules, and contouring aesthetic supplies.',
    imageUrl: GENERATED_IMAGES.hero,
    sortOrder: 3,
    active: true,
    seoTitle: 'LIPOLYTIC & SLIMMING INJECTIONS AND SUPPLIES | Experts Aesthetic and Services',
    seoDescription: 'Clinical lipolytic & slimming injections and aesthetic supplies delivered across Pakistan.',
  },
  {
    id: 'cat_hair_care',
    name: 'KOREAN GROUP PRODUCTS',
    slug: 'hair-care',
    description: 'Authentic Korean clinical skincare, ampoules, aesthetic serums, and dermatology supplies.',
    imageUrl: GENERATED_IMAGES.hair,
    sortOrder: 4,
    active: true,
    seoTitle: 'KOREAN GROUP PRODUCTS | Experts Aesthetic and Services',
    seoDescription: 'Authentic Korean clinical aesthetic and dermatology products in Pakistan.',
  },
  {
    id: 'cat_serums',
    name: 'MICRONEEDLING - MESOTHERAPY SERUMS',
    slug: 'serums',
    description: 'Sterile microneedling ampoules, mesotherapy cocktails, Hyaluronic Acid, and Peptide serums.',
    imageUrl: GENERATED_IMAGES.serums,
    sortOrder: 5,
    active: true,
    seoTitle: 'MICRONEEDLING - MESOTHERAPY SERUMS | Experts Aesthetic and Services',
    seoDescription: 'Shop clinical microneedling and mesotherapy serums across Pakistan in PKR.',
  },
  {
    id: 'cat_creams_lotions',
    name: 'ANESTHETIC - NUMBING SUPPLIES',
    slug: 'creams-and-lotions',
    description: 'Topical numbing creams, clinical anesthetic gels, and pre-procedure soothing supplies.',
    imageUrl: GENERATED_IMAGES.creams,
    sortOrder: 6,
    active: true,
    seoTitle: 'ANESTHETIC - NUMBING SUPPLIES | Experts Aesthetic and Services',
    seoDescription: 'Clinical topical anesthetic creams and numbing supplies delivered nationwide in Pakistan.',
  },
  {
    id: 'cat_acne_treatment',
    name: 'BB GLOW & SERUMS',
    slug: 'acne-treatment',
    description: 'BB Glow ampoules, brightening meso pigments, and clinical complexion serums.',
    imageUrl: GENERATED_IMAGES.serums,
    sortOrder: 7,
    active: true,
    seoTitle: 'BB GLOW & SERUMS | Experts Aesthetic and Services',
    seoDescription: 'Authentic BB Glow ampoules and clinical serums in Pakistan.',
  },
  {
    id: 'cat_sunscreens',
    name: 'BOTOX INTRAMUSCULAR INJECTION',
    slug: 'sunscreens',
    description: 'Clinical botulinum toxin formulations and intramuscular injection aesthetic clinic supplies.',
    imageUrl: GENERATED_IMAGES.creams,
    sortOrder: 8,
    active: true,
    seoTitle: 'BOTOX INTRAMUSCULAR INJECTION | Experts Aesthetic and Services',
    seoDescription: 'Clinical aesthetic intramuscular injection supplies delivered across Pakistan.',
  },
  {
    id: 'cat_aesthetic_equipment',
    name: 'DERMAL FILLERS & AESTHETIC CANNULAS',
    slug: 'aesthetic-equipment',
    description: 'Hyaluronic dermal fillers, sterile blunt-tip micro-cannulas, and clinical injection supplies.',
    imageUrl: GENERATED_IMAGES.laser,
    sortOrder: 9,
    active: true,
    seoTitle: 'DERMAL FILLERS & AESTHETIC CANNULAS | Experts Aesthetic and Services',
    seoDescription: 'Clinical dermal fillers and aesthetic micro-cannulas across Pakistan.',
  },
  {
    id: 'cat_laser_machines',
    name: 'THREAD LIFTING PROCEDURES',
    slug: 'laser-machines',
    description: 'PDO, PLLA, and PCL cog lifting threads and clinical thread-lift procedure supplies.',
    imageUrl: GENERATED_IMAGES.laser,
    sortOrder: 10,
    active: true,
    seoTitle: 'THREAD LIFTING PROCEDURES | Experts Aesthetic and Services',
    seoDescription: 'Clinical PDO, PLLA, and PCL thread lifting supplies across Pakistan.',
  },
  {
    id: 'cat_equipment_accessories',
    name: 'PEELS & SKIN RESURFACING • RENEWAL • REJUVENATION',
    slug: 'beauty-equipment-accessories',
    description: 'Sterile RF cartridges, laser safety goggles, conductive cryo gels, and hydro-tips.',
    imageUrl: GENERATED_IMAGES.hero,
    sortOrder: 11,
    active: true,
    seoTitle: 'PEELS & SKIN RESURFACING • RENEWAL • REJUVENATION | Experts Aesthetic and Services',
    seoDescription: 'Consumables, tips, gels, and accessories for aesthetic clinics in Pakistan.',
  },
];

export const SEED_BRANDS: Array<Omit<Brand, 'createdAt' | 'updatedAt'>> = [
  { id: 'brand_dermaverve', name: 'DermaVerve Clinical', slug: 'dermaverve-clinical', originCountry: 'Pakistan / Switzerland', active: true },
  { id: 'brand_astra', name: 'Astra Lab', slug: 'astra-lab', originCountry: 'South Korea', active: true },
  { id: 'brand_vg', name: 'V&G Paris', slug: 'vg-paris', originCountry: 'France', active: true },
  { id: 'brand_dermalase', name: 'Derma-Lase Systems', slug: 'derma-lase-systems', originCountry: 'Germany', active: true },
  { id: 'brand_apothecary', name: 'The Apothecary Lab', slug: 'the-apothecary-lab', originCountry: 'United Kingdom', active: true },
  { id: 'brand_hydrapulse', name: 'HydraPulse Pro', slug: 'hydrapulse-pro', originCountry: 'USA', active: true },
  { id: 'brand_biobarrier', name: 'BioBarrier', slug: 'biobarrier', originCountry: 'France', active: true },
  { id: 'brand_sunshield', name: 'SunShield Derma', slug: 'sunshield-derma', originCountry: 'Japan', active: true },
];

export const SEED_COUPONS: Array<Omit<Coupon, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'coupon_derma10',
    code: 'DERMA10',
    type: 'percentage',
    value: 10,
    minOrderPkr: 3000,
    maxDiscountPkr: 5000,
    active: true,
    usageCount: 0,
    usageLimit: 500,
  },
  {
    id: 'coupon_clinic5000',
    code: 'CLINIC5000',
    type: 'fixed',
    value: 5000,
    minOrderPkr: 50000,
    active: true,
    usageCount: 0,
    usageLimit: 100,
  },
  {
    id: 'coupon_welcome500',
    code: 'WELCOME500',
    type: 'fixed',
    value: 500,
    minOrderPkr: 2500,
    active: true,
    usageCount: 0,
    usageLimit: 1000,
  },
];

export const SEED_BANNERS: Array<Omit<Banner, 'updatedAt'>> = [
  {
    id: 'banner_hero_main',
    title: 'About Experts Group of Companies',
    subtitle:
      'Established in 2007, Experts Group of Companies is a trusted importer and supplier of aesthetic and dermatological equipment, skincare products, and professional supplies.\nWe specialize in sourcing high-quality products from reputable manufacturers around the world, with a focus on products carrying recognized FDA (USA), CE, and ISO certifications, where applicable.\nWe continuously strive to bring advanced technologies and premium products to the Pakistani market.',
    ctaLabel: 'Explore Collection',
    ctaHref: '/products',
    imageUrl: GENERATED_IMAGES.hero,
    placement: 'hero',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'banner_announcement_top',
    title: 'Complimentary nationwide courier delivery on skincare orders above PKR 15,000',
    subtitle: 'Same-day dispatch from Lahore & Karachi hubs',
    ctaLabel: 'Shop Serums',
    ctaHref: '/category/serums',
    placement: 'announcement',
    active: true,
    sortOrder: 1,
  },
];

export const DEFAULT_WEBSITE_SETTINGS: Omit<WebsiteSetting, 'updatedAt'> = {
  id: 'global',
  storeName: 'Experts Aesthetic and Services',
  tagline: 'Cosmetics, Clinical Skincare & Aesthetic Medical Equipment',
  whatsappNumber: '+923443023399',
  supportEmail: 'experts.aesthetic@outlook.com',
  supportPhone: '+923443023399',
  headquartersAddress: 'Bangalow # B-64, Block 17, F.B Area, Gulberg, Near HBL Bank, Karachi',
  freeShippingThresholdPkr: 15000,
  flatShippingPkr: 300,
  cityShippingRates: {
    Karachi: 250,
    Lahore: 200,
    Islamabad: 250,
    Rawalpindi: 250,
    Faisalabad: 300,
    Multan: 300,
    Peshawar: 350,
    Quetta: 450,
  },
  bankTransferDetails: {
    bankName: 'Meezan Bank Limited (Pakistan)',
    accountTitle: 'Experts Aesthetic and Services Pvt Ltd',
    accountNumber: '0214-0108459201',
    iban: 'PK42MEZN0002140108459201',
    branchCode: '0214',
  },
  aboutUsContent:
    'Established in 2007, Experts Group of Companies is a trusted importer and supplier of premium Dermatology & Aesthetic Equipment, Products, and Professional Supplies, sourced from reputable manufacturers around the world.\n\nWe are committed to delivering high-quality, reliable, and innovative solutions that meet internationally recognized standards, including FDA (USA), CE, and ISO certifications.\n\nOur core objective is to provide advanced technologies, research-driven products, and professional solutions that contribute to excellence in dermatology, medical aesthetics, skincare, and clinical practices.\n\nDriven by Innovation, Quality, Research, and Customer Satisfaction, we continuously strive to introduce advanced products and technologies from leading international markets, ensuring quality, reliability, and value for our customers.',
  seoTitle: 'Experts Aesthetic and Services – Cosmetics, Skincare & Aesthetic Equipment',
  seoDescription:
    'Shop authentic skincare, luxury cosmetics, serums, sunscreens, and clinical aesthetic laser equipment across Pakistan in PKR.',
  googleAnalyticsId: '',
  urduLabelsEnabled: false,
};

interface CategoryBlueprint {
  categorySlug: string;
  categoryName: string;
  image: string;
  brandIndex: number;
  basePrice: number;
  weightGrams: number;
  names: string[];
}

const CATALOG_BLUEPRINTS: CategoryBlueprint[] = [
  {
    categorySlug: 'serums',
    categoryName: 'Serums',
    image: GENERATED_IMAGES.serums,
    brandIndex: 1,
    basePrice: 3450,
    weightGrams: 180,
    names: [
      'Astra 15% Vitamin C + Ferulic Brightening Serum',
      'Astra 10% Niacinamide + Zinc PCA Balancing Serum',
      'DermaVerve Triple-Weight Hyaluronic Acid 2% Serum',
      'BioBarrier Alpha Arbutin 2% Melasma Corrector',
      'Astra Encapsulated Retinol 0.5% Night Concentrate',
      'DermaVerve Tranexamic Acid 5% Dark Spot Drops',
      'BioBarrier Copper Peptide + Matrixyl 3000 Elixir',
      'Astra Azelaic 10% Calming Redness Serum',
      'DermaVerve Bakuchiol 1% Botanical Renewal Serum',
      'Apothecary Lab Marine Collagen Plumping Ampoule',
    ],
  },
  {
    categorySlug: 'cosmetics',
    categoryName: 'Cosmetics',
    image: GENERATED_IMAGES.cosmetics,
    brandIndex: 2,
    basePrice: 2850,
    weightGrams: 160,
    names: [
      'V&G Velvet Matte Lip Couture – Crimson Noir',
      'V&G Mineral Silk Pressed Compact Powder',
      'V&G Satin Dew Skin Tint SPF 30',
      'V&G Luminous Rose Quartz Cream Blush',
      'V&G Waterproof Kohl Precision Eyeliner',
      'V&G Silk Peptide Under-Eye Concealer',
      'V&G Cashmere Lip Couture – Warm Rosewood',
      'V&G Micro-Milled Translucent Setting Veil',
      'V&G Sculpt & Glow Mineral Bronzer Duo',
      'V&G Peptide Lash & Brow Conditioning Mascara',
    ],
  },
  {
    categorySlug: 'skincare',
    categoryName: 'Skincare',
    image: GENERATED_IMAGES.creams,
    brandIndex: 0,
    basePrice: 3200,
    weightGrams: 240,
    names: [
      'DermaVerve Complete Barrier Restorative Kit',
      'BioBarrier Centella Soothing Recovery Essence',
      'Astra Snail Mucin 96% Hydrating Treatment',
      'DermaVerve Panthenol B5 Calming Mist',
      'BioBarrier Polyglutamic Deep Moisture Drops',
      'Astra AHA/BHA Clarifying Resurfacing Essence',
      'DermaVerve Squalane + Ceramide Lipid Oil',
      'BioBarrier Probiotic Microbiome Pre-Serum',
      'DermaVerve Brightening Glutathione Complex',
      'Astra Green Tea Antioxidant Daily Toner',
    ],
  },
  {
    categorySlug: 'facial-care',
    categoryName: 'Facial Care',
    image: GENERATED_IMAGES.hero,
    brandIndex: 6,
    basePrice: 2400,
    weightGrams: 280,
    names: [
      'BioBarrier Amino Acid Gentle Gel Cleanser',
      'DermaVerve Micellar Thermal Cleansing Water',
      'Astra Mandelic Acid 8% Gentle Exfoliating Toner',
      'BioBarrier Kaolin & Zinc Detoxifying Clay Mask',
      'DermaVerve Hydro-Gel Cryo Sheet Mask Pack (5s)',
      'Apothecary Botanical Enzyme Cleansing Balm',
      'DermaVerve Glycolic 7% Night Resurfacing Pads',
      'BioBarrier Rosewater & Glycerin Hydrating Mist',
      'Astra Charcoal Pore Refining Peel Mask',
      'DermaVerve Ultrasonic Facial Spatula & Gel Duo',
    ],
  },
  {
    categorySlug: 'hair-care',
    categoryName: 'Hair Care',
    image: GENERATED_IMAGES.hair,
    brandIndex: 4,
    basePrice: 3800,
    weightGrams: 320,
    names: [
      'Apothecary Lab Peptide Hair Density Serum',
      'Apothecary Redensyl + Rosemary Scalp Tonic',
      'DermaVerve Keratin Sulfate-Free Repair Shampoo',
      'Apothecary Ceramic Ergonomic Scalp Massager',
      'DermaVerve Biotin & Caffeine Anti-Hairfall Lotion',
      'Apothecary Argan & Marula Silk Hair Elixir',
      'DermaVerve Ketoconazole 1% Clinical Scalp Wash',
      'Apothecary Bond-Building Peptide Leave-In Mask',
      'DermaVerve Saw Palmetto Follicle Support Drops',
      'Apothecary Thermal Heat-Protectant Mist',
    ],
  },
  {
    categorySlug: 'creams-and-lotions',
    categoryName: 'Creams and Lotions',
    image: GENERATED_IMAGES.creams,
    brandIndex: 0,
    basePrice: 2950,
    weightGrams: 260,
    names: [
      'Derma-Hydrate Ceramide Barrier Repair Cream',
      'BioBarrier Urea 10% Roughness Smoothing Lotion',
      'DermaVerve Peptide Firming Eye Contour Cream',
      'BioBarrier Cica-Panthenol Overnight Balm',
      'Astra Oil-Free Gel Cloud Moisturizer',
      'DermaVerve Kojic & Vitamin E Hand Brightening Cream',
      'BioBarrier Colloidal Oatmeal Soothing Body Lotion',
      'DermaVerve Retinyl Palmitate Neck Sculpting Cream',
      'BioBarrier Shea & Niacinamide Body Emulsion',
      'Astra Hyaluronic Aqua-Lock Day Cream',
    ],
  },
  {
    categorySlug: 'acne-treatment',
    categoryName: 'Acne Treatment',
    image: GENERATED_IMAGES.serums,
    brandIndex: 0,
    basePrice: 2250,
    weightGrams: 170,
    names: [
      'DermaVerve Salicylic 2% Pore Clearing Cleanser',
      'BioBarrier Benzoyl Peroxide 2.5% Spot Gel',
      'Astra Hydrocolloid Invisible Pimple Patches (72s)',
      'DermaVerve Azelaic 15% Post-Acne Mark Gel',
      'BioBarrier Zinc + Sulfur Overnight Drying Lotion',
      'Astra Sebum-Control Mattifying Fluid',
      'DermaVerve Adapalene Support Soothing Moisturizer',
      'BioBarrier Tea Tree & Niacinamide Clarifying Toner',
      'DermaVerve LHA Micro-Exfoliating Gel Wash',
      'Astra Salicylic 2% + Centella Blemish Drops',
    ],
  },
  {
    categorySlug: 'sunscreens',
    categoryName: 'Sunscreens',
    image: GENERATED_IMAGES.creams,
    brandIndex: 7,
    basePrice: 2650,
    weightGrams: 190,
    names: [
      'SunShield SPF 50+ Broad Spectrum Zinc Fluid',
      'SunShield Invisible Aqua Gel SPF 50+ PA++++',
      'SunShield Tinted Mineral Matte Sunscreen SPF 50',
      'DermaVerve Hyaluronic Hydrating Sun Cream SPF 50',
      'SunShield Kids & Sensitive Mineral Milk SPF 50+',
      'SunShield Oil-Control Sebum Matte Sunblock SPF 50',
      'SunShield Stick Balm Reapplication SPF 50+',
      'BioBarrier Post-Laser Physical Zinc Shield SPF 50+',
      'SunShield Body Spray Water-Resistant SPF 50',
      'SunShield Tone-Up Niacinamide UV Essence SPF 50+',
    ],
  },
  {
    categorySlug: 'aesthetic-equipment',
    categoryName: 'Aesthetic Equipment',
    image: GENERATED_IMAGES.laser,
    brandIndex: 5,
    basePrice: 185000,
    weightGrams: 18500,
    names: [
      'HydraPulse 7-in-1 Hydro-Dermabrasion Workstation',
      'Derma-Lase RF Fractional Microneedling System',
      'HydraPulse 4D HIFU Lifting & Contouring Console',
      'Derma-Lase Medical LED Phototherapy Dome (PDT)',
      'HydraPulse Cryolipolysis 360 Fat Freezing Unit',
      'Derma-Lase Oxygen Jet Peel & Mesotherapy Tower',
      'HydraPulse Portable Microcurrent Facial Sculptor',
      'Derma-Lase Wood Lamp Digital Skin Analyzer',
      'HydraPulse Electroporation No-Needle Meso Device',
      'Derma-Lase Clinic Autoclave Class-B Sterilizer 23L',
    ],
  },
  {
    categorySlug: 'laser-machines',
    categoryName: 'Laser Machines',
    image: GENERATED_IMAGES.laser,
    brandIndex: 3,
    basePrice: 950000,
    weightGrams: 48000,
    names: [
      'Derma-Lase Triple-Wave 755/808/1064nm Diode Laser',
      'Derma-Lase PicoSecond Tattoo & Pigment Laser Pro',
      'Derma-Lase Fractional CO2 Vaginal & Scar Resurfacing',
      'Derma-Lase ND:YAG Q-Switched Carbon Peel Laser',
      'Derma-Lase Dual-Handpiece SHR OPT IPL System',
      'Derma-Lase 980nm Vascular & Spider Vein Diode',
      'Derma-Lase Titanium Ice-Cooling Diode Workstation',
      'Derma-Lase Long-Pulse Alexandrite Clinical Tower',
    ],
  },
  {
    categorySlug: 'beauty-equipment-accessories',
    categoryName: 'Beauty Equipment Accessories',
    image: GENERATED_IMAGES.hero,
    brandIndex: 5,
    basePrice: 4500,
    weightGrams: 600,
    names: [
      'HydraPulse Hydro-Dermabrasion Spiral Tips (Set of 12)',
      'Derma-Lase 200-1100nm Operator Laser Safety Goggles',
      'HydraPulse Sterile 25-Pin Gold RF Cartridges (Box of 10)',
      'Derma-Lase Clear Ultrasound & IPL Conductive Gel 5L',
      'HydraPulse Hydra Solution Concentrates AS1/SA2/AO3',
      'Derma-Lase Patient Silicone Laser Eye Shields',
      'HydraPulse Diamond Microdermabrasion Wand & 9 Tips',
      'Derma-Lase Cryo Anti-Freeze Membranes (Pack of 20)',
      'HydraPulse Medical Trolley Cart with Lockable Wheels',
      'Derma-Lase Replacement Sapphire Cooling Window Tip',
    ],
  },
];

export function buildSeedProducts(): Array<Omit<Product, 'createdAt' | 'updatedAt'>> {
  const products: Array<Omit<Product, 'createdAt' | 'updatedAt'>> = [];
  let counter = 1;

  for (const group of CATALOG_BLUEPRINTS) {
    const brand = SEED_BRANDS[group.brandIndex] ?? SEED_BRANDS[0];
    group.names.forEach((name, idx) => {
      const id = `prod_${String(counter).padStart(3, '0')}`;
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const sku = `DV-${group.categorySlug.slice(0, 3).toUpperCase()}-${1000 + counter}`;
      const isEquipment =
        group.categorySlug === 'aesthetic-equipment' || group.categorySlug === 'laser-machines';
      const regularPricePkr = isEquipment
        ? group.basePrice + idx * 75000
        : group.basePrice + (idx % 5) * 350;
      const hasDiscount = idx % 3 === 0;
      const discountedPricePkr = hasDiscount ? Math.round(regularPricePkr * 0.88) : undefined;
      const wholesalePricePkr = Math.round(regularPricePkr * 0.72);
      const stock = isEquipment ? 3 + (idx % 6) : 18 + ((idx * 7) % 65);

      products.push({
        id,
        name,
        slug: `${slug}-${counter}`,
        sku,
        barcode: `8964000${String(10000 + counter)}`,
        categorySlug: group.categorySlug,
        categoryName: group.categoryName,
        brandId: brand.id,
        brandName: brand.name,
        description: `${name} is formulated and quality-inspected for dermatology standards across Pakistan. Supplied with batch verification, sealed tamper-evident packaging, and nationwide tracked courier dispatch from our Lahore and Karachi fulfillment centers.`,
        specifications: isEquipment
          ? [
              { label: 'Certification', value: 'ISO 13485 & Medical CE' },
              { label: 'Power Input', value: '220V / 50Hz (Pakistan Grid Ready)' },
              { label: 'Warranty', value: '12 Months Parts & Clinic Training' },
              { label: 'Dispatch', value: 'Insured Freight / Engineer Setup' },
            ]
          : [
              { label: 'Volume / Pack', value: idx % 2 === 0 ? '30ml / 1 fl oz' : '50ml / 1.7 fl oz' },
              { label: 'Skin Suitability', value: 'All Skin Types · Dermatologist Tested' },
              { label: 'Origin', value: brand.originCountry || 'Imported' },
              { label: 'Shelf Life', value: '24 Months Sealed' },
            ],
        images: [group.image],
        regularPricePkr,
        discountedPricePkr,
        wholesalePricePkr,
        stock,
        lowStockThreshold: isEquipment ? 2 : 8,
        variations: isEquipment
          ? [
              { name: 'Standard Clinic Package', sku: `${sku}-STD`, priceDeltaPkr: 0, stock },
              { name: 'Pro + Spare Handpiece', sku: `${sku}-PRO`, priceDeltaPkr: 95000, stock: Math.max(1, stock - 1) },
            ]
          : [
              { name: 'Standard Size', sku: `${sku}-REG`, priceDeltaPkr: 0, stock },
              { name: 'Clinic Value Pack (2x)', sku: `${sku}-2X`, priceDeltaPkr: Math.round(regularPricePkr * 0.8), stock: Math.max(2, Math.floor(stock / 2)) },
            ],
        weightGrams: group.weightGrams,
        isFeatured: idx < 2,
        isNewArrival: idx % 4 === 1,
        isBestSeller: idx % 3 === 0,
        ratingAvg: Number((4.5 + ((counter % 5) * 0.1)).toFixed(1)),
        reviewCount: 4 + (counter % 19),
        seoTitle: `${name} Price in Pakistan | Experts Aesthetic and Services`,
        seoDescription: `Buy ${name} in PKR with authentic warranty and nationwide TCS, Leopards, and M&P delivery across Pakistan.`,
        active: true,
      });

      counter += 1;
    });
  }

  return products;
}
