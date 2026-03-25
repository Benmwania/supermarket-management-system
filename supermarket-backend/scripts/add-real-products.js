const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function addRealProducts() {
  try {
    // First, get the supplier ID
    const supplier = await prisma.supplier.findFirst();
    
    if (!supplier) {
      console.log('❌ No supplier found. Please run db:setup first.');
      return;
    }

    const products = [
      // DAIRY PRODUCTS
      { barcode: '890123456001', name: 'Fresh Milk', description: 'Full cream fresh milk 1L', category: 'Dairy', price: 1.29, cost: 0.85, stock: 45, minStock: 15, unit: 'liter', supplierId: supplier.id },
      { barcode: '890123456002', name: 'Low Fat Milk', description: 'Low fat fresh milk 1L', category: 'Dairy', price: 1.19, cost: 0.80, stock: 40, minStock: 15, unit: 'liter', supplierId: supplier.id },
      { barcode: '890123456003', name: 'Yogurt', description: 'Strawberry yogurt 500g', category: 'Dairy', price: 0.89, cost: 0.55, stock: 60, minStock: 20, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456004', name: 'Cheddar Cheese', description: 'Mild cheddar cheese 250g', category: 'Dairy', price: 2.49, cost: 1.60, stock: 35, minStock: 10, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456005', name: 'Butter', description: 'Salted butter 250g', category: 'Dairy', price: 1.99, cost: 1.20, stock: 42, minStock: 12, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456006', name: 'Eggs', description: 'Large eggs 12 pcs', category: 'Dairy', price: 2.99, cost: 1.80, stock: 85, minStock: 25, unit: 'tray', supplierId: supplier.id },
      
      // BAKERY PRODUCTS
      { barcode: '890123456007', name: 'White Bread', description: 'Fresh white bread loaf', category: 'Bakery', price: 1.49, cost: 0.70, stock: 38, minStock: 12, unit: 'loaf', supplierId: supplier.id },
      { barcode: '890123456008', name: 'Whole Wheat Bread', description: 'Healthy whole wheat bread', category: 'Bakery', price: 1.69, cost: 0.85, stock: 32, minStock: 10, unit: 'loaf', supplierId: supplier.id },
      { barcode: '890123456009', name: 'Croissant', description: 'Butter croissant', category: 'Bakery', price: 0.99, cost: 0.45, stock: 50, minStock: 15, unit: 'piece', supplierId: supplier.id },
      { barcode: '890123456010', name: 'Chocolate Cake', description: 'Rich chocolate cake slice', category: 'Bakery', price: 2.49, cost: 1.10, stock: 25, minStock: 8, unit: 'slice', supplierId: supplier.id },
      
      // MEAT PRODUCTS
      { barcode: '890123456011', name: 'Chicken Breast', description: 'Boneless chicken breast 500g', category: 'Meat', price: 4.99, cost: 3.20, stock: 28, minStock: 10, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456012', name: 'Beef Mince', description: 'Lean beef mince 500g', category: 'Meat', price: 5.49, cost: 3.80, stock: 32, minStock: 12, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456013', name: 'Pork Chops', description: 'Fresh pork chops 500g', category: 'Meat', price: 4.79, cost: 3.00, stock: 25, minStock: 8, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456014', name: 'Sausages', description: 'Beef sausages 8 pcs', category: 'Meat', price: 3.49, cost: 2.10, stock: 45, minStock: 15, unit: 'pack', supplierId: supplier.id },
      
      // GRAINS & RICE
      { barcode: '890123456015', name: 'Basmati Rice', description: 'Premium basmati rice 5kg', category: 'Grains', price: 8.99, cost: 6.50, stock: 55, minStock: 15, unit: 'bag', supplierId: supplier.id },
      { barcode: '890123456016', name: 'White Rice', description: 'Long grain white rice 5kg', category: 'Grains', price: 6.49, cost: 4.20, stock: 48, minStock: 12, unit: 'bag', supplierId: supplier.id },
      { barcode: '890123456017', name: 'Brown Rice', description: 'Healthy brown rice 2kg', category: 'Grains', price: 3.99, cost: 2.50, stock: 42, minStock: 10, unit: 'bag', supplierId: supplier.id },
      { barcode: '890123456018', name: 'Wheat Flour', description: 'All purpose flour 2kg', category: 'Grains', price: 2.49, cost: 1.40, stock: 65, minStock: 20, unit: 'bag', supplierId: supplier.id },
      { barcode: '890123456019', name: 'Pasta', description: 'Spaghetti pasta 500g', category: 'Grains', price: 1.29, cost: 0.75, stock: 72, minStock: 25, unit: 'pack', supplierId: supplier.id },
      
      // BEVERAGES
      { barcode: '890123456020', name: 'Coca Cola', description: 'Carbonated drink 2L', category: 'Beverages', price: 1.99, cost: 1.10, stock: 120, minStock: 30, unit: 'bottle', supplierId: supplier.id },
      { barcode: '890123456021', name: 'Orange Juice', description: 'Fresh orange juice 1L', category: 'Beverages', price: 2.49, cost: 1.40, stock: 55, minStock: 15, unit: 'carton', supplierId: supplier.id },
      { barcode: '890123456022', name: 'Apple Juice', description: 'Pure apple juice 1L', category: 'Beverages', price: 2.49, cost: 1.40, stock: 52, minStock: 15, unit: 'carton', supplierId: supplier.id },
      { barcode: '890123456023', name: 'Mineral Water', description: 'Spring water 1.5L', category: 'Beverages', price: 0.89, cost: 0.40, stock: 200, minStock: 50, unit: 'bottle', supplierId: supplier.id },
      { barcode: '890123456024', name: 'Coffee', description: 'Ground coffee 250g', category: 'Beverages', price: 3.99, cost: 2.20, stock: 38, minStock: 10, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456025', name: 'Tea Bags', description: 'Black tea 100 bags', category: 'Beverages', price: 2.29, cost: 1.30, stock: 62, minStock: 20, unit: 'box', supplierId: supplier.id },
      
      // SNACKS
      { barcode: '890123456026', name: 'Potato Chips', description: 'Classic salted chips 150g', category: 'Snacks', price: 1.49, cost: 0.80, stock: 85, minStock: 25, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456027', name: 'Doritos', description: 'Nacho cheese chips 200g', category: 'Snacks', price: 2.29, cost: 1.30, stock: 70, minStock: 20, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456028', name: 'Cookies', description: 'Chocolate chip cookies 200g', category: 'Snacks', price: 1.99, cost: 1.00, stock: 58, minStock: 15, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456029', name: 'Chocolate Bar', description: 'Milk chocolate 100g', category: 'Snacks', price: 1.29, cost: 0.70, stock: 95, minStock: 30, unit: 'bar', supplierId: supplier.id },
      { barcode: '890123456030', name: 'Nuts Mix', description: 'Mixed nuts 200g', category: 'Snacks', price: 3.49, cost: 2.00, stock: 48, minStock: 12, unit: 'pack', supplierId: supplier.id },
      
      // FRUITS & VEGETABLES
      { barcode: '890123456031', name: 'Apples', description: 'Fresh red apples 1kg', category: 'Fruits', price: 2.99, cost: 1.80, stock: 60, minStock: 20, unit: 'kg', supplierId: supplier.id },
      { barcode: '890123456032', name: 'Bananas', description: 'Ripe bananas 1kg', category: 'Fruits', price: 1.49, cost: 0.80, stock: 75, minStock: 25, unit: 'kg', supplierId: supplier.id },
      { barcode: '890123456033', name: 'Oranges', description: 'Sweet oranges 1kg', category: 'Fruits', price: 1.99, cost: 1.10, stock: 68, minStock: 20, unit: 'kg', supplierId: supplier.id },
      { barcode: '890123456034', name: 'Tomatoes', description: 'Fresh tomatoes 1kg', category: 'Vegetables', price: 1.29, cost: 0.70, stock: 55, minStock: 15, unit: 'kg', supplierId: supplier.id },
      { barcode: '890123456035', name: 'Onions', description: 'Red onions 1kg', category: 'Vegetables', price: 0.99, cost: 0.50, stock: 82, minStock: 25, unit: 'kg', supplierId: supplier.id },
      { barcode: '890123456036', name: 'Potatoes', description: 'Irish potatoes 2kg', category: 'Vegetables', price: 2.49, cost: 1.40, stock: 70, minStock: 20, unit: 'bag', supplierId: supplier.id },
      
      // HOUSEHOLD
      { barcode: '890123456037', name: 'Dish Soap', description: 'Lemon dish washing liquid 500ml', category: 'Household', price: 1.99, cost: 1.10, stock: 65, minStock: 15, unit: 'bottle', supplierId: supplier.id },
      { barcode: '890123456038', name: 'Laundry Detergent', description: 'Powder detergent 1kg', category: 'Household', price: 3.49, cost: 2.00, stock: 52, minStock: 12, unit: 'box', supplierId: supplier.id },
      { barcode: '890123456039', name: 'Toilet Paper', description: 'Soft toilet paper 12 rolls', category: 'Household', price: 5.99, cost: 3.50, stock: 48, minStock: 10, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456040', name: 'Paper Towels', description: 'Absorbent paper towels 6 rolls', category: 'Household', price: 4.49, cost: 2.50, stock: 45, minStock: 10, unit: 'pack', supplierId: supplier.id },
      
      // PERSONAL CARE
      { barcode: '890123456041', name: 'Shampoo', description: 'Anti-dandruff shampoo 400ml', category: 'Personal Care', price: 3.99, cost: 2.20, stock: 55, minStock: 12, unit: 'bottle', supplierId: supplier.id },
      { barcode: '890123456042', name: 'Toothpaste', description: 'Whitening toothpaste 150g', category: 'Personal Care', price: 2.29, cost: 1.20, stock: 72, minStock: 20, unit: 'tube', supplierId: supplier.id },
      { barcode: '890123456043', name: 'Soap Bar', description: 'Moisturizing soap 4 pack', category: 'Personal Care', price: 2.49, cost: 1.30, stock: 88, minStock: 25, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456044', name: 'Deodorant', description: 'Fresh scent deodorant 50ml', category: 'Personal Care', price: 2.99, cost: 1.60, stock: 62, minStock: 15, unit: 'bottle', supplierId: supplier.id },
      
      // BABY PRODUCTS
      { barcode: '890123456045', name: 'Baby Diapers', description: 'Size M diapers 30 pcs', category: 'Baby', price: 8.99, cost: 5.50, stock: 42, minStock: 10, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456046', name: 'Baby Wipes', description: 'Alcohol-free wipes 80 pcs', category: 'Baby', price: 2.49, cost: 1.30, stock: 58, minStock: 15, unit: 'pack', supplierId: supplier.id },
      { barcode: '890123456047', name: 'Baby Formula', description: 'Infant formula 900g', category: 'Baby', price: 18.99, cost: 12.00, stock: 35, minStock: 8, unit: 'can', supplierId: supplier.id },
      
      // PET FOOD
      { barcode: '890123456048', name: 'Dog Food', description: 'Dry dog food 2kg', category: 'Pet', price: 7.99, cost: 4.50, stock: 48, minStock: 10, unit: 'bag', supplierId: supplier.id },
      { barcode: '890123456049', name: 'Cat Food', description: 'Wet cat food 12 cans', category: 'Pet', price: 9.99, cost: 6.00, stock: 42, minStock: 10, unit: 'pack', supplierId: supplier.id }
    ];

    let addedCount = 0;
    let existingCount = 0;

    for (const product of products) {
      const existing = await prisma.product.findUnique({
        where: { barcode: product.barcode }
      });
      
      if (!existing) {
        await prisma.product.create({ data: product });
        addedCount++;
        console.log(`✅ Added: ${product.name}`);
      } else {
        existingCount++;
        console.log(`⏭️ Already exists: ${product.name}`);
      }
    }
    
    console.log('\n📊 Summary:');
    console.log(`✅ ${addedCount} new products added`);
    console.log(`⏭️ ${existingCount} products already existed`);
    console.log(`📦 Total products in database: ${products.length}`);
    
  } catch (error) {
    console.error('❌ Error adding products:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addRealProducts();