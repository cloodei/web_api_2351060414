class AuthResponse {
  final bool success;
  final String? token;
  final dynamic user;
  final String? role;
  final String? studentId;
  final String? message;
  final String? error;

  AuthResponse({
    required this.success,
    this.token,
    this.user,
    this.role,
    this.studentId,
    this.message,
    this.error,
  });

  factory AuthResponse.fromJson(Map<String, dynamic> json) {
    final data = json['data'];
    return AuthResponse(
      success: json['success'] ?? false,
      token: data?['token'],
      user: data?['user'],
      role: data?['role'],
      studentId: data?['student_id'],
      message: json['message'],
      error: json['error'],
    );
  }
}
