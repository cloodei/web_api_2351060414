import { db, doctor_schedules, appointments, doctors, patients } from ".";

console.log("🌱 Seeding database...\n");
const hashPassword = async (password: string): Promise<string> => {
  return await Bun.password.hash(password, {
    algorithm: "bcrypt",
    cost: 10,
  });
};

async function seed() {
  try {
    console.log("🗑️  Clearing existing data...");
    await db.delete(doctor_schedules);
    await db.delete(appointments);
    await db.delete(doctors);
    await db.delete(patients);
    console.log("✅ Cleared existing data\n");
    console.log("👥 Seeding 5 patients...");

    const patientsData = [
      {
        email: "nguyen.van.a@email.com",
        password: await hashPassword("password123"),
        full_name: "Nguyễn Văn A",
        phone_number: "0901234567",
        date_of_birth: "1990-05-15",
        gender: "male",
        address: "123 Nguyễn Huệ, Quận 1, TP.HCM",
        blood_type: "A",
        emergency_contact: "0909876543",
      },
      {
        email: "tran.thi.b@email.com",
        password: await hashPassword("password123"),
        full_name: "Trần Thị B",
        phone_number: "0912345678",
        date_of_birth: "1985-08-22",
        gender: "female",
        address: "456 Lê Lợi, Quận 3, TP.HCM",
        blood_type: "B",
        emergency_contact: "0918765432",
      },
      {
        email: "le.van.c@email.com",
        password: await hashPassword("password123"),
        full_name: "Lê Văn C",
        phone_number: "0923456789",
        date_of_birth: "1978-12-01",
        gender: "male",
        address: "789 Trần Hưng Đạo, Quận 5, TP.HCM",
        blood_type: "O",
        emergency_contact: "0927654321",
      },
      {
        email: "pham.thi.d@email.com",
        password: await hashPassword("password123"),
        full_name: "Phạm Thị D",
        phone_number: "0934567890",
        date_of_birth: "1995-03-10",
        gender: "female",
        address: "321 Võ Văn Tần, Quận 3, TP.HCM",
        blood_type: "AB",
        emergency_contact: "0936543210",
      },
      {
        email: "hoang.van.e@email.com",
        password: await hashPassword("password123"),
        full_name: "Hoàng Văn E",
        phone_number: "0945678901",
        date_of_birth: "2000-07-25",
        gender: "male",
        address: "654 Điện Biên Phủ, Quận Bình Thạnh, TP.HCM",
        blood_type: "A",
        emergency_contact: "0945432109",
      },
    ];

    await db.insert(patients).values(patientsData);
    console.log("✅ Seeded 5 patients");

    console.log("\n👨‍⚕️ Seeding 8 doctors...");

    const doctorsData = [
      {
        email: "dr.nguyen.cardio@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Nguyễn Minh Tâm",
        phone_number: "0901111111",
        specialization: "Cardiology",
        qualification: "Tiến sĩ Y khoa - Đại học Y Dược TP.HCM",
        experience: 15,
        consultation_fee: 500000,
        rating: 4.8,
        is_active: true,
      },
      {
        email: "dr.tran.derma@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Trần Thị Lan",
        phone_number: "0902222222",
        specialization: "Dermatology",
        qualification: "Thạc sĩ Da liễu - Đại học Y Hà Nội",
        experience: 10,
        consultation_fee: 400000,
        rating: 4.6,
        is_active: true,
      },
      {
        email: "dr.le.pedia@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Lê Hoàng Nam",
        phone_number: "0903333333",
        specialization: "Pediatrics",
        qualification: "Bác sĩ Nhi khoa - Đại học Y Dược TP.HCM",
        experience: 8,
        consultation_fee: 350000,
        rating: 4.9,
        is_active: true,
      },
      {
        email: "dr.pham.ortho@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Phạm Văn Đức",
        phone_number: "0904444444",
        specialization: "Orthopedics",
        qualification: "Tiến sĩ Chấn thương Chỉnh hình - Đại học Y Hà Nội",
        experience: 20,
        consultation_fee: 600000,
        rating: 4.7,
        is_active: true,
      },
      {
        email: "dr.hoang.general@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Hoàng Thị Mai",
        phone_number: "0905555555",
        specialization: "General",
        qualification: "Bác sĩ Đa khoa - Đại học Y Dược Cần Thơ",
        experience: 5,
        consultation_fee: 250000,
        rating: 4.5,
        is_active: true,
      },
      {
        email: "dr.vu.cardio@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Vũ Quang Huy",
        phone_number: "0906666666",
        specialization: "Cardiology",
        qualification: "Tiến sĩ Tim mạch - Đại học Y Tokyo",
        experience: 18,
        consultation_fee: 700000,
        rating: 4.9,
        is_active: true,
      },
      {
        email: "dr.do.pedia@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Đỗ Thanh Hằng",
        phone_number: "0907777777",
        specialization: "Pediatrics",
        qualification: "Thạc sĩ Nhi khoa - Đại học Y Dược TP.HCM",
        experience: 12,
        consultation_fee: 400000,
        rating: 4.7,
        is_active: true,
      },
      {
        email: "dr.bui.general@hospital.com",
        password: await hashPassword("doctor123"),
        full_name: "BS. Bùi Văn Long",
        phone_number: "0908888888",
        specialization: "General",
        qualification: "Bác sĩ Đa khoa - Đại học Y Dược Huế",
        experience: 7,
        consultation_fee: 280000,
        rating: 4.4,
        is_active: false, // One inactive doctor
      },
    ];

    await db.insert(doctors).values(doctorsData);
    console.log("✅ Seeded 8 doctors");
    console.log("\n📅 Seeding doctor schedules...");

    for (let doctorId = 1; doctorId <= 8; doctorId++) {
      for (let day = 1; day <= 5; day++) {
        await db.insert(doctor_schedules).values({
          doctor_id: doctorId,
          day_of_week: day,
          start_time: "08:00",
          end_time: "12:00",
          is_available: true,
        });
        await db.insert(doctor_schedules).values({
          doctor_id: doctorId,
          day_of_week: day,
          start_time: "13:00",
          end_time: "17:00",
          is_available: true,
        });
      }

      await db.insert(doctor_schedules).values({
        doctor_id: doctorId,
        day_of_week: 6,
        start_time: "08:00",
        end_time: "12:00",
        is_available: true,
      });

      await db.insert(doctor_schedules).values({
        doctor_id: doctorId,
        day_of_week: 7,
        start_time: "08:00",
        end_time: "12:00",
        is_available: false,
      });
    }
    console.log("✅ Seeded doctor schedules for 8 doctors");
    console.log("\n📋 Seeding 12 appointments...");

    const appointmentsData = [
      {
        patient_id: 1,
        doctor_id: 1,
        appointment_date: new Date("2025-12-28"),
        appointment_time: "09:00",
        reason: "Kiểm tra tim mạch định kỳ",
        status: "scheduled",
        diagnosis: null,
        prescription: null,
        notes: "Bệnh nhân có tiền sử cao huyết áp",
      },
      {
        patient_id: 2,
        doctor_id: 2,
        appointment_date: new Date("2025-12-28"),
        appointment_time: "10:00",
        reason: "Khám da liễu - nổi mẩn đỏ",
        status: "scheduled",
        diagnosis: null,
        prescription: null,
        notes: null,
      },
      {
        patient_id: 3,
        doctor_id: 3,
        appointment_date: new Date("2025-12-28"),
        appointment_time: "14:00",
        reason: "Khám sức khỏe cho trẻ",
        status: "scheduled",
        diagnosis: null,
        prescription: null,
        notes: "Trẻ 5 tuổi, tiêm chủng định kỳ",
      },
      {
        patient_id: 4,
        doctor_id: 4,
        appointment_date: new Date("2025-12-29"),
        appointment_time: "08:00",
        reason: "Đau lưng kéo dài",
        status: "confirmed",
        diagnosis: null,
        prescription: null,
        notes: "Đau từ 2 tuần nay",
      },
      {
        patient_id: 5,
        doctor_id: 5,
        appointment_date: new Date("2025-12-29"),
        appointment_time: "09:00",
        reason: "Khám tổng quát",
        status: "confirmed",
        diagnosis: null,
        prescription: null,
        notes: null,
      },
      {
        patient_id: 1,
        doctor_id: 6,
        appointment_date: new Date("2025-12-30"),
        appointment_time: "10:00",
        reason: "Tái khám tim mạch",
        status: "confirmed",
        diagnosis: null,
        prescription: null,
        notes: "Theo dõi sau điều trị",
      },
      {
        patient_id: 2,
        doctor_id: 7,
        appointment_date: new Date("2025-12-20"),
        appointment_time: "08:00",
        reason: "Khám sức khỏe trẻ em",
        status: "completed",
        diagnosis: "Sức khỏe tốt, phát triển bình thường",
        prescription: "Vitamin D3, Canxi",
        notes: "Tái khám sau 3 tháng",
      },
      {
        patient_id: 3,
        doctor_id: 1,
        appointment_date: new Date("2025-12-18"),
        appointment_time: "14:00",
        reason: "Đau ngực, khó thở",
        status: "completed",
        diagnosis: "Rối loạn nhịp tim nhẹ",
        prescription: "Thuốc điều hòa nhịp tim",
        notes: "Cần theo dõi thêm, tái khám sau 1 tuần",
      },
      {
        patient_id: 4,
        doctor_id: 2,
        appointment_date: new Date("2025-12-15"),
        appointment_time: "09:00",
        reason: "Mụn trứng cá",
        status: "completed",
        diagnosis: "Mụn trứng cá độ 2",
        prescription: "Kem bôi Adapalene, Sữa rửa mặt Cetaphil",
        notes: "Tái khám sau 1 tháng",
      },
      {
        patient_id: 5,
        doctor_id: 3,
        appointment_date: new Date("2025-12-22"),
        appointment_time: "10:00",
        reason: "Khám ho kéo dài",
        status: "cancelled",
        diagnosis: null,
        prescription: null,
        notes: "Bệnh nhân hủy do bận việc",
      },
      {
        patient_id: 1,
        doctor_id: 4,
        appointment_date: new Date("2025-12-19"),
        appointment_time: "15:00",
        reason: "Đau khớp gối",
        status: "no_show",
        diagnosis: null,
        prescription: null,
        notes: "Bệnh nhân không đến khám",
      },
      {
        patient_id: 2,
        doctor_id: 5,
        appointment_date: new Date("2025-12-31"),
        appointment_time: "11:00",
        reason: "Khám sức khỏe cuối năm",
        status: "scheduled",
        diagnosis: null,
        prescription: null,
        notes: null,
      },
    ];

    await db.insert(appointments).values(appointmentsData);
    console.log("✅ Seeded 12 appointments");

    console.log("\n🎉 Database seeding completed successfully!");
    console.log("\n📊 Summary:");
    console.log("   - 5 patients");
    console.log("   - 8 doctors");
    console.log("   - 12 appointments");
    console.log("   - Doctor schedules for each doctor (Mon-Sun)");
  }
  catch (error) {
    console.error("❌ Seeding failed:", error);
    throw error;
  }
}

await seed();
