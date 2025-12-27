class Doctor {
  final int id;
  final String email;
  final String fullName;
  final String? phoneNumber;
  final String specialization;
  final String? qualification;
  final int experience;
  final double consultationFee;
  final double rating;
  final bool isActive;
  final DateTime createdAt;
  final DateTime updatedAt;
  final List<DoctorSchedule>? schedules;

  Doctor({
    required this.id,
    required this.email,
    required this.fullName,
    this.phoneNumber,
    required this.specialization,
    this.qualification,
    required this.experience,
    required this.consultationFee,
    required this.rating,
    required this.isActive,
    required this.createdAt,
    required this.updatedAt,
    this.schedules,
  });

  factory Doctor.fromJson(Map<String, dynamic> json) {
    return Doctor(
      id: json['id'] ?? 0,
      email: json['email'] ?? '',
      fullName: json['full_name'] ?? '',
      phoneNumber: json['phone_number'],
      specialization: json['specialization'] ?? '',
      qualification: json['qualification'],
      experience: json['experience'] ?? 0,
      consultationFee: (json['consultation_fee'] ?? 0).toDouble(),
      rating: (json['rating'] ?? 0).toDouble(),
      isActive: json['is_active'] ?? true,
      createdAt: DateTime.tryParse(json['created_at'] ?? '') ?? DateTime.now(),
      updatedAt: DateTime.tryParse(json['updated_at'] ?? '') ?? DateTime.now(),
      schedules: json['schedules'] != null
          ? (json['schedules'] as List)
              .map((s) => DoctorSchedule.fromJson(s))
              .toList()
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'full_name': fullName,
      'phone_number': phoneNumber,
      'specialization': specialization,
      'qualification': qualification,
      'experience': experience,
      'consultation_fee': consultationFee,
      'rating': rating,
      'is_active': isActive,
    };
  }

  String get specializationDisplay {
    switch (specialization) {
      case 'Cardiology':
        return 'Tim mạch';
      case 'Dermatology':
        return 'Da liễu';
      case 'Pediatrics':
        return 'Nhi khoa';
      case 'Orthopedics':
        return 'Chấn thương chỉnh hình';
      case 'General':
        return 'Đa khoa';
      default:
        return specialization;
    }
  }
}

class DoctorSchedule {
  final int id;
  final int doctorId;
  final int dayOfWeek;
  final String startTime;
  final String endTime;
  final bool isAvailable;

  DoctorSchedule({
    required this.id,
    required this.doctorId,
    required this.dayOfWeek,
    required this.startTime,
    required this.endTime,
    required this.isAvailable,
  });

  factory DoctorSchedule.fromJson(Map<String, dynamic> json) {
    return DoctorSchedule(
      id: json['id'] ?? 0,
      doctorId: json['doctor_id'] ?? 0,
      dayOfWeek: json['day_of_week'] ?? 1,
      startTime: json['start_time'] ?? '',
      endTime: json['end_time'] ?? '',
      isAvailable: json['is_available'] ?? true,
    );
  }

  String get dayName {
    switch (dayOfWeek) {
      case 1:
        return 'Thứ 2';
      case 2:
        return 'Thứ 3';
      case 3:
        return 'Thứ 4';
      case 4:
        return 'Thứ 5';
      case 5:
        return 'Thứ 6';
      case 6:
        return 'Thứ 7';
      case 7:
        return 'Chủ nhật';
      default:
        return '';
    }
  }
}
