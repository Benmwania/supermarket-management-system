const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function setupDatabase() {
  try {
    console.log('🌱 Starting database setup...');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const admin = await prisma.user.upsert({
      where: { email: 'admin@supermarket.com' },
      update: {},
      create: {
        email: 'admin@supermarket.com',
        password: hashedPassword,
        name: 'Admin User',
        role: 'ADMIN',
        isActive: true
      }
    });

    console.log('✅ Admin user created:', admin.email);

    // Create sample categories
    const categories = ['Dairy', 'Bakery', 'Meat', 'Grains', 'Beverages', 'Snacks', 'Fruits'];
    for (const cat of categories) {
      await prisma.category.upsert({
        where: { name: cat },
        update: {},
        create: { name: cat }
      });
    }
    console.log('✅ Categories created');

    // Create sample supplier
    const supplier = await prisma.supplier.upsert({
      where: { code: 'SUP001' },
      update: {},
      create: {
        name: 'Global Distributors Inc.',
        code: 'SUP001',
        email: 'contact@globaldist.com',
        phone: '+1234567890',
        address: '123 Business Ave, City, Country'
      }
    });
    console.log('✅ Sample supplier created');

    console.log('🎉 Database setup completed!');
  } catch (error) {
    console.error('❌ Database setup failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupDatabase();