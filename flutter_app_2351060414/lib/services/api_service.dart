import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  // Use 10.0.2.2 for Android Emulator, 127.0.0.1 for others
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://127.0.0.1:5050';
    }
    // For desktop (Windows, macOS, Linux) and iOS Simulator
    return 'http://127.0.0.1:5050';
    // For Android Emulator, uncomment below:
    // return 'http://10.0.2.2:5050';
  }

  static String? _token;

  static Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('token') ?? "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjkiLCJlbWFpbCI6Imdvb2RAZ29vZC5jb20iLCJyb2xlIjoiZG9jdG9yIiwic3R1ZGVudF9pZCI6IjIzNTEwNjA0MTQiLCJleHAiOjE3Njc0MTM1MDMsImlhdCI6MTc2NjgwODcwM30.jZXDKCJRIsqnOtGzE9MRYUrPDWCy83MnFjb2DDKD30Y";
    print('ApiService initialized. Token: ${_token != null ? "exists" : "null"}');
    print('Base URL: $baseUrl');
  }

  static Future<void> setToken(String? token) async {
    _token = token;
    final prefs = await SharedPreferences.getInstance();
    if (token != null) {
      await prefs.setString('token', token);
    }
    else {
      await prefs.remove('token');
    }
  }

  static String? get token => _token;

  static Map<String, String> get headers {
    final headers = {
      'Content-Type': 'application/json',
    };
    if (_token != null) {
      headers['Authorization'] = 'Bearer $_token';
    }
    return headers;
  }

  // Auth APIs
  static Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> registerPatient(Map<String, dynamic> data) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/auth/register/patient'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(data),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getMe() async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/auth/me'),
      headers: headers,
    );
    return jsonDecode(response.body);
  }

  // Doctor APIs
  static Future<Map<String, dynamic>> getDoctors({
    String? search,
    String? specialization,
    bool? availableOnly,
  }) async {
    final queryParams = <String, String>{};
    if (search != null && search.isNotEmpty) queryParams['search'] = search;
    if (specialization != null) queryParams['specialization'] = specialization;
    if (availableOnly == true) queryParams['available_only'] = 'true';

    final uri = Uri.parse('$baseUrl/api/doctors').replace(queryParameters: queryParams.isNotEmpty ? queryParams : null);
    final response = await http.get(uri, headers: headers);
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getDoctor(int id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/doctors/$id'),
      headers: headers,
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getDoctorSchedules(int doctorId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/doctors/$doctorId/schedules'),
      headers: headers,
    );
    return jsonDecode(response.body);
  }

  // Appointment APIs
  static Future<Map<String, dynamic>> createAppointment(Map<String, dynamic> data) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/appointments'),
      headers: headers,
      body: jsonEncode(data),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getAppointments({
    String? date,
    String? status,
    int page = 1,
    int limit = 10,
  }) async {
    final queryParams = <String, String>{
      'page': page.toString(),
      'limit': limit.toString(),
    };
    if (date != null) queryParams['date'] = date;
    if (status != null) queryParams['status'] = status;

    final uri = Uri.parse('$baseUrl/api/appointments').replace(queryParameters: queryParams);
    final response = await http.get(uri, headers: headers);
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getAppointment(int id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/appointments/$id'),
      headers: headers,
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> cancelAppointment(int id) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/api/appointments/$id'),
      headers: headers,
    );
    return jsonDecode(response.body);
  }

  // Patient APIs
  static Future<Map<String, dynamic>> getPatientAppointments(int patientId, {
    String? status,
    int page = 1,
    int limit = 10,
  }) async {
    final queryParams = <String, String>{
      'page': page.toString(),
      'limit': limit.toString(),
    };
    if (status != null) queryParams['status'] = status;

    final uri = Uri.parse('$baseUrl/api/patients/$patientId/appointments').replace(queryParameters: queryParams);
    final response = await http.get(uri, headers: headers);
    return jsonDecode(response.body);
  }

  static Future<void> logout() async {
    await setToken(null);
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('user');
    await prefs.remove('role');
  }
}
