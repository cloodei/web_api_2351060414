import 'doctor.dart';
import 'patient.dart';

class Appointment {
  final int id;
  final int patientId;
  final int doctorId;
  final DateTime appointmentDate;
  final String appointmentTime;
  final String reason;
  final String status;
  final String? diagnosis;
  final String? prescription;
  final String? notes;
  final DateTime createdAt;
  final DateTime updatedAt;
  final Doctor? doctor;
  final Patient? patient;
  final String? doctorName;
  final String? doctorSpecialization;
  final String? patientName;

  Appointment({
    required this.id,
    required this.patientId,
    required this.doctorId,
    required this.appointmentDate,
    required this.appointmentTime,
    required this.reason,
    required this.status,
    this.diagnosis,
    this.prescription,
    this.notes,
    required this.createdAt,
    required this.updatedAt,
    this.doctor,
    this.patient,
    this.doctorName,
    this.doctorSpecialization,
    this.patientName,
  });

  factory Appointment.fromJson(Map<String, dynamic> json) {
    return Appointment(
      id: json['id'] ?? 0,
      patientId: json['patient_id'] ?? 0,
      doctorId: json['doctor_id'] ?? 0,
      appointmentDate: DateTime.tryParse(json['appointment_date'] ?? '') ?? DateTime.now(),
      appointmentTime: json['appointment_time'] ?? '',
      reason: json['reason'] ?? '',
      status: json['status'] ?? 'scheduled',
      diagnosis: json['diagnosis'],
      prescription: json['prescription'],
      notes: json['notes'],
      createdAt: DateTime.tryParse(json['created_at'] ?? '') ?? DateTime.now(),
      updatedAt: DateTime.tryParse(json['updated_at'] ?? '') ?? DateTime.now(),
      doctor: json['doctor'] != null ? Doctor.fromJson(json['doctor']) : null,
      patient: json['patient'] != null ? Patient.fromJson(json['patient']) : null,
      doctorName: json['doctor_name'],
      doctorSpecialization: json['doctor_specialization'],
      patientName: json['patient_name'],
    );
  }

  String get statusDisplay {
    switch (status) {
      case 'scheduled':
        return 'Đã đặt lịch';
      case 'confirmed':
        return 'Đã xác nhận';
      case 'completed':
        return 'Hoàn thành';
      case 'cancelled':
        return 'Đã hủy';
      case 'no_show':
        return 'Không đến';
      default:
        return status;
    }
  }

  String get statusColor {
    switch (status) {
      case 'scheduled':
        return 'blue';
      case 'confirmed':
        return 'green';
      case 'completed':
        return 'teal';
      case 'cancelled':
        return 'red';
      case 'no_show':
        return 'orange';
      default:
        return 'grey';
    }
  }
}
