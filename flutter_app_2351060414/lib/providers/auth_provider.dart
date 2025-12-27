import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';
import '../models/patient.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  bool _isLoading = false;
  bool _isLoggedIn = false;
  String? _token;
  Patient? _user;
  String? _role;
  String? _error;

  bool get isLoading => _isLoading;
  bool get isLoggedIn => _isLoggedIn;
  String? get token => _token;
  Patient? get user => _user;
  String? get role => _role;
  String? get error => _error;

  Future<void> init() async {
    await ApiService.init();
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('token');
    _role = prefs.getString('role');
    final userJson = prefs.getString('user');
    
    if (_token != null && userJson != null) {
      try {
        _user = Patient.fromJson(jsonDecode(userJson));
        _isLoggedIn = true;
      } catch (e) {
        await logout();
      }
    }
    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final response = await ApiService.login(email, password);
      
      if (response['success'] == true) {
        final data = response['data'];
        _token = data['token'];
        _role = data['role'];
        
        await ApiService.setToken(_token);
        
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('role', _role!);
        await prefs.setString('user', jsonEncode(data['user']));
        
        if (_role == 'patient') {
          _user = Patient.fromJson(data['user']);
        }
        
        _isLoggedIn = true;
        _isLoading = false;
        notifyListeners();
        return true;
      } else {
        _error = response['message'] ?? 'Đăng nhập thất bại';
        _isLoading = false;
        notifyListeners();
        return false;
      }
    } catch (e) {
      _error = 'Không thể kết nối đến server';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> register(Map<String, dynamic> data) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final response = await ApiService.registerPatient(data);
      
      if (response['success'] == true) {
        final responseData = response['data'];
        _token = responseData['token'];
        _role = responseData['role'];
        
        await ApiService.setToken(_token);
        
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('role', _role!);
        await prefs.setString('user', jsonEncode(responseData['user']));
        
        _user = Patient.fromJson(responseData['user']);
        _isLoggedIn = true;
        _isLoading = false;
        notifyListeners();
        return true;
      } else {
        _error = response['message'] ?? 'Đăng ký thất bại';
        _isLoading = false;
        notifyListeners();
        return false;
      }
    } catch (e) {
      _error = 'Không thể kết nối đến server';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    await ApiService.logout();
    _token = null;
    _user = null;
    _role = null;
    _isLoggedIn = false;
    notifyListeners();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}
