import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_BLOGS = [
  {
    title: "GINGER HONEY",
    subtitle: "The Energizer",
    description:
      "This blend is perfect for soothing sore throats, improving digestion, and warming the body. The bold combination of ginger and raw honey provides an energizing start to the day.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/Ginger+honey.png",
    redirectionLink: "/products",
    order: 1,
  },
  {
    title: "GULKAND HONEY",
    subtitle: "The Cooling Ritual",
    description:
      "A gentle fusion of rose petal preserve and raw honey. Gulkand naturally cools the system and supports digestion. Savor it as a calming evening ritual to promote tranquility.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/gulkand+honey.png",
    redirectionLink: "/products",
    order: 2,
  },
  {
    title: "CAVITY HONEY",
    subtitle: "Oral Defense",
    description:
      "Supports oral hygiene through selected ingredients. Perfect for oil pulling or daily use, promoting gum health and helping prevent tooth decay naturally.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/cavity+honey.png",
    redirectionLink: "/products",
    order: 3,
  },
  {
    title: "LEMON HONEY",
    subtitle: "Immunity Spark",
    description:
      "Combining the freshness of lemon with the richness of raw honey. Perfect for boosting immunity and providing natural energy. A citrus twist for your morning tea.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/Lemon+honey.png",
    redirectionLink: "/products",
    order: 4,
  },
  {
    title: "TURMERIC HONEY",
    subtitle: "Golden Healer",
    description:
      "Known for its anti-inflammatory properties, turmeric honey is perfect for joint health and overall wellness. A perfect natural remedy for your body's defense system.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/turmeric+honey.png",
    redirectionLink: "/products",
    order: 5,
  },
  {
    title: "CINNAMON HONEY",
    subtitle: "Metabolic Balance",
    description:
      "Warm and aromatic, cinnamon honey helps with blood sugar balance and adds a delightful spice to your daily wellness routine.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/cinnamon+honey.png",
    redirectionLink: "/products",
    order: 6,
  },
  {
    title: "MULTIFLORAL HONEY",
    subtitle: "Nature's Bouquet",
    description:
      "A blend of multiple flower nectars, offering diverse nutritional benefits. Perfect for those who want comprehensive wellness support from nature's bounty.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/multifloral+honey.png",
    redirectionLink: "/products",
    order: 7,
  },
  {
    title: "EUCALYPTUS HONEY",
    subtitle: "Breath of Life",
    description:
      "Perfect for respiratory support and clear breathing. This soothing blend is ideal for seasonal wellness and maintaining healthy airways naturally.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/eucalyptus+honey.png",
    redirectionLink: "/products",
    order: 8,
  },
  {
    title: "HIBISCUS HONEY",
    subtitle: "Heart Health",
    description:
      "Vibrant and energizing, hibiscus honey supports heart health and provides natural antioxidants. A delicious way to care for your cardiovascular wellness.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/Hibiscus+honey+.png",
    redirectionLink: "/products",
    order: 9,
  },
  {
    title: "APPLE CIDER HONEY",
    subtitle: "Detox Blend",
    description:
      "Combining apple cider vinegar with raw honey, this blend supports digestion and detoxification. A powerful wellness tonic for daily use.",
    imageUrl:
      "https://futurenature.s3.ap-south-1.amazonaws.com/blogs/Apple+cider+honey+.png",
    redirectionLink: "/products",
    order: 10,
  },
];

async function seed() {
  console.log("Seeding initial blogs...");
  const count = await (prisma as any).blog.count();
  if (count > 0) {
    console.log(`Already have ${count} blogs in database. Skipping seed.`);
    return;
  }

  for (const item of SEED_BLOGS) {
    await (prisma as any).blog.create({
      data: item,
    });
    console.log(`Created: ${item.title}`);
  }
  console.log("Seeding complete!");
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
