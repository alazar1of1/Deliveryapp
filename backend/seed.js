require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');

const sampleCategories = [
  {
    name: 'Fresh Groceries',
    description: 'Farm-fresh fruits, vegetables, dairy, and pantry essentials.',
  },
  {
    name: 'Hot Meals',
    description: 'Freshly prepared meals delivered warm right to your door.',
  },
  {
    name: 'Beverages',
    description: 'Artisan coffees, juices, smoothies, and refreshing drinks.',
  },
  {
    name: 'Electronics & Accessories',
    description: 'Everyday chargers, audio gear, and tech accessories.',
  },
  {
    name: 'Pharmacy & Care',
    description: 'Health essentials, personal care, and wellness kits.',
  },
];

const seedDatabaseIfEmpty = async () => {
  const existingUsers = await User.countDocuments();
  if (existingUsers === 0) {
    await User.create([
      {
        name: 'Admin Manager',
        email: 'admin@swiftdrop.com',
        phone: '+1 555 010 1000',
        password: 'password123',
        role: 'admin',
      },
      {
        name: 'Marcus Rivera',
        email: 'delivery1@swiftdrop.com',
        phone: '+1 555 010 2001',
        password: 'password123',
        role: 'delivery',
      },
      {
        name: 'Elena Brooks',
        email: 'delivery2@swiftdrop.com',
        phone: '+1 555 010 2002',
        password: 'password123',
        role: 'delivery',
      },
      {
        name: 'Daniel Carter',
        email: 'customer@swiftdrop.com',
        phone: '+1 555 010 3001',
        password: 'password123',
        role: 'customer',
      },
    ]);
  }

  let categories = await Category.find();
  if (categories.length === 0) {
    categories = await Category.insertMany(sampleCategories);
  }

  const categoryByName = {};
  for (const cat of categories) {
    categoryByName[cat.name] = cat._id;
  }

  const existingProducts = await Product.countDocuments();
  if (existingProducts === 0) {
    await Product.insertMany([
      {
        name: 'Organic Harvest Box',
        description:
          'Curated weekly box with crisp greens, ripe tomatoes, avocados, and seasonal orchard fruit.',
        price: 24.99,
        stock: 30,
        category: categoryByName['Fresh Groceries'],
        image: '/images/products/groceries.svg',
      },
      {
        name: 'Artisan Sourdough & Spreads',
        description:
          'Freshly baked crusty sourdough loaf paired with whipped herb butter and local honey.',
        price: 12.5,
        stock: 25,
        category: categoryByName['Fresh Groceries'],
        image: '/images/products/bakery.svg',
      },
      {
        name: 'Herb Grilled Chicken Bowl',
        description:
          'Warm jasmine rice bowl topped with flame-grilled chicken, roasted veggies, and garlic tahini.',
        price: 14.95,
        stock: 40,
        category: categoryByName['Hot Meals'],
        image: '/images/products/meal.svg',
      },
      {
        name: 'Wood-Fired Margherita Pizza',
        description:
          'Hand-stretched dough with San Marzano tomato sauce, fresh mozzarella, and sweet basil.',
        price: 16.5,
        stock: 22,
        category: categoryByName['Hot Meals'],
        image: '/images/products/pizza.svg',
      },
      {
        name: 'Cold Brew & Citrus Pack',
        description:
          'Four-pack of smooth slow-steeped cold brew coffee alongside two cold-pressed orange juices.',
        price: 15.0,
        stock: 35,
        category: categoryByName['Beverages'],
        image: '/images/products/beverages.svg',
      },
      {
        name: 'Fast-Charge USB-C Power Bank',
        description:
          'Compact 10,000mAh portable charger with 20W USB-C power delivery for phones and tablets.',
        price: 29.99,
        stock: 18,
        category: categoryByName['Electronics & Accessories'],
        image: '/images/products/electronics.svg',
      },
      {
        name: 'Daily Wellness Care Kit',
        description:
          'Essential first-aid bandages, digital thermometer, vitamin C sachets, and hand sanitizer.',
        price: 19.5,
        stock: 28,
        category: categoryByName['Pharmacy & Care'],
        image: '/images/products/pharmacy.svg',
      },
    ]);
  }
};

if (require.main === module) {
  connectDB()
    .then(async () => {
      await seedDatabaseIfEmpty();
      console.log('Database seeded successfully');
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err.message);
      process.exit(1);
    });
}

module.exports = { seedDatabaseIfEmpty };
