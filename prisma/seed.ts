import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Starting database seeding...');

  // Clear existing data (in correct order due to foreign keys)
  await prisma.booking.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.vehicleType.deleteMany();
  await prisma.user.deleteMany();

  console.log('🗑️  Cleared existing data');

  // Create Vehicle Types
  const vehicleTypes = await Promise.all([
    // Car types (4 wheels)
    prisma.vehicleType.create({
      data: {
        name: 'Hatchback',
        wheels: 4,
      },
    }),
    prisma.vehicleType.create({
      data: {
        name: 'SUV',
        wheels: 4,
      },
    }),
    prisma.vehicleType.create({
      data: {
        name: 'Sedan',
        wheels: 4,
      },
    }),
    // Bike type (2 wheels)
    prisma.vehicleType.create({
      data: {
        name: 'Cruiser',
        wheels: 2,
      },
    }),
  ]);

  console.log(
    '✅ Created vehicle types:',
    vehicleTypes.map((vt) => vt.name).join(', ')
  );

  // Create Vehicles for each type
  const vehicles = await Promise.all([
    // Hatchback vehicles
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[0].id, // Hatchback
        model_name: 'Maruti Swift VXI',
        registration_number: 'GJ01AB1234',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[0].id, // Hatchback
        model_name: 'Hyundai i20 Sportz',
        registration_number: 'GJ01CD5678',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[0].id, // Hatchback
        model_name: 'Tata Altroz XZ',
        registration_number: 'GJ01EF9012',
        is_active: true,
      },
    }),

    // SUV vehicles
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[1].id, // SUV
        model_name: 'Mahindra XUV500 W8',
        registration_number: 'GJ01GH3456',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[1].id, // SUV
        model_name: 'Tata Harrier XZ+',
        registration_number: 'GJ01IJ7890',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[1].id, // SUV
        model_name: 'Hyundai Creta SX',
        registration_number: 'GJ01KL2345',
        is_active: true,
      },
    }),

    // Sedan vehicles
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[2].id, // Sedan
        model_name: 'Honda City VX',
        registration_number: 'GJ01MN6789',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[2].id, // Sedan
        model_name: 'Maruti Ciaz Alpha',
        registration_number: 'GJ01OP0123',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[2].id, // Sedan
        model_name: 'Hyundai Verna SX',
        registration_number: 'GJ01QR4567',
        is_active: true,
      },
    }),

    // Cruiser bikes
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[3].id, // Cruiser
        model_name: 'Royal Enfield Classic 350',
        registration_number: 'GJ01ST8901',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[3].id, // Cruiser
        model_name: 'Bajaj Avenger Cruise 220',
        registration_number: 'GJ01UV2345',
        is_active: true,
      },
    }),
    prisma.vehicle.create({
      data: {
        type_id: vehicleTypes[3].id, // Cruiser
        model_name: "Honda H'ness CB350",
        registration_number: 'GJ01WX6789',
        is_active: true,
      },
    }),
  ]);

  console.log('✅ Created vehicles:', vehicles.length);

  // Create sample users
  const users = await Promise.all([
    prisma.user.create({
      data: {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        phone: '+91-9876543210',
      },
    }),
    prisma.user.create({
      data: {
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane.smith@example.com',
        phone: '+91-9876543211',
      },
    }),
    prisma.user.create({
      data: {
        first_name: 'Alice',
        last_name: 'Johnson',
        email: 'alice.johnson@example.com',
        phone: '+91-9876543212',
      },
    }),
  ]);

  console.log('✅ Created sample users:', users.length);

  // Create some sample bookings (for testing)
  const bookings = await Promise.all([
    prisma.booking.create({
      data: {
        user_id: users[0].id,
        vehicle_id: vehicles[0].id, // Maruti Swift
        start_date: new Date('2025-10-01'),
        end_date: new Date('2025-10-05'),
        status: 'CONFIRMED',
      },
    }),
    prisma.booking.create({
      data: {
        user_id: users[1].id,
        vehicle_id: vehicles[9].id, // Royal Enfield Classic 350
        start_date: new Date('2025-10-10'),
        end_date: new Date('2025-10-15'),
        status: 'CONFIRMED',
      },
    }),
  ]);

  console.log('✅ Created sample bookings:', bookings.length);

  console.log('🎉 Database seeding completed successfully!');

  // Print summary
  console.log('\n📊 Seeding Summary:');
  console.log(`- Vehicle Types: ${vehicleTypes.length}`);
  console.log(`- Vehicles: ${vehicles.length}`);
  console.log(`- Users: ${users.length}`);
  console.log(`- Bookings: ${bookings.length}`);

  console.log('\n🚗 Vehicle Types Created:');
  vehicleTypes.forEach((vt) => {
    const vehicleCount = vehicles.filter((v) => v.type_id === vt.id).length;
    console.log(`- ${vt.name} (${vt.wheels} wheels): ${vehicleCount} vehicles`);
  });
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
